// Phase 2: agent account type. Reads source and runs the pure helpers. No browser, no network, no database.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript'

async function load(path) {
  const js = transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ModuleKind.ES2022, target: ScriptTarget.ES2022 } }).outputText
  return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
}
const roles = await load('lib/account-roles.ts')
const links = await load('lib/dashboard-links.ts')
const mig = readFileSync('supabase/20261225_01_agent_role.sql', 'utf8')
const rb = readFileSync('supabase/20261225_01_agent_role_ROLLBACK.sql', 'utf8')
const login = readFileSync('app/login/page.tsx', 'utf8')
const cont = readFileSync('app/auth/continue/page.tsx', 'utf8')

// role normalisation mirrors handle_new_user
assert.equal(roles.normalizeSignupRole('tenant'), 'tenant')
assert.equal(roles.normalizeSignupRole('landlord'), 'landlord')
assert.equal(roles.normalizeSignupRole('agent'), 'agent')
assert.equal(roles.normalizeSignupRole(' AGENT '), 'agent')
for (const bad of ['admin', 'ADMIN', 'super_admin', '', null, undefined, 42, {}, 'agent;admin']) assert.equal(roles.normalizeSignupRole(bad), 'tenant', String(bad))

// redirects: tenant and landlord unchanged from before
assert.equal(roles.postAuthDestination('landlord', 'pending', false, null), '/dashboard/verify')
assert.equal(roles.postAuthDestination('landlord', null, true, '/x'), '/dashboard/verify')
assert.equal(roles.postAuthDestination('landlord', 'verified', false, null), '/dashboard')
assert.equal(roles.postAuthDestination('landlord', 'approved', false, '/dashboard/listings'), '/dashboard/listings')
assert.equal(roles.postAuthDestination('tenant', 'approved', true, null), '/verify-account?next=%2Fsearch')
assert.equal(roles.postAuthDestination('tenant', null, true, '/listing/1'), '/verify-account?next=%2Flisting%2F1')
assert.equal(roles.postAuthDestination('tenant', null, false, null), '/')
assert.equal(roles.postAuthDestination('admin', null, false, '/admin'), '/admin')
assert.equal(roles.postAuthDestination(null, null, false, null), '/')
// agent never lands on a landlord page or the tenant verification page
for (const created of [true, false]) {
  const d = roles.postAuthDestination('agent', 'pending', created, null)
  assert.equal(d, '/agent'); assert.ok(!d.startsWith('/dashboard') && !d.startsWith('/verify-account'))
}
assert.equal(roles.postAuthDestination('agent', 'verified', false, '/search'), '/search')

// agent sign-up is on, and agents get the portal plus the inbox
assert.equal(roles.AGENT_SIGNUP_ENABLED, true)
assert.equal(links.dashboardLinks('agent').length, 2)
assert.deepEqual(links.dashboardLinks('landlord'), links.LANDLORD_LINKS)
assert.deepEqual(links.dashboardLinks('tenant'), links.TENANT_LINKS)
assert.deepEqual(links.dashboardLinks(null), links.TENANT_LINKS)
assert.ok(!links.dashboardLinks('agent').some((l) => l.href.startsWith('/dashboard')))

// both screens use the shared helpers, and no longer hard-code the old landlord-or-tenant rule
for (const src of [login, cont]) { assert.match(src, /@\/lib\/account-roles/); assert.match(src, /postAuthDestination/) }
assert.match(login, /normalizeSignupRole\(meta\.role\)/)
assert.ok(!login.includes("meta.role === 'landlord' ? 'landlord' : 'tenant'"))

// migration: scope and safety
assert.match(mig, /'tenant'::text, 'landlord'::text, 'agent'::text, 'admin'::text/)
assert.match(mig, /requested_role in \('tenant', 'landlord', 'agent'\)/)
assert.ok(!/requested_role in \([^)]*'admin'/.test(mig), 'admin must never be accepted at sign-up')
assert.match(mig, /case when safe_role in \('landlord', 'agent'\) then 'pending' else 'approved' end/)
assert.match(mig, /pr\.role = 'agent' and p_kind <> 'agent'/)
assert.match(mig, /pr\.role not in \('landlord', 'agent'\)/)
const code = mig.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n').toLowerCase()
for (const banned of ['landlord_id', 'agent_id', 'alter table public.listings', 'create policy', 'drop policy', 'payments', 'create trigger', 'drop trigger']) assert.ok(!code.includes(banned), `migration must not touch: ${banned}`)
assert.match(mig, /^begin;/m); assert.match(mig, /^commit;/m)
assert.match(rb, /role = 'agent'/); assert.match(rb, /array\['tenant'::text, 'landlord'::text, 'admin'::text\]/)
console.log('agent-role-phase2: all checks passed')
