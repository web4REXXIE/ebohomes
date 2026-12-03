'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { ChevronLeft, MapPin, Loader2, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cleanDescription } from '@/lib/clean-description'

// Edit a listing you own. This is NOT the estates wizard.
// What it does: loads one of your own listings, lets you correct the basic details, and saves them back.
// What it does not do: change photos, video, authority evidence or anything the admin controls.
// Trust rules stay in the database: a live listing that you edit goes back to review (listings_reedit_guard),
// rent is locked while a live rental exists (listing_rent_locked), and nobody can approve their own listing.

const LocationPickerModal = dynamic(
  () => import('@/components/location-picker-modal').then((mod) => ({ default: mod.LocationPickerModal })),
  { ssr: false }
)

const PROPERTY_TYPES = [
  'Flat / Apartment', 'Bungalow', 'Duplex', 'Self Contain', 'Penthouse', 'Hostel',
  'Office', 'Shop / Mall', 'Warehouse', 'Land / Plot', 'Event Center',
]

const INPUT =
  'min-h-11 w-full rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60'
const LABEL = 'mb-1.5 block text-sm font-semibold text-foreground'

type FormData = {
  propertyType: string
  bedrooms: string
  bathrooms: string
  description: string
  location: string
  monthlyRent: string
  phoneNumber: string
  availabilityDate: string
}

const EMPTY: FormData = {
  propertyType: '', bedrooms: '', bathrooms: '', description: '',
  location: '', monthlyRent: '', phoneNumber: '', availabilityDate: '',
}

export default function EditListingPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formData, setFormData] = useState<FormData>(EMPTY)
  const [status, setStatus] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [rentLocked, setRentLocked] = useState(false)
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [pinChanged, setPinChanged] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      if (!id) return
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push(`/login?redirect=/dashboard/edit/${id}`)
        return
      }

      const { data, error } = await supabase
        .from('listings')
        .select('id, landlord_id, status, rejection_reason, property_type, bedrooms, bathrooms, description, location_text, price_monthly, availability_date, contact_info')
        .eq('id', id)
        .eq('landlord_id', user.id)
        .maybeSingle()
      if (!alive) return

      if (error || !data) {
        setLoadError(error ? 'This listing could not be loaded. Please try again.' : 'This listing was not found, or it is not yours.')
        setLoading(false)
        return
      }

      // The phone number lives in listing_contacts first, then on the listing itself.
      const [{ data: contactRow }, pinRes, lockRes] = await Promise.all([
        supabase.from('listing_contacts').select('contact_info').eq('listing_id', id).maybeSingle(),
        supabase.rpc('listing_exact_location', { p_listing: id }),
        supabase.rpc('listing_rent_locked', { p_listing: id }),
      ])
      if (!alive) return

      setFormData({
        propertyType: data.property_type ?? '',
        bedrooms: data.bedrooms === null || data.bedrooms === undefined ? '' : String(data.bedrooms),
        bathrooms: data.bathrooms === null || data.bathrooms === undefined ? '' : String(data.bathrooms),
        description: data.description ?? '',
        location: data.location_text ?? '',
        monthlyRent: data.price_monthly === null || data.price_monthly === undefined ? '' : String(data.price_monthly),
        phoneNumber: contactRow?.contact_info ?? data.contact_info ?? '',
        availabilityDate: data.availability_date ?? '',
      })
      setStatus(data.status ?? '')
      setRejectionReason(data.rejection_reason ?? '')
      setRentLocked(lockRes.data === true)
      const p = pinRes.data as { lat?: number; lng?: number } | null
      if (p && typeof p.lat === 'number' && typeof p.lng === 'number') setPin({ lat: p.lat, lng: p.lng })
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [id, router])

  const set = (patch: Partial<FormData>) => setFormData((prev) => ({ ...prev, ...patch }))

  const missing = [
    !formData.propertyType && 'property type',
    !formData.bedrooms && 'bedrooms',
    !formData.location.trim() && 'neighbourhood or area',
    !rentLocked && !(Number(formData.monthlyRent) > 0) && 'monthly rent',
    !formData.phoneNumber.trim() && 'phone number',
  ].filter(Boolean) as string[]

  async function handleSave() {
    if (!id || missing.length > 0) return
    setSaving(true)
    setSaveError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setSaveError('You are signed out. Please sign in again and retry.')
      setSaving(false)
      return
    }

    const payload: Record<string, unknown> = {
      title: `${formData.bedrooms} bed ${formData.propertyType} in ${formData.location}`,
      description: cleanDescription(formData.description),
      property_type: formData.propertyType,
      bedrooms: Number(formData.bedrooms),
      bathrooms: formData.bathrooms ? Number(formData.bathrooms) : null,
      location_text: formData.location.trim(),
      contact_info: formData.phoneNumber,
      availability_date: formData.availabilityDate || null,
    }
    // Rent is left out while a live rental exists, and the pin is sent only if it was moved.
    if (!rentLocked) payload.price_monthly = Number(formData.monthlyRent)
    if (pinChanged && pin) { payload.lat = pin.lat; payload.lng = pin.lng }

    // A rejected listing goes back to the review queue once it has been fixed.
    // If the database does not allow that, the details are still saved.
    let result
    if (status === 'rejected') {
      result = await supabase
        .from('listings')
        .update({ ...payload, status: 'pending' })
        .eq('id', id)
        .eq('landlord_id', user.id)
        .select('status')
        .maybeSingle()
    }
    if (status !== 'rejected' || result?.error) {
      result = await supabase
        .from('listings')
        .update(payload)
        .eq('id', id)
        .eq('landlord_id', user.id)
        .select('status')
        .maybeSingle()
    }

    setSaving(false)
    if (!result || result.error) {
      setSaveError('Could not save: ' + (result?.error?.message ?? 'unknown error'))
      return
    }
    if (!result.data) {
      setSaveError('Nothing was saved. This listing may no longer be editable.')
      return
    }
    // Keep the phone number in listing_contacts in step if that row exists. Never blocks the save.
    try {
      await supabase.from('listing_contacts').update({ contact_info: formData.phoneNumber }).eq('listing_id', id)
    } catch { /* the listing itself is already saved */ }

    router.push('/dashboard')
  }

  if (loading) {
    return <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" size={18} aria-hidden /> Loading...</div>
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-8">
        <p className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground" role="alert">{loadError}</p>
        <Link href="/dashboard/listings" className="focus-ring inline-flex min-h-11 items-center gap-2 font-medium text-primary">
          <ChevronLeft size={18} aria-hidden /> Back to my listings
        </Link>
      </div>
    )
  }

  const liveNote = status === 'approved' || status === 'paused'

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-24">
      <Link href="/dashboard/listings" className="focus-ring inline-flex min-h-11 items-center gap-2 font-medium text-primary hover:text-primary/80">
        <ChevronLeft size={18} aria-hidden /> Back to my listings
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-foreground">Edit listing</h1>
        <p className="text-sm text-muted-foreground">Correct the details below. Photos and ownership evidence are managed separately.</p>
      </div>

      {status === 'rejected' && (
        <p className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
          <span className="font-semibold">This listing was not approved.</span>{' '}
          {rejectionReason ? `Reason from EboHomes: ${rejectionReason}. ` : ''}
          Fix the details and save. It then goes back to EboHomes for review.
        </p>
      )}
      {liveNote && (
        <p className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">
          Changing the price, location, description, rooms or property type sends this listing back to EboHomes for review before it shows again.
        </p>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="edit-type" className={LABEL}>Property type</label>
          <select id="edit-type" className={INPUT} value={formData.propertyType} onChange={(e) => set({ propertyType: e.target.value })}>
            <option value="">Select a type</option>
            {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            {formData.propertyType && !PROPERTY_TYPES.includes(formData.propertyType) && (
              <option value={formData.propertyType}>{formData.propertyType}</option>
            )}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="edit-beds" className={LABEL}>Bedrooms</label>
            <input id="edit-beds" type="number" min={0} inputMode="numeric" className={INPUT} value={formData.bedrooms} onChange={(e) => set({ bedrooms: e.target.value })} />
          </div>
          <div>
            <label htmlFor="edit-baths" className={LABEL}>Bathrooms</label>
            <input id="edit-baths" type="number" min={0} inputMode="numeric" className={INPUT} value={formData.bathrooms} onChange={(e) => set({ bathrooms: e.target.value })} />
          </div>
        </div>

        <div>
          <label htmlFor="edit-location" className={LABEL}>Neighbourhood or area</label>
          <input id="edit-location" type="text" className={INPUT} value={formData.location} onChange={(e) => set({ location: e.target.value })} />
          <button
            type="button"
            onClick={() => setShowMap(true)}
            className="focus-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-primary hover:bg-secondary"
          >
            <MapPin size={16} aria-hidden /> {pin ? 'Move map pin' : 'Set map pin'}
          </button>
          {pin && <p className="mt-1 text-sm text-muted-foreground">{pinChanged ? 'New pin chosen. It is saved when you save.' : 'Your current pin is kept.'}</p>}
        </div>

        <div>
          <label htmlFor="edit-desc" className={LABEL}>Description</label>
          <textarea id="edit-desc" rows={5} className={INPUT} value={formData.description} onChange={(e) => set({ description: e.target.value })} />
        </div>

        <div>
          <label htmlFor="edit-rent" className={LABEL}>Monthly rent (₦)</label>
          <input
            id="edit-rent" type="number" min={0} inputMode="numeric" className={INPUT}
            value={formData.monthlyRent} disabled={rentLocked}
            onChange={(e) => set({ monthlyRent: e.target.value })}
          />
          {rentLocked && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <Lock size={14} aria-hidden /> Rent is locked while a tenant application, offer or tenancy is open on this listing.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="edit-phone" className={LABEL}>Contact phone number</label>
          <input id="edit-phone" type="tel" inputMode="tel" className={INPUT} value={formData.phoneNumber} onChange={(e) => set({ phoneNumber: e.target.value })} />
        </div>

        <div>
          <label htmlFor="edit-date" className={LABEL}>Available from</label>
          <input id="edit-date" type="date" className={INPUT} value={formData.availabilityDate} onChange={(e) => set({ availabilityDate: e.target.value })} />
        </div>
      </div>

      {saveError && <p className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm font-medium text-destructive" role="alert">{saveError}</p>}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || missing.length > 0}
            className="focus-ring flex min-h-12 flex-1 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            {saving && <Loader2 size={16} className="animate-spin" aria-hidden />} {saving ? 'Saving...' : 'Save changes'}
          </button>
          <Link href="/dashboard/listings" className="focus-ring flex min-h-12 items-center justify-center rounded-button border border-border px-4 text-sm font-semibold text-foreground">
            Cancel
          </Link>
        </div>
        {missing.length > 0 && <p className="mx-auto mt-1 max-w-2xl text-sm text-muted-foreground">Still needed: {missing.join(', ')}.</p>}
      </div>

      {showMap && (
        <LocationPickerModal
          initial={pin}
          onClose={() => setShowMap(false)}
          onConfirm={(lat, lng) => { setPin({ lat, lng }); setPinChanged(true); setShowMap(false) }}
        />
      )}
    </div>
  )
}
