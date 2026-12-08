'use client'

import { CalendarCheck, ShieldCheck } from 'lucide-react'
import { AgentPageHeader, NotConnected } from '@/components/agent-ui'
import { EmptyState } from '@/components/trust-kit'
import { NOT_CONNECTED } from '@/lib/agent-portal'

export default function AgentViewingsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24">
      <AgentPageHeader
        title="Viewing requests"
        description="Viewing requests from tenants on the properties you manage. You will only ever see requests for your own properties."
      />

      <NotConnected title={NOT_CONNECTED.viewings.title} needs={NOT_CONNECTED.viewings.needs} />

      <EmptyState icon={CalendarCheck} title="No viewing requests to show">
        When this is connected, viewing requests on your properties will appear here.
      </EmptyState>

      <section aria-label="Privacy" className="flex items-start gap-3 rounded-card border border-border bg-card p-4 text-sm text-muted-foreground shadow-rest">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <p>Tenant contact details stay with EboHomes. Viewings are arranged through EboHomes.</p>
      </section>
    </div>
  )
}
