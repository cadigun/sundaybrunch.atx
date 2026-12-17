import { useState } from 'react'
import type { EventRecord } from '../types'

type Session = {
  id: string
  event_id: string
  event_title: string
  game_type: string
  state: { players: unknown[] }
  created_time: string
}

export function ScoringAdmin({
  events,
  sessions,
  store,
  onChanged,
}: {
  events: EventRecord[]
  sessions: Session[]
  store: 'local' | 'production'
  onChanged: () => void
}) {
  const [eventId, setEventId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [createdUrl, setCreatedUrl] = useState('')
  const existing = new Set(sessions.map((session) => session.event_id))

  const create = async () => {
    if (!eventId) return
    setBusy(true)
    setError('')
    setCreatedUrl('')
    try {
      const response = await fetch(`/admin/api/scoring?store=${store}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, game_type: 'pickleball' }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not create scoring session.')
      setCreatedUrl(sessionUrl(body.session.id, store))
      setEventId('')
      onChanged()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create scoring session.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="grid gap-5">
      <div className="rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="m-0 text-base font-semibold">Create a scoring session</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Choose an event to create its private pickleball score and scheduling page.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <select
            aria-label="Event"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="min-w-64 rounded border border-[var(--line)] bg-white px-3 py-2 text-sm"
          >
            <option value="">Choose an event…</option>
            {events
              .filter((event) => !existing.has(event.id))
              .map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} · {event.start_time}
                </option>
              ))}
          </select>
          <button
            disabled={!eventId || busy}
            onClick={() => void create()}
            className="rounded bg-[var(--ink)] px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {busy ? 'Creating…' : 'Create pickleball link'}
          </button>
        </div>
        {error && (
          <p role="alert" className="mb-0 text-sm text-red-700">
            {error}
          </p>
        )}
        {createdUrl && (
          <p className="mb-0 mt-3 break-all text-sm">
            Scoring link: <a href={createdUrl}>{createdUrl}</a>
          </p>
        )}
      </div>
      <div className="rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="m-0 text-base font-semibold">Scoring sessions</h2>
        {sessions.length ? (
          <ul className="mb-0 mt-3 divide-y divide-[var(--line)] p-0">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <strong className="block text-sm">{session.event_title}</strong>
                  <span className="text-xs text-[var(--muted)]">
                    Pickleball · {session.state.players.length} players
                  </span>
                </div>
                <a className="text-sm" href={sessionUrl(session.id, store)}>
                  Open scoring page →
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-0 mt-2 text-sm text-[var(--muted)]">No scoring sessions yet.</p>
        )}
      </div>
    </section>
  )
}

function sessionUrl(id: string, store: 'local' | 'production') {
  const origin = store === 'production' ? 'https://pasture.place' : 'http://localhost:5173'
  return `${origin}/p/${encodeURIComponent(id)}`
}
