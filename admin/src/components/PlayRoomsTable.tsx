import { useState, type FormEvent } from 'react'
import { formatDate } from '../lib/format'

export type PlayRoom = {
  id: string
  title: string
  sport: string
  scoring_system: string
  court_count: number
  target_games: number
  created_at: string
  expires_at: string
  player_count: number
  current_round: number
  completed_games: number
  scheduled_games: number
}

export function PlayRoomsTable({
  rooms,
  store,
  onDeleted,
}: {
  rooms: PlayRoom[]
  store: 'local' | 'production'
  onDeleted: (roomId: string) => void
}) {
  const [copied, setCopied] = useState('')
  const [passwordRoomId, setPasswordRoomId] = useState('')
  const [password, setPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  const [pendingDeleteRoomId, setPendingDeleteRoomId] = useState('')
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteMessage, setDeleteMessage] = useState('')
  const pendingDeleteRoom = rooms.find((room) => room.id === pendingDeleteRoomId)
  const roomUrl = (id: string) =>
    `${store === 'production' ? 'https://pasture.place' : 'http://localhost:5173'}/play/${encodeURIComponent(id)}`

  const copyRoom = async (room: PlayRoom) => {
    try {
      await navigator.clipboard.writeText(roomUrl(room.id))
      setCopied(room.id)
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied(`${room.id}:error`)
      window.setTimeout(() => setCopied(''), 1600)
    }
  }

  const deleteRoom = async () => {
    if (!pendingDeleteRoom) return
    const room = pendingDeleteRoom
    setDeleteBusy(true)
    setDeleteMessage('')
    try {
      const response = await fetch(`/admin/api/play/${encodeURIComponent(room.id)}?store=${store}`, {
        method: 'DELETE',
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error ?? 'Could not delete the game.')
      onDeleted(room.id)
      setPendingDeleteRoomId('')
      setDeleteMessage(`Deleted “${room.title}”.`)
    } catch (error) {
      setDeleteMessage(error instanceof Error ? error.message : 'Could not delete the game.')
    } finally {
      setDeleteBusy(false)
    }
  }

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!passwordRoomId) return
    setPasswordBusy(true)
    setPasswordMessage('')
    try {
      const response = await fetch(`/admin/api/play/${encodeURIComponent(passwordRoomId)}/password?store=${store}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not update host password.')
      setPasswordRoomId('')
      setPassword('')
      setPasswordMessage(`Password updated for ${passwordRoomId}.`)
    } catch (error) {
      setPasswordMessage(error instanceof Error ? error.message : 'Could not update host password.')
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <section className="grid gap-3 pb-[42px]">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="m-0 text-base font-semibold">Open Play</h2>
          <p className="mb-0 mt-1 text-xs text-[var(--muted)]">Self-serve game rooms created from the Play page.</p>
        </div>
        <a
          href={store === 'production' ? 'https://pasture.place/play' : 'http://localhost:5173/play'}
          target="_blank"
          rel="noreferrer"
          className="whitespace-nowrap text-xs text-[var(--ink)] underline underline-offset-2"
        >
          Create a room →
        </a>
      </div>

      {pendingDeleteRoom && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 px-3 py-3">
          <p className="m-0 text-xs text-red-950">
            Delete <strong>{pendingDeleteRoom.title}</strong>? This also removes its players and game history.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={deleteBusy}
              onClick={() => void deleteRoom()}
              className="rounded border border-red-800 bg-red-800 px-3 py-1.5 text-xs text-white disabled:opacity-50"
            >
              {deleteBusy ? 'Deleting…' : 'Delete game'}
            </button>
            <button
              type="button"
              disabled={deleteBusy}
              onClick={() => setPendingDeleteRoomId('')}
              className={`rounded border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-700
              disabled:opacity-50`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {deleteMessage && (
        <p className="m-0 text-xs text-[var(--muted)]" role={pendingDeleteRoom ? 'alert' : 'status'}>
          {deleteMessage}
        </p>
      )}

      {!rooms.length ? (
        <p className="m-0 border-t border-[var(--line)] py-[18px] text-[12px] text-[var(--muted)]">
          No Open Play rooms yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full border-collapse text-left text-[11px]">
            <thead>
              <tr>
                {[
                  'Room',
                  'Status',
                  'Players',
                  'Courts',
                  'Round',
                  'Games',
                  'Expires',
                  'Link',
                  'Host password',
                  'Actions',
                ].map((heading) => (
                  <th
                    key={heading}
                    className={`border-b border-[#c9c9c9] px-[9px] py-[8px] font-mono text-[9px] uppercase
                      tracking-[0.07em] text-[var(--muted)]`}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => {
                const expired = Date.parse(room.expires_at) <= Date.now()
                return (
                  <tr key={room.id}>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle">
                      <strong className="block font-semibold text-[var(--ink)]">{room.title}</strong>
                      <span className="font-mono text-[9px] text-stone-500">{room.id}</span>
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle">
                      <span
                        className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase ${
                          expired
                            ? 'border-stone-200 bg-stone-50 text-stone-600'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          }`}
                      >
                        {expired ? 'Expired' : room.scheduled_games ? 'In play' : 'Open'}
                      </span>
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                      {room.player_count} · {room.target_games} games each
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                      {room.court_count}
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                      {room.current_round || '—'}
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                      {room.completed_games} complete{room.scheduled_games ? ` · ${room.scheduled_games} live` : ''}
                    </td>
                    <td className="whitespace-nowrap border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                      {formatDate(room.expires_at)}
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle">
                      <div className="flex items-center gap-2">
                        <a
                          className="whitespace-nowrap text-stone-900 underline underline-offset-2"
                          href={roomUrl(room.id)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open
                        </a>
                        <button
                          type="button"
                          onClick={() => void copyRoom(room)}
                          className={`whitespace-nowrap rounded border border-stone-200 bg-white px-2 py-1 font-mono
                            text-[9px] text-stone-600 hover:border-stone-400`}
                        >
                          {copied === room.id ? 'Copied' : copied === `${room.id}:error` ? 'Copy failed' : 'Copy link'}
                        </button>
                      </div>
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle">
                      {passwordRoomId === room.id ? (
                        <form onSubmit={updatePassword} className="flex items-center gap-1.5">
                          <input
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            required
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            aria-label={`New host password for ${room.title}`}
                            placeholder="New password"
                            className="w-32 rounded border border-stone-300 px-2 py-1 text-[10px]"
                          />
                          <button
                            type="submit"
                            disabled={passwordBusy}
                            className={`whitespace-nowrap rounded border border-stone-300 bg-white px-2 py-1 font-mono
                              text-[9px] text-stone-700 disabled:opacity-50`}
                          >
                            {passwordBusy ? 'Saving…' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={passwordBusy}
                            onClick={() => {
                              setPasswordRoomId('')
                              setPassword('')
                              setPasswordMessage('')
                            }}
                            className="font-mono text-[9px] text-stone-500 underline"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordRoomId(room.id)
                            setPassword('')
                            setPasswordMessage('')
                          }}
                          className="whitespace-nowrap text-stone-900 underline underline-offset-2"
                        >
                          Set password
                        </button>
                      )}
                    </td>
                    <td className="border-t border-[#dedede] px-[9px] py-3 align-middle">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteMessage('')
                          setPendingDeleteRoomId(room.id)
                        }}
                        className="whitespace-nowrap text-red-800 underline underline-offset-2"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {passwordMessage && (
        <p className="m-0 text-xs text-[var(--muted)]" role="status">
          {passwordMessage}
        </p>
      )}
    </section>
  )
}
