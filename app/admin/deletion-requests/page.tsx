'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

// Admin list of account deletion requests (NDPA right to erasure).
// Marking a request done here only records the outcome. The real clean-up
// (delete the user in Supabase, keep payment and dispute records) is done by hand.
// Access: the admin layout and the table's row-level security (is_admin()).

const field = 'w-full min-h-11 rounded-lg border border-border bg-input px-3 py-2 text-base'
const btn = 'inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-semibold disabled:opacity-50'
const when = (s?: string | null) => (s ? new Date(s).toLocaleString('en-NG') : 'n/a')
const DAY = 86400000

type Row = {
  id: string; user_id: string | null; email_snapshot: string; name_snapshot: string | null
  role_snapshot: string | null; reason: string | null; status: string
  requested_at: string; handled_at: string | null; handled_note: string | null
}

export default function AdminDeletionRequestsPage() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [tab, setTab] = useState<'pending' | 'done'>('pending')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('account_deletion_requests').select('*').order('requested_at', { ascending: false }).limit(300)
    if (error) { setErr('Could not load requests.'); setRows([]); return }
    setErr(null); setRows((data ?? []) as Row[])
  }, [])
  useEffect(() => { load() }, [load])

  async function close(r: Row, status: 'completed' | 'refused') {
    const note = (notes[r.id] ?? '').trim()
    if (status === 'refused' && !note) { setErr('Write the reason before refusing, so the person can be told.'); return }
    setBusy(r.id); setErr(null)
    const { error } = await supabase.from('account_deletion_requests')
      .update({ status, handled_at: new Date().toISOString(), handled_note: note.slice(0, 500) || null })
      .eq('id', r.id).eq('status', 'pending')
    setBusy(null)
    if (error) { setErr('Could not save. Try again.'); return }
    load()
  }

  const shown = (rows ?? []).filter((r) => (tab === 'pending' ? r.status === 'pending' : r.status !== 'pending'))

  return (
    <div className="space-y-4">
      <h1 className="flex items-center gap-2 text-xl font-bold"><Trash2 className="h-5 w-5" /> Deletion requests</h1>
      <p className="text-sm text-muted-foreground">
        Reply to each request quickly. Delete the person in Supabase (Authentication, Users) first, keeping payment and dispute records, then mark it completed here.
      </p>
      <div className="flex gap-2">
        {(['pending', 'done'] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`${btn} ${tab === k ? 'bg-primary text-primary-foreground' : ''}`}>
            {k === 'pending' ? 'Waiting' : 'Handled'}
          </button>
        ))}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {rows === null ? <Loader2 className="h-5 w-5 animate-spin" /> : shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here.</p>
      ) : shown.map((r) => {
        const days = Math.floor((Date.now() - new Date(r.requested_at).getTime()) / DAY)
        return (
          <div key={r.id} className="space-y-2 rounded-xl border border-border p-4">
            <div className="font-semibold">{r.name_snapshot || 'Unnamed'} <span className="font-normal text-muted-foreground">({r.role_snapshot || 'no role'})</span></div>
            <div className="text-sm break-all">{r.email_snapshot}</div>
            <div className="text-xs text-muted-foreground">
              Asked {when(r.requested_at)}{r.status === 'pending' ? ` (${days} day${days === 1 ? '' : 's'} ago)` : ''}
              {r.status !== 'pending' && ` · ${r.status} ${when(r.handled_at)}`}
            </div>
            {r.reason && <p className="text-sm">Reason: {r.reason}</p>}
            {r.handled_note && <p className="text-sm">Note: {r.handled_note}</p>}
            {r.status === 'pending' && (
              <>
                <textarea className={field} rows={2} maxLength={500} placeholder="Note (required if refusing)"
                  value={notes[r.id] ?? ''} onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))} />
                <div className="flex gap-2">
                  <button disabled={busy === r.id} onClick={() => close(r, 'completed')} className={`${btn} bg-primary text-primary-foreground`}>Mark completed</button>
                  <button disabled={busy === r.id} onClick={() => close(r, 'refused')} className={btn}>Refuse</button>
                </div>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
