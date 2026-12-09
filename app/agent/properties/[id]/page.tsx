'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Loader2, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cleanDescription } from '@/lib/clean-description'
import { PropertyStatusBadge } from '@/components/agent-ui'

// Edit a listing you submitted. Photos, video and anything EboHomes controls are not changed here.
// Trust rules stay in the database: edits to a live listing go back to review, rent is locked
// while a live rental exists, and an agent can never publish or change ownership.

const PROPERTY_TYPES = [
  'Flat / Apartment', 'Bungalow', 'Duplex', 'Self Contain', 'Penthouse', 'Hostel',
  'Office', 'Shop / Mall', 'Warehouse', 'Land / Plot', 'Event Center',
]
const INPUT =
  'min-h-11 w-full rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60'
const LABEL = 'mb-1.5 block text-sm font-semibold text-foreground'

type Form = {
  propertyType: string
  bedrooms: string
  bathrooms: string
  description: string
  location: string
  monthlyRent: string
  availabilityDate: string
  ownerName: string
  ownerPhone: string
}
const EMPTY: Form = {
  propertyType: '', bedrooms: '', bathrooms: '', description: '', location: '',
  monthlyRent: '', availabilityDate: '', ownerName: '', ownerPhone: '',
}

export default function AgentEditPropertyPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<Form>(EMPTY)
  const [status, setStatus] = useState('')
  const [rejection, setRejection] = useState('')
  const [rentLocked, setRentLocked] = useState(false)
  const [hadOwner, setHadOwner] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      if (!id) return
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push(`/login?redirect=/agent/properties/${id}`)
        return
      }
      const { data, error } = await supabase
        .from('listings')
        .select('id, status, rejection_reason, property_type, bedrooms, bathrooms, description, location_text, price_monthly, availability_date')
        .eq('id', id)
        .eq('agent_id', user.id)
        .maybeSingle()
      if (!alive) return
      if (error || !data) {
        setLoadError(error ? 'This property could not be loaded. Please try again.' : 'This property was not found, or it is not one of yours.')
        setLoading(false)
        return
      }
      const [{ data: owner }, lock] = await Promise.all([
        supabase.from('listing_owner_details').select('owner_name, owner_phone').eq('listing_id', id).maybeSingle(),
        supabase.rpc('listing_rent_locked', { p_listing: id }),
      ])
      if (!alive) return
      setForm({
        propertyType: data.property_type ?? '',
        bedrooms: data.bedrooms == null ? '' : String(data.bedrooms),
        bathrooms: data.bathrooms == null ? '' : String(data.bathrooms),
        description: data.description ?? '',
        location: data.location_text ?? '',
        monthlyRent: data.price_monthly == null ? '' : String(data.price_monthly),
        availabilityDate: data.availability_date ?? '',
        ownerName: owner?.owner_name ?? '',
        ownerPhone: owner?.owner_phone ?? '',
      })
      setHadOwner(!!owner)
      setStatus(data.status ?? '')
      setRejection(data.rejection_reason ?? '')
      setRentLocked(lock.data === true)
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [id, router])

  const set = (patch: Partial<Form>) => setForm((p) => ({ ...p, ...patch }))

  const missing = [
    !form.propertyType && 'property type',
    !form.bedrooms && 'bedrooms',
    !form.location.trim() && 'neighbourhood or area',
    !rentLocked && !(Number(form.monthlyRent) > 0) && 'monthly rent',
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
      title: `${form.bedrooms} bed ${form.propertyType} in ${form.location}`,
      description: cleanDescription(form.description),
      property_type: form.propertyType,
      bedrooms: Number(form.bedrooms),
      bathrooms: form.bathrooms ? Number(form.bathrooms) : null,
      location_text: form.location.trim(),
      availability_date: form.availabilityDate || null,
    }
    if (!rentLocked) payload.price_monthly = Number(form.monthlyRent)

    // A rejected property goes back to the review queue once fixed. If the database refuses that, details still save.
    let result
    if (status === 'rejected') {
      result = await supabase.from('listings').update({ ...payload, status: 'pending' }).eq('id', id).eq('agent_id', user.id).select('status').maybeSingle()
    }
    if (status !== 'rejected' || result?.error) {
      result = await supabase.from('listings').update(payload).eq('id', id).eq('agent_id', user.id).select('status').maybeSingle()
    }
    if (!result || result.error) {
      setSaveError('Could not save: ' + (result?.error?.message ?? 'unknown error'))
      setSaving(false)
      return
    }
    if (!result.data) {
      setSaveError('Nothing was saved. This property may no longer be editable, or your professional account is not active.')
      setSaving(false)
      return
    }

    // Optional private landlord details. Never blocks the save.
    const name = form.ownerName.trim()
    const phone = form.ownerPhone.trim()
    try {
      if (name || phone) {
        await supabase.from('listing_owner_details').upsert({
          listing_id: id, owner_name: name || null, owner_phone: phone || null,
          created_by: user.id, updated_at: new Date().toISOString(),
        })
      } else if (hadOwner) {
        await supabase.from('listing_owner_details').delete().eq('listing_id', id)
      }
    } catch { /* the property itself is already saved */ }

    setSaving(false)
    router.push('/agent/properties')
  }

  if (loading) {
    return <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" size={18} aria-hidden /> Loading...</div>
  }
  if (loadError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-8">
        <p role="alert" className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground">{loadError}</p>
        <Link href="/agent/properties" className="focus-ring inline-flex min-h-11 items-center gap-2 font-medium text-primary"><ChevronLeft size={16} aria-hidden /> My properties</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6 pb-24">
      <Link href="/agent/properties" className="focus-ring inline-flex min-h-11 items-center gap-1 font-medium text-primary"><ChevronLeft size={16} aria-hidden /> My properties</Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-foreground">Edit property</h1>
        <PropertyStatusBadge status={status} />
      </div>

      {status === 'rejected' && rejection && (
        <p className="rounded-md border border-border bg-secondary p-3 text-sm"><span className="font-semibold">EboHomes said:</span> {rejection}</p>
      )}
      {status === 'approved' && (
        <p className="rounded-md border border-border bg-secondary p-3 text-sm text-foreground">
          This property is live. If you change its location or type, EboHomes checks your authority evidence again.
        </p>
      )}

      <div>
        <label className={LABEL} htmlFor="pt">Property type</label>
        <select id="pt" className={INPUT} value={form.propertyType} onChange={(e) => set({ propertyType: e.target.value })}>
          <option value="">Choose...</option>
          {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={LABEL} htmlFor="bd">Bedrooms</label>
          <input id="bd" inputMode="numeric" className={INPUT} value={form.bedrooms} onChange={(e) => set({ bedrooms: e.target.value.replace(/\D/g, '') })} /></div>
        <div><label className={LABEL} htmlFor="ba">Bathrooms</label>
          <input id="ba" inputMode="numeric" className={INPUT} value={form.bathrooms} onChange={(e) => set({ bathrooms: e.target.value.replace(/\D/g, '') })} /></div>
      </div>
      <div>
        <label className={LABEL} htmlFor="loc">Neighbourhood or area</label>
        <input id="loc" className={INPUT} value={form.location} onChange={(e) => set({ location: e.target.value })} />
      </div>
      <div>
        <label className={LABEL} htmlFor="rent">Monthly rent (₦)</label>
        <input id="rent" inputMode="numeric" className={INPUT} disabled={rentLocked} value={form.monthlyRent} onChange={(e) => set({ monthlyRent: e.target.value.replace(/\D/g, '') })} />
        {rentLocked && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Lock size={12} aria-hidden /> Rent is locked while a live rental exists.</p>}
      </div>
      <div>
        <label className={LABEL} htmlFor="av">Available from</label>
        <input id="av" type="date" className={INPUT} value={form.availabilityDate} onChange={(e) => set({ availabilityDate: e.target.value })} />
      </div>
      <div>
        <label className={LABEL} htmlFor="ds">Description</label>
        <textarea id="ds" rows={5} className={INPUT} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </div>

      <section className="space-y-3 rounded-card border border-border bg-card p-4">
        <h2 className="text-base font-bold text-foreground">Landlord details (optional, private)</h2>
        <p className="text-xs text-muted-foreground">Never shown on the listing or your public profile. Only you and EboHomes can see this.</p>
        <div><label className={LABEL} htmlFor="on">Landlord name</label>
          <input id="on" className={INPUT} value={form.ownerName} onChange={(e) => set({ ownerName: e.target.value })} /></div>
        <div><label className={LABEL} htmlFor="op">Landlord phone</label>
          <input id="op" inputMode="tel" className={INPUT} value={form.ownerPhone} onChange={(e) => set({ ownerPhone: e.target.value })} /></div>
      </section>

      {saveError && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{saveError}</p>}
      {missing.length > 0 && <p className="text-xs text-muted-foreground">Still needed: {missing.join(', ')}.</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link href="/agent/properties" className="focus-ring flex min-h-12 items-center justify-center rounded-button border border-border px-4 text-sm font-semibold text-foreground">Cancel</Link>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || missing.length > 0}
          className="focus-ring min-h-12 flex-1 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
