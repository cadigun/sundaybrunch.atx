import { apiBaseUrl } from '../../api/constant'
import type { PlayError, PlayRoomData } from './types'

const base = `${apiBaseUrl}/api/v1/play`
const roomPath = (roomId: string) => encodeURIComponent(roomId.toUpperCase())

export class PlayApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'PlayApiError'
  }
}

async function request<T>(path: string, init: RequestInit = {}, hostToken?: string, playerToken?: string): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (hostToken) headers.set('Authorization', `Bearer ${hostToken}`)
  if (playerToken) headers.set('X-Play-Player-Token', playerToken)
  const response = await fetch(`${base}${path}`, { ...init, headers })
  const body = (await response.json().catch(() => ({}))) as PlayError & T
  if (!response.ok) throw new PlayApiError(body.error ?? 'The game could not be loaded.', response.status)
  return body
}

export const createRoom = (draft: {
  title: string
  sport: 'pickleball'
  court_count: number
  target_games: number
  host_password: string
}) =>
  request<{ room_id: string; expires_at: string; host_token: string }>('/rooms', {
    method: 'POST',
    body: JSON.stringify(draft),
  })

export const getRoom = (roomId: string, playerToken?: string) =>
  request<PlayRoomData>(`/rooms/${roomPath(roomId)}`, {}, undefined, playerToken)

export const joinRoom = (roomId: string, name: string) =>
  request<{ player: { id: string; name: string }; player_token: string }>(`/rooms/${roomPath(roomId)}/join`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  })

export const leaveRoom = (roomId: string, playerToken: string) =>
  request<{ ok: true }>(`/rooms/${roomPath(roomId)}/leave`, { method: 'POST' }, undefined, playerToken)

export const unlockHost = (roomId: string, password: string) =>
  request<{ host_token: string; expires_at: string }>(`/rooms/${roomPath(roomId)}/host/unlock`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  })

export const updateRoomSettings = (
  roomId: string,
  hostToken: string,
  settings: {
    title: string
    court_count: number
    target_games: number
  },
) =>
  request<{ ok: true }>(
    `/rooms/${roomPath(roomId)}/settings`,
    {
      method: 'PATCH',
      body: JSON.stringify(settings),
    },
    hostToken,
  )

export const updatePlayerTarget = (roomId: string, playerId: string, hostToken: string, targetGames: number) =>
  request<{ ok: true }>(
    `/rooms/${roomPath(roomId)}/players/${encodeURIComponent(playerId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ target_games: targetGames }),
    },
    hostToken,
  )

export const removePlayer = (roomId: string, playerId: string, hostToken: string) =>
  request<{ ok: true }>(
    `/rooms/${roomPath(roomId)}/players/${encodeURIComponent(playerId)}`,
    {
      method: 'DELETE',
    },
    hostToken,
  )

export const addPlayer = (roomId: string, hostToken: string, name: string) =>
  request<{ player: { id: string; name: string; active: true } }>(
    `/rooms/${roomPath(roomId)}/players`,
    { method: 'POST', body: JSON.stringify({ name }) },
    hostToken,
  )

export const startCourtGame = (roomId: string, courtNumber: number, hostToken: string, playerIds: string[]) =>
  request<{ round_number: number; matches_created: number; court_number: number }>(
    `/rooms/${roomPath(roomId)}/courts/${courtNumber}/start`,
    { method: 'POST', body: JSON.stringify({ player_ids: playerIds, sub_count: 4 - playerIds.length }) },
    hostToken,
  )

export const startAdditionalGame = (roomId: string, hostToken: string, courtNumber: number, playerIds: string[]) =>
  request<{ round_number: number; court_number: number }>(
    `/rooms/${roomPath(roomId)}/additional-games`,
    { method: 'POST', body: JSON.stringify({ court_number: courtNumber, player_ids: playerIds }) },
    hostToken,
  )

export const finishMatch = (roomId: string, matchId: string, hostToken: string, scoreOne: number, scoreTwo: number) =>
  request<{ ok: true }>(
    `/rooms/${roomPath(roomId)}/matches/${encodeURIComponent(matchId)}/finish`,
    {
      method: 'POST',
      body: JSON.stringify({ score_one: scoreOne, score_two: scoreTwo }),
    },
    hostToken,
  )

export const deleteMatch = (roomId: string, matchId: string, hostToken: string) =>
  request<{ ok: true }>(
    `/rooms/${roomPath(roomId)}/matches/${encodeURIComponent(matchId)}`,
    { method: 'DELETE' },
    hostToken,
  )
