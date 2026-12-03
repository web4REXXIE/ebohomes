import { NextResponse } from 'next/server'
import { authUser } from '@/lib/user-auth-server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store' } })
const userFacing = (c?: string) => c === '22023' || c === '42501' || c === 'P0002'

// GET -> the person's latest deletion request (or null).
export async function GET(req: Request) {
  const u = await authUser(req)
  if (!u) return json({ error: 'Sign in first.' }, 401)
  const { data, error } = await u.db.rpc('eb_my_account_deletion')
  if (error) return json({ error: 'Could not load your request.' }, 500)
  return json({ request: data ?? null })
}

// POST { action: 'request', reason? } | { action: 'cancel' }
export async function POST(req: Request) {
  const u = await authUser(req)
  if (!u) return json({ error: 'Sign in first.' }, 401)
  let body: any
  try { body = await req.json() } catch { return json({ error: 'Invalid request.' }, 400) }

  if (body?.action === 'cancel') {
    const { error } = await u.db.rpc('eb_cancel_account_deletion')
    if (error) return userFacing(error.code) ? json({ error: error.message }, 409) : json({ error: 'Could not cancel. Try again.' }, 500)
    return json({ ok: true })
  }

  if (body?.action !== 'request') return json({ error: 'Invalid request.' }, 400)
  const reason = typeof body.reason === 'string' ? body.reason.slice(0, 500) : null
  const { data, error } = await u.db.rpc('eb_request_account_deletion', { p_reason: reason })
  if (error) {
    if (userFacing(error.code)) return json({ error: error.message }, 409)
    console.error('account deletion request failed:', error.code)
    return json({ error: 'Could not send your request. Nothing was changed.' }, 500)
  }
  return json({ ok: true, id: data?.id ?? null })
}
