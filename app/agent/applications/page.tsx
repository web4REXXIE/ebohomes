'use client'

import { FileText, ShieldCheck } from 'lucide-react'
import { AgentPageHeader, NotConnected } from '@/components/agent-ui'
import { EmptyState } from '@/components/trust-kit'
import { NOT_CONNECTED } from '@/lib/agent-portal'

export default function AgentApplicationsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24">
      <AgentPageHeader
        title="Applications received"
        description="Applications from tenants on the properties you manage. You will only ever see applications for your own properties."
      />

      <NotConnected title={NOT_CONNECTED.applications.title} needs={NOT_CONNECTED.applications.needs} />

      <EmptyState icon={FileText} title="No applications to show">
        When this is connected, applications on your properties will appear here, with their status and history.
      </EmptyState>

      <section aria-label="Privacy" className="flex items-start gap-3 rounded-card border border-border bg-card p-4 text-sm text-muted-foreground shadow-rest">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <p>Applicant phone numbers, email addresses and documents stay with EboHomes. All contact goes through EboHomes.</p>
      </section>
    </div>
  )
}
