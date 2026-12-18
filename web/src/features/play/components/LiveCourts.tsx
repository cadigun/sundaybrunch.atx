import { useEffect, useState } from 'react'
import type { PlayMatch, PlayPlayer, PlayRoom } from '../types'

export function LiveCourts({
  room,
  players,
  matches,
  round,
  host,
  onFinish,
  onNextRound,
  busy,
}: {
  room: PlayRoom
  players: PlayPlayer[]
  matches: PlayMatch[]
  round: number
  host: boolean
  onFinish: (match: PlayMatch, one: number, two: number) => Promise<void>
  onNextRound: () => Promise<void>
  busy: boolean
}) {
  const roundMatches = matches.filter((match) => match.round_number === round && match.status !== 'cancelled')
  const scheduled = roundMatches.some((match) => match.status === 'scheduled')
  const playing = new Set(
    roundMatches
      .filter((match) => match.status === 'scheduled')
      .flatMap((match) => match.players.map((player) => player.id)),
  )
  const waiting = players.filter(
    (player) => player.active && player.played < player.target_games && !playing.has(player.id),
  )
  const eligibleCount = players.filter((player) => player.active && player.played < player.target_games).length
  return (
    <section className="grid gap-3">
      <div className="flex items-baseline justify-between border-b border-[#d9d9d0] pb-2">
        <h2 className="m-0 font-serif text-xl font-normal">{round ? `Round ${round}` : 'Courts'}</h2>
        <span className="text-[10px] text-[#72786d]">{room.court_count} courts</span>
      </div>
      {Array.from({ length: room.court_count }, (_, index) => {
        const courtNumber = index + 1
        const match = roundMatches.find((item) => item.court_number === courtNumber)
        return (
          <Court
            key={courtNumber}
            courtNumber={courtNumber}
            match={match}
            players={players}
            host={host}
            onFinish={onFinish}
            busy={busy}
          />
        )
      })}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9d9d0] pt-3">
        <div>
          <p className="m-0 text-[10px] uppercase tracking-wide text-[#72786d]">Waiting</p>
          <p className="mb-0 mt-1 text-xs">
            {waiting.length ? waiting.map((player) => player.name).join(' · ') : 'No players waiting'}
          </p>
        </div>
        {host && (
          <button
            disabled={busy || scheduled || eligibleCount < 4}
            onClick={() => void onNextRound()}
            className="rounded-[3px] bg-[#41624b] px-4 py-2.5 text-xs font-medium text-white disabled:opacity-40"
          >
            {busy ? 'Working…' : 'Start next round'}
          </button>
        )}
      </div>
      {host && !scheduled && eligibleCount < 4 && (
        <p className="m-0 text-[10px] text-[#72786d]">Four active players with games remaining are needed to start.</p>
      )}
    </section>
  )
}

function Court({
  courtNumber,
  match,
  players,
  host,
  onFinish,
  busy,
}: {
  courtNumber: number
  match?: PlayMatch
  players: PlayPlayer[]
  host: boolean
  onFinish: (match: PlayMatch, one: number, two: number) => Promise<void>
  busy: boolean
}) {
  const [one, setOne] = useState<number | ''>(match?.score_one ?? '')
  const [two, setTwo] = useState<number | ''>(match?.score_two ?? '')
  const [error, setError] = useState('')
  useEffect(() => {
    setOne(match?.score_one ?? '')
    setTwo(match?.score_two ?? '')
  }, [match?.id, match?.score_one, match?.score_two])
  const teamOne = match?.players.filter((player) => player.team === 1) ?? []
  const teamTwo = match?.players.filter((player) => player.team === 2) ?? []
  return (
    <article className="rounded-[4px] border border-[#dedfd5] bg-[#fffefa] p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="m-0 text-xs font-semibold">Court {courtNumber}</h3>
        <span className="font-mono text-[8px] uppercase tracking-wide text-[#72786d]">
          {match?.status ?? 'Waiting'}
        </span>
      </div>
      {match ? (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Team players={teamOne} allPlayers={players} />
            <span className="font-mono text-[8px] uppercase text-[#72786d]">vs</span>
            <Team players={teamTwo} allPlayers={players} right />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e5de] pt-2">
            <span className="text-[9px] text-[#72786d]">
              {[...teamOne, ...teamTwo]
                .map((player) => {
                  const state = players.find((item) => item.id === player.id)
                  return state ? `${state.name} ${state.played}/${state.target_games}` : player.name
                })
                .join(' · ')}
            </span>
            {match.status === 'completed' ? (
              <span className="font-mono text-xs font-medium">
                {match.score_one} – {match.score_two}
              </span>
            ) : host ? (
              <div className="flex items-center gap-1.5">
                <input
                  aria-label={`Court ${courtNumber} team one score`}
                  type="number"
                  min="0"
                  max="99"
                  value={one}
                  placeholder="0"
                  onChange={(event) => setOne(event.target.value === '' ? '' : Number(event.target.value))}
                  className="h-8 w-10 rounded-[2px] border border-[#d5d8ce] text-center text-xs"
                />
                <span className="text-xs">–</span>
                <input
                  aria-label={`Court ${courtNumber} team two score`}
                  type="number"
                  min="0"
                  max="99"
                  value={two}
                  placeholder="0"
                  onChange={(event) => setTwo(event.target.value === '' ? '' : Number(event.target.value))}
                  className="h-8 w-10 rounded-[2px] border border-[#d5d8ce] text-center text-xs"
                />
                <button
                  disabled={busy || one === '' || two === ''}
                  onClick={() => {
                    setError('')
                    void onFinish(match, Number(one), Number(two)).catch((cause) =>
                      setError(cause instanceof Error ? cause.message : 'Could not save score.'),
                    )
                  }}
                  className="rounded-[3px] bg-[#41624b] px-3 py-2 text-[10px] text-white disabled:opacity-50"
                >
                  Finish
                </button>
              </div>
            ) : (
              <span className="text-[10px] text-[#72786d]">Score pending</span>
            )}
          </div>
          {error && (
            <p role="alert" className="mb-0 mt-2 text-[10px] text-[#9c3d32]">
              {error}
            </p>
          )}
        </>
      ) : (
        <p className="m-0 py-3 text-[10px] text-[#72786d]">No game scheduled on this court.</p>
      )}
    </article>
  )
}

function Team({
  players,
  allPlayers,
  right = false,
}: {
  players: PlayMatch['players']
  allPlayers: PlayPlayer[]
  right?: boolean
}) {
  return (
    <div
      className={`flex min-h-14 flex-col justify-center gap-1 rounded-[8px] px-3 py-2 text-xs font-medium
        ${right ? 'bg-[#efe5d6] text-right' : 'bg-[#e5eee0]'}`}
    >
      {players.map((player) => (
        <span key={player.id}>{allPlayers.find((item) => item.id === player.id)?.name ?? player.name}</span>
      ))}
    </div>
  )
}
