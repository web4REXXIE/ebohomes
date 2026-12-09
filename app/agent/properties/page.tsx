'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, Plus, Pencil, ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAgentAccount } from '@/components/agent-account'
import { AgentPageHeader, PageError, PageLoading, PropertyStatusBadge } from '@/components/agent-ui'
import { EmptyState } from '@/components/trust-kit'
import { authorityStatusInfo } from '@/lib/listing-authority'

type Row = {
  id: string
  title: string | null
  status: string | null
  authority_status: string | null
  location_text: string | null
  price_monthly: number | null
  rejection_reason: string | null
  created_at: string | null
}

export default function AgentPropertiesPage() {
  const { userId } = useAgentAccount()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    const { data, error } = await supabase
      .from('listings')
      .select('id, title, status, authority_status, location_text, price_monthly, rejection_reason, created_at')
      .eq('agent_id', userId)
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) setFailed(true)
    else setRows((data ?? []) as Row[])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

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

      {loading ? (
        <PageLoading label="Loading your properties" />
      ) : failed ? (
        <PageError message="We could not load your properties." onRetry={() => { setLoading(true); void load() }} />
      ) : rows.length === 0 ? (
        <EmptyState icon={Building2} title="No properties yet">
          Add your first property. EboHomes reviews and publishes each one. You cannot publish a property yourself.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {rows.map((p) => {
            const auth = authorityStatusInfo(p.authority_status)
            const authDone = p.authority_status === 'accepted'
            return (
              <li key={p.id} className="space-y-3 rounded-card border border-border bg-card p-4 shadow-rest">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-foreground">{p.title || 'Untitled property'}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.location_text || 'No location'}
                      {p.price_monthly ? ` · ₦${Number(p.price_monthly).toLocaleString('en-NG')}/month` : ''}
                    </p>
                  </div>
                  <PropertyStatusBadge status={p.status} />
                </div>

                {p.status === 'rejected' && p.rejection_reason && (
                  <p className="rounded-md border border-border bg-secondary p-3 text-sm text-foreground">
                    <span className="font-semibold">EboHomes said:</span> {p.rejection_reason}
                  </p>
                )}

                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Authority check:</span> {auth.label}. {auth.detail}
                </p>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link
                    href={`/agent/properties/${p.id}`}
                    className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-semibold text-foreground"
                  >
                    <Pencil size={15} aria-hidden /> Edit details
                  </Link>
                  <Link
                    href={`/agent/authority/${p.id}`}
                    className={`focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold ${
                      authDone ? 'border border-border text-foreground' : 'bg-primary text-primary-foreground'
                    }`}
                  >
                    <ShieldCheck size={15} aria-hidden /> {authDone ? 'View authority' : 'Send proof of authority'}
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
