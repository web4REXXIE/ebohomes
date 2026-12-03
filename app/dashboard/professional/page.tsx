'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, ArrowLeft, BadgeCheck, ShieldCheck, UserCheck, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { TrustHeader, SectionCard, Notice, TrustPoints } from '@/components/trust-kit'

const field =
  'focus-ring w-full min-h-12 rounded-lg border-2 border-border bg-card px-4 py-3 text-base text-foreground transition-colors focus:border-primary disabled:opacity-60'
const lbl = 'mb-2 block text-sm font-semibold text-foreground'
const when = (s?: string | null) => (s ? new Date(s).toLocaleDateString('en-NG') : '')

type Tone = 'info' | 'warning' | 'success' | 'danger'

const STATUS: Record<string, { tone: Tone; title: string; text: string }> = {
  pending: {
    tone: 'warning',
    title: 'Under review',
    text: 'EboHomes is reviewing your application. You can still update your details below. You can keep drafting property authority claims, but they can only be sent after approval.',
  },
  approved: {
    tone: 'success',
    title: 'Approved',
    text: 'You are an approved professional. This does not approve any property. Each property is still reviewed separately.',
  },
  rejected: {
    tone: 'danger',
    title: 'Not approved',
    text: 'Your application was not approved. Read the reason, update your details and send it again.',
  },
  suspended: {
    tone: 'danger',
    title: 'Suspended',
    text: 'Your professional profile is suspended. Existing tenancies and applications are not affected. Please contact EboHomes.',
  },
}

type Pro = {
  found: boolean; kind?: string; status?: string; licence_body?: string | null; licence_number?: string | null
  licence_checked?: boolean; submitted_at?: string; reviewed_at?: string | null; decision_note?: string | null
}

export default function ProfessionalPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [pro, setPro] = useState<Pro | null>(null)
  const [idVerified, setIdVerified] = useState<boolean | null>(null)
  const [kind, setKind] = useState('')
  const [body, setBody] = useState('')
  const [num, setNum] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }
    const [{ data, error }, { data: prof }] = await Promise.all([
      supabase.rpc('professional_my'),
      supabase.from('profiles').select('verified, verification_status').eq('id', user.id).maybeSingle(),
    ])
    if (error) { setErr(error.message); setLoading(false); return }
    const p = (data ?? { found: false }) as Pro
    setPro(p)
    setIdVerified(!!(prof?.verified === true || prof?.verification_status === 'verified'))
    if (p.found) { setKind(p.kind ?? ''); setBody(p.licence_body ?? ''); setNum(p.licence_number ?? '') }
    setLoading(false)
  }, [router])
  useEffect(() => { load() }, [load])

  const status = pro?.found ? pro.status : undefined
  const locked = status === 'approved' || status === 'suspended'
  const info = status ? STATUS[status] : null

  async function submit() {
    if (!kind) { setErr('Choose agent or property manager.'); return }
    setBusy(true); setErr(null); setMsg(null)
    const { error } = await supabase.rpc('professional_apply', {
      p_kind: kind, p_licence_body: body.trim() || null, p_licence_number: num.trim() || null,
    })
    setBusy(false)
    if (error) { setErr(error.message); return }
    setMsg(status === 'rejected' ? 'Sent again for review.' : status === 'pending' ? 'Details updated.' : 'Application sent. EboHomes will review it.')
    await load()
  }

  if (loading) return (
    <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-muted-foreground" role="status" aria-label="Loading">
      <Loader2 size={18} className="animate-spin text-primary" aria-hidden /> Loading...
    </div>
  )

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8 pb-24">
      <Link href="/dashboard" className="focus-ring inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary">
        <ArrowLeft size={16} aria-hidden /> Dashboard
      </Link>

      <TrustHeader
        eyebrow="Professional"
        title="Professional profile"
        description="For agents and property managers who list properties they do not own."
      />

      <TrustPoints
        items={[
          { icon: BadgeCheck, text: 'Approval confirms you as a professional.' },
          { icon: ShieldCheck, text: 'It never approves a property. Each one is reviewed.' },
          { icon: Lock, text: 'Licence details are never shown publicly.' },
        ]}
      />

      {idVerified === false && (
        <Notice tone="warning" title="Identity verification comes first">
          <p>Your professional profile can only be approved after your identity is verified.</p>
          <Link href="/dashboard/verify" className="focus-ring mt-3 inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
            Get verified
          </Link>
        </Notice>
      )}

      {info && (
        <Notice tone={info.tone} role="status" title={`${info.title}${pro?.reviewed_at ? ` · ${when(pro.reviewed_at)}` : ''}`}>
          <p>{info.text}</p>
          {pro?.decision_note && (
            <p className="mt-3 border-t border-border pt-3">
              <span className="font-semibold">Reason:</span> {pro.decision_note}
            </p>
          )}
          {pro?.licence_checked && (
            <p className="mt-3 border-t border-border pt-3 flex items-center gap-1.5">
              <ShieldCheck size={14} aria-hidden /> EboHomes has checked your licence details.
            </p>
          )}
        </Notice>
      )}

      {err && <Notice tone="danger" role="alert">{err}</Notice>}
      {msg && <Notice tone="success" role="status">{msg}</Notice>}

      <SectionCard
        step={1}
        title="Your professional details"
        subtitle="Tell us how you work. The licence details are optional."
      >
        <div>
          <label className={lbl} htmlFor="kind">
            I work as <span className="text-destructive">*</span>
          </label>
          <select id="kind" className={field} value={kind} disabled={locked || busy} onChange={(e) => setKind(e.target.value)}>
            <option value="">Choose...</option>
            <option value="agent">Real estate agent</option>
            <option value="manager">Property manager</option>
          </select>
        </div>

        <div>
          <label className={lbl} htmlFor="body">Licensing or registration body <span className="font-normal text-muted-foreground">(optional)</span></label>
          <input id="body" className={field} maxLength={120} value={body} disabled={locked || busy} onChange={(e) => setBody(e.target.value)} />
        </div>

        <div>
          <label className={lbl} htmlFor="num">Licence or registration number <span className="font-normal text-muted-foreground">(optional)</span></label>
          <input id="num" className={field} maxLength={60} value={num} disabled={locked || busy} onChange={(e) => setNum(e.target.value)} />
        </div>

        {locked ? (
          <p className="flex items-center gap-2 rounded-lg bg-secondary p-4 text-sm text-muted-foreground">
            <UserCheck size={16} aria-hidden /> These details are locked while your profile is {status}. Contact EboHomes to change them.
          </p>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={busy || !kind}
            className="focus-ring flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-base font-bold text-primary-foreground shadow-rest transition hover:bg-primary/90 active:scale-[0.99] disabled:opacity-50"
          >
            {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
            {!pro?.found ? 'Send application' : status === 'rejected' ? 'Send again for review' : 'Update my details'}
          </button>
        )}
      </SectionCard>
    </div>
  )
}
