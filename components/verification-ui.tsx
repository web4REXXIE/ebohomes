'use client'

import { Check, FileText, CreditCard, Vote, Plane, IdCard, Lightbulb, Mail, ShieldCheck, Clock, Lock, Sun, Eye, Scan } from 'lucide-react'
import { cn } from '@/lib/utils'

// Verification screen building blocks. Presentation only: no data access, no new requirements.
//
// Honesty rule: EboHomes records "submitted" and a final decision. It does not record that a
// reviewer has opened a file, so nothing here says "under review" or "being checked".

export type TrackerStage = 'submit' | 'waiting' | 'decision'
export type TrackerOutcome = 'none' | 'verified' | 'rejected'

const STEPS: { key: TrackerStage; title: string; hint: string }[] = [
  { key: 'submit', title: 'Submit', hint: 'Details and ID' },
  { key: 'waiting', title: 'EboHomes review', hint: 'Waiting for a decision' },
  { key: 'decision', title: 'Decision', hint: 'You are notified' },
]

// current = the step the landlord is on now.
// outcome = only used when current is 'decision', to colour the last step honestly.
export function VerificationTracker({
  current,
  outcome = 'none',
}: {
  current: TrackerStage
  outcome?: TrackerOutcome
}) {
  const currentIndex = STEPS.findIndex((s) => s.key === current)

  return (
    <ol className="flex items-start" aria-label="Verification progress">
      {STEPS.map((step, i) => {
        const isDone = i < currentIndex || (i === currentIndex && step.key === 'decision' && outcome === 'verified')
        const isRejected = i === currentIndex && step.key === 'decision' && outcome === 'rejected'
        const isCurrent = i === currentIndex && !isDone && !isRejected
        const state = isRejected ? 'Not approved' : isDone ? 'Done' : isCurrent ? 'Current step' : 'Not reached yet'

        return (
          <li key={step.key} className="relative flex flex-1 flex-col items-center text-center" aria-current={isCurrent ? 'step' : undefined}>
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  'absolute left-[-50%] top-[18px] h-0.5 w-full',
                  i <= currentIndex ? 'bg-primary' : 'bg-border',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold shadow-sm',
                isDone && 'border-success bg-success text-white',
                isRejected && 'border-danger bg-danger-soft text-danger',
                isCurrent && 'border-primary bg-primary text-primary-foreground ring-4 ring-primary/15',
                !isDone && !isRejected && !isCurrent && 'border-border bg-card text-muted-foreground',
              )}
            >
              {isDone ? <Check size={16} aria-hidden /> : isRejected ? '!' : i + 1}
            </span>
            <span className="mt-2 text-xs font-bold text-foreground">{step.title}</span>
            <span className="px-1 text-[11px] leading-tight text-muted-foreground">{step.hint}</span>
            <span className="sr-only">{state}</span>
          </li>
        )
      })}
    </ol>
  )
}

// Reassurance strip shown at the top of the verification form. Every claim here matches how the
// system actually works: identity checks, a person reviewing, and property checks done separately.
export function TrustBand() {
  const points = [
    { icon: Lock, text: 'Your ID and selfie are used only to verify your identity.' },
    { icon: Eye, text: 'A person at EboHomes reviews every submission before a decision.' },
    { icon: ShieldCheck, text: 'Each property you list is checked separately.' },
  ]
  return (
    <section aria-label="How your information is used" className="rounded-card border border-border bg-card p-4 shadow-rest">
      <ul className="grid gap-3 sm:grid-cols-3">
        {points.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Icon size={16} aria-hidden />
            </span>
            <span className="text-sm leading-snug text-foreground">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Big tappable cards instead of a dropdown. The values match the existing id_document_type values,
// so nothing changes in the database or in validation.
export const ID_OPTIONS: { value: string; label: string; note: string; icon: typeof IdCard }[] = [
  { value: 'nin', label: 'NIN slip / card', note: 'National Identification Number', icon: IdCard },
  { value: 'drivers_licence', label: "Driver's licence", note: 'Must not be expired', icon: CreditCard },
  { value: 'voters_card', label: "Voter's card", note: "Permanent voter's card (PVC)", icon: Vote },
  { value: 'intl_passport', label: 'International passport', note: 'Photo page', icon: Plane },
]

export function IdTypePicker({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1 block text-base font-bold text-foreground">Government ID type *</legend>
      <p className="mb-4 text-sm text-muted-foreground">Choose the ID you will photograph.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {ID_OPTIONS.map((opt) => {
          const selected = value === opt.value
          const Icon = opt.icon
          return (
            <label
              key={opt.value}
              className={cn(
                'relative flex min-h-[72px] cursor-pointer items-center gap-4 rounded-card border-2 p-4 transition-all focus-within:ring-4 focus-within:ring-primary/20',
                selected
                  ? 'border-primary bg-primary/[0.04] shadow-rest'
                  : 'border-border bg-card hover:border-primary/40 hover:shadow-rest',
              )}
            >
              <span
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors',
                  selected ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary',
                )}
              >
                <Icon size={22} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold leading-tight text-foreground">{opt.label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{opt.note}</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                  selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card',
                )}
              >
                {selected && <Check size={14} />}
              </span>
              <input
                type="radio"
                name="id-type"
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

// Plain-language photo tips. Text only: no fake sample images.
export function UploadTips() {
  const tips = [
    { icon: Sun, text: 'Use daylight or a bright room' },
    { icon: CreditCard, text: 'The ID must not be expired' },
    { icon: Scan, text: 'All four corners must be in the photo' },
    { icon: Eye, text: 'No glare, no blur, no fingers over the text' },
    { icon: FileText, text: 'Name, photo and ID number must be readable' },
  ]
  return (
    <section className="overflow-hidden rounded-card border border-primary/15 bg-primary/[0.03]" aria-label="Tips for a good photo">
      <div className="flex items-center gap-2 border-b border-primary/10 bg-primary px-4 py-3 text-primary-foreground">
        <Lightbulb size={16} aria-hidden />
        <p className="text-sm font-bold">Tips for a photo we can accept</p>
      </div>
      <ul className="grid gap-3 p-4 sm:grid-cols-2">
        {tips.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-success shadow-rest">
              <Icon size={15} aria-hidden />
            </span>
            <span className="pt-1.5 text-sm leading-snug text-foreground">{text}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2 border-t border-primary/10 px-4 py-3 text-xs text-muted-foreground">
        <Lock size={13} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <span>Your ID and selfie are used only to verify your identity.</span>
      </p>
    </section>
  )
}

// Shown after submitting. Only says what the system really does.
export function WhatHappensNext() {
  return (
    <section className="rounded-card border border-border bg-card p-5 shadow-rest" aria-label="What happens next">
      <h2 className="mb-4 text-base font-bold text-foreground">What happens next?</h2>
      <ol className="space-y-4">
        <li className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Mail size={16} aria-hidden />
          </span>
          <span className="pt-1.5 text-sm leading-snug text-muted-foreground">
            EboHomes aims to reply within 48 hours and will notify you when a decision is recorded.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <FileText size={16} aria-hidden />
          </span>
          <span className="pt-1.5 text-sm leading-snug text-muted-foreground">
            If something is wrong, you will see the reason here and can submit again.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Clock size={16} aria-hidden />
          </span>
          <span className="pt-1.5 text-sm leading-snug text-muted-foreground">
            You can add your payout account while you wait. The account must be in your own name.
          </span>
        </li>
      </ol>
    </section>
  )
}
