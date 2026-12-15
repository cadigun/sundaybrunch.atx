import type { EventRecord } from '../types'
import { generateIdToken } from '../lib/ids'
import { jsonHeaders, selectEventsDatabase, type Env } from './shared'

type EventRow = Omit<EventRecord, 'tags'>
type EventTagRow = EventRow & { tag: string | null }

const statuses: EventRecord['status'][] = ['pending', 'open', 'closed']

export async function handleEventsApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  const eventPath = url.pathname.match(/^\/api\/events\/([^/]+)$/)
  if (url.pathname !== '/api/events' && !eventPath) return null
  const database = selectEventsDatabase(env, url.searchParams.get('store'))

  if (eventPath) {
    let id: string
    try {
      id = decodeURIComponent(eventPath[1])
    } catch {
      return Response.json({ error: 'Invalid event ID.' }, { status: 400, headers: jsonHeaders })
    }
    if (request.method === 'PATCH') return updateEvent(request, database, id)
    if (request.method === 'DELETE') return deleteEvent(database, id)
    return new Response('Method not allowed', { status: 405 })
  }

  if (request.method !== 'GET' && request.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  if (request.method === 'POST') {
    const body: unknown = await request.json().catch(() => null)
    if (!isEventDraft(body)) {
      return Response.json(
        { error: 'Add a title, start time, location, and region code, and choose a valid status.' },
        { status: 400, headers: jsonHeaders },
      )
    }

    try {
      const id = generateIdToken(10)
      const tags = [
        ...new Set(
          (Array.isArray(body.tags) ? body.tags : [])
            .filter((tag): tag is string => typeof tag === 'string')
            .map((tag) => tag.trim().toLowerCase())
            .filter(Boolean),
        ),
      ]
      const statements = [
        database
          .prepare(
            `INSERT INTO events (id, title, description, start_time, location, short_location, region_code, status, url, url_label)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            id,
            body.title.trim(),
            typeof body.description === 'string' ? body.description.trim() : '',
            body.start_time.trim(),
            body.location.trim(),
            typeof body.short_location === 'string' ? body.short_location.trim() : '',
            body.region_code.trim().toLowerCase(),
            body.status,
            typeof body.url === 'string' ? body.url.trim() || null : null,
            typeof body.url_label === 'string' ? body.url_label.trim() || null : null,
          ),
        ...tags.map((tag) => database.prepare('INSERT INTO event_tags (event_id, tag) VALUES (?, ?)').bind(id, tag)),
      ]
      await database.batch(statements)

      const saved = await database
        .prepare(
          `SELECT id, created_time, updated_time, title, description, start_time, location, short_location,
          region_code, status, url, url_label
         FROM events WHERE id = ?`,
        )
        .bind(id)
        .first<EventRow>()
      if (!saved) throw new Error('Created event could not be read back.')
      return Response.json({ event: { ...saved, url: saved.url ?? '', tags } }, { status: 201, headers: jsonHeaders })
    } catch {
      return Response.json({ error: 'Could not create event.' }, { status: 500, headers: jsonHeaders })
    }
  }

  try {
    const result = await database
      .prepare(
        `SELECT events.id, events.created_time, events.updated_time, events.title, events.description,
        events.start_time, events.location, events.short_location, events.region_code, events.status,
        events.url, events.url_label, event_tags.tag
       FROM events
       LEFT JOIN event_tags ON event_tags.event_id = events.id
       ORDER BY events.start_time ASC, events.id ASC, event_tags.tag ASC`,
      )
      .all<EventTagRow>()
    const byId = new Map<string, EventRecord>()
    for (const row of result.results ?? []) {
      let event = byId.get(row.id)
      if (!event) {
        event = { ...row, url: row.url ?? '', tags: [] }
        byId.set(row.id, event)
      }
      if (row.tag) event.tags.push(row.tag)
    }
    return Response.json({ events: [...byId.values()] }, { headers: jsonHeaders })
  } catch {
    return Response.json({ error: 'Could not load events.' }, { status: 500, headers: jsonHeaders })
  }
}

async function updateEvent(request: Request, database: D1Database, id: string) {
  const body: unknown = await request.json().catch(() => null)
  if (!isEventDraft(body)) {
    return Response.json(
      { error: 'Add a title, start time, location, and region code, and choose a valid status.' },
      { status: 400, headers: jsonHeaders },
    )
  }
  try {
    const existing = await database.prepare('SELECT id FROM events WHERE id = ?').bind(id).first<{ id: string }>()
    if (!existing) return Response.json({ error: 'Event not found.' }, { status: 404, headers: jsonHeaders })

    const tags = normalizeTags(body.tags)
    await database.batch([
      database
        .prepare(
          `UPDATE events SET title = ?, description = ?, start_time = ?, location = ?, short_location = ?,
          region_code = ?, status = ?, url = ?, url_label = ?,
          updated_time = CURRENT_TIMESTAMP WHERE id = ?`,
        )
        .bind(
          body.title.trim(),
          typeof body.description === 'string' ? body.description.trim() : '',
          body.start_time.trim(),
          body.location.trim(),
          typeof body.short_location === 'string' ? body.short_location.trim() : '',
          body.region_code.trim().toLowerCase(),
          body.status,
          typeof body.url === 'string' ? body.url.trim() || null : null,
          typeof body.url_label === 'string' ? body.url_label.trim() || null : null,
          id,
        ),
      database.prepare('DELETE FROM event_tags WHERE event_id = ?').bind(id),
      ...tags.map((tag) => database.prepare('INSERT INTO event_tags (event_id, tag) VALUES (?, ?)').bind(id, tag)),
    ])

    const saved = await database
      .prepare(
        `SELECT id, created_time, updated_time, title, description, start_time, location, short_location,
        region_code, status, url, url_label FROM events WHERE id = ?`,
      )
      .bind(id)
      .first<EventRow>()
    if (!saved) throw new Error('Updated event could not be read back.')
    return Response.json({ event: { ...saved, url: saved.url ?? '', tags } }, { headers: jsonHeaders })
  } catch {
    return Response.json({ error: 'Could not update event.' }, { status: 500, headers: jsonHeaders })
  }
}

async function deleteEvent(database: D1Database, id: string) {
  try {
    const result = await database.prepare('DELETE FROM events WHERE id = ?').bind(id).run()
    if (!result.meta.changes) return Response.json({ error: 'Event not found.' }, { status: 404, headers: jsonHeaders })
    return Response.json({ ok: true }, { headers: jsonHeaders })
  } catch {
    return Response.json({ error: 'Could not delete event.' }, { status: 500, headers: jsonHeaders })
  }
}

function normalizeTags(value: unknown) {
  return [
    ...new Set(
      (Array.isArray(value) ? value : [])
        .filter((tag): tag is string => typeof tag === 'string')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ]
}

function isEventDraft(value: unknown): value is {
  title: string
  description?: unknown
  start_time: string
  location: string
  short_location?: unknown
  region_code: string
  status: EventRecord['status']
  tags?: unknown
  url?: string
  url_label?: unknown
} {
  if (!value || typeof value !== 'object') return false
  const draft = value as Record<string, unknown>
  return (
    typeof draft.title === 'string' &&
    !!draft.title.trim() &&
    typeof draft.start_time === 'string' &&
    !!draft.start_time.trim() &&
    typeof draft.location === 'string' &&
    !!draft.location.trim() &&
    typeof draft.region_code === 'string' &&
    !!draft.region_code.trim() &&
    (draft.url === undefined || typeof draft.url === 'string') &&
    statuses.includes(draft.status as EventRecord['status'])
  )
}
