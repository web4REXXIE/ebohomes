// SERVER ONLY. Shared by API routes that need a signed-in user. Never import from a 'use client' file.
// Neutral helpers: they are not tied to any one feature (payments, authority, documents, inspections).
import { NextResponse } from 'next/server'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export const fail = (error: string, status: number, extra?: Record<string, unknown>) =>
  NextResponse.json({ error, ...extra }, { status })

export async function authUser(req: Request): Promise<{ db: SupabaseClient; user: User } | { res: NextResponse }> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return { res: fail('Sign in first.', 401) }
  const db = getSupabaseAdmin()
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) return { res: fail('Sign in first.', 401) }
  return { db, user: data.user }
}
