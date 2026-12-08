// Agent Portal (/agent) guard rails. Reads source and runs the pure helpers. No browser, no network, no database.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript'

async function load(path) {
  const js = transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ModuleKind.ES2022, target: ScriptTarget.ES2022 } }).outputText
  return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
}
const read = (p) => readFileSync(p, 'utf8')
const a = await load('lib/agent-portal.ts')

// ---------- 1. Identity wording: cautious, and no business details needed for agents ----------
const idComplete = { id_document_type: 'nin', id_document_url: 'x/id.jpg', selfie_url: 'x/selfie.jpg', account_type: 'individual' }
assert.equal(a.agentIdentityInfo({ ...idComplete, verification_status: 'verified', verified: true }).state, 'verified')
assert.equal(a.agentIdentityInfo({ ...idComplete, verification_status: 'verified', verified: false }).state, 'unknown')
assert.equal(a.agentIdentityInfo({ ...idComplete, verification_status: 'approved', verified: false }).state, 'unknown')
assert.equal(a.agentIdentityInfo({ ...idComplete, verified: true, verification_status: 'pending' }).state, 'unknown')
assert.equal(a.agentIdentityInfo({ ...idComplete, verification_status: 'pending', verified: false }).state, 'submitted')
assert.equal(a.agentIdentityInfo({ ...idComplete, verification_status: 'rejected', verified: false }).state, 'rejected')
assert.equal(a.agentIdentityInfo({ verification_status: 'pending', verified: false }).state, 'not_submitted')
assert.equal(a.agentIdentityInfo(null).state, 'unknown')
assert.deepEqual(a.agentIdentityMissing(idComplete), [])
assert.deepEqual(a.agentIdentityMissing({ ...idComplete, account_type: 'company' }), ['CAC number', 'Representative name', 'Representative role'])
assert.ok(!a.agentIdentityMissing({}).includes('Business name'))
assert.ok(!a.agentIdentityMissing({}).includes('Business address'))

// ---------- 2. Professional status ----------
assert.equal(a.professionalState(null), 'none')
assert.equal(a.professionalState({ found: false }), 'none')
for (const s of ['pending', 'approved', 'rejected', 'suspended']) assert.equal(a.professionalState({ found: true, status: s }), s)
assert.equal(a.professionalState({ found: true, status: 'weird' }), 'unknown')
assert.equal(a.professionalInfo('approved').tone, 'green')
assert.equal(a.professionalInfo('suspended').tone, 'red')

// ---------- 3. Readiness needs BOTH, and neither implies the other ----------
assert.equal(a.agentReadiness('verified', 'approved').ready, true)
assert.equal(a.agentReadiness('verified', 'pending').ready, false)
assert.equal(a.agentReadiness('submitted', 'approved').ready, false)
assert.equal(a.agentReadiness('not_submitted', 'none').ready, false)

// ---------- 4. Small helpers ----------
assert.equal(a.firstName('  Ada Obi '), 'Ada')
assert.equal(a.firstName(null), 'there')
assert.equal(a.formatDate('not a date'), '')

// ---------- 5. The portal has its own menu with exactly the six pages ----------
const layout = read('app/agent/layout.tsx')
for (const href of ['/agent', '/agent/properties', '/agent/properties/new', '/agent/applications', '/agent/viewings', '/agent/profile']) {
  assert.ok(layout.includes(`href: '${href}'`), `menu is missing ${href}`)
  const file = href === '/agent' ? 'app/agent/page.tsx' : `app${href}/page.tsx`
  assert.ok(existsSync(file), `page file missing: ${file}`)
}
for (const label of ['Overview', 'My Properties', 'Add Property', 'Applications', 'Viewings', 'My Profile', 'Logout']) {
  assert.ok(layout.includes(label), `menu is missing label ${label}`)
}
assert.ok(!layout.includes("'/dashboard"), 'agent menu must not link to landlord pages')
assert.ok(!layout.includes('landlord-sections'), 'must not reuse the landlord section tabs')
assert.match(layout, /profile\.role !== 'agent'/, 'layout must keep non-agents out')
assert.match(layout, /exact: true/, 'My Properties must be exact so Add Property is not double highlighted')
assert.match(layout, /signOut\(\)/, 'logout must sign out')

// ---------- 6. No invented data access, no fake success ----------
const pages = ['app/agent/page.tsx', 'app/agent/properties/page.tsx', 'app/agent/properties/new/page.tsx', 'app/agent/applications/page.tsx', 'app/agent/viewings/page.tsx', 'app/agent/profile/page.tsx']
for (const p of pages) {
  const src = read(p)
  assert.ok(!/\.from\('(listings|applications|viewings)'\)/.test(src), `${p} must not query tables the database cannot serve to agents`)
  assert.ok(!src.includes('landlord_id'), `${p} must not use landlord_id`)
  assert.ok(!/\.insert\(|\.update\(|\.delete\(/.test(src), `${p} must not write to tables directly`)
}
const profile = read('app/agent/profile/page.tsx')
assert.match(profile, /rpc\('professional_apply'/, 'profile uses the existing professional_apply function')
assert.match(profile, /p_kind: 'agent'/)
const np = read('app/agent/properties/new/page.tsx')
assert.match(np, /<fieldset disabled/, 'new property form is a locked preview')
assert.match(np, /type="submit"\s+disabled/, 'new property submit is disabled')
assert.ok(!/supabase/.test(np), 'new property page must not call the database')

// ---------- 7. Private route, so search engines skip /agent ----------
const priv = await import('../lib/private-routes.mjs')
assert.ok(priv.PRIVATE_ROUTE_PREFIXES.includes('/agent'))

console.log('agent portal: all checks passed')
