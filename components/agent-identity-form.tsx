'use client'

import { useState } from 'react'
import { Camera, Check, Loader2, Upload } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  OWNERSHIP_BUCKET,
  OWNERSHIP_ACCEPT,
  validateOwnershipFile,
  buildOwnershipPath,
  isValidOwnershipPath,
} from '@/lib/ownership-docs'
import { IdTypePicker } from '@/components/verification-ui'
import { Notice } from '@/components/trust-kit'
import { useAgentAccount } from '@/components/agent-account'
import { agentIdentityMissing } from '@/lib/agent-portal'

const field =
  'focus-ring w-full min-h-12 rounded-lg border-2 border-border bg-card px-4 py-3 text-base text-foreground transition-colors focus:border-primary disabled:opacity-60'
const lbl = 'mb-2 block text-sm font-semibold text-foreground'

type Kind = 'id' | 'selfie'

// Sends an agent's ID and selfie for EboHomes review. Same upload and save steps as the landlord "Get verified" page:
// files go to the private ownership-docs bucket under the agent's own folder, then the agent's own profile row is saved
// with status 'pending'. The database only lets a person set 'pending' themselves. Only an administrator can verify.
// Business name and address are NOT asked for agents.
export function AgentIdentityForm() {
  const { userId, profile, reload } = useAgentAccount()
  const [accountType, setAccountType] = useState(profile.account_type === 'company' ? 'company' : 'individual')
  const [cac, setCac] = useState(profile.cac_number ?? '')
  const [repName, setRepName] = useState(profile.representative_name ?? '')
  const [repRole, setRepRole] = useState(profile.representative_role ?? '')
  const [idType, setIdType] = useState(profile.id_document_type ?? '')
  const [idPath, setIdPath] = useState('')
  const [selfiePath, setSelfiePath] = useState('')
  const [idName, setIdName] = useState('')
  const [selfieName, setSelfieName] = useState('')
  const [uploading, setUploading] = useState<Kind | ''>('')
  const [fileErr, setFileErr] = useState<Partial<Record<Kind, string>>>({})
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const missing = agentIdentityMissing({
    account_type: accountType,
    cac_number: cac,
    representative_name: repName,
    representative_role: repRole,
    id_document_type: idType,
    id_document_url: idPath,
    selfie_url: selfiePath,
  })
  const canSubmit = missing.length === 0 && consent && !busy && uploading === ''

  async function pick(e: React.ChangeEvent<HTMLInputElement>, kind: Kind) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setFileErr((p) => ({ ...p, [kind]: '' }))
    const bad = validateOwnershipFile(file)
    if (bad) {
      setFileErr((p) => ({ ...p, [kind]: bad }))
      input.value = ''
      return
    }
    setUploading(kind)
    const path = buildOwnershipPath(userId, kind === 'id' ? 'govid' : 'selfie', file)
    const { error } = await supabase.storage.from(OWNERSHIP_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
    setUploading('')
    input.value = ''
    if (error) {
      setFileErr((p) => ({ ...p, [kind]: 'Upload failed: ' + error.message }))
      return
    }
    if (kind === 'id') {
      setIdPath(path)
      setIdName(file.name)
    } else {
      setSelfiePath(path)
      setSelfieName(file.name)
    }
  }

  function remove(kind: Kind) {
    if (kind === 'id') {
      setIdPath('')
      setIdName('')
    } else {
      setSelfiePath('')
      setSelfieName('')
    }
  }

  async function submit() {
    setErr(null)
    if (!isValidOwnershipPath(idPath, userId) || !isValidOwnershipPath(selfiePath, userId)) {
      setErr('One of your uploaded files is invalid. Remove it and upload it again.')
      return
    }
    setBusy(true)
    const company = accountType === 'company'
    // Ask for the saved row back. A save that changes nothing is not reported as success.
    const { data: saved, error } = await supabase
      .from('profiles')
      .update({
        account_type: accountType,
        cac_number: company ? cac.trim() || null : null,
        representative_name: company ? repName.trim() : null,
        representative_role: company ? repRole.trim() : null,
        id_document_type: idType,
        id_document_url: idPath,
        selfie_url: selfiePath,
        verification_status: 'pending',
      })
      .eq('id', userId)
      .select('id')
    setBusy(false)
    if (error) {
      setErr('Could not send: ' + error.message)
      return
    }
    if (!saved || saved.length === 0) {
      setErr('Your details were not saved. Sign out, sign back in and try again. If it still happens, contact EboHomes.')
      return
    }
    await reload()
  }

  const upload = (kind: Kind, title: string, hint: string, accept: string, name: string, done: boolean) => {
    const id = `agent-${kind}`
    return (
      <div>
        <p className="mb-1 text-sm font-bold text-foreground">{title}</p>
        <p id={`${id}-hint`} className="mb-3 text-sm text-muted-foreground">{hint}</p>
        {done ? (
          <div className="flex items-center justify-between gap-3 rounded-card border-2 border-success/40 bg-success-soft p-4">
            <span className="flex min-w-0 items-center gap-3 text-sm font-semibold text-foreground">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-white"><Check size={16} aria-hidden /></span>
              <span className="truncate">{name || 'Uploaded'}</span>
            </span>
            <button type="button" onClick={() => remove(kind)} className="focus-ring min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-destructive">
              Remove<span className="sr-only"> {title}</span>
            </button>
          </div>
        ) : (
          <label htmlFor={id} className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-primary/30 bg-primary/[0.03] p-5 text-center focus-within:ring-4 focus-within:ring-primary/20">
            {uploading === kind ? (
              <span className="flex items-center gap-2 text-sm font-semibold text-primary" role="status">
                <Loader2 size={18} className="animate-spin" aria-hidden /> Uploading...
              </span>
            ) : (
              <>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  {kind === 'selfie' ? <Camera size={20} aria-hidden /> : <Upload size={20} aria-hidden />}
                </span>
                <span className="text-sm font-bold text-foreground">{kind === 'selfie' ? 'Take or choose a selfie' : 'Choose your ID photo'}</span>
                <span className="text-xs text-muted-foreground">{kind === 'selfie' ? 'JPG, PNG or WEBP' : 'JPG, PNG, WEBP or PDF'}</span>
              </>
            )}
            <input id={id} type="file" accept={accept} capture={kind === 'selfie' ? 'user' : undefined} onChange={(e) => pick(e, kind)} disabled={uploading !== ''} aria-describedby={`${id}-hint`} className="sr-only" />
          </label>
        )}
        {fileErr[kind] && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{fileErr[kind]}</p>}
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (canSubmit) submit()
      }}
      className="space-y-5"
    >
      <fieldset>
        <legend className={lbl}>Are you registering as</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { v: 'individual', l: 'An individual agent' },
            { v: 'company', l: 'A registered company' },
          ].map((o) => (
            <label key={o.v} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 px-4 text-sm font-semibold ${accountType === o.v ? 'border-primary bg-primary/[0.04]' : 'border-border bg-card'}`}>
              <input type="radio" name="agent-account-type" value={o.v} checked={accountType === o.v} onChange={() => setAccountType(o.v)} className="h-4 w-4" />
              {o.l}
            </label>
          ))}
        </div>
      </fieldset>

      {accountType === 'company' && (
        <div className="space-y-4">
          <div>
            <label htmlFor="ag-cac" className={lbl}>CAC registration number</label>
            <input id="ag-cac" className={field} value={cac} onChange={(e) => setCac(e.target.value)} maxLength={40} />
          </div>
          <div>
            <label htmlFor="ag-rep" className={lbl}>Representative full name</label>
            <input id="ag-rep" className={field} value={repName} onChange={(e) => setRepName(e.target.value)} maxLength={120} />
          </div>
          <div>
            <label htmlFor="ag-role" className={lbl}>Their role in the company</label>
            <input id="ag-role" className={field} value={repRole} onChange={(e) => setRepRole(e.target.value)} maxLength={80} />
          </div>
        </div>
      )}

      <IdTypePicker value={idType} onChange={setIdType} />
      {upload('id', 'Photo of your government ID', 'Clear photo, all four corners visible, nothing covered.', OWNERSHIP_ACCEPT, idName, idPath !== '')}
      {upload('selfie', 'Selfie holding the same ID', 'Your face and the ID must both be clear.', 'image/jpeg,image/png,image/webp', selfieName, selfiePath !== '')}

      <label className="flex items-start gap-3 text-sm text-foreground">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
        <span>I confirm these documents are mine and genuine. EboHomes may check them.</span>
      </label>

      {missing.length > 0 && (
        <p className="text-sm text-muted-foreground">Still needed: {missing.join(', ')}.</p>
      )}
      {err && (
        <Notice tone="danger" role="alert">
          <p>{err}</p>
        </Notice>
      )}
      <button
        type="submit"
        disabled={!canSubmit}
        className="focus-ring inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground disabled:opacity-50 sm:w-auto"
      >
        {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
        Send for review
      </button>
    </form>
  )
          }
