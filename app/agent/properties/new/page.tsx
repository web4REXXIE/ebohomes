'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { ArrowLeft, Check, Loader2, Send, Upload, X } from 'lucide-react'
import { useAgentAccount } from '@/components/agent-account'
import { AgentPageHeader, RequirementRow } from '@/components/agent-ui'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/trust-kit'
import { computeImageHash } from '@/lib/image-hash'
import { submitAgentListing, uploadAgentVideo } from '@/lib/agent-listing'
import { agentIdentityInfo, agentReadiness, professionalInfo, professionalState } from '@/lib/agent-portal'

// Agent "Add a property": the same five steps and fields as the landlord form (/list-property).
// The database writes live in lib/agent-listing.ts. The listing is saved as 'pending' and EboHomes reviews it.
// The landlord phone is optional and private. It never goes on the public listing.
// Keep the lists below the same as app/list-property/page.tsx so both forms ask for the same things.

const LocationPickerModal = dynamic(
  () => import('@/components/location-picker-modal').then((mod) => ({ default: mod.LocationPickerModal })),
  { ssr: false }
)

const PROPERTY_TYPES = ['Flat / Apartment', 'Bungalow', 'Duplex', 'Self Contain', 'Penthouse', 'Hostel', 'Office', 'Shop / Mall', 'Warehouse', 'Land / Plot', 'Event Center']

const AMENITIES = [
  { id: 'generator', label: 'Generator' },
  { id: 'water', label: 'Water Supply' },
  { id: 'tiled-floor', label: 'Tiled Floor' },
  { id: 'pop-ceiling', label: 'POP Ceiling' },
  { id: 'parking', label: 'Parking Space' },
  { id: 'security', label: 'Security (24/7)' },
  { id: 'wardrobe', label: 'Wardrobe' },
  { id: 'ac', label: 'Air Conditioning' },
]

const STEPS = ['Property Details', 'Photos', 'Location', 'Pricing', 'Review']

const INPUT =
  'min-h-11 w-full rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary'

const naira = (v: string) => (v ? `₦${Number(v).toLocaleString()}` : '—')

type Form = {
  listingType: string
  propertyType: string
  title: string
  bedrooms: string
  bathrooms: string
  toilets: string
  furnished: string
  description: string
  amenities: string[]
  monthlyRent: string
  serviceCharge: string
  cautionDeposit: string
  durationMonths: string
  noticeDays: string
  houseRules: string
  paymentSchedule: string
  location: string
  lat: number | null
  lng: number | null
  phoneNumber: string
  availabilityDate: string
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-foreground">{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Choice({ legend, value, options, onChange }: { legend: string; value: string; options: { label: string; value: string }[]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 block text-sm font-semibold text-foreground">{legend}</legend>
      <div className="flex gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-11 flex-1 rounded-lg border-2 py-2.5 text-sm font-semibold ${
              value === o.value ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Select({ id, count, value, onChange }: { id: string; count: number; value: string; onChange: (v: string) => void }) {
  return (
    <select id={id} className={INPUT} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select</option>
      {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  )
}

function ReviewRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm font-semibold text-foreground">{value}</dd>
    </div>
  )
}

function StepActions({ onBack, onNext, nextLabel, nextDisabled, hint }: { onBack?: () => void; onNext?: () => void; nextLabel?: string; nextDisabled?: boolean; hint?: string }) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 -mb-4 mt-6 border-t border-border bg-card px-4 py-3 sm:-mx-6 sm:-mb-6 sm:px-6 md:bottom-0">
      {nextDisabled && hint && <p className="mb-2 text-xs text-muted-foreground">Still needed: {hint}</p>}
      <div className="flex gap-3">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack} className="flex-1 py-3 font-semibold">Back</Button>
        )}
        {onNext && nextLabel && (
          <Button type="button" onClick={onNext} disabled={nextDisabled} className="flex-1 bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90">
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
  const headingRef = useRef<HTMLDivElement>(null)
  const firstRender = useRef(true)
  const [form, setForm] = useState<Form>({
    listingType: 'rent', propertyType: '', title: '', bedrooms: '', bathrooms: '', toilets: '', furnished: 'no',
    description: '', amenities: [], monthlyRent: '', serviceCharge: '', cautionDeposit: '', durationMonths: '',
    noticeDays: '', houseRules: '', paymentSchedule: '', location: '', lat: null, lng: null, phoneNumber: '', availabilityDate: '',
  })
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((p) => ({ ...p, [k]: v }))

  const [photos, setPhotos] = useState<string[]>([])
  const [photoHashes, setPhotoHashes] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [photoMessage, setPhotoMessage] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoHashes, setVideoHashes] = useState<string[]>([])
  const [videoUploading, setVideoUploading] = useState(false)
  const [videoError, setVideoError] = useState('')
  const [showMap, setShowMap] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [doneId, setDoneId] = useState<string | null>(null)

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    headingRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [step])

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const files = input.files
    if (!files) return
    setPhotoMessage('')
    setUploading(true)
    const room = 10 - photos.length
    const toUpload = Array.from(files).slice(0, room)
    const skipped = files.length - toUpload.length
    const urls: string[] = []
    const hashes: string[] = []
    let failed = 0
    for (const file of toUpload) {
      try {
        const data = new FormData()
        data.append('file', file)
        data.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!)
        const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body: data })
        const json = await res.json()
        if (json.secure_url) {
          hashes.push(await computeImageHash(file))
          urls.push(json.secure_url)
        } else failed += 1
      } catch {
        failed += 1
      }
    }
    setPhotos([...photos, ...urls])
    setPhotoHashes([...photoHashes, ...hashes])
    setUploading(false)
    input.value = ''
    const notes: string[] = []
    if (failed > 0) notes.push(`${failed} ${failed === 1 ? 'photo' : 'photos'} could not be uploaded. Check your network and try those again.`)
    if (skipped > 0) notes.push(`You can add up to 10 photos, so ${skipped} ${skipped === 1 ? 'was' : 'were'} left out.`)
    setPhotoMessage(notes.join(' '))
  }

  const removePhoto = (i: number) => {
    setPhotos(photos.filter((_, n) => n !== i))
    setPhotoHashes(photoHashes.filter((_, n) => n !== i))
  }

  const handleVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setVideoError('')
    setVideoUploading(true)
    const r = await uploadAgentVideo(file)
    setVideoUploading(false)
    if (!r.ok) { setVideoError(r.message); return }
    setVideoUrl(r.url)
    setVideoHashes(r.hashes)
  }

  const toggleAmenity = (id: string) =>
    set('amenities', form.amenities.includes(id) ? form.amenities.filter((a) => a !== id) : [...form.amenities, id])

  const missing1 = [!form.propertyType && 'property type', !form.bedrooms && 'bedrooms'].filter(Boolean) as string[]
  const missing2 = [photos.length === 0 && 'at least one photo'].filter(Boolean) as string[]
  const missing3 = [!form.location && 'neighbourhood or area'].filter(Boolean) as string[]
  // The landlord phone is optional and private, so it is not required here.
  const missing4 = [!form.monthlyRent && 'monthly rent'].filter(Boolean) as string[]
  const mediaBusy = uploading || videoUploading

  const handleSubmit = async () => {
    if (!ready.ready || submitting || mediaBusy) return
    setSubmitting(true)
    setSubmitError('')
    const r = await submitAgentListing({ ...form, photos, photoHashes, videoUrl, videoHashes })
    setSubmitting(false)
    if (!r.ok) { setSubmitError(r.message); return }
    setDoneId(r.id)
  }

  const card = 'space-y-4 rounded-card border border-border bg-card p-4 shadow-rest sm:p-6'
  const h2 = 'text-xl font-bold text-foreground'

  if (doneId) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24">
        <AgentPageHeader title="Property submitted" description="EboHomes reviews every property before it is published." />
        <Notice tone="success" title="Saved for review" role="status">
          <p>Your property is saved as pending. It is not public. You cannot publish it yourself.</p>
        </Notice>
        <Notice tone="info" title="Next: show you may represent it">
          <p>Each property needs its own proof that you may represent it. Send it now so EboHomes can review it together with the property.</p>
        </Notice>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={`/agent/authority/${doneId}`} className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground">Send proof of authority</Link>
          <Link href="/agent/properties" className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-foreground">My properties</Link>
          <button type="button" onClick={() => window.location.reload()} className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-foreground">Add another property</button>
        </div>
      </div>
    )
  }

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

      {!ready.ready && (
        <Notice tone="warning" title="You can fill this in, but not submit yet">
          <p>Submitting opens once your identity is verified and your professional account is approved.</p>
        </Notice>
      )}

      <div ref={headingRef} className="scroll-mt-24">
        <nav aria-label="Listing steps" className="mb-6">
          <p className="mb-3 text-sm font-semibold text-foreground sm:hidden">Step {step} of {STEPS.length}: {STEPS[step - 1]}</p>
          <ol className="flex items-start">
            {STEPS.map((label, i) => {
              const n = i + 1
              const isDone = step > n
              const isCurrent = step === n
              const circle = `flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${isDone || isCurrent ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'}`
              return (
                <li key={label} className="flex flex-1 items-start last:flex-none" aria-current={isCurrent ? 'step' : undefined}>
                  <div className="flex flex-col items-center">
                    {isDone ? (
                      <button type="button" onClick={() => setStep(n)} aria-label={`Go back to step ${n}: ${label}`} className={`${circle} focus-ring`}><Check size={16} aria-hidden /></button>
                    ) : (
                      <span className={circle}>{n}<span className="sr-only"> {label}{isCurrent ? ' (current step)' : ''}</span></span>
                    )}
                    <span className={`mt-1 hidden max-w-[5.5rem] text-center text-xs sm:block ${isCurrent ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{label}</span>
                  </div>
                  {n < STEPS.length && <div className={`mx-1 mt-[1.05rem] h-0.5 flex-1 ${isDone ? 'bg-primary' : 'bg-border'}`} aria-hidden />}
                </li>
              )
            })}
          </ol>
        </nav>

        <form onSubmit={(e) => e.preventDefault()} aria-label="Add a property">
          {step === 1 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Property Details</h2>
              <Choice legend="Listing Type *" value={form.listingType} onChange={(v) => set('listingType', v)} options={[{ label: 'For rent', value: 'rent' }, { label: 'For sale', value: 'sale' }]} />
              <Field id="ap-title" label="Property Name / Title" hint="Optional. If you leave it empty, we write one from the bedrooms, type and area.">
                <input id="ap-title" type="text" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Modern 3 Bedroom Flat in Abakaliki" className={INPUT} />
              </Field>
              <Field id="ap-type" label="Property Type *">
                <select id="ap-type" className={INPUT} value={form.propertyType} onChange={(e) => set('propertyType', e.target.value)}>
                  <option value="">Select type</option>
                  {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
                <Field id="ap-beds" label="Bedrooms *"><Select id="ap-beds" count={7} value={form.bedrooms} onChange={(v) => set('bedrooms', v)} /></Field>
                <Field id="ap-baths" label="Bathrooms"><Select id="ap-baths" count={5} value={form.bathrooms} onChange={(v) => set('bathrooms', v)} /></Field>
                <Field id="ap-toilets" label="Toilets"><Select id="ap-toilets" count={5} value={form.toilets} onChange={(v) => set('toilets', v)} /></Field>
              </div>
              <Choice legend="Furnished?" value={form.furnished} onChange={(v) => set('furnished', v)} options={[{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }]} />
              <Field id="ap-desc" label="Description" hint="Size, condition, nearby landmarks and anything special.">
                <textarea id="ap-desc" rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Describe the property: size, condition, nearby landmarks, special features..." className={`${INPUT} resize-none`} />
              </Field>
              <fieldset>
                <legend className="mb-3 block text-sm font-semibold text-foreground">Facilities &amp; Features</legend>
                <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
                  {AMENITIES.map((a) => (
                    <label key={a.id} className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3">
                      <input type="checkbox" checked={form.amenities.includes(a.id)} onChange={() => toggleAmenity(a.id)} className="h-5 w-5 shrink-0 rounded border-border accent-primary" />
                      <span className="text-sm font-medium text-foreground">{a.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <StepActions onNext={() => setStep(2)} nextLabel="Next: Photos →" nextDisabled={missing1.length > 0} hint={missing1.join(', ')} />
            </section>
          )}

          {step === 2 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Property Photos (up to 10)</h2>
              <p className="text-sm text-muted-foreground">The first photo is the cover photo. Use clear, bright photos of the real property you represent.</p>
              {photos.length < 10 && (
                <label htmlFor="ap-photos" className="block min-h-14 cursor-pointer rounded-lg border-2 border-dashed border-border p-6 text-center">
                  <Upload size={32} className="mx-auto mb-2 text-muted-foreground" aria-hidden />
                  <p className="font-semibold text-foreground">Tap to upload photos</p>
                  <p className="text-sm text-muted-foreground">You can pick several at once</p>
                  {uploading && <p role="status" className="mt-2 flex items-center justify-center gap-2 text-sm text-primary"><Loader2 size={16} className="animate-spin" aria-hidden /> Uploading...</p>}
                  <input id="ap-photos" type="file" multiple accept="image/*" onChange={handlePhotoUpload} disabled={uploading} className="sr-only" />
                </label>
              )}
              {photoMessage && <p role="alert" className="text-sm font-medium text-destructive">{photoMessage}</p>}
              {photos.length > 0 && (
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
                  {photos.map((photo, i) => (
                    <li key={photo + i} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt={`Photo ${i + 1}${i === 0 ? ' (cover)' : ''}`} className="h-24 w-full rounded-lg bg-secondary object-contain" />
                      {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-forest px-1.5 py-0.5 text-xs font-semibold text-white">Cover</span>}
                      <button type="button" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`} className="focus-ring absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-white shadow"><X size={14} aria-hidden /></button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-sm text-muted-foreground">{photos.length}/10 photos uploaded</p>
              <div>
                <h3 className="mb-1 text-base font-bold text-foreground">Walkthrough Video (optional)</h3>
                <p className="mb-3 text-sm text-muted-foreground">Show the real property in one go, 20 to 90 seconds. No heavy editing, please. Max 50MB.</p>
                {videoUrl ? (
                  <div className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                    <span className="font-semibold text-foreground">Video added</span>
                    <button type="button" onClick={() => { setVideoUrl(''); setVideoHashes([]) }} className="focus-ring min-h-11 px-3 font-semibold text-destructive">Remove</button>
                  </div>
                ) : (
                  <label htmlFor="ap-video" className="block min-h-14 cursor-pointer rounded-lg border-2 border-dashed border-border p-6 text-center">
                    <Upload size={28} className="mx-auto mb-2 text-muted-foreground" aria-hidden />
                    <p className="font-semibold text-foreground">Add Property Walkthrough Video</p>
                    {videoUploading && <p role="status" className="mt-2 flex items-center justify-center gap-2 text-sm text-primary"><Loader2 size={16} className="animate-spin" aria-hidden /> Uploading...</p>}
                    <input id="ap-video" type="file" accept="video/mp4,video/quicktime,video/webm" onChange={handleVideo} disabled={videoUploading} className="sr-only" />
                  </label>
                )}
                {videoError && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{videoError}</p>}
              </div>
              <StepActions onBack={() => setStep(1)} onNext={() => setStep(3)} nextLabel="Next: Location →" nextDisabled={missing2.length > 0 || mediaBusy} hint={mediaBusy ? 'wait for the upload to finish' : missing2.join(', ')} />
            </section>
          )}

          {step === 3 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Location</h2>
              <Field id="ap-location" label="Neighborhood/Area *">
                <input id="ap-location" type="text" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g., Abakaliki GRA" className={INPUT} />
              </Field>
              <div>
                <button type="button" onClick={() => setShowMap(true)} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-4 font-medium text-primary">
                  {form.lat != null && form.lng != null ? 'Pin dropped. Tap to change' : 'Drop a pin on map'}
                </button>
                <p className="mt-1.5 text-xs text-muted-foreground">Optional. Drop a pin to mark the exact spot.</p>
              </div>
              <StepActions onBack={() => setStep(2)} onNext={() => setStep(4)} nextLabel="Next: Pricing →" nextDisabled={missing3.length > 0} hint={missing3.join(', ')} />
            </section>
          )}

          {step === 4 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Pricing &amp; Details</h2>
              <Field id="ap-rent" label="Monthly Rent (₦) *" hint="Use the rent agreed with the owner.">
                <input id="ap-rent" type="number" inputMode="numeric" value={form.monthlyRent} onChange={(e) => set('monthlyRent', e.target.value)} placeholder="e.g., 150000" className={INPUT} />
              </Field>
              <Field id="ap-annual" label="Annual Rent (₦)" hint="Worked out for you: monthly rent × 12.">
                <input id="ap-annual" type="number" readOnly value={form.monthlyRent ? String(Number(form.monthlyRent) * 12) : ''} placeholder="Auto-calculated as monthly × 12" className={INPUT} />
              </Field>
              <Field id="ap-phone" label="Landlord phone number (optional, private)" hint="Only you and EboHomes can see this. It is never shown on the listing or your profile. You can leave it empty.">
                <input id="ap-phone" type="tel" value={form.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} placeholder="+234 801 234 5678" className={INPUT} />
              </Field>
              <Field id="ap-service" label="Service Charge (₦, optional)">
                <input id="ap-service" type="number" inputMode="numeric" value={form.serviceCharge} onChange={(e) => set('serviceCharge', e.target.value)} placeholder="e.g., 20000" className={INPUT} />
              </Field>
              <Field id="ap-caution" label="Caution / Deposit (₦, optional)">
                <input id="ap-caution" type="number" inputMode="numeric" value={form.cautionDeposit} onChange={(e) => set('cautionDeposit', e.target.value)} placeholder="e.g., 50000" className={INPUT} />
              </Field>
              <Field id="ap-duration" label="Tenancy length (months, optional)">
                <input id="ap-duration" type="number" inputMode="numeric" value={form.durationMonths} onChange={(e) => set('durationMonths', e.target.value)} placeholder="e.g., 12" className={INPUT} />
              </Field>
              <Field id="ap-notice" label="Notice period (days, optional)">
                <input id="ap-notice" type="number" inputMode="numeric" value={form.noticeDays} onChange={(e) => set('noticeDays', e.target.value)} placeholder="e.g., 30" className={INPUT} />
              </Field>
              <Field id="ap-schedule" label="How rent is paid (optional)">
                <input id="ap-schedule" type="text" value={form.paymentSchedule} onChange={(e) => set('paymentSchedule', e.target.value)} placeholder="e.g., Full year upfront" className={INPUT} />
              </Field>
              <Field id="ap-rules" label="House rules (optional)">
                <textarea id="ap-rules" rows={3} value={form.houseRules} onChange={(e) => set('houseRules', e.target.value)} placeholder="e.g., No smoking. Quiet after 10pm." className={INPUT} />
              </Field>
              <Field id="ap-available" label="Availability Date">
                <input id="ap-available" type="date" value={form.availabilityDate} onChange={(e) => set('availabilityDate', e.target.value)} className={INPUT} />
              </Field>
              <StepActions onBack={() => setStep(3)} onNext={() => setStep(5)} nextLabel="Next: Review →" nextDisabled={missing4.length > 0} hint={missing4.join(', ')} />
            </section>
          )}

          {step === 5 && (
            <section className={card} aria-labelledby="step-heading">
              <h2 id="step-heading" className={h2}>Review &amp; Submit</h2>
              <p className="text-sm text-muted-foreground">Check everything. Use Edit to fix a section.</p>
              <dl className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <ReviewRow label="Listing type" value={form.listingType === 'sale' ? 'For sale' : 'For rent'} />
                <ReviewRow label="Property type" value={form.propertyType || '—'} />
                <ReviewRow label="Bedrooms" value={form.bedrooms || '—'} />
                <ReviewRow label="Bathrooms / toilets" value={`${form.bathrooms || '—'} / ${form.toilets || '—'}`} />
                <ReviewRow label="Furnished" value={form.furnished === 'yes' ? 'Yes' : 'No'} />
                <ReviewRow label="Photos" value={`${photos.length} uploaded`} />
                <ReviewRow label="Area" value={form.location || '—'} />
                <ReviewRow label="Monthly rent" value={naira(form.monthlyRent)} />
                <ReviewRow label="Annual rent" value={naira(form.monthlyRent ? String(Number(form.monthlyRent) * 12) : '')} />
                <ReviewRow label="Landlord phone (private)" value={form.phoneNumber || '—'} />
              </dl>
              <div className="flex flex-wrap gap-2">
                {[['Details', 1], ['Photos', 2], ['Location', 3], ['Pricing', 4]].map(([l, n]) => (
                  <button key={l as string} type="button" onClick={() => setStep(n as number)} className="focus-ring min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-foreground">Edit {l}</button>
                ))}
              </div>
              <div className="rounded-lg border border-border bg-secondary p-4">
                <p className="text-center text-sm text-foreground">
                  Listing a property is <span className="font-semibold">free</span>. Next, you will show that you may represent this property. EboHomes reviews it before it goes live.
                </p>
              </div>
              {submitError && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-900">{submitError}</p>}
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!ready.ready || submitting || mediaBusy}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}
                {submitting ? 'Submitting...' : ready.ready ? 'Submit for review' : 'Submit for review (needs verification and approval)'}
              </button>
              <StepActions onBack={() => setStep(4)} />
            </section>
          )}
        </form>
      </div>

      {showMap && (
        <LocationPickerModal
          initial={form.lat != null && form.lng != null ? { lat: form.lat, lng: form.lng } : null}
          onClose={() => setShowMap(false)}
          onConfirm={(lat, lng) => { setForm((p) => ({ ...p, lat, lng })); setShowMap(false) }}
        />
      )}
    </div>
  )
}
