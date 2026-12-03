'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Landmark, CheckCircle2, Lock, UserCheck, Clock, ShieldCheck, Wallet, History } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { NG_BANKS } from '@/lib/payment-submission'
import { COOLING_OFF_HOURS, itemLabel, validatePayoutAccount, type PayoutItem } from '@/lib/payout-account'
import { TrustHeader, SectionCard, Notice, TrustPoints, StepList } from '@/components/trust-kit'

type State = { found: boolean; current_id: string | null; items: PayoutItem[] }

const field =
  'focus-ring w-full min-h-12 rounded-lg border-2 border-border bg-card px-4 py-3 text-base text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary'
const lbl = 'mb-2 block text-sm font-semibold text-foreground'
const when = (s?: string | null) => (s ? new Date(s).toLocaleString('en-NG') : '')

async function api(init?: RequestInit) {
  const t = (await supabase.auth.getSession()).data.session?.access_token ?? ''
  const res = await fetch('/api/payout-account', {
    ...init,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
  })
  const j = await res.json().catch(() => null)
  return { ok: res.ok, j }
}

export default function PayoutAccountPage() {
  const router = useRouter()
  const [st, setSt] = useState<State | null>(null)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [bank, setBank] = useState('')
  const [num, setNum] = useState('')
  const [name, setName] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoadErr(null)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }
    const r = await api()
    if (!r.ok) { setLoadErr(r.j?.error ?? 'Could not load this page.'); return }
    setSt(r.j)
  }, [router])
  useEffect(() => { load() }, [load])

  const err = (k: string, id: string) =>
    errors[k] ? (
      <p id={id} role="alert" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger">
        {errors[k]}
      </p>
    ) : null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setMsg(null)
    const v = validatePayoutAccount({ bank_name: bank, account_number: num, account_name: name })
    if (!v.ok) { setErrors(v.errors); return }
    setErrors({}); setBusy(true)
    const r = await api({ method: 'POST', body: JSON.stringify({ action: 'request', ...v.value }) })
    setBusy(false)
    if (!r.ok) {
      if (r.j?.fields) setErrors(r.j.fields)
      setMsg({ ok: false, text: r.j?.error ?? 'Could not send your request.' })
      return
    }
    setBank(''); setNum(''); setName('')
    setMsg({ ok: true, text: 'Sent to EboHomes for review. Nothing changes until it is approved.' })
    await load()
  }

  const cancel = async (id: string) => {
    if (busy) return
    setBusy(true); setMsg(null)
    const r = await api({ method: 'POST', body: JSON.stringify({ action: 'cancel', id }) })
    setBusy(false); setConfirmCancel(false)
    setMsg(r.ok ? { ok: true, text: 'Request cancelled.' } : { ok: false, text: r.j?.error ?? 'Could not cancel.' })
    await load()
  }

  if (loadErr) return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
      <Notice tone="danger" role="alert">{loadErr}</Notice>
      <button
        onClick={load}
        className="focus-ring min-h-12 w-full rounded-lg bg-primary text-base font-bold text-primary-foreground shadow-rest"
      >
        Try again
      </button>
    </div>
  )

  if (!st) return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading">
      <Loader2 className="animate-spin text-primary" size={28} aria-hidden />
    </div>
  )

  const now = Date.now()
  const current = st.items.find((i) => i.id === st.current_id) ?? null
  const pending = st.items.find((i) => i.status === 'pending_review') ?? null
  const scheduled =
    st.items.find((i) => i.status === 'approved' && i.id !== st.current_id && i.effective_at && new Date(i.effective_at).getTime() > now) ?? null
  const canRequest = !pending && !scheduled

  const msgBox = msg && (
    <Notice tone={msg.ok ? 'success' : 'danger'} role={msg.ok ? 'status' : 'alert'}>
      {msg.text}
    </Notice>
  )

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8 pb-16">
      <TrustHeader
        eyebrow="Payouts"
        title="Your payout account"
        description="This is the bank account EboHomes uses when it pays you rent. Only you can request a change, and every change is checked first."
      >
        <Link href="/dashboard/payouts" className="focus-ring inline-flex items-center gap-1.5 text-sm font-semibold text-primary-foreground underline underline-offset-4">
          See your payouts
        </Link>
      </TrustHeader>

      <TrustPoints
        items={[
          { icon: UserCheck, text: 'The account must be in your own name.' },
          { icon: ShieldCheck, text: 'EboHomes checks the name against your verified identity.' },
          { icon: Lock, text: 'Nothing changes until EboHomes approves it.' },
        ]}
      />

      {/* Current account */}
      <SectionCard step={undefined} title="Current account" ariaLabel="Current payout account">
        {current ? (
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-success text-white">
              <Landmark size={22} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-base font-bold text-foreground">
                {current.bank_name} · {current.masked}
              </p>
              <p className="text-sm text-muted-foreground">{current.account_name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-success">
                <CheckCircle2 size={14} aria-hidden /> Active since {when(current.effective_at)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wallet size={22} aria-hidden />
            </span>
            <p className="pt-1 text-sm leading-relaxed text-muted-foreground">
              You have no approved payout account yet. Add one below. Your rent is paid to it once it is approved.
            </p>
          </div>
        )}
      </SectionCard>

      {pending && (
        <Notice tone="warning" role="status" title="Waiting for EboHomes review">
          <p>{pending.bank_name} · {pending.masked} · {pending.account_name}</p>
          <p className="mt-1 text-xs">
            {current
              ? 'Your current account stays in use until this is approved and the waiting period ends.'
              : 'You will be notified when it is approved.'}
          </p>
          {!confirmCancel ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmCancel(true)}
              className="focus-ring mt-3 min-h-11 rounded-lg border-2 border-warning/50 bg-card px-4 text-sm font-semibold disabled:opacity-50"
            >
              Cancel this request
            </button>
          ) : (
            <div role="group" aria-label="Confirm cancelling this request" className="mt-3 space-y-3 rounded-lg border border-warning/40 bg-card p-4">
              <p className="text-sm font-semibold text-foreground">Cancel this account request?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => cancel(pending.id)}
                  className="focus-ring flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary font-bold text-primary-foreground disabled:opacity-50"
                >
                  {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}Yes, cancel it
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmCancel(false)}
                  className="focus-ring min-h-11 flex-1 rounded-lg border-2 border-border bg-card font-semibold text-foreground disabled:opacity-50"
                >
                  Keep it
                </button>
              </div>
            </div>
          )}
        </Notice>
      )}

      {scheduled && (
        <Notice tone="info" role="status" title="New account approved, not active yet">
          <p>{scheduled.bank_name} · {scheduled.masked} · {scheduled.account_name}</p>
          <p className="mt-1 text-xs">
            It takes effect on {when(scheduled.effective_at)}. Until then your current account is used. If you did not request this, contact EboHomes immediately.
          </p>
        </Notice>
      )}

      {canRequest && (
        <form onSubmit={submit} noValidate className="space-y-5">
          <SectionCard
            step={1}
            title={current ? 'Request a change' : 'Add your account'}
            subtitle="Check the details against your bank app before you send them."
          >
            <Notice tone="warning">
              <p className="font-bold">{current ? 'Changing your account is protected.' : 'New accounts are reviewed.'}</p>
              <p className="mt-1">
                EboHomes checks that the account name matches your verified identity.
                {current
                  ? ` A change takes effect at least ${COOLING_OFF_HOURS} hours after you ask, and EboHomes will contact you to confirm it. Your current account is used until then.`
                  : ''}{' '}
                The account must be in your own name.
              </p>
            </Notice>

            <div>
              <label className={lbl} htmlFor="pa-bank">Bank</label>
              <input
                id="pa-bank"
                className={field}
                list="pa-banks"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                placeholder="Start typing, e.g. GTBank"
                aria-invalid={!!errors.bank_name}
                aria-describedby={errors.bank_name ? 'pa-bank-err' : undefined}
              />
              <datalist id="pa-banks">{NG_BANKS.map((b) => <option key={b} value={b} />)}</datalist>
              {err('bank_name', 'pa-bank-err')}
            </div>

            <div>
              <label className={lbl} htmlFor="pa-num">Account number</label>
              <input
                id="pa-num"
                className={field}
                inputMode="numeric"
                autoComplete="off"
                maxLength={13}
                value={num}
                onChange={(e) => setNum(e.target.value)}
                placeholder="10 digits"
                aria-invalid={!!errors.account_number}
                aria-describedby={errors.account_number ? 'pa-num-err' : 'pa-num-help'}
              />
              {!errors.account_number && (
                <p id="pa-num-help" className="mt-2 text-xs text-muted-foreground">Exactly 10 digits, no spaces.</p>
              )}
              {err('account_number', 'pa-num-err')}
            </div>

            <div>
              <label className={lbl} htmlFor="pa-name">Account name, exactly as your bank shows it</label>
              <input
                id="pa-name"
                className={field}
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.account_name}
                aria-describedby={errors.account_name ? 'pa-name-err' : undefined}
              />
              {err('account_name', 'pa-name-err')}
            </div>

            {msgBox}

            <button
              type="submit"
              disabled={busy}
              className="focus-ring flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-base font-bold text-primary-foreground shadow-rest transition hover:bg-primary/90 active:scale-[0.99] disabled:opacity-60"
            >
              {busy ? (
                <><Loader2 size={18} className="animate-spin" aria-hidden /> Sending...</>
              ) : current ? 'Request account change' : 'Send account for review'}
            </button>
          </SectionCard>
        </form>
      )}
      {!canRequest && msgBox}

      <SectionCard title="What happens next" subtitle="The steps from here.">
        <StepList
          steps={[
            { title: 'You send your details', detail: 'We record the request. Nothing changes yet.' },
            { title: 'EboHomes checks it', detail: 'We check the account name against your verified identity, and may contact you.' },
            { title: 'It becomes active', detail: current
                ? `Once approved, it takes effect at least ${COOLING_OFF_HOURS} hours after your request.`
                : 'Once approved, your rent is paid to this account.' },
          ]}
        />
      </SectionCard>

      <SectionCard title="History" ariaLabel="History">
        {st.items.length === 0 ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <History size={18} className="shrink-0 text-muted-foreground" aria-hidden />
            No requests yet.
          </div>
        ) : (
          <ul className="space-y-3">
            {st.items.map((i) => (
              <li key={i.id} className="space-y-1.5 rounded-card border border-border bg-card p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{i.bank_name} · {i.masked}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                    {i.id === st.current_id && <CheckCircle2 size={12} className="text-success" aria-hidden />}
                    {itemLabel(i, st.current_id, now)}
                  </span>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock size={12} aria-hidden /> Requested {when(i.requested_at)}
                </p>
                {i.review_note && (
                  <p className="text-xs font-medium text-danger">Note from EboHomes: {i.review_note}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  )
}
