import { useState } from 'react'
import { formatDate } from '../lib/format'
import type { WaitlistSignup } from '../types'

export const WaitlistTable = ({
  signups,
  store,
  onDeleted,
}: {
  signups: WaitlistSignup[]
  store: 'local' | 'production'
  onDeleted: (key: string) => void
}) => {
  const [deletingEmail, setDeletingEmail] = useState<string | null>(null)
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null)
  const [error, setError] = useState('')

  const deleteSignup = async (signup: WaitlistSignup) => {
    const key = signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`
    setDeletingEmail(key)
    setError('')
    try {
      const response = await fetch(`/admin/api/waitlist?store=${store}&key=${encodeURIComponent(key)}`, {
        method: 'DELETE',
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not delete waitlist entry.')
      onDeleted(key)
      setConfirmingKey(null)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete waitlist entry.')
    } finally {
      setDeletingEmail(null)
    }
  }

  return (
    <section className="grid gap-5">
      <header className="flex items-center justify-between rounded-[8px] border border-[var(--line)] bg-white px-5 py-4">
        <div className="flex items-baseline gap-3">
          <strong
            className={`text-[36px] font-semibold leading-none tracking-[-0.08em] text-[var(--ink)]
              max-[680px]:text-[30px]`}
          >
            {signups.length}
          </strong>
          <span className="font-mono text-[10px] uppercase tracking-[0.09em] text-[var(--muted)]">Signups</span>
        </div>
      </header>
      {!signups.length ? (
        <p
          className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
            text-[12px] [&.error]:text-[color:#333] empty`}
        >
          No waitlist signups found.
        </p>
      ) : (
        <div className="[overflow-x:auto] border-[0] rounded-[0] bg-transparent">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Email
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  City
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Instagram
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Source
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Submitted
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {signups.map((signup) => (
                <tr key={signup.kv_key ?? `${signup.email}-${signup.submitted_at}`}>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    <strong className="font-semibold text-[var(--ink)]">{signup.email || 'No email provided'}</strong>
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {signup.city || '—'}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {signup.instagram ? `@${signup.instagram}` : '—'}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {signup.source ?? 'website'}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {formatDate(signup.submitted_at)}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 text-right align-middle">
                    {confirmingKey === (signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`) ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-[9px] text-red-700">Delete?</span>
                        <button
                          type="button"
                          disabled={deletingEmail === (signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`)}
                          onClick={() => void deleteSignup(signup)}
                          className="font-mono text-[9px] text-red-700 underline"
                        >
                          {deletingEmail === (signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`)
                            ? 'Deleting…'
                            : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingKey(null)}
                          className="font-mono text-[9px] text-stone-600 underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        className={`inline-flex items-center gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2]
                          rounded-[4px] text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
                          [&:hover:not(:disabled)]:border-[color:#999] [&:hover:not(:disabled)]:text-[color:#111]
                          [&:hover:not(:disabled)]:bg-[#f7f7f7] [&_svg]:w-[12px] [&_svg]:h-[12px] [&_svg]:[fill:none]
                          [&_svg]:[stroke:currentColor] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]
                          [&_svg]:[stroke-width:1.5] [&:disabled]:cursor-wait [&:disabled]:opacity-[0.5]`}
                        type="button"
                        aria-label={`Delete waitlist entry for ${signup.email || 'missing email'}`}
                        title={`Delete ${signup.email || 'waitlist entry'}`}
                        disabled={deletingEmail === (signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`)}
                        onClick={() => setConfirmingKey(signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`)}
                      >
                        <TrashIcon />
                        <span>
                          {deletingEmail === (signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`)
                            ? 'Deleting'
                            : 'Delete'}
                        </span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {error && (
        <p className="m-0 text-[12px] text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

function TrashIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16">
      <path d="M2.75 4.25h10.5M6 4.25V2.75h4v1.5m2.25 0-.6 8.5H4.35l-.6-8.5m3.5 2.25v4m3.5-4v4" />
    </svg>
  )
}
