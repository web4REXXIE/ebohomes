import type { ReactNode } from 'react'
import { Check, Info, AlertTriangle, XCircle, CheckCircle2, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

// Shared building blocks for the landlord pages. Presentation only: no data access, no logic.

export function TrustHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <header className="overflow-hidden rounded-card bg-primary text-primary-foreground shadow-rest">
      <div className="p-6">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-widest text-primary-foreground/70">{eyebrow}</p>
        )}
        <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        {description && <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">{description}</p>}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </header>
  )
}

export function SectionCard({
  step,
  title,
  subtitle,
  children,
  ariaLabel,
}: {
  step?: number
  title: string
  subtitle?: string
  children: ReactNode
  ariaLabel?: string
}) {
  return (
    <section aria-label={ariaLabel ?? title} className="rounded-card border border-border bg-card p-5 shadow-rest sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        {step !== undefined && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {step}
          </span>
        )}
        <div>
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

const NOTICE_STYLES = {
  info: { box: 'border-info/30 bg-info-soft text-foreground', icon: 'text-info', Icon: Info },
  warning: { box: 'border-warning/30 bg-warning-soft text-foreground', icon: 'text-warning', Icon: AlertTriangle },
  success: { box: 'border-success/30 bg-success-soft text-foreground', icon: 'text-success', Icon: CheckCircle2 },
  danger: { box: 'border-danger/30 bg-danger-soft text-foreground', icon: 'text-danger', Icon: XCircle },
} as const

export function Notice({
  tone = 'info',
  title,
  children,
  role,
}: {
  tone?: keyof typeof NOTICE_STYLES
  title?: string
  children: ReactNode
  role?: 'status' | 'alert'
}) {
  const s = NOTICE_STYLES[tone]
  const Icon = s.Icon
  return (
    <div role={role} className={cn('flex items-start gap-3 rounded-card border p-4 text-sm leading-relaxed', s.box)}>
      <Icon size={18} className={cn('mt-0.5 shrink-0', s.icon)} aria-hidden />
      <div className="min-w-0">
        {title && <p className="mb-1 font-bold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  )
}

// A short list of plain promises, each with an icon. Use only statements that are true for EboHomes.
export function TrustPoints({ items }: { items: { icon: LucideIcon; text: string }[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
            <Icon size={16} aria-hidden />
          </span>
          <span className="pt-1.5 text-sm leading-snug text-foreground">{text}</span>
        </li>
      ))}
    </ul>
  )
}

// Numbered "before you start" list, e.g. the steps a landlord goes through.
export function StepList({ steps }: { steps: { title: string; detail: string }[] }) {
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => (
        <li key={s.title} className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {i + 1}
          </span>
          <div className="pt-0.5">
            <p className="text-sm font-bold text-foreground">{s.title}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{s.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
}) {
  return (
    <div className="rounded-card border border-dashed border-border bg-card p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon size={22} aria-hidden />
      </span>
      <p className="mt-4 text-sm font-bold text-foreground">{title}</p>
      <div className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{children}</div>
    </div>
  )
}

export function Check1({ done }: { done: boolean }) {
  return done ? <Check size={14} className="text-success" aria-hidden /> : null
}
