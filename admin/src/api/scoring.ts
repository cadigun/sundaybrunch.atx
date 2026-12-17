import { generateIdToken } from '../lib/ids'
import { jsonHeaders, selectEventsDatabase, type Env } from './shared'

type Player = { id: string; name: string; groupId: string; active: boolean; targetGames: number; playedGames: number }
type CourtGroup = { id: string; name: string }
type Match = {
  id: string
  groupId: string
  players: string[]
  status: 'scheduled' | 'completed' | 'cancelled'
  scores?: [number, number]
}
type SessionState = { defaultGames: number; players: Player[]; groups: CourtGroup[]; matches: Match[] }

export async function handleScoringApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  if (url.pathname !== '/api/scoring') return null
  const db = selectEventsDatabase(env, url.searchParams.get('store'))
  if (request.method === 'GET') {
    try {
      const result = await db
        .prepare(
          `SELECT s.id, s.event_id, s.game_type, s.state_json, s.created_time,
        e.title AS event_title FROM scoring_sessions s JOIN events e ON e.id = s.event_id ORDER BY s.updated_time DESC`,
        )
        .all<any>()
      return Response.json(
        {
          sessions: (result.results ?? []).map((row: any) => ({
            id: row.id,
            event_id: row.event_id,
            event_title: row.event_title,
            game_type: row.game_type,
            state: JSON.parse(row.state_json),
            created_time: row.created_time,
          })),
        },
        { headers: jsonHeaders },
      )
    } catch {
      return Response.json(
        { error: 'Could not load scoring sessions. Apply the scoring migration first.' },
        { status: 500, headers: jsonHeaders },
      )
    }
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const body = (await request.json().catch(() => null)) as { event_id?: unknown; game_type?: unknown } | null
  if (!body || typeof body.event_id !== 'string' || !body.event_id.trim() || body.game_type !== 'pickleball') {
    return Response.json({ error: 'Choose an event and a supported game type.' }, { status: 400, headers: jsonHeaders })
  }
  try {
    const event = await db.prepare('SELECT id FROM events WHERE id = ?').bind(body.event_id).first()
    if (!event) return Response.json({ error: 'Event not found.' }, { status: 404, headers: jsonHeaders })
    const id = generateIdToken(24)
    const state: SessionState = {
      defaultGames: 6,
      players: [],
      groups: [{ id: generateIdToken(8), name: 'Court 1' }],
      matches: [],
    }
    await db
      .prepare('INSERT INTO scoring_sessions (id, event_id, game_type, state_json) VALUES (?, ?, ?, ?)')
      .bind(id, body.event_id, body.game_type, JSON.stringify(state))
      .run()
    return Response.json(
      { session: { id, event_id: body.event_id, game_type: body.game_type, state } },
      { status: 201, headers: jsonHeaders },
    )
  } catch (error) {
    const duplicate = String(error).toLowerCase().includes('unique')
    return Response.json(
      { error: duplicate ? 'This event already has a scoring session.' : 'Could not create scoring session.' },
      { status: duplicate ? 409 : 500, headers: jsonHeaders },
    )
  }
}
