import type { ReactNode } from 'react'
import Link from 'next/link'
import { AlertTriangle, CheckCircle2, Circle, Loader2, PlugZap, type LucideIcon } from 'lucide-react'
import { TONE_CLASS } from '@/lib/viewing-status'
import { listingStatusInfo } from '@/lib/listing-status'
import type { AgentTone } from '@/lib/agent-portal'

// Small shared pieces for the Agent Portal pages. Presentation only: no data access in this file.

export function ToneBadge({ tone, children }: { tone: AgentTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${TONE_CLASS[tone]}`}>
      {children}
    </span>
  )
}

// The listing status wording and colours the landlord pages already use. Ready for the day agent properties are connected.
export function PropertyStatusBadge({ status }: { status: string | null | undefined }) {
  const info = listingStatusInfo(status)
  return <ToneBadge tone={info.tone}>{info.label}</ToneBadge>
}

export function AgentPageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
  )
}

// Honest "this is not wired up" panel. Used wherever the database cannot support the screen yet.
export function NotConnected({ title, needs }: { title: string; needs: string[] }) {
  return (
    <section role="status" className="rounded-card border border-amber-300 bg-amber-50 p-4 text-amber-900">
      <div className="flex items-start gap-3">
        <PlugZap size={18} className="mt-0.5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-bold">{title}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            {needs.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

// value === null means "no real data behind this card yet". It shows a dash and says so. Never a made-up number.
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  href,
}: {
  label: string
  value: ReactNode | null
  icon: LucideIcon
  hint?: string
  href?: string
}) {
  const body = (
    <div className="h-full rounded-card border border-border bg-card p-4 shadow-rest transition-colors hover:border-primary/40">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon size={16} aria-hidden />
        </span>
        <span className="text-xs font-semibold">{label}</span>
      </div>
      <div className="mt-3 min-h-8 text-xl font-bold text-foreground">
        {value === null ? (
          <span className="flex items-center gap-2">
            <span aria-hidden>—</span>
            <ToneBadge tone="grey">Not connected</ToneBadge>
          </span>
        ) : (
          value
        )}
      </div>
      {hint && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
  return href ? (
    <Link href={href} className="focus-ring block rounded-card">
      {body}
    </Link>
  ) : (
    body
  )
}

export function RequirementRow({
  done,
  label,
  detail,
  href,
  hrefLabel,
}: {
  done: boolean
  label: string
  detail?: string
  href?: string
  hrefLabel?: string
}) {
  return (
    <li className="flex items-start gap-3 py-3">
      {done ? (
        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" aria-label="Done" />
      ) : (
        <Circle size={20} className="mt-0.5 shrink-0 text-muted-foreground" aria-label="Not done" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        {detail && <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>}
        {href && (
          <Link href={href} className="focus-ring mt-1 inline-flex min-h-11 items-center text-sm font-bold text-primary underline underline-offset-4">
            {hrefLabel ?? 'Open'}
          </Link>
        )}
      </div>
    </li>
  )
}

export function PageLoading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-muted-foreground" role="status" aria-label={label}>
      <Loader2 size={18} className="animate-spin text-primary" aria-hidden /> {label}...
    </div>
  )
}

export function PageError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-card border border-red-300 bg-red-50 p-5 text-center text-red-900">
      <AlertTriangle size={22} className="mx-auto" aria-hidden />
      <p className="mt-2 text-sm font-semibold">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground"
        >
          Try again
        </button>
      )}
    </div>
  )
}
