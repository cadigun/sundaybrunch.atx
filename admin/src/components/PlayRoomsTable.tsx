import { useState } from 'react'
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

export function PlayRoomsTable({ rooms, store }: { rooms: PlayRoom[]; store: 'local' | 'production' }) {
  const [copied, setCopied] = useState('')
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

      {!rooms.length ? (
        <p className="m-0 border-t border-[var(--line)] py-[18px] text-[12px] text-[var(--muted)]">
          No Open Play rooms yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full border-collapse text-left text-[11px]">
            <thead>
              <tr>
                {['Room', 'Status', 'Players', 'Courts', 'Round', 'Games', 'Expires', 'Link'].map((heading) => (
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
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
