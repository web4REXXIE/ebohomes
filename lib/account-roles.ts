// Account types and where each one goes after signing in. Pure functions: no imports, safe on client, server and in tests.
// The database is the real gate (profiles_role_check, handle_new_user, the profile guards). This file only decides what the screens show.

export const SIGNUP_ROLES = ['tenant', 'landlord', 'agent'] as const
export type SignupRole = (typeof SIGNUP_ROLES)[number]

// Agent sign-up stays OFF until the founder decides how agents are identity-verified
// (the existing landlord verification page and admin decision only accept landlords).
// Switch to true only after that route exists. The database already accepts the agent role either way.
export const AGENT_SIGNUP_ENABLED = false

// Same rule as the database function handle_new_user: tenant, landlord or agent. Anything else becomes tenant. Never admin.
export function normalizeSignupRole(value: unknown): SignupRole {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return v === 'landlord' || v === 'agent' ? v : 'tenant'
}

const VERIFIED = ['verified', 'approved']

// Where to send a signed-in person. Tenant and landlord results are exactly what the screens did before.
// An agent has no agent portal yet (a later phase), so for now an agent goes to the page they came from, or home.
// An agent can reach nothing that manages listings: that needs an approved professional profile, enforced in the database.
export function postAuthDestination(
  role: string | null | undefined,
  verificationStatus: string | null | undefined,
  justCreated: boolean,
  nextPath: string | null,
): string {
  if (role === 'landlord') {
    return VERIFIED.includes(verificationStatus ?? '') ? (nextPath ?? '/dashboard') : '/dashboard/verify'
  }
  if (role === 'agent') return nextPath ?? '/'
  if (justCreated) return `/verify-account?next=${encodeURIComponent(nextPath ?? '/search')}`
  return nextPath ?? '/'
}
