'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, FileText, CalendarCheck, ShieldCheck, BadgeCheck, PlusCircle, User } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAgentAccount } from '@/components/agent-account'
import { AgentPageHeader, RequirementRow, StatCard, ToneBadge } from '@/components/agent-ui'
import { Notice } from '@/components/trust-kit'
import { agentIdentityInfo, agentReadiness, firstName, professionalInfo, professionalState } from '@/lib/agent-portal'

const quick =
  'focus-ring flex min-h-11 items-center gap-3 rounded-card border border-border bg-card p-4 text-sm font-semibold text-foreground shadow-rest transition-colors hover:border-primary/40'

type Counts = { submitted: number; published: number; applications: number; viewings: number }

export default function AgentOverviewPage() {
  const { userId, profile, pro, proError } = useAgentAccount()
  const identity = agentIdentityInfo(profile)
  const proState = professionalState(pro)
  const proInfo = professionalInfo(proState)
  const ready = agentReadiness(identity.state, proState)
  const [counts, setCounts] = useState<Counts | null>(null)

  useEffect(() => {
    let alive = true
    const head = { count: 'exact' as const, head: true }
    Promise.all([
      supabase.from('listings').select('id', head).eq('agent_id', userId),
      supabase.from('listings').select('id', head).eq('agent_id', userId).eq('status', 'approved'),
      supabase.from('applications').select('id', head).eq('agent_id', userId),
      supabase.from('viewings').select('id', head).eq('agent_id', userId),
    ]).then(([a, b, c, d]) => {
      if (!alive) return
      if (a.error || b.error || c.error || d.error) { setCounts(null); return }
      setCounts({ submitted: a.count ?? 0, published: b.count ?? 0, applications: c.count ?? 0, viewings: d.count ?? 0 })
    })
    return () => { alive = false }
  }, [userId])

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24">
      <AgentPageHeader
        title={`Welcome, ${firstName(profile.full_name)}`}
        description="Your property workspace on EboHomes. Each property is still reviewed by EboHomes before it goes live."
      />

      {proError && (
        <Notice tone="warning" role="alert" title="We could not read your professional status">
          <p>{proError}</p>
        </Notice>
      )}

      <section aria-label="Account summary" className="grid gap-3 sm:grid-cols-2">
        <StatCard label="Identity verification" icon={ShieldCheck} value={<ToneBadge tone={identity.tone}>{identity.label}</ToneBadge>} hint={identity.text} href="/agent/profile" />
        <StatCard label="Professional account" icon={BadgeCheck} value={<ToneBadge tone={proInfo.tone}>{proInfo.label}</ToneBadge>} hint={proInfo.text} href="/agent/profile" />
      </section>

      <section aria-label="Activity" className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Properties" icon={Building2} value={counts ? `${counts.published} live of ${counts.submitted}` : null} hint="Published and submitted properties." href="/agent/properties" />
        <StatCard label="Applications" icon={FileText} value={counts ? String(counts.applications) : null} hint="Applications on your properties." href="/agent/applications" />
        <StatCard label="Viewings" icon={CalendarCheck} value={counts ? String(counts.viewings) : null} hint="Viewing requests on your properties." href="/agent/viewings" />
      </section>

      <section aria-label="Before you can submit properties" className="rounded-card border border-border bg-card p-5 shadow-rest">
        <h2 className="text-base font-bold text-foreground">Before you can submit properties</h2>
        <p className="mt-1 text-sm text-muted-foreground">Both steps are needed. They are separate from each other and from the review of any property.</p>
        <ul className="mt-2 divide-y divide-border">
          <RequirementRow done={ready.identityOk} label="Identity verified by EboHomes" detail={identity.label} href={ready.identityOk ? undefined : '/agent/profile'} hrefLabel="See what is needed" />
          <RequirementRow done={ready.professionalOk} label="Professional account approved" detail={proInfo.label} href={ready.professionalOk ? undefined : '/agent/profile'} hrefLabel="Open professional account" />
        </ul>
        {ready.ready && (
          <div className="mt-3">
            <Notice tone="success" role="status" title="Your account meets both requirements">
              <p>You can add properties. Each one still needs its own proof of authority and EboHomes approval.</p>
            </Notice>
          </div>
        )}
      </section>

      <nav aria-label="Quick links" className="grid gap-3 sm:grid-cols-3">
        <Link href="/agent/properties/new" className={quick}><PlusCircle size={18} className="text-primary" aria-hidden /> Add a property</Link>
        <Link href="/agent/properties" className={quick}><Building2 size={18} className="text-primary" aria-hidden /> My properties</Link>
        <Link href="/agent/profile" className={quick}><User size={18} className="text-primary" aria-hidden /> My profile</Link>
      </nav>
    </div>
  )
}
