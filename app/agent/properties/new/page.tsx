'use client'

import Link from 'next/link'
import { ArrowLeft, Send } from 'lucide-react'
import { useAgentAccount } from '@/components/agent-account'
import { AgentPageHeader, NotConnected, RequirementRow } from '@/components/agent-ui'
import { Notice } from '@/components/trust-kit'
import { PROPERTY_TYPES } from '@/lib/mock-data'
import { NOT_CONNECTED, agentIdentityInfo, agentReadiness, professionalInfo, professionalState } from '@/lib/agent-portal'

const field =
  'focus-ring w-full min-h-12 rounded-lg border-2 border-border bg-card px-4 py-3 text-base text-foreground transition-colors focus:border-primary disabled:opacity-60'
const lbl = 'mb-2 block text-sm font-semibold text-foreground'

export default function AgentNewPropertyPage() {
  const { profile, pro } = useAgentAccount()
  const identity = agentIdentityInfo(profile)
  const proState = professionalState(pro)
  const ready = agentReadiness(identity.state, proState)

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24">
      <Link href="/agent/properties" className="focus-ring inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary">
        <ArrowLeft size={16} aria-hidden /> My properties
      </Link>

      <AgentPageHeader
        title="Add a property"
        description="Tell EboHomes about a property you represent. EboHomes reviews the property and its authority documents before anything is published."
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
        <p>This shows the details EboHomes will ask for. The fields are locked and nothing can be sent yet.</p>
      </Notice>

      {/* Locked preview: a disabled fieldset disables every control inside it. Nothing is saved or sent. */}
      <form onSubmit={(e) => e.preventDefault()} aria-label="Property details preview" className="rounded-card border border-border bg-card p-5 shadow-rest">
        <fieldset disabled className="space-y-5">
          <legend className="sr-only">Property details (preview, locked)</legend>
          <div>
            <label htmlFor="p-title" className={lbl}>Property title</label>
            <input id="p-title" className={field} placeholder="e.g. Spacious 2-bedroom flat near the campus" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="p-type" className={lbl}>Property type</label>
              <select id="p-type" className={field} defaultValue="">
                <option value="" disabled>Choose a type</option>
                {PROPERTY_TYPES.map((t: string) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="p-rent" className={lbl}>Rent per month (₦)</label>
              <input id="p-rent" inputMode="numeric" className={field} placeholder="e.g. 250000" />
            </div>
            <div>
              <label htmlFor="p-beds" className={lbl}>Bedrooms</label>
              <input id="p-beds" inputMode="numeric" className={field} placeholder="e.g. 2" />
            </div>
            <div>
              <label htmlFor="p-baths" className={lbl}>Bathrooms</label>
              <input id="p-baths" inputMode="numeric" className={field} placeholder="e.g. 2" />
            </div>
          </div>
          <div>
            <label htmlFor="p-location" className={lbl}>Location</label>
            <input id="p-location" className={field} placeholder="Area and street" />
          </div>
          <div>
            <label htmlFor="p-desc" className={lbl}>Description</label>
            <textarea id="p-desc" rows={4} className={field} placeholder="What makes this property a good home?" />
          </div>
          <p className="text-sm text-muted-foreground">Photos, video and the authority documents are added after the details are saved.</p>
        </fieldset>
        <button
          type="submit"
          disabled
          className="mt-5 inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground opacity-50 sm:w-auto"
        >
          <Send size={16} aria-hidden /> Submit for review (not connected yet)
        </button>
      </form>
    </div>
  )
}
