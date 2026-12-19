export type PlayRoom = {
  id: string
  title: string
  sport: 'pickleball'
  scoring_system: 'adaptive_shuffle'
  court_count: number
  target_games: number
  created_at: string
  expires_at: string
}

export type PlayPlayer = {
  id: string
  name: string
  active: boolean
  rating: number
  target_games: number
  joined_at: string
  played: number
  wins: number
  losses: number
  ties: number
  points_for: number
  points_against: number
}

export type PlayMatch = {
  id: string
  round_number: number
  court_number: number
  score_one: number | null
  score_two: number | null
  status: 'scheduled' | 'completed' | 'cancelled'
  created_at: string
  completed_at: string | null
  players: Array<{ id: string; name: string; team: 1 | 2; sub: boolean }>
}

export type PlayRoomData = {
  room: PlayRoom
  players: PlayPlayer[]
  matches: PlayMatch[]
  can_leave: boolean
  current_player_id: string | null
}

export type PlayError = { error?: string }
