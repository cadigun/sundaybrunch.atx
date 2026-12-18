import { jsonHeaders, selectEventsDatabase, type Env } from './shared'

export async function handlePlayApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  if (url.pathname !== '/api/play') return null
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 })

  const db = selectEventsDatabase(env, url.searchParams.get('store'))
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
