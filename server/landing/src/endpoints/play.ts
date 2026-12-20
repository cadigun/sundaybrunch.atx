import { Hono, type Context } from 'hono'
import type { AppEnv } from '../types'

const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz1234567890'
const roomCodeChars = '2345679ACDEFGHJKMNPQRSTVWXYZ'
const api = new Hono<AppEnv>()

function randomToken(length = 24) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return [...bytes].map((byte) => chars[byte % chars.length]).join('')
}

function randomRoomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return [...bytes].map((byte) => roomCodeChars[byte % roomCodeChars.length]).join('')
}

function toHex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function sha256(value: string) {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

async function passwordHash(password: string, saltHex: string) {
  return sha256(`${saltHex}:${password}`)
}

function secureEqual(left: string, right: string) {
  if (left.length !== right.length) return false
  let difference = 0
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index)
  return difference === 0
}

function normalizePlayerName(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 2) return null

  const firstName = parts[0].replace(/[.]+$/, '').toLocaleLowerCase()
  const lastName = parts[parts.length - 1].replace(/[.]+$/, '')
  const lastInitial = lastName.match(/[\p{L}\p{N}][\p{M}]*/u)?.[0]?.toLocaleLowerCase()
  if (!firstName || !lastInitial) return null
  return `${firstName} ${lastInitial}`
}

function displayPlayerName(value: string) {
  const normalized = normalizePlayerName(value)
  if (!normalized) return value.trim()
  const [firstName, lastInitial] = normalized.split(' ')
  const formattedFirstName = firstName.replace(
    /(^|[-'’])(\p{L})/gu,
    (_match, separator: string, letter: string) => `${separator}${letter.toLocaleUpperCase()}`,
  )
  return `${formattedFirstName} ${lastInitial.toLocaleUpperCase()}.`
}

function httpError(c: Context<AppEnv>, status: number, error: string) {
  return c.json({ error }, status as 400)
}

async function roomOrError(c: Context<AppEnv>, id: string) {
  const room = await c.env.DB.prepare('SELECT * FROM play_rooms WHERE id = ?').bind(id).first<any>()
  if (!room) return { error: httpError(c, 404, 'game not found.') }
  if (Date.parse(room.expires_at) <= Date.now()) {
    await c.env.DB.prepare('DELETE FROM play_rooms WHERE id = ?').bind(id).run()
    return { error: httpError(c, 410, 'This game has expired. Ask the host for a new code.') }
  }
  return { room }
}

async function subCleanupStatements(c: Context<AppEnv>, roomId: string, playerId: string) {
  const result = await c.env.DB.prepare(
    `SELECT m.id AS match_id, sub.id AS player_id
    FROM play_matches m
    JOIN play_match_players triggering_mp ON triggering_mp.match_id = m.id
    JOIN play_match_players sub_mp ON sub_mp.match_id = m.id
    JOIN play_players sub ON sub.id = sub_mp.player_id
    WHERE m.room_id = ? AND m.status = 'scheduled' AND triggering_mp.player_id = ? AND sub.is_sub = 1`,
  )
    .bind(roomId, playerId)
    .all<{ match_id: string; player_id: string }>()
  const rows = result.results ?? []
  return [
    ...rows.map(({ match_id, player_id: subId }) =>
      c.env.DB.prepare('DELETE FROM play_match_players WHERE match_id = ? AND player_id = ?').bind(match_id, subId),
    ),
    ...[...new Set(rows.map(({ player_id }) => player_id))].map((subId) =>
      c.env.DB.prepare('DELETE FROM play_players WHERE id = ? AND is_sub = 1').bind(subId),
    ),
  ]
}

async function requireHost(c: Context<AppEnv>, roomId: string) {
  const token = c.req.header('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const tokenHash = await sha256(token)
  const session = await c.env.DB.prepare(
    'SELECT token_hash FROM play_host_sessions WHERE token_hash = ? AND room_id = ? AND expires_at > ?',
  )
    .bind(tokenHash, roomId, new Date().toISOString())
    .first()
  return session ? tokenHash : null
}

api.post('/rooms', async (c) => {
  const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const password = typeof body?.host_password === 'string' ? body.host_password : ''
  const courtCount = Number(body?.court_count ?? 2)
  const targetGames = Number(body?.target_games ?? 6)
  if (!title || title.length > 90) return httpError(c, 400, 'Enter a game name with up to 90 characters.')
  if (body?.sport !== 'pickleball') return httpError(c, 400, 'Only pickleball is available right now.')
  if (!Number.isInteger(courtCount) || courtCount < 1 || courtCount > 12)
    return httpError(c, 400, 'Choose between 1 and 12 courts.')
  if (!Number.isInteger(targetGames) || targetGames < 1 || targetGames > 30)
    return httpError(c, 400, 'Choose between 1 and 30 games per player.')
  if (password.length < 8 || password.length > 128) return httpError(c, 400, 'Use 8 to 128 characters for the host password.')

  let id = ''
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = randomRoomCode()
    const existing = await c.env.DB.prepare('SELECT id FROM play_rooms WHERE id = ?').bind(candidate).first()
    if (!existing) {
      id = candidate
      break
    }
  }
  if (!id) return httpError(c, 503, 'We couldn’t create the room. Please try again.')
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const hash = await passwordHash(password, salt)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const hostToken = randomToken(32)
  const hostSessionExpiry = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString()
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO play_rooms
      (id, title, sport, scoring_system, court_count, target_games, host_password_salt, host_password_hash, expires_at)
      VALUES (?, ?, ?, 'adaptive_shuffle', ?, ?, ?, ?, ?)`,
    ).bind(id, title, 'pickleball', courtCount, targetGames, salt, hash, expiresAt),
    c.env.DB.prepare('INSERT INTO play_host_sessions (token_hash, room_id, expires_at) VALUES (?, ?, ?)').bind(
      await sha256(hostToken),
      id,
      hostSessionExpiry,
    ),
  ])
  return c.json({ room_id: id, expires_at: expiresAt, host_token: hostToken }, 201)
})

// Repeat joins can identify the player without granting permission to leave on their behalf.
async function playerViewToken(id: string, joinTokenHash: string) {
  return `view:${id}:${await sha256('play-view:' + joinTokenHash)}`
}

api.get('/rooms/:roomId', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  const { room } = loaded
  const [playerRows, matchRows, participantRows] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, display_name, active, rating, target_games, joined_at
      FROM play_players WHERE room_id = ? AND is_sub = 0 ORDER BY joined_at, display_name`,
    )
      .bind(roomId)
      .all<any>(),
    c.env.DB.prepare(
      `SELECT id, round_number, court_number, score_one, score_two, status, created_at, completed_at
      FROM play_matches WHERE room_id = ? ORDER BY round_number, court_number`,
    )
      .bind(roomId)
      .all<any>(),
    c.env.DB.prepare(
      `SELECT mp.match_id, mp.player_id, mp.team_number, p.display_name, p.is_sub
      FROM play_match_players mp JOIN play_matches m ON m.id = mp.match_id
      JOIN play_players p ON p.id = mp.player_id WHERE m.room_id = ? ORDER BY mp.team_number, p.display_name`,
    )
      .bind(roomId)
      .all<any>(),
  ])

  const participantsByMatch = new Map<string, Array<{ id: string; name: string; team: number; sub: boolean }>>()
  for (const row of participantRows.results ?? []) {
    const participants = participantsByMatch.get(row.match_id) ?? []
    participants.push({
      id: row.player_id,
      name: row.is_sub ? '' : displayPlayerName(row.display_name),
      team: row.team_number,
      sub: Boolean(row.is_sub),
    })
    participantsByMatch.set(row.match_id, participants)
  }
  const matches = (matchRows.results ?? []).map((match: any) => ({
    id: match.id,
    round_number: match.round_number,
    court_number: match.court_number,
    score_one: match.score_one,
    score_two: match.score_two,
    status: match.status,
    created_at: match.created_at,
    completed_at: match.completed_at,
    players: participantsByMatch.get(match.id) ?? [],
  }))
  const playersById = new Map<string, any>()
  for (const player of playerRows.results ?? [])
    playersById.set(player.id, {
      id: player.id,
      name: displayPlayerName(player.display_name),
      active: Boolean(player.active),
      rating: player.rating,
      target_games: player.target_games,
      joined_at: player.joined_at,
      played: 0,
      wins: 0,
      losses: 0,
      ties: 0,
      points_for: 0,
      points_against: 0,
    })
  for (const match of matches)
    if (match.status === 'completed' && match.score_one !== null && match.score_two !== null) {
      for (const participant of match.players) {
        const player = playersById.get(participant.id)
        if (!player) continue
        const ownScore = participant.team === 1 ? match.score_one : match.score_two
        const opposingScore = participant.team === 1 ? match.score_two : match.score_one
        player.played++
        player.points_for += ownScore
        player.points_against += opposingScore
        if (ownScore === opposingScore) player.ties++
        else if (ownScore > opposingScore) player.wins++
        else player.losses++
      }
    }
  const token = c.req.header('X-Play-Player-Token')
  let currentPlayerId: string | null = null
  if (token?.startsWith('view:')) {
    const id = token.split(':')[1]
    const player = await c.env.DB.prepare(
      'SELECT join_token_hash FROM play_players WHERE room_id = ? AND id = ? AND active = 1 AND is_sub = 0',
    )
      .bind(roomId, id)
      .first<{ join_token_hash: string }>()
    if (player && secureEqual(token, await playerViewToken(id, player.join_token_hash))) currentPlayerId = id
  } else if (token) {
    const currentPlayerHash = await sha256(token)
    const current = await c.env.DB.prepare(
      'SELECT id FROM play_players WHERE room_id = ? AND join_token_hash = ? AND active = 1',
    )
      .bind(roomId, currentPlayerHash)
      .first<{ id: string }>()
    currentPlayerId = current?.id ?? null
  }
  return c.json({
    room: {
      id: room.id,
      title: room.title,
      sport: room.sport,
      scoring_system: room.scoring_system,
      court_count: room.court_count,
      target_games: room.target_games,
      created_at: room.created_at,
      expires_at: room.expires_at,
    },
    players: [...playersById.values()],
    matches,
    current_player_id: currentPlayerId,
    can_leave: Boolean(currentPlayerId && !token?.startsWith('view:')),
  })
})

api.post('/rooms/:roomId/join', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  const body = (await c.req.json().catch(() => null)) as { name?: unknown } | null
  const enteredName = typeof body?.name === 'string' ? body.name.trim() : ''
  const name = normalizePlayerName(enteredName)
  if (!name || enteredName.length > 40)
    return httpError(c, 400, 'Enter your first name and last initial, like Alex R. Use up to 40 characters.')
  const existingPlayers = await c.env.DB.prepare(
    'SELECT id, display_name, claimed, active FROM play_players WHERE room_id = ? AND is_sub = 0 ORDER BY joined_at DESC',
  )
    .bind(roomId)
    .all<{ id: string; display_name: string; claimed: number; active: number }>()
  const matchingPlayers = (existingPlayers.results ?? []).filter(
    (player) => normalizePlayerName(player.display_name) === name,
  )
  const existing = matchingPlayers.find((player) => player.active) ?? matchingPlayers[0]
  const joined = (id: string, token: string, status: 200 | 201) =>
    c.json({ player: { id, name: displayPlayerName(name), active: true }, player_token: token }, status)

  const playerToken = randomToken(32)
  if (existing) {
    if (!existing.active || !existing.claimed) {
      const result = await c.env.DB.prepare(
        `UPDATE play_players SET join_token_hash = ?, claimed = 1, active = 1
         WHERE id = ? AND (claimed = 0 OR active = 0)`,
      )
        .bind(await sha256(playerToken), existing.id)
        .run()
      if (result.meta.changes) return joined(existing.id, playerToken, 200)
    }
  } else {
    const id = randomToken(12)
    const result = await c.env.DB.prepare(
      `INSERT INTO play_players (id, room_id, display_name, join_token_hash, claimed, target_games)
       VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT DO NOTHING`,
    )
      .bind(id, roomId, name, await sha256(playerToken), loaded.room.target_games)
      .run()
    if (result.meta.changes) return joined(id, playerToken, 201)
  }

  // Also handles another device joining between the initial lookup and the write.
  const player = await c.env.DB.prepare(
    `SELECT id, join_token_hash FROM play_players
     WHERE room_id = ? AND active = 1 AND is_sub = 0 AND (id = ? OR display_name = ? COLLATE NOCASE)`,
  )
    .bind(roomId, existing?.id ?? null, name)
    .first<{ id: string; join_token_hash: string }>()
  if (!player) return httpError(c, 409, 'The player list changed. Please join again.')
  return joined(player.id, await playerViewToken(player.id, player.join_token_hash), 200)
})

api.post('/rooms/:roomId/leave', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  const token = c.req.header('X-Play-Player-Token')
  if (!token) return httpError(c, 401, 'You’re not signed in to this game.')
  const hash = await sha256(token)
  const player = await c.env.DB.prepare(
    'SELECT id FROM play_players WHERE room_id = ? AND join_token_hash = ? AND active = 1',
  )
    .bind(roomId, hash)
    .first<{ id: string }>()
  if (!player) return httpError(c, 404, 'We couldn’t find you in this game. Refresh the page to check.')
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE play_players SET active = 0 WHERE id = ?').bind(player.id),
    c.env.DB.prepare(
      `UPDATE play_matches SET status = 'cancelled' WHERE status = 'scheduled'
      AND id IN (SELECT match_id FROM play_match_players WHERE player_id = ?)`,
    ).bind(player.id),
    ...(await subCleanupStatements(c, roomId, player.id)),
  ])
  return c.json({ ok: true })
})

api.post('/rooms/:roomId/host/unlock', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  const body = (await c.req.json().catch(() => null)) as { password?: unknown } | null
  if (typeof body?.password !== 'string') return httpError(c, 400, 'Enter the host password.')
  const candidate = await passwordHash(body.password, loaded.room.host_password_salt)
  if (!secureEqual(candidate, loaded.room.host_password_hash))
    return httpError(c, 401, 'Incorrect host password. Please try again.')
  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString()
  await c.env.DB.prepare('INSERT INTO play_host_sessions (token_hash, room_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), roomId, expiresAt)
    .run()
  return c.json({ host_token: token, expires_at: expiresAt })
})

api.patch('/rooms/:roomId/settings', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to change settings.')
  const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null
  const title = typeof body?.title === 'string' ? body.title.trim() : loaded.room.title
  const courtCount = body?.court_count === undefined ? loaded.room.court_count : Number(body.court_count)
  const targetGames = body?.target_games === undefined ? loaded.room.target_games : Number(body.target_games)
  if (!title || title.length > 90) return httpError(c, 400, 'Enter a game name with up to 90 characters.')
  if (!Number.isInteger(courtCount) || courtCount < 1 || courtCount > 12)
    return httpError(c, 400, 'Choose between 1 and 12 courts.')
  if (!Number.isInteger(targetGames) || targetGames < 1 || targetGames > 30)
    return httpError(c, 400, 'Choose between 1 and 30 games per player.')
  if (courtCount !== loaded.room.court_count) {
    const pending = await c.env.DB.prepare(
      "SELECT id FROM play_matches WHERE room_id = ? AND status = 'scheduled' LIMIT 1",
    )
      .bind(roomId)
      .first()
    if (pending) return httpError(c, 409, 'Finish all games in progress before changing the number of courts.')
  }
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE play_rooms SET title = ?, court_count = ?, target_games = ? WHERE id = ?').bind(
      title,
      courtCount,
      targetGames,
      roomId,
    ),
    ...(body?.target_games === undefined
      ? []
      : [
          c.env.DB.prepare('UPDATE play_players SET target_games = ? WHERE room_id = ? AND active = 1').bind(
            targetGames,
            roomId,
          ),
        ]),
  ])
  return c.json({ ok: true })
})

api.patch('/rooms/:roomId/players/:playerId', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to edit players.')
  const body = (await c.req.json().catch(() => null)) as { target_games?: unknown } | null
  const target = Number(body?.target_games)
  if (!Number.isInteger(target) || target < 0 || target > 30) return httpError(c, 400, 'Choose between 0 and 30 games for this player.')
  const result = await c.env.DB.prepare(
    'UPDATE play_players SET target_games = ? WHERE id = ? AND room_id = ? AND active = 1',
  )
    .bind(target, c.req.param('playerId'), roomId)
    .run()
  if (!result.meta.changes) return httpError(c, 404, 'This player isn’t active. Refresh the page to update the list.')
  return c.json({ ok: true })
})

api.post('/rooms/:roomId/players', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to add players.')
  const body = (await c.req.json().catch(() => null)) as { name?: unknown; target_games?: unknown } | null
  const enteredName = typeof body?.name === 'string' ? body.name.trim() : ''
  const name = normalizePlayerName(enteredName)
  const target = body?.target_games === undefined ? loaded.room.target_games : Number(body.target_games)
  if (!name || enteredName.length > 40)
    return httpError(c, 400, 'Enter the player’s first name and last initial, like Alex R. Use up to 40 characters.')
  if (!Number.isInteger(target) || target < 0 || target > 30) return httpError(c, 400, 'Choose between 0 and 30 games for this player.')
  const existingPlayers = await c.env.DB.prepare(
    'SELECT display_name FROM play_players WHERE room_id = ? AND active = 1',
  )
    .bind(roomId)
    .all<{ display_name: string }>()
  if (existingPlayers.results?.some((player) => normalizePlayerName(player.display_name) === name))
    return httpError(c, 409, 'That name is taken. Try a nickname and the player’s last initial.')
  const id = randomToken(12)
  const unclaimedTokenHash = await sha256(randomToken(32))
  try {
    await c.env.DB.prepare(
      'INSERT INTO play_players (id, room_id, display_name, join_token_hash, claimed, target_games) VALUES (?, ?, ?, ?, 0, ?)',
    )
      .bind(id, roomId, name, unclaimedTokenHash, target)
      .run()
  } catch {
    return httpError(c, 409, 'That name is taken. Try a nickname and the player’s last initial.')
  }
  return c.json({ player: { id, name: displayPlayerName(name), active: true } }, 201)
})

api.delete('/rooms/:roomId/players/:playerId', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to remove players.')
  const playerId = c.req.param('playerId')
  const cleanupStatements = await subCleanupStatements(c, roomId, playerId)
  const result = await c.env.DB.batch([
    c.env.DB.prepare('UPDATE play_players SET active = 0 WHERE id = ? AND room_id = ? AND active = 1').bind(
      playerId,
      roomId,
    ),
    c.env.DB.prepare(
      `UPDATE play_matches SET status = 'cancelled' WHERE status = 'scheduled'
      AND id IN (SELECT match_id FROM play_match_players WHERE player_id = ?)`,
    ).bind(playerId),
    ...cleanupStatements,
  ])
  if (!result[0]?.meta.changes) return httpError(c, 404, 'This player isn’t active. Refresh the page to update the list.')
  return c.json({ ok: true })
})

api.post('/rooms/:roomId/courts/:courtNumber/start', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to start a game.')
  const body = (await c.req.json().catch(() => null)) as { sub_count?: unknown; player_ids?: unknown } | null
  const courtNumber = Number(c.req.param('courtNumber'))
  if (!Number.isInteger(courtNumber) || courtNumber < 1 || courtNumber > loaded.room.court_count)
    return httpError(c, 400, 'Choose a court from the list.')
  const pending = await c.env.DB.prepare(
    "SELECT id FROM play_matches WHERE room_id = ? AND court_number = ? AND status = 'scheduled' LIMIT 1",
  )
    .bind(roomId, courtNumber)
    .first()
  if (pending) return httpError(c, 409, 'Finish the current game on this court before starting another.')

  const playerResult = await c.env.DB.prepare(
    `SELECT p.id, p.rating, p.target_games, p.joined_at,
      SUM(CASE WHEN m.status = 'completed' THEN 1 ELSE 0 END) AS played
    FROM play_players p
    LEFT JOIN play_match_players mp ON mp.player_id = p.id
    LEFT JOIN play_matches m ON m.id = mp.match_id AND m.room_id = p.room_id
    WHERE p.room_id = ? AND p.active = 1 AND p.is_sub = 0
      AND NOT EXISTS (
        SELECT 1 FROM play_match_players active_mp
        JOIN play_matches active_m ON active_m.id = active_mp.match_id
        WHERE active_mp.player_id = p.id AND active_m.room_id = p.room_id AND active_m.status = 'scheduled'
      )
    GROUP BY p.id`,
  )
    .bind(roomId)
    .all<any>()
  const eligible = (playerResult.results ?? [])
    .map((player: any) => ({ ...player, played: Number(player.played ?? 0) }))
    .filter((player: any) => player.played < player.target_games)
    .sort((a: any, b: any) => a.played - b.played || b.rating - a.rating || a.joined_at.localeCompare(b.joined_at))
  if (eligible.length < 2) return httpError(c, 409, 'At least two regular players with games left must be free to play.')
  const requiredSubs = Math.max(0, 4 - Math.min(4, eligible.length))
  const subCount = Number(body?.sub_count ?? 0)
  if (!Number.isInteger(subCount) || subCount !== requiredSubs)
    return httpError(
      c,
      400,
      requiredSubs === 0
        ? 'Enough players are available. Review the lineup without subs.'
        : `This court now needs ${requiredSubs} sub${requiredSubs === 1 ? '' : 's'}. Review the lineup.`,
    )

  // Older clients omit player_ids and use the automatic queue.
  const playerIds = body?.player_ids
  let selected = eligible.slice(0, 4)
  if (playerIds !== undefined) {
    if (!Array.isArray(playerIds) || playerIds.length !== 4 - subCount || new Set(playerIds).size !== playerIds.length)
      return httpError(c, 400, 'Choose a different player for each open spot.')
    selected = eligible.filter((player) => playerIds.includes(player.id))
    if (selected.length !== playerIds.length)
      return httpError(c, 409, 'A selected player is no longer waiting. Review the lineup and try again.')
  }

  const previousPairRows = await c.env.DB.prepare(
    `SELECT m.id AS match_id, mp.player_id, mp.team_number
    FROM play_matches m JOIN play_match_players mp ON mp.match_id = m.id
    JOIN play_players p ON p.id = mp.player_id
    WHERE m.room_id = ? AND m.status = 'completed' AND p.is_sub = 0`,
  )
    .bind(roomId)
    .all<any>()
  const playersByPreviousMatch = new Map<string, Array<{ id: string; team: number }>>()
  for (const row of previousPairRows.results ?? []) {
    const players = playersByPreviousMatch.get(row.match_id) ?? []
    players.push({ id: row.player_id, team: row.team_number })
    playersByPreviousMatch.set(row.match_id, players)
  }
  const pairHistory = new Map<string, number>()
  for (const players of playersByPreviousMatch.values()) {
    const teammates = players.filter((player) => player.team === 1 || player.team === 2)
    for (let index = 0; index < teammates.length; index++)
      for (let other = index + 1; other < teammates.length; other++) {
        if (teammates[index].team !== teammates[other].team) continue
        const key = [teammates[index].id, teammates[other].id].sort().join(':')
        pairHistory.set(key, (pairHistory.get(key) ?? 0) + 1)
      }
  }

  const courtPlayers = [
    ...selected.map((player) => ({ ...player, is_sub: false })),
    ...Array.from({ length: subCount }, (_, index) => ({
      id: randomToken(12),
      name: 'Sub',
      rating: 1000,
      is_sub: true,
    })),
  ].sort((a: any, b: any) => b.rating - a.rating)
  const maxRound = await c.env.DB.prepare(
    "SELECT MAX(round_number) AS round_number FROM play_matches WHERE room_id = ? AND status != 'cancelled'",
  )
    .bind(roomId)
    .first<{ round_number: number | null }>()
  const roundNumber = (maxRound?.round_number ?? 0) + 1
  const statements: D1PreparedStatement[] = []
  for (let offset = 0; offset + 3 < courtPlayers.length; offset += 4) {
    const variants = [
      [
        [0, 1],
        [2, 3],
      ],
      [
        [0, 2],
        [1, 3],
      ],
      [
        [0, 3],
        [1, 2],
      ],
    ]
    const validVariants = variants.filter((teams) =>
      teams.every((team) => team.some((index) => !courtPlayers[index].is_sub)),
    )
    const pairing = validVariants
      .map((teams) => {
        const teamRatings = teams.map((team) => {
          const regularPlayers = team.map((index) => courtPlayers[index]).filter((player) => !player.is_sub)
          return regularPlayers.reduce((sum, player) => sum + player.rating, 0) / regularPlayers.length
        })
        const teamRatingOne = teamRatings[0]
        const teamRatingTwo = teamRatings[1]
        const repeats = teams.reduce((sum, team) => {
          const key = [courtPlayers[team[0]].id, courtPlayers[team[1]].id].sort().join(':')
          return sum + (pairHistory.get(key) ?? 0)
        }, 0)
        return { teams, cost: repeats * 1000 + Math.abs(teamRatingOne - teamRatingTwo) }
      })
      .sort((a, b) => a.cost - b.cost)[0].teams
    const matchId = randomToken(12)
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO play_matches (id, room_id, round_number, court_number)
      VALUES (?, ?, ?, ?)`,
      ).bind(matchId, roomId, roundNumber, courtNumber),
    )
    for (const player of courtPlayers.filter((candidate: any) => candidate.is_sub))
      statements.push(
        c.env.DB.prepare(
          `INSERT INTO play_players
          (id, room_id, display_name, join_token_hash, claimed, active, target_games, is_sub)
          VALUES (?, ?, ?, ?, 1, 0, 0, 1)`,
        ).bind(player.id, roomId, player.name, await sha256(randomToken(32))),
      )
    for (let teamNumber = 0; teamNumber < 2; teamNumber++)
      for (const playerIndex of pairing[teamNumber]) {
        statements.push(
          c.env.DB.prepare('INSERT INTO play_match_players (match_id, player_id, team_number) VALUES (?, ?, ?)').bind(
            matchId,
            courtPlayers[playerIndex].id,
            teamNumber + 1,
          ),
        )
      }
  }
  await c.env.DB.batch(statements)
  return c.json({ round_number: roundNumber, matches_created: 1, court_number: courtNumber })
})

api.post('/rooms/:roomId/additional-games', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to add a game.')

  const body = (await c.req.json().catch(() => null)) as { player_ids?: unknown; court_number?: unknown } | null
  const playerIds = body?.player_ids
  const courtNumber = Number(body?.court_number)
  if (!Array.isArray(playerIds) || playerIds.length !== 4 || playerIds.some((id) => typeof id !== 'string'))
    return httpError(c, 400, 'Choose four players for this game.')
  if (new Set(playerIds).size !== 4) return httpError(c, 400, 'Choose four different players.')
  const selectedPlayerIds = playerIds as string[]
  if (!Number.isInteger(courtNumber) || courtNumber < 1 || courtNumber > loaded.room.court_count)
    return httpError(c, 400, 'Choose a court from the list.')

  const pendingCourt = await c.env.DB.prepare(
    "SELECT id FROM play_matches WHERE room_id = ? AND court_number = ? AND status = 'scheduled' LIMIT 1",
  )
    .bind(roomId, courtNumber)
    .first()
  if (pendingCourt) return httpError(c, 409, 'Finish the current game on this court before starting another.')

  const placeholders = selectedPlayerIds.map(() => '?').join(', ')
  const selectedResult = await c.env.DB.prepare(
    `SELECT id, rating FROM play_players WHERE room_id = ? AND active = 1 AND is_sub = 0
      AND id IN (${placeholders})
      AND NOT EXISTS (
        SELECT 1 FROM play_match_players mp JOIN play_matches m ON m.id = mp.match_id
        WHERE mp.player_id = play_players.id AND m.room_id = play_players.room_id AND m.status = 'scheduled'
      )`,
  )
    .bind(roomId, ...selectedPlayerIds)
    .all<{ id: string; rating: number }>()
  const selected = selectedResult.results ?? []
  if (selected.length !== 4)
    return httpError(c, 409, 'Choose four active players who aren’t on another court.')

  const variants = [
    [[0, 1], [2, 3]],
    [[0, 2], [1, 3]],
    [[0, 3], [1, 2]],
  ]
  const pairing = variants
    .map((teams) => {
      const teamRatings = teams.map((team) => team.reduce((sum, index) => sum + selected[index].rating, 0) / 2)
      return { teams, difference: Math.abs(teamRatings[0] - teamRatings[1]) }
    })
    .sort((a, b) => a.difference - b.difference)[0].teams

  const maxRound = await c.env.DB.prepare(
    "SELECT MAX(round_number) AS round_number FROM play_matches WHERE room_id = ? AND status != 'cancelled'",
  )
    .bind(roomId)
    .first<{ round_number: number | null }>()
  const roundNumber = (maxRound?.round_number ?? 0) + 1
  const matchId = randomToken(12)
  const statements: D1PreparedStatement[] = [
    c.env.DB.prepare('INSERT INTO play_matches (id, room_id, round_number, court_number) VALUES (?, ?, ?, ?)').bind(
      matchId,
      roomId,
      roundNumber,
      courtNumber,
    ),
  ]
  for (let teamIndex = 0; teamIndex < pairing.length; teamIndex++)
    for (const playerIndex of pairing[teamIndex])
      statements.push(
        c.env.DB.prepare('INSERT INTO play_match_players (match_id, player_id, team_number) VALUES (?, ?, ?)').bind(
          matchId,
          selected[playerIndex].id,
          teamIndex + 1,
        ),
      )
  await c.env.DB.batch(statements)
  return c.json({ round_number: roundNumber, court_number: courtNumber })
})

api.post('/rooms/:roomId/matches/:matchId/finish', async (c) => {
  const roomId = c.req.param('roomId')
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to record scores.')
  const body = (await c.req.json().catch(() => null)) as { score_one?: unknown; score_two?: unknown } | null
  const scoreOne = Number(body?.score_one)
  const scoreTwo = Number(body?.score_two)
  if (
    !Number.isInteger(scoreOne) ||
    !Number.isInteger(scoreTwo) ||
    scoreOne < 0 ||
    scoreTwo < 0 ||
    scoreOne > 99 ||
    scoreTwo > 99
  )
    return httpError(c, 400, 'Enter a whole number from 0 to 99 for each score.')
  const matchId = c.req.param('matchId')
  const match = await c.env.DB.prepare(
    "SELECT id FROM play_matches WHERE id = ? AND room_id = ? AND status = 'scheduled'",
  )
    .bind(matchId, roomId)
    .first()
  if (!match) return httpError(c, 404, 'We couldn’t find this game. Refresh the page to see the latest games.')
  const participants = await c.env.DB.prepare(
    `SELECT p.id, p.rating, p.is_sub, mp.team_number FROM play_match_players mp
    JOIN play_players p ON p.id = mp.player_id WHERE mp.match_id = ?`,
  )
    .bind(matchId)
    .all<any>()
  const teamOne = (participants.results ?? []).filter((player: any) => player.team_number === 1)
  const teamTwo = (participants.results ?? []).filter((player: any) => player.team_number === 2)
  if (teamOne.length !== 2 || teamTwo.length !== 2) return httpError(c, 500, 'We couldn’t save the score because players are missing from this game.')
  const regularOne = teamOne.filter((player: any) => !player.is_sub)
  const regularTwo = teamTwo.filter((player: any) => !player.is_sub)
  if (!regularOne.length || !regularTwo.length)
    return httpError(c, 500, 'We couldn’t save the score. Each team needs at least one regular player.')
  const delta = ratingDelta(
    regularOne.map((player: any) => player.rating),
    regularTwo.map((player: any) => player.rating),
    scoreOne,
    scoreTwo,
  )
  const statements = [
    c.env.DB.prepare(
      `UPDATE play_matches SET score_one = ?, score_two = ?, status = 'completed', completed_at = CURRENT_TIMESTAMP
      WHERE id = ? AND room_id = ? AND status = 'scheduled'`,
    ).bind(scoreOne, scoreTwo, matchId, roomId),
    ...regularOne.map((player: any) =>
      c.env.DB.prepare('UPDATE play_players SET rating = rating + ? WHERE id = ?').bind(delta, player.id),
    ),
    ...regularTwo.map((player: any) =>
      c.env.DB.prepare('UPDATE play_players SET rating = rating - ? WHERE id = ?').bind(delta, player.id),
    ),
  ]
  const result = await c.env.DB.batch(statements)
  if (!result[0]?.meta.changes) return httpError(c, 409, 'This game has already ended. Refresh the page to see the result.')
  return c.json({ ok: true })
})

function ratingDelta(one: number[], two: number[], scoreOne: number, scoreTwo: number) {
  const average = (ratings: number[]) => ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
  const expectedOne = 1 / (1 + 10 ** ((average(two) - average(one)) / 400))
  const actualOne = scoreOne === scoreTwo ? 0.5 : scoreOne > scoreTwo ? 1 : 0
  return 24 * (actualOne - expectedOne)
}

api.delete('/rooms/:roomId/matches/:matchId', async (c) => {
  const { roomId, matchId } = c.req.param()
  const loaded = await roomOrError(c, roomId)
  if ('error' in loaded) return loaded.error
  if (!(await requireHost(c, roomId))) return httpError(c, 401, 'Unlock Host view to delete a game.')

  // Later rating changes depend on earlier results. Replay in completion order without the deleted match.
  const { results } = await c.env.DB.prepare(
    `SELECT m.id, m.score_one, m.score_two,
      group_concat(CASE WHEN mp.team_number = 1 THEN p.id END) AS team_one,
      group_concat(CASE WHEN mp.team_number = 2 THEN p.id END) AS team_two
    FROM play_matches m
    JOIN play_match_players mp ON mp.match_id = m.id
    JOIN play_players p ON p.id = mp.player_id AND p.is_sub = 0
    WHERE m.room_id = ? AND m.status = 'completed'
    GROUP BY m.id ORDER BY m.completed_at, m.round_number, m.id`,
  )
    .bind(roomId)
    .all<{ id: string; score_one: number; score_two: number; team_one: string; team_two: string }>()
  if (!results.some((game) => game.id === matchId)) return httpError(c, 404, 'Completed game not found.')

  const ratings = new Map<string, number>()
  const rating = (id: string) => ratings.get(id) ?? 1000
  for (const game of results) {
    if (game.id === matchId) continue
    const one = game.team_one.split(',')
    const two = game.team_two.split(',')
    const delta = ratingDelta(one.map(rating), two.map(rating), game.score_one, game.score_two)
    for (const id of one) ratings.set(id, rating(id) + delta)
    for (const id of two) ratings.set(id, rating(id) - delta)
  }

  // Guard both writes against another host recording or deleting a result during the replay.
  const history = results.map((game) => game.id).join(',')
  const unchanged = `(SELECT group_concat(id) FROM (
    SELECT id FROM play_matches WHERE room_id = ? AND status = 'completed'
    ORDER BY completed_at, round_number, id
  )) = ?`
  const [, deleted] = await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE play_players SET rating = COALESCE(json_extract(?, '$.' || id), 1000)
      WHERE room_id = ? AND is_sub = 0 AND ${unchanged}`,
    ).bind(JSON.stringify(Object.fromEntries(ratings)), roomId, roomId, history),
    c.env.DB.prepare(
      `DELETE FROM play_matches WHERE room_id = ? AND id = ? AND status = 'completed' AND ${unchanged}`,
    ).bind(roomId, matchId, roomId, history),
    c.env.DB.prepare(
      `DELETE FROM play_players WHERE room_id = ? AND is_sub = 1
      AND NOT EXISTS (SELECT 1 FROM play_match_players WHERE player_id = play_players.id)`,
    ).bind(roomId),
  ])
  if (!deleted.meta.changes) return httpError(c, 409, 'Game history changed. Refresh and try again.')
  return c.json({ ok: true })
})

export default api
