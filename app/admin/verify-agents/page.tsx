'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Check, Clock, Loader2, ShieldCheck, X, XCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getOwnershipSignedUrl } from '@/lib/ownership-docs'
import { agentIdentityInfo, agentIdentityMissing, formatDate, type IdentityState } from '@/lib/agent-portal'

type Agent = {
  id: string
  full_name: string | null
  phone: string | null
  location: string | null
  account_type: string | null
  cac_number: string | null
  representative_name: string | null
  representative_role: string | null
  id_document_type: string | null
  id_document_url: string | null
  selfie_url: string | null
  verification_status: string | null
  verified: boolean | null
  rejection_reason: string | null
  created_at: string | null
}

type Tab = 'pending' | 'verified' | 'rejected' | 'not_submitted'
const TABS: { key: Tab; label: string; icon: typeof Clock }[] = [
  { key: 'pending', label: 'Pending', icon: Clock },
  { key: 'verified', label: 'Verified', icon: ShieldCheck },
  { key: 'rejected', label: 'Rejected', icon: XCircle },
  { key: 'not_submitted', label: 'Not submitted', icon: AlertTriangle },
]

// Maps the agent's display state onto the four tabs. Unclear records are not shown as pending or verified.
function tabOf(a: Agent): Tab | 'unknown' {
  const s: IdentityState = agentIdentityInfo(a).state
  if (s === 'submitted') return 'pending'
  if (s === 'verified' || s === 'rejected' || s === 'not_submitted') return s
  return 'unknown'
}

// Admin: review agent ID and selfie. The decision is made by the database function admin_decide_agent_verification,
// which re-checks that you are an administrator and that everything required is on file.
// Approving identity here does NOT approve the professional profile (Records > Professionals) or any property.
export default function VerifyAgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [tab, setTab] = useState<Tab>('pending')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [idUrl, setIdUrl] = useState('')
  const [selfieUrl, setSelfieUrl] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionErr, setActionErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setLoadErr('')
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, location, account_type, cac_number, representative_name, representative_role, id_document_type, id_document_url, selfie_url, verification_status, verified, rejection_reason, created_at')
      .eq('role', 'agent')
      .order('created_at', { ascending: false })
    if (error) setLoadErr('Could not load agents: ' + error.message)
    else setAgents((data ?? []) as Agent[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const shown = agents.filter((a) => tabOf(a) === tab)
  const selected = agents.find((a) => a.id === selectedId && tabOf(a) === tab) ?? shown[0] ?? null
  const selId = selected?.id ?? null
  const selIdPath = selected?.id_document_url ?? null
  const selSelfiePath = selected?.selfie_url ?? null

  useEffect(() => {
    let alive = true
    setIdUrl('')
    setSelfieUrl('')
    setReason('')
    setActionErr('')
    if (!selId) return
    ;(async () => {
      if (selIdPath) {
        const u = await getOwnershipSignedUrl(selIdPath, selId)
        if (alive && u) setIdUrl(u)
      }
      if (selSelfiePath) {
        const u = await getOwnershipSignedUrl(selSelfiePath, selId)
        if (alive && u) setSelfieUrl(u)
      }
    })()
    return () => {
      alive = false
    }
  }, [selId, selIdPath, selSelfiePath])

  async function decide(decision: 'verify' | 'reject') {
    if (!selected) return
    setActionErr('')
    if (agentIdentityMissing(selected).length > 0) {
      setActionErr('This agent has not submitted every required item.')
      return
    }
    const why = reason.trim()
    if (decision === 'reject' && !why) {
      setActionErr('Enter a reason before rejecting.')
      return
    }
    setBusy(true)
    const { error } = await supabase.rpc('admin_decide_agent_verification', {
      p_agent: selected.id,
      p_decision: decision,
      p_reason: decision === 'reject' ? why : null,
    })
    setBusy(false)
    if (error) {
      setActionErr((decision === 'verify' ? 'Could not verify: ' : 'Could not reject: ') + error.message)
      return
    }
    await load()
  }

  const count = (t: Tab) => agents.filter((a) => tabOf(a) === t).length

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 pb-24 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold text-foreground">Verify agents</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Check each agent&apos;s ID and selfie. This approves identity only. Their professional profile is decided under Records, Professionals, and every property is reviewed separately.
        </p>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Agent status">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`focus-ring inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${tab === t.key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground'}`}
          >
            <t.icon size={14} aria-hidden /> {t.label} ({count(t.key)})
          </button>
        ))}
      </div>

      {loadErr && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{loadErr}</p>}
      {loading && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden /> Loading...
        </p>
      )}
      {!loading && !loadErr && shown.length === 0 && (
        <p className="rounded-card border border-border bg-card p-5 text-sm text-muted-foreground">No agents in this list.</p>
      )}

      {shown.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <ul className="space-y-2" aria-label="Agents">
            {shown.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  aria-current={selected?.id === a.id}
                  className={`focus-ring w-full min-h-14 rounded-card border p-3 text-left ${selected?.id === a.id ? 'border-primary bg-primary/[0.04]' : 'border-border bg-card'}`}
                >
                  <span className="block truncate text-sm font-bold text-foreground">{a.full_name ?? 'Unnamed agent'}</span>
                  <span className="block truncate text-xs text-muted-foreground">{a.phone ?? 'No phone'} · joined {formatDate(a.created_at) || 'unknown'}</span>
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <section className="space-y-4 rounded-card border border-border bg-card p-5 shadow-rest" aria-label="Agent details">
              <div>
                <h2 className="text-lg font-bold text-foreground">{selected.full_name ?? 'Unnamed agent'}</h2>
                <p className="text-sm text-muted-foreground">{selected.phone ?? 'No phone'} · {selected.location ?? 'No location'}</p>
              </div>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="font-semibold text-muted-foreground">Registered as</dt><dd className="text-foreground">{selected.account_type === 'company' ? 'Company' : 'Individual'}</dd></div>
                <div><dt className="font-semibold text-muted-foreground">ID type</dt><dd className="text-foreground">{selected.id_document_type ?? '—'}</dd></div>
                {selected.account_type === 'company' && (
                  <>
                    <div><dt className="font-semibold text-muted-foreground">CAC number</dt><dd className="text-foreground">{selected.cac_number ?? '—'}</dd></div>
                    <div><dt className="font-semibold text-muted-foreground">Representative</dt><dd className="text-foreground">{selected.representative_name ?? '—'} ({selected.representative_role ?? '—'})</dd></div>
                  </>
                )}
              </dl>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { t: 'Government ID', u: idUrl, has: !!selected.id_document_url },
                  { t: 'Selfie holding ID', u: selfieUrl, has: !!selected.selfie_url },
                ].map((d) => (
                  <div key={d.t}>
                    <p className="mb-1 text-sm font-bold text-foreground">{d.t}</p>
                    {!d.has ? (
                      <p className="text-sm text-muted-foreground">Not uploaded.</p>
                    ) : d.u ? (
                      <a href={d.u} target="_blank" rel="noreferrer" className="focus-ring inline-flex min-h-11 items-center text-sm font-bold text-primary underline underline-offset-4">
                        Open file (link expires in 5 minutes)
                      </a>
                    ) : (
                      <p className="text-sm text-muted-foreground">Loading link...</p>
                    )}
                  </div>
                ))}
              </div>

              {tab === 'rejected' && selected.rejection_reason && (
                <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">Reason given: {selected.rejection_reason}</p>
              )}

              {tab === 'pending' ? (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="ag-reason" className="mb-2 block text-sm font-semibold text-foreground">Reason (needed to reject, shown to the agent)</label>
                    <textarea id="ag-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="focus-ring w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-base text-foreground focus:border-primary" />
                  </div>
                  {actionErr && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{actionErr}</p>}
                  <div className="flex flex-wrap gap-3">
                    <button type="button" disabled={busy} onClick={() => decide('verify')} className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground disabled:opacity-60">
                      {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} Verify identity
                    </button>
                    <button type="button" disabled={busy} onClick={() => decide('reject')} className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-destructive px-6 text-sm font-bold text-destructive disabled:opacity-60">
                      <X size={16} aria-hidden /> Reject
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Only agents waiting for review can be decided here.</p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
