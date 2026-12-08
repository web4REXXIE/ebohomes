// Pure helpers for the Agent Portal (/agent). No imports, so the screens and the tests share them.
// These only decide what the screens SHOW. The database is the real gate for every action.

export type AgentTone = 'green' | 'blue' | 'amber' | 'red' | 'grey'

// ---------- Professional account (professional_profiles, read through the professional_my RPC) ----------
export type ProfessionalRecord = {
  found: boolean
  kind?: string
  status?: string
  licence_body?: string | null
  licence_number?: string | null
  licence_checked?: boolean
  submitted_at?: string | null
  reviewed_at?: string | null
  decision_note?: string | null
}

export type ProfessionalState = 'none' | 'pending' | 'approved' | 'rejected' | 'suspended' | 'unknown'

export function professionalState(p: ProfessionalRecord | null | undefined): ProfessionalState {
  if (!p?.found) return 'none'
  switch (p.status) {
    case 'pending':
    case 'approved':
    case 'rejected':
    case 'suspended':
      return p.status
    default:
      return 'unknown'
  }
}

export type StateInfo = { label: string; tone: AgentTone; text: string }

export function professionalInfo(state: ProfessionalState): StateInfo {
  switch (state) {
    case 'approved':
      return {
        label: 'Approved',
        tone: 'green',
        text: 'You are an approved professional. This does not approve any property. Each property is still reviewed separately.',
      }
    case 'pending':
      return {
        label: 'Under review',
        tone: 'amber',
        text: 'EboHomes is reviewing your professional application. You can still update your details.',
      }
    case 'rejected':
      return {
        label: 'Not approved',
        tone: 'red',
        text: 'Your application was not approved. Read the reason, update your details and send it again.',
      }
    case 'suspended':
      return {
        label: 'Suspended',
        tone: 'red',
        text: 'Your professional profile is suspended. Please contact EboHomes.',
      }
    case 'none':
      return {
        label: 'Not applied',
        tone: 'grey',
        text: 'You have not sent a professional application yet.',
      }
    default:
      return {
        label: 'Status unavailable',
        tone: 'grey',
        text: 'Your professional record does not show a clear status. Contact EboHomes to check it.',
      }
  }
}

// ---------- Identity verification (profiles) ----------
export type IdentityFields = {
  verification_status?: string | null
  verified?: boolean | null
  account_type?: string | null
  cac_number?: string | null
  representative_name?: string | null
  representative_role?: string | null
  id_document_type?: string | null
  id_document_url?: string | null
  selfie_url?: string | null
}

export type IdentityState = 'verified' | 'submitted' | 'not_submitted' | 'rejected' | 'unknown'

const has = (v: unknown) => typeof v === 'string' && v.trim() !== ''

// What an agent still has to put on file. Same rule as the database decision for agents:
// ID type, ID photo and selfie. Business name and address are NOT required for agents.
// Company registrations also need CAC number and representative details.
export function agentIdentityMissing(p: IdentityFields): string[] {
  const m: string[] = []
  if (p.account_type === 'company') {
    if (!has(p.cac_number)) m.push('CAC number')
    if (!has(p.representative_name)) m.push('Representative name')
    if (!has(p.representative_role)) m.push('Representative role')
  }
  if (!has(p.id_document_type)) m.push('ID type')
  if (!has(p.id_document_url)) m.push('Government ID photo')
  if (!has(p.selfie_url)) m.push('Selfie holding ID')
  return m
}

export type IdentityInfo = StateInfo & { state: IdentityState; missing: string[] }

// Cautious on purpose: "verified" needs the status AND the flag to agree. Nothing else ever reads as verified.
export function agentIdentityInfo(p: IdentityFields | null | undefined): IdentityInfo {
  if (!p) {
    return { state: 'unknown', label: 'Status unavailable', tone: 'grey', missing: [], text: 'We could not read your verification records.' }
  }
  const status = (p.verification_status ?? '').trim()
  if (status === 'verified' && p.verified === true) {
    return { state: 'verified', label: 'Verified', tone: 'green', missing: [], text: 'EboHomes reviewed your ID and selfie and approved your identity.' }
  }
  const missing = agentIdentityMissing(p)
  if (status === 'rejected' && p.verified !== true) {
    return { state: 'rejected', label: 'Not approved', tone: 'red', missing, text: 'EboHomes did not approve this submission. Read the reason and submit again.' }
  }
  const noDecision = status === '' || status === 'pending'
  if (!noDecision || p.verified === true) {
    return { state: 'unknown', label: 'Status unavailable', tone: 'grey', missing: [], text: 'Your records do not give a clear verification result. Contact EboHomes.' }
  }
  if (missing.length === 0) {
    return { state: 'submitted', label: 'Submitted, waiting for EboHomes', tone: 'amber', missing: [], text: 'EboHomes has not recorded a decision yet.' }
  }
  return { state: 'not_submitted', label: 'Not submitted', tone: 'grey', missing, text: `Still needed: ${missing.join(', ')}.` }
}

// ---------- Readiness to submit properties (display hint only: the database decides) ----------
export function agentReadiness(identity: IdentityState, pro: ProfessionalState) {
  const identityOk = identity === 'verified'
  const professionalOk = pro === 'approved'
  return { identityOk, professionalOk, ready: identityOk && professionalOk }
}

// ---------- What is not connected yet (one place, so every screen tells the same truth) ----------
export type NotConnectedKey = 'properties' | 'newProperty' | 'applications' | 'viewings' | 'identity'

export const NOT_CONNECTED: Record<NotConnectedKey, { title: string; needs: string[] }> = {
  properties: {
    title: 'Your properties are not connected yet',
    needs: [
      'The listings table has no agent column yet, so a listing cannot be stored against an agent.',
      'The database currently lets only landlord accounts insert listings.',
    ],
  },
  newProperty: {
    title: 'Submitting a property is not connected yet',
    needs: [
      'The listings table has no agent column yet, so a submission cannot be saved against an agent.',
      'The database currently lets only landlord accounts insert listings.',
      'Nothing on this page is saved or sent.',
    ],
  },
  applications: {
    title: 'Applications are not connected yet',
    needs: [
      'Application access today recognises only the landlord on the listing. Agents have no read access.',
      'No agent can see or change an application until that is built.',
    ],
  },
  viewings: {
    title: 'Viewings are not connected yet',
    needs: [
      'Viewings are tied to a landlord account and handled by EboHomes staff. Agents have no access yet.',
      'No agent can see or manage a viewing until that is built.',
    ],
  },
  identity: {
    title: 'Sending your ID and selfie from here is not connected yet',
    needs: [
      'The existing verification page is for landlord accounts only.',
      'EboHomes is still adding the agent route. Nothing on this page uploads documents.',
    ],
  },
}

export function formatDate(s: string | null | undefined): string {
  if (!s) return ''
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function firstName(fullName: string | null | undefined): string {
  const n = (fullName ?? '').trim()
  return n === '' ? 'there' : n.split(/\s+/)[0]
}
