'use client'

import { useState } from 'react'
import { BadgeCheck, Loader2, ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAgentAccount } from '@/components/agent-account'
import { AgentIdentityForm } from '@/components/agent-identity-form'
import { AgentPageHeader, ToneBadge } from '@/components/agent-ui'
import { Notice, SectionCard } from '@/components/trust-kit'
import { agentIdentityInfo, formatDate, professionalInfo, professionalState } from '@/lib/agent-portal'

const field =
  'focus-ring w-full min-h-12 rounded-lg border-2 border-border bg-card px-4 py-3 text-base text-foreground transition-colors focus:border-primary disabled:opacity-60'
const lbl = 'mb-2 block text-sm font-semibold text-foreground'

export default function AgentProfilePage() {
  const { profile, pro, proError, reload } = useAgentAccount()
  const identity = agentIdentityInfo(profile)
  const state = professionalState(pro)
  const info = professionalInfo(state)
  const locked = state === 'approved' || state === 'suspended'
  const showIdentityForm = identity.state === 'not_submitted' || identity.state === 'rejected'

  const [body, setBody] = useState(pro.licence_body ?? '')
  const [num, setNum] = useState(pro.licence_number ?? '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  async function submit() {
    setBusy(true)
    setErr(null)
    setMsg(null)
    // Existing database function. For an agent account the kind is always 'agent'. The database re-checks everything.
    const { error } = await supabase.rpc('professional_apply', {
      p_kind: 'agent',
      p_licence_body: body.trim() === '' ? null : body.trim(),
      p_licence_number: num.trim() === '' ? null : num.trim(),
    })
    setBusy(false)
    if (error) {
      setErr(error.message)
      return
    }
    setMsg(state === 'rejected' ? 'Sent again for review.' : state === 'pending' ? 'Details updated.' : 'Application sent. EboHomes will review it.')
    await reload()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24">
      <AgentPageHeader title="My profile" description="Your agent account, identity check and professional status." />

      <section aria-label="Account details" className="rounded-card border border-border bg-card p-5 shadow-rest">
        <div className="flex items-center gap-4">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary" aria-hidden>
              {(profile.full_name ?? 'A')[0]?.toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-foreground">{profile.full_name ?? 'Agent'}</p>
            <ToneBadge tone="blue">Agent</ToneBadge>
          </div>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-semibold text-muted-foreground">Phone</dt>
            <dd className="mt-0.5 text-foreground">{profile.phone ?? 'Not set'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-muted-foreground">Location</dt>
            <dd className="mt-0.5 text-foreground">{profile.location ?? 'Not set'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-muted-foreground">Member since</dt>
            <dd className="mt-0.5 text-foreground">{formatDate(profile.created_at) === '' ? 'Not available' : formatDate(profile.created_at)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">Only you can see your phone number. It is never shown on public pages.</p>
      </section>

      <SectionCard title="Step 1: Identity verification" subtitle="A photo ID and a selfie holding it. Required before you can submit properties.">
        <div className="space-y-4">
          <ToneBadge tone={identity.tone}>{identity.label}</ToneBadge>
          <p className="text-sm text-muted-foreground">{identity.text}</p>
          {identity.state === 'rejected' && profile.rejection_reason && (
            <Notice tone="danger" role="status" title="Reason">
              <p>{profile.rejection_reason}</p>
            </Notice>
          )}
          <p className="text-xs text-muted-foreground">Agency name and address are not required for agents.</p>
          {showIdentityForm && <AgentIdentityForm />}
          {identity.state === 'submitted' && (
            <Notice tone="info" role="status" title="Sent to EboHomes">
              <p>Your ID and selfie are with EboHomes. You will get a notification when a decision is made.</p>
            </Notice>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Step 2: Professional account" subtitle="Approval confirms you as a professional. It never approves a property.">
        <div className="space-y-4">
          {proError && (
            <Notice tone="warning" role="alert" title="We could not read your professional status">
              <p>{proError}</p>
            </Notice>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <ToneBadge tone={info.tone}>{info.label}</ToneBadge>
            {pro.found && pro.reviewed_at && <span className="text-xs text-muted-foreground">Decided {formatDate(pro.reviewed_at)}</span>}
          </div>
          <p className="text-sm text-muted-foreground">{info.text}</p>
          {pro.decision_note && (
            <Notice tone="danger" role="status" title="Reason">
              <p>{pro.decision_note}</p>
            </Notice>
          )}
          {pro.licence_checked && (
            <p className="flex items-center gap-1.5 text-sm text-foreground">
              <ShieldCheck size={14} aria-hidden /> EboHomes has checked your licence details.
            </p>
          )}
          {identity.state !== 'verified' && (
            <Notice tone="warning" title="Identity verification comes first">
              <p>EboHomes can only approve your professional account after your identity is verified. The licence boxes below are optional, so you can leave them empty.</p>
            </Notice>
          )}

          {err && (
            <Notice tone="danger" role="alert">
              <p>{err}</p>
            </Notice>
          )}
          {msg && (
            <Notice tone="success" role="status">
              <p>{msg}</p>
            </Notice>
          )}

          {locked ? (
            <p className="text-sm text-muted-foreground">Your professional details are locked while the account is {info.label.toLowerCase()}. Contact EboHomes to change them.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!busy) submit()
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="a-body" className={lbl}>Licence body (optional)</label>
                <input id="a-body" className={field} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Leave empty if you have none" maxLength={120} />
              </div>
              <div>
                <label htmlFor="a-num" className={lbl}>Licence or membership number (optional)</label>
                <input id="a-num" className={field} value={num} onChange={(e) => setNum(e.target.value)} maxLength={80} />
                <p className="mt-1 text-xs text-muted-foreground">Licence details are never shown publicly.</p>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="focus-ring inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-60 sm:w-auto"
              >
                {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <BadgeCheck size={16} aria-hidden />}
                {state === 'none' ? 'Apply as an agent' : state === 'rejected' ? 'Send again for review' : 'Update details'}
              </button>
            </form>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
