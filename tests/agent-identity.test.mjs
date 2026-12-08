// Agent identity route: agent ID upload, admin decision function, admin page and menu. Reads source only. No browser, no network, no database.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const read = (p) => readFileSync(p, 'utf8')
const sql = read('supabase/20261226_01_agent_identity_decision.sql')
const code = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n').toLowerCase()

// ---------- 1. Database function ----------
assert.match(sql, /create or replace function public\.admin_decide_agent_verification\(p_agent uuid, p_decision text, p_reason text default null\)/)
assert.match(sql, /security definer/)
assert.match(sql, /not public\.is_admin\(\)/, 'admin only')
assert.match(sql, /r\.role <> 'agent'/, 'agents only')
assert.match(sql, /p_decision not in \('verify', 'reject'\)/)
assert.match(sql, /A rejection reason is required/)
assert.match(sql, /not awaiting review/)
assert.match(sql, /verification_status = 'verified', verified = true/)
assert.match(sql, /verification_status = 'rejected', verified = false/)
assert.ok(!code.includes('business_name') && !code.includes('business_address'), 'agents do not need business details')
for (const banned of ['landlord_id', 'alter table', 'create policy', 'drop policy', 'create trigger', 'drop trigger', 'payments', 'listings', 'professional_profiles']) {
  assert.ok(!code.includes(banned), `function must not touch: ${banned}`)
}
assert.match(sql, /^begin;/m); assert.match(sql, /^commit;/m)
assert.match(sql, /revoke all on function public\.admin_decide_agent_verification\(uuid, text, text\) from public, anon/)

// ---------- 2. Agent upload form ----------
const form = read('components/agent-identity-form.tsx')
assert.match(form, /from\('profiles'\)\s*\.update\(/, 'form saves the agent\'s own profile row')
assert.match(form, /verification_status: 'pending'/, 'an agent can only submit, never verify')
assert.ok(!/verified:\s*true|verification_status: 'verified'/.test(form), 'form must never set verified')
assert.match(form, /\.eq\('id', userId\)/, 'only the agent\'s own row')
assert.match(form, /isValidOwnershipPath\(idPath, userId\)/)
assert.match(form, /isValidOwnershipPath\(selfiePath, userId\)/)
assert.match(form, /OWNERSHIP_BUCKET/)
assert.match(form, /saved\.length === 0/, 'a save that changes nothing is not reported as success')
assert.ok(!form.includes('business_name') && !form.includes('business_address'))
assert.ok(!/landlord/i.test(form.replace(/\/\/.*$/gm, '')), 'no landlord logic in the agent form')

// ---------- 3. Profile page uses the form and no longer says upload is not connected ----------
const profile = read('app/agent/profile/page.tsx')
assert.match(profile, /AgentIdentityForm/)
assert.ok(!profile.includes('NOT_CONNECTED.identity'))
assert.ok(!/\.update\(|\.insert\(|\.delete\(/.test(profile), 'profile page writes only through the professional_apply function')

// ---------- 4. Admin page ----------
const admin = read('app/admin/verify-agents/page.tsx')
assert.match(admin, /\.eq\('role', 'agent'\)/)
assert.match(admin, /rpc\('admin_decide_agent_verification'/)
assert.match(admin, /p_agent: selected\.id/)
assert.ok(!/\.update\(|\.insert\(|\.delete\(/.test(admin), 'admin decides only through the database function')
assert.match(admin, /getOwnershipSignedUrl/)

// ---------- 5. Admin menu and overview ----------
assert.match(read('lib/admin-sections.ts'), /Agent ID', href: '\/admin\/verify-agents'/)
assert.match(read('app/admin/layout.tsx'), /'\/admin\/verify-agents'/)
const overview = read('app/admin/page.tsx')
assert.match(overview, /eq\('role', 'agent'\)/)
assert.match(overview, /href: '\/admin\/verify-agents'/)
assert.ok(existsSync('app/admin/verify-agents/page.tsx'))

console.log('agent identity: all checks passed')
