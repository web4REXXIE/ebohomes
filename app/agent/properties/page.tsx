'use client'

import Link from 'next/link'
import { Building2, Plus } from 'lucide-react'
import { AgentPageHeader, NotConnected, PropertyStatusBadge } from '@/components/agent-ui'
import { EmptyState } from '@/components/trust-kit'
import { listingStatusInfo } from '@/lib/listing-status'
import { NOT_CONNECTED } from '@/lib/agent-portal'

// The same four review states the landlord pages use. Shown as a guide until agent properties can be read.
const LEGEND = ['pending', 'approved', 'rejected', 'suspended']

export default function AgentPropertiesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24">
      <AgentPageHeader
        title="My properties"
        description="Every property you submit appears here with its review and publishing status."
        action={
          <Link
            href="/agent/properties/new"
            className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground"
          >
            <Plus size={16} aria-hidden /> Add property
          </Link>
        }
      />

      <NotConnected title={NOT_CONNECTED.properties.title} needs={NOT_CONNECTED.properties.needs} />

      <EmptyState icon={Building2} title="No properties to show">
        When property submission is connected, the properties you submit will be listed here. EboHomes reviews and publishes each one. You cannot publish a property yourself.
      </EmptyState>

      <section aria-label="Property status guide" className="rounded-card border border-border bg-card p-5 shadow-rest">
        <h2 className="text-base font-bold text-foreground">What the statuses mean</h2>
        <ul className="mt-3 space-y-4">
          {LEGEND.map((s) => {
            const info = listingStatusInfo(s)
            return (
              <li key={s} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-4">
                <span className="sm:w-56 sm:shrink-0">
                  <PropertyStatusBadge status={s} />
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">{info.meaning}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
