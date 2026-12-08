'use client'

import { createContext, useContext } from 'react'
import type { IdentityFields, ProfessionalRecord } from '@/lib/agent-portal'

// The signed-in agent's own records, loaded once by app/agent/layout.tsx and shared with every agent page.
export type AgentProfile = IdentityFields & {
  id: string
  full_name: string | null
  avatar_url: string | null
  phone: string | null
  location: string | null
  created_at: string | null
  rejection_reason: string | null
}

export type AgentAccount = {
  userId: string
  profile: AgentProfile
  pro: ProfessionalRecord
  // Set when the professional record could not be read. The pages say so instead of guessing.
  proError: string | null
  // Re-reads the records without showing the full-screen spinner.
  reload: () => Promise<void>
}

const AgentAccountContext = createContext<AgentAccount | null>(null)

export const AgentAccountProvider = AgentAccountContext.Provider

export function useAgentAccount(): AgentAccount {
  const value = useContext(AgentAccountContext)
  if (!value) throw new Error('useAgentAccount must be used inside the agent layout')
  return value
}
