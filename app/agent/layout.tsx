'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LayoutDashboard, Building2, PlusCircle, FileText, CalendarCheck, User, LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useNotifications } from '@/components/notification-provider'
import { AccountShell, navItemClass, type AccountNavGroup } from '@/components/account-shell'
import { AgentAccountProvider, type AgentAccount, type AgentProfile } from '@/components/agent-account'
import { PageError, ToneBadge } from '@/components/agent-ui'
import { professionalInfo, professionalState, type ProfessionalRecord } from '@/lib/agent-portal'

// The Agent Portal shell. Its own menu: nothing from the landlord menu is reachable from here.
// This layout only decides what to SHOW. The database is the real gate for every read and write.
// My Properties is "exact" so it does not also light up on Add Property (which lives under it).
const NAV_GROUPS: AccountNavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Overview', href: '/agent', icon: LayoutDashboard, exact: true },
      { label: 'My Properties', href: '/agent/properties', icon: Building2, exact: true },
      { label: 'Add Property', href: '/agent/properties/new', icon: PlusCircle },
    ],
  },
  {
    title: 'Enquiries',
    items: [
      { label: 'Applications', href: '/agent/applications', icon: FileText },
      { label: 'Viewings', href: '/agent/viewings', icon: CalendarCheck },
    ],
  },
  {
    title: 'Account',
    items: [{ label: 'My Profile', href: '/agent/profile', icon: User }],
  },
]

const PROFILE_COLUMNS =
  'id, role, full_name, avatar_url, phone, location, created_at, verified, verification_status, rejection_reason, account_type, cac_number, representative_name, representative_role, id_document_type, id_document_url, selfie_url'

type Loaded = { userId: string; profile: AgentProfile; pro: ProfessionalRecord; proError: string | null }
type FetchResult = { kind: 'redirect' } | { kind: 'error' } | { kind: 'ready'; data: Loaded }

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { unreadCount: unreadNotifs } = useNotifications()
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<Loaded | null>(null)

  // Reads the signed-in agent's own records. Returns what to do next instead of setting state itself.
  const fetchAccount = useCallback(async (): Promise<FetchResult> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.replace('/login?redirect=/agent')
        return { kind: 'redirect' }
      }
      const { data: profile, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', user.id).maybeSingle()
      if (error) throw error
      // Only agent accounts belong here. Everyone else goes home.
      if (!profile || profile.role !== 'agent') {
        router.replace('/')
        return { kind: 'redirect' }
      }
      const { data: proData, error: proError } = await supabase.rpc('professional_my')
      return {
        kind: 'ready',
        data: {
          userId: user.id,
          profile: profile as unknown as AgentProfile,
          pro: proError ? { found: false } : ((proData ?? { found: false }) as ProfessionalRecord),
          proError: proError ? proError.message : null,
        },
      }
    } catch (err) {
      console.error('Agent portal access check failed:', err)
      return { kind: 'error' }
    }
  }, [router])

  const apply = useCallback((r: FetchResult, silent: boolean) => {
    if (r.kind === 'ready') {
      setData(r.data)
      setStatus('ready')
    } else if (r.kind === 'error' && !silent) {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAccount().then((r) => {
      if (!cancelled) apply(r, false)
    })
    return () => {
      cancelled = true
    }
  }, [fetchAccount, apply])

  const retry = () => {
    setStatus('loading')
    fetchAccount().then((r) => apply(r, false))
  }

  // Pages call this after they change something, so the menu and cards refresh without the full-screen spinner.
  const reload = useCallback(async () => {
    apply(await fetchAccount(), true)
  }, [fetchAccount, apply])

  const account: AgentAccount | null = useMemo(
    () => (data ? { ...data, reload } : null),
    [data, reload],
  )

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <PageError message="We could not open your agent workspace. Check your connection and try again." onRetry={retry} />
      </div>
    )
  }

  if (status === 'loading' || !account) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-label="Loading your agent workspace">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  const displayName = account.profile.full_name ?? 'Agent'
  const proInfo = professionalInfo(professionalState(account.pro))

  return (
    <AccountShell
      groups={NAV_GROUPS}
      navLabel="Agent menu"
      menuButtonLabel="Open menu"
      mobileHomeHref="/agent"
      identity={{
        name: displayName,
        roleLabel: 'Agent',
        fallbackInitial: displayName[0]?.toUpperCase() ?? 'A',
        avatarUrl: account.profile.avatar_url,
        href: '/agent/profile',
      }}
      badges={{
        notifications: { count: unreadNotifs, label: (n) => `${n} unread ${n === 1 ? 'notification' : 'notifications'}` },
      }}
      unreadNotifs={unreadNotifs}
      navFooter={
        <button
          type="button"
          onClick={handleLogout}
          className={`${navItemClass} w-full justify-start text-muted-foreground hover:bg-secondary/50 hover:text-foreground`}
        >
          <span className="flex items-center gap-3">
            <LogOut size={17} aria-hidden />
            Logout
          </span>
        </button>
      }
      sidebarPromo={
        <div className="m-3 rounded-card border border-border bg-card p-4">
          <p className="text-xs font-semibold text-muted-foreground">Professional account</p>
          <div className="mt-2">
            <ToneBadge tone={proInfo.tone}>{proInfo.label}</ToneBadge>
          </div>
          <Link href="/agent/profile" className="focus-ring mt-3 inline-flex min-h-11 items-center text-xs font-bold text-primary underline underline-offset-4">
            View account status
          </Link>
        </div>
      }
    >
      <AgentAccountProvider value={account}>{children}</AgentAccountProvider>
    </AccountShell>
  )
}
