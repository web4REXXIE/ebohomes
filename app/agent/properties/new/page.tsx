'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Send, Upload } from 'lucide-react'
import { useAgentAccount } from '@/components/agent-account'
import { AgentPageHeader, NotConnected, RequirementRow } from '@/components/agent-ui'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/trust-kit'
import { NOT_CONNECTED, agentIdentityInfo, agentReadiness, professionalInfo, professionalState } from '@/lib/agent-portal'

// Agent "Add a property": the same five steps and the same fields as the landlord form (/list-property).
// It is still a locked preview. The listings table has no agent column and only landlords may insert,
// so nothing here is saved or sent. A disabled fieldset locks every control inside it.
// Keep these lists the same as app/list-property/page.tsx so both forms ask for the same things.

const PROPERTY_TYPES = [
  'Flat / Apartment',
  'Bungalow',
  'Duplex',
  'Self Contain',
  'Penthouse',
  'Hostel',
  'Office',
  'Shop / Mall',
  'Warehouse',
  'Land / Plot',
  'Event Center',
]

const AMENITIES = [
  'Generator',
  'Water Supply',
  'Tiled Floor',
  'POP Ceiling',
  'Parking Space',
  'Security (24/7)',
  'Wardrobe',
  'Air Conditioning',
]

const STEPS = ['Property Details', 'Photos', 'Location', 'Pricing', 'Review']

const INPUT =
  'min-h-11 w-full rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70'

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-foreground">{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Choice({ legend, options }: { legend: string; options: { label: string; active?: boolean }[] }) {
  return (
    <fieldset>
      <legend className="mb-2 block text-sm font-semibold text-foreground">{legend}</legend>
      <div className="flex gap-2">
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={!!o.active}
            className={`min-h-11 flex-1 rounded-lg border-2 py-2.5 text-sm font-semibold ${
              o.active ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Select({ id, count }: { id: string; count: number }) {
  return (
    <select id={id} className={INPUT} defaultValue="">
      <option value="">Select</option>
      {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  )
}

// Back / Next bar, same look as the landlord form. Back and Next only move between the preview steps.
function StepActions({ onBack, onNext, nextLabel }: { onBack?: () => void; onNext?: () => void; nextLabel?: string }) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 -mb-4 mt-6 border-t border-border bg-card px-4 py-3 sm:-mx-6 sm:-mb-6 sm:px-6 md:bottom-0">
      <div className="flex gap-3">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack} className="flex-1 py-3 font-semibold">
            Back
          </Button>
        )}
        {onNext && nextLabel && (
          <Button type="button" onClick={onNext} className="flex-1 bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90">
            {nextLabel}
          </Button>
        )}
      </div>
    </div>
  )
}

export default function AgentNewPropertyPage() {
  const { profile, pro } = useAgentAccount()
  const identity = agentIdentityInfo(profile)
  const proState = professionalState(pro)
  const ready = agentReadiness(identity.state, proState)

  const [step, setStep] = useState(1)
  const topRef = useRef<HTMLDivElement>(null)
  const go = (n: number) => {
    setStep(n)
    topRef.current?.scrollIntoView({ block: 'start' })
  }

  const card = 'space-y-4 rounded-card border border-border bg-card p-4 shadow-rest sm:p-6'
  const h2 = 'text-xl font-bold text-foreground'

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24">
      <Link href="/agent/properties" className="focus-ring inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary">
        <ArrowLeft size={16} aria-hidden /> My properties
      </Link>

      <AgentPageHeader
        title="Add a property"
        description="Provide accurate details of a property you represent. EboHomes reviews the property and its authority documents before anything is published."
      />

      <section aria-label="Requirements" className="rounded-card border border-border bg-card p-5 shadow-rest">
        <h2 className="text-base font-bold text-foreground">What you need first</h2>
        <ul className="mt-2 divide-y divide-border">
          <RequirementRow done={ready.identityOk} label="Identity verified" detail={identity.label} href={ready.identityOk ? undefined : '/agent/profile'} hrefLabel="See what is needed" />
          <RequirementRow done={ready.professionalOk} label="Professional account approved" detail={professionalInfo(proState).label} href={ready.professionalOk ? undefined : '/agent/profile'} hrefLabel="Open professional account" />
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">
          After you submit, each property also needs its own proof that you may represent it. Being an approved agent does not approve any property.
        </p>
      </section>

      <NotConnected title={NOT_CONNECTED.newProperty.title} needs={NOT_CONNECTED.newProperty.needs} />

      <Notice tone="info" title="Preview only">
        <p>This is the same form landlords use. The fields are locked and nothing can be sent yet.</p>
      </Notice>

      <div ref={topRef} className="scroll-mt-24">
        <nav aria-label="Listing steps" className="mb-6">
          <p className="mb-3 text-sm font-semibold text-foreground sm:hidden">
            Step {step} of {STEPS.length}: {STEPS[step - 1]}
          </p>
          <ol className="flex items-start">
            {STEPS.map((label, i) => {
              const n = i + 1
              const isDone = step > n
              const isCurrent = step === n
              const circle = `flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                isDone || isCurrent ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
              }`
              return (
                <li key={label} className="flex flex-1 items-start last:flex-none" aria-current={isCurrent ? 'step' : undefined}>
                  <div className="flex flex-col items-center">
                    {isDone ? (
                      <button type="button" onClick={() => go(n)} aria-label={`Go back to step ${n}: ${label}`} className={`${circle} focus-ring`}>
                        <Check size={16} aria-hidden />
                      </button>
                    ) : (
                      <span className={circle}>
                        {n}
                        <span className="sr-only"> {label}{isCurrent ? ' (current step)' : ''}</span>
                      </span>
                    )}
                    <span className={`mt-1 hidden max-w-[5.5rem] text-center text-xs sm:block ${isCurrent ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                      {label}
                    </span>
                  </div>
                  {n < STEPS.length && <div className={`mx-1 mt-[1.05rem] h-0.5 flex-1 ${isDone ? 'bg-primary' : 'bg-border'}`} aria-hidden />}
                </li>
              )
            })}
          </ol>
        </nav>

        <form onSubmit={(e) => e.preventDefault()} aria-label="Property details preview">
          {step === 1 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Property Details</h2>
              <fieldset disabled className="space-y-4">
                <legend className="sr-only">Property details (preview, locked)</legend>
                <Choice legend="Listing Type *" options={[{ label: 'For rent', active: true }, { label: 'For sale' }]} />
                <Field id="ap-title" label="Property Name / Title" hint="Optional. If you leave it empty, we write one from the bedrooms, type and area.">
                  <input id="ap-title" type="text" placeholder="e.g. Modern 3 Bedroom Flat in Abakaliki" className={INPUT} />
                </Field>
                <Field id="ap-type" label="Property Type *">
                  <select id="ap-type" className={INPUT} defaultValue="">
                    <option value="">Select type</option>
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
                  <Field id="ap-beds" label="Bedrooms *"><Select id="ap-beds" count={7} /></Field>
                  <Field id="ap-baths" label="Bathrooms"><Select id="ap-baths" count={5} /></Field>
                  <Field id="ap-toilets" label="Toilets"><Select id="ap-toilets" count={5} /></Field>
                </div>
                <Choice legend="Furnished?" options={[{ label: 'Yes' }, { label: 'No', active: true }]} />
                <Field id="ap-desc" label="Description" hint="Size, condition, nearby landmarks and anything special.">
                  <textarea id="ap-desc" rows={4} placeholder="Describe the property: size, condition, nearby landmarks, special features..." className={`${INPUT} resize-none`} />
                </Field>
                <fieldset>
                  <legend className="mb-3 block text-sm font-semibold text-foreground">Facilities &amp; Features</legend>
                  <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
                    {AMENITIES.map((a) => (
                      <label key={a} className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3">
                        <input type="checkbox" className="h-5 w-5 shrink-0 rounded border-border accent-primary" />
                        <span className="text-sm font-medium text-foreground">{a}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </fieldset>
              <StepActions onNext={() => go(2)} nextLabel="Next: Photos →" />
            </section>
          )}

          {step === 2 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Property Photos (up to 10)</h2>
              <p className="text-sm text-muted-foreground">The first photo is the cover photo. Use clear, bright photos of the real property you represent.</p>
              <fieldset disabled className="space-y-4">
                <legend className="sr-only">Photos and video (preview, locked)</legend>
                <label htmlFor="ap-photos" className="block min-h-14 rounded-lg border-2 border-dashed border-border p-6 text-center opacity-70">
                  <Upload size={32} className="mx-auto mb-2 text-muted-foreground" aria-hidden />
                  <p className="font-semibold text-foreground">Tap to upload photos</p>
                  <p className="text-sm text-muted-foreground">You can pick several at once</p>
                  <input id="ap-photos" type="file" multiple accept="image/*" className="sr-only" />
                </label>
                <p className="text-sm text-muted-foreground">0/10 photos uploaded</p>
                <div>
                  <h3 className="mb-1 text-base font-bold text-foreground">Walkthrough Video (optional)</h3>
                  <p className="mb-3 text-sm text-muted-foreground">Show the real property in one go, 20 to 90 seconds. No heavy editing, please. Max 50MB.</p>
                  <label htmlFor="ap-video" className="block min-h-14 rounded-lg border-2 border-dashed border-border p-6 text-center opacity-70">
                    <Upload size={28} className="mx-auto mb-2 text-muted-foreground" aria-hidden />
                    <p className="font-semibold text-foreground">Add Property Walkthrough Video</p>
                    <input id="ap-video" type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" />
                  </label>
                </div>
              </fieldset>
              <StepActions onBack={() => go(1)} onNext={() => go(3)} nextLabel="Next: Location →" />
            </section>
          )}

          {step === 3 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Location</h2>
              <fieldset disabled className="space-y-4">
                <legend className="sr-only">Location (preview, locked)</legend>
                <Field id="ap-location" label="Neighborhood/Area *">
                  <input id="ap-location" type="text" placeholder="e.g., Abakaliki GRA" className={INPUT} />
                </Field>
                <div>
                  <button type="button" className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-4 font-medium text-primary opacity-70">
                    Drop a pin on map
                  </button>
                  <p className="mt-1.5 text-xs text-muted-foreground">Optional. Drop a pin to mark the exact spot.</p>
                </div>
              </fieldset>
              <StepActions onBack={() => go(2)} onNext={() => go(4)} nextLabel="Next: Pricing →" />
            </section>
          )}

          {step === 4 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Pricing &amp; Contact</h2>
              <fieldset disabled className="space-y-4">
                <legend className="sr-only">Pricing and contact (preview, locked)</legend>
                <Field id="ap-rent" label="Monthly Rent (₦) *" hint="Use the rent agreed with the owner.">
                  <input id="ap-rent" type="number" inputMode="numeric" placeholder="e.g., 150000" className={INPUT} />
                </Field>
                <Field id="ap-annual" label="Annual Rent (₦)" hint="Worked out for you: monthly rent × 12.">
                  <input id="ap-annual" type="number" readOnly placeholder="Auto-calculated as monthly × 12" className={INPUT} />
                </Field>
                <Field id="ap-phone" label="Contact Phone Number (Nigerian) *">
                  <input id="ap-phone" type="tel" placeholder="+234 801 234 5678" className={INPUT} />
                </Field>
                <Field id="ap-service" label="Service Charge (₦, optional)">
                  <input id="ap-service" type="number" inputMode="numeric" placeholder="e.g., 20000" className={INPUT} />
                </Field>
                <Field id="ap-caution" label="Caution / Deposit (₦, optional)">
                  <input id="ap-caution" type="number" inputMode="numeric" placeholder="e.g., 50000" className={INPUT} />
                </Field>
                <Field id="ap-duration" label="Tenancy length (months, optional)">
                  <input id="ap-duration" type="number" inputMode="numeric" placeholder="e.g., 12" className={INPUT} />
                </Field>
                <Field id="ap-notice" label="Notice period (days, optional)">
                  <input id="ap-notice" type="number" inputMode="numeric" placeholder="e.g., 30" className={INPUT} />
                </Field>
                <Field id="ap-schedule" label="How rent is paid (optional)">
                  <input id="ap-schedule" type="text" placeholder="e.g., Full year upfront" className={INPUT} />
                </Field>
                <Field id="ap-rules" label="House rules (optional)">
                  <textarea id="ap-rules" rows={3} placeholder="e.g., No smoking. Quiet after 10pm." className={INPUT} />
                </Field>
                <Field id="ap-available" label="Availability Date">
                  <input id="ap-available" type="date" className={INPUT} />
                </Field>
              </fieldset>
              <StepActions onBack={() => go(3)} onNext={() => go(5)} nextLabel="Next: Review →" />
            </section>
          )}

          {step === 5 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Review &amp; Submit</h2>
              <p className="text-sm text-muted-foreground">
                When this is connected, you will check everything here and use Edit to fix a section. Nothing is sent from this preview.
              </p>
              <div className="rounded-lg border border-border bg-secondary p-4">
                <p className="text-center text-sm text-foreground">
                  Listing a property is <span className="font-semibold">free</span>. Next, you will show that you may represent this property. EboHomes reviews it before it goes live.
                </p>
              </div>
              <button
                type="submit"
                disabled
                className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground opacity-50"
              >
                <Send size={16} aria-hidden /> Submit for review (not connected yet)
              </button>
              <StepActions onBack={() => go(4)} />
            </section>
          )}
        </form>
      </div>
    </div>
  )
}
