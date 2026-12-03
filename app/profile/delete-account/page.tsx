'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Trash2, ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type Req = { id: string; status: 'pending' | 'completed' | 'cancelled' | 'refused'; requested_at: string } | null

async function authed(path: string, body?: unknown) {
  const t = (await supabase.auth.getSession()).data.session?.access_token ?? ''
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
    body: body ? JSON.stringify(body) : undefined,
  })
  const j = await res.json().catch(() => null)
  return { ok: res.ok, j }
}

export default function DeleteAccountPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [req, setReq] = useState<Req>(null)
  const [reason, setReason] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function load() {
    const { data } = await supabase.auth.getUser()
    if (!data?.user) { router.replace('/login'); return }
    const r = await authed('/api/account-deletion')
    setReq(r.ok ? r.j?.request ?? null : null)
    setLoading(false)
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function send(body: unknown) {
    setBusy(true); setMsg(null)
    const r = await authed('/api/account-deletion', body)
    setBusy(false)
    if (!r.ok) { setMsg(r.j?.error ?? 'Something went wrong. Try again.'); return }
    setConfirm(false); setReason('')
    await load()
  }

  const pending = req?.status === 'pending'

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
      <Link href="/profile" className="focus-ring inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft size={16} aria-hidden /> Back to profile
      </Link>
      <h1 className="text-xl font-semibold text-foreground">Delete my account</h1>

      {loading ? (
        <Loader2 className="animate-spin text-muted-foreground" aria-label="Loading" />
      ) : pending ? (
        <div className="bg-card border border-border rounded-xl p-5 space-y-3">
          <p className="text-sm text-foreground">
            Your deletion request was sent on {new Date(req!.requested_at).toLocaleDateString('en-NG', { dateStyle: 'medium' })}.
            EboHomes will review it and contact you by email.
          </p>
          <button type="button" disabled={busy} onClick={() => send({ action: 'cancel' })}
            className="focus-ring min-h-12 px-4 rounded-lg border border-border-strong text-sm font-medium">
            {busy ? 'Cancelling…' : 'Cancel my request'}
          </button>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <ul className="text-sm text-foreground-secondary list-disc pl-5 space-y-1.5">
            <li>We will delete or anonymise your personal data, including your profile and ID documents.</li>
            <li>We may keep records we must keep by law or for payments, tenancy and dispute purposes.</li>
            <li>Active tenancies, payments or disputes may need to be settled first.</li>
            <li>This cannot be undone once we finish.</li>
          </ul>
          <label className="block">
            <span className="text-sm font-medium text-foreground-secondary mb-1.5 block">Reason (optional)</span>
            <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={500} rows={3}
              className="w-full px-3 py-2 rounded-lg border border-border-strong bg-background text-base" />
          </label>
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input type="checkbox" checked={confirm} onChange={e => setConfirm(e.target.checked)} className="mt-1 size-4" />
            <span>I understand and I want to request deletion of my EboHomes account.</span>
          </label>
          {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
          <button type="button" disabled={!confirm || busy} onClick={() => send({ action: 'request', reason })}
            className="focus-ring w-full min-h-12 flex items-center justify-center gap-2 rounded-lg bg-destructive text-white text-sm font-medium disabled:opacity-50">
            <Trash2 size={16} aria-hidden /> {busy ? 'Sending…' : 'Send deletion request'}
          </button>
        </div>
      )}
    </div>
  )
}
