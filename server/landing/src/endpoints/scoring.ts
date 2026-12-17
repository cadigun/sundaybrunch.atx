import type { Context } from 'hono'
import type { AppEnv } from '../types'

export async function GetScoringSession(c: Context<AppEnv>) {
  const id = c.req.param('sessionId')
  const row = await c.env.DB.prepare(
    `SELECT s.id, s.event_id, s.game_type, s.state_json, e.title AS event_title
    FROM scoring_sessions s JOIN events e ON e.id = s.event_id WHERE s.id = ?`,
  )
    .bind(id)
    .first<{
      id: string
      event_id: string
      game_type: string
      state_json: string
      event_title: string
    }>()
  if (!row) return c.json({ error: 'Scoring session not found.' }, 404)
  let state: unknown
  try {
    state = JSON.parse(row.state_json)
  } catch {
    return c.json({ error: 'Scoring session data is invalid.' }, 500)
  }
  return c.json({
    session: { id: row.id, event_id: row.event_id, event_title: row.event_title, game_type: row.game_type, state },
  })
}

export async function SaveScoringSession(c: Context<AppEnv>) {
  const id = c.req.param('sessionId')
  const body = (await c.req.json().catch(() => null)) as { state?: unknown } | null
  if (!body || !isSessionState(body.state)) return c.json({ error: 'Scoring session data is invalid.' }, 400)
  const result = await c.env.DB.prepare(
    `UPDATE scoring_sessions SET state_json = ?, updated_time = CURRENT_TIMESTAMP WHERE id = ?`,
  )
    .bind(JSON.stringify(body.state), id)
    .run()
  if (!result.meta.changes) return c.json({ error: 'Scoring session not found.' }, 404)
  return c.json({ ok: true })
}

function isSessionState(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  try {
    return JSON.stringify(value).length <= 100_000
  } catch {
    return false
  }
}
