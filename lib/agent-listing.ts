import { supabase } from '@/lib/supabase'
import { computeVideoHashes } from '@/lib/image-hash'
import { getDeviceId } from '@/lib/device-id'
import { cleanDescription } from '@/lib/clean-description'

// Agent "Add a property". The database stamps agent_id and submitted_by (trigger
// a001_listings_agent_ownership), so this file never sends landlord_id, agent_id or submitted_by.
// landlord_id stays empty: an agent is not the landlord.
// The listing is always saved as 'pending'. EboHomes reviews it before anything is published.
// The optional landlord phone goes into the private table listing_owner_details,
// never into listings.contact_info.

export type AgentListingInput = {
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
  phoneNumber: string // optional private landlord phone
  availabilityDate: string
  photos: string[]
  photoHashes: string[]
  videoUrl: string
  videoHashes: string[]
}

export type AgentListingResult = { ok: true; id: string } | { ok: false; message: string }

export async function uploadAgentVideo(file: File): Promise<{ ok: true; url: string; hashes: string[] } | { ok: false; message: string }> {
  const okTypes = ['video/mp4', 'video/webm', 'video/quicktime']
  if (!okTypes.includes(file.type)) return { ok: false, message: 'Please upload an MP4, MOV or WEBM video.' }
  if (file.size > 50 * 1024 * 1024) return { ok: false, message: 'Video is too large (max 50MB). Try a shorter clip of 20 to 90 seconds.' }
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return { ok: false, message: 'Please log in again.' }
  const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4'
  const path = `${userData.user.id}/${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('listing-videos').upload(path, file, { contentType: file.type, upsert: false })
  if (error) return { ok: false, message: 'Video upload failed. Please try again.' }
  const { data } = supabase.storage.from('listing-videos').getPublicUrl(path)
  return { ok: true, url: data.publicUrl, hashes: await computeVideoHashes(file) }
}

export async function submitAgentListing(f: AgentListingInput): Promise<AgentListingResult> {
  const { data: userData } = await supabase.auth.getUser()
  if (!userData?.user) return { ok: false, message: 'You must be logged in to submit a property. Please log in and try again.' }

  const { data: row, error } = await supabase
    .from('listings')
    .insert({
      title: f.title || `${f.bedrooms} bed ${f.propertyType} in ${f.location}`,
      description: cleanDescription(f.description),
      listing_type: f.listingType,
      price_monthly: Number(f.monthlyRent),
      location_text: f.location,
      lat: f.lat,
      lng: f.lng,
      property_type: f.propertyType,
      bedrooms: Number(f.bedrooms),
      bathrooms: f.bathrooms ? Number(f.bathrooms) : null,
      toilets: f.toilets ? Number(f.toilets) : null,
      furnished: f.furnished === 'yes',
      amenities: f.amenities,
      photos: f.photos,
      photo_hashes: f.photoHashes.filter((h) => h.length === 16),
      contact_info: '',
      availability_date: f.availabilityDate || null,
      video_url: f.videoUrl ? f.videoUrl : null,
      video_hashes: f.videoHashes,
      device_id: getDeviceId() ? getDeviceId() : null,
      service_charge: f.serviceCharge ? Number(f.serviceCharge) : null,
      caution_deposit: f.cautionDeposit ? Number(f.cautionDeposit) : null,
      duration_months: f.durationMonths ? Number(f.durationMonths) : null,
      notice_days: f.noticeDays ? Number(f.noticeDays) : null,
      house_rules: f.houseRules.trim() || null,
      payment_schedule: f.paymentSchedule.trim() || null,
      status: 'pending',
    })
    .select('id')
    .single()

  if (error || !row) {
    console.error('Agent listing error:', error)
    return { ok: false, message: 'Failed to submit property: ' + (error?.message ?? 'no row returned') }
  }

  // Optional and private. A failure here never loses the listing.
  const phone = f.phoneNumber.trim()
  if (phone) {
    const { error: ownerErr } = await supabase
      .from('listing_owner_details')
      .upsert({ listing_id: row.id, owner_phone: phone, created_by: userData.user.id, updated_at: new Date().toISOString() })
    if (ownerErr) console.error('Owner details not saved:', ownerErr)
  }
  // No unit or estate link for agent listings in this release (estates belong to landlord accounts).
  return { ok: true, id: row.id as string }
}
