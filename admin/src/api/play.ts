import { jsonHeaders, selectEventsDatabase, type Env } from './shared'

export async function handlePlayApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  const passwordPath = url.pathname.match(/^\/api\/play\/([^/]+)\/password$/)
  const db = selectEventsDatabase(env, url.searchParams.get('store'))

  if (passwordPath) {
    if (request.method !== 'PATCH') return new Response('Method not allowed', { status: 405 })
    let roomId: string
    try {
      roomId = decodeURIComponent(passwordPath[1])
    } catch {
      return Response.json({ error: 'Invalid room code.' }, { status: 400, headers: jsonHeaders })
    }
    const body: unknown = await request.json().catch(() => null)
    const password = body && typeof body === 'object' && 'password' in body ? body.password : undefined
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return Response.json({ error: 'Password must be 8–128 characters.' }, { status: 400, headers: jsonHeaders })
    }

    try {
      const salt = [...crypto.getRandomValues(new Uint8Array(16))]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('')
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`))
      const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
      const result = await db
        .prepare('UPDATE play_rooms SET host_password_salt = ?, host_password_hash = ? WHERE id = ?')
        .bind(salt, hash, roomId)
        .run()
      if (!result.meta.changes)
        return Response.json({ error: 'Game room not found.' }, { status: 404, headers: jsonHeaders })
      return Response.json({ ok: true }, { headers: jsonHeaders })
    } catch {
      return Response.json({ error: 'Could not update the host password.' }, { status: 500, headers: jsonHeaders })
    }
  }

  const roomPath = url.pathname.match(/^\/api\/play\/([^/]+)$/)
  if (roomPath) {
    if (request.method !== 'DELETE') return new Response('Method not allowed', { status: 405 })
    let roomId: string
    try {
      roomId = decodeURIComponent(roomPath[1])
    } catch {
      return Response.json({ error: 'Invalid game code.' }, { status: 400, headers: jsonHeaders })
    }
    try {
      const result = await db.prepare('DELETE FROM play_rooms WHERE id = ?').bind(roomId).run()
      if (!result.meta.changes)
        return Response.json({ error: 'Game not found.' }, { status: 404, headers: jsonHeaders })
      return Response.json({ ok: true }, { headers: jsonHeaders })
    } catch {
      return Response.json({ error: 'Could not delete the game.' }, { status: 500, headers: jsonHeaders })
    }
  }

  if (url.pathname !== '/api/play') return null
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 })
  try {
    const result = await db
      .prepare(
        `SELECT r.id, r.title, r.sport, r.scoring_system, r.court_count, r.target_games, r.created_at, r.expires_at,
          (SELECT COUNT(*) FROM play_players p WHERE p.room_id = r.id AND p.active = 1) AS player_count,
          COALESCE((SELECT MAX(m.round_number) FROM play_matches m
            WHERE m.room_id = r.id AND m.status != 'cancelled'), 0) AS current_round,
          (SELECT COUNT(*) FROM play_matches m WHERE m.room_id = r.id AND m.status = 'completed') AS completed_games,
          (SELECT COUNT(*) FROM play_matches m WHERE m.room_id = r.id AND m.status = 'scheduled') AS scheduled_games
        FROM play_rooms r ORDER BY r.created_at DESC LIMIT 100`,
      )
      .all()
    return Response.json({ rooms: result.results ?? [] }, { headers: jsonHeaders })
  } catch {
    return Response.json(
      { error: 'Could not load Open Play rooms. Apply the Play rooms migration first.' },
      { status: 500, headers: jsonHeaders },
    )
  }
}
