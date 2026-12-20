import { useEffect, useState } from 'react'
import type { PlayMatch, PlayPlayer, PlayRoom } from '../types'

export function LiveCourts({
  room,
  players,
  matches,
  host,
  onFinish,
  busy,
}: {
  room: PlayRoom
  players: PlayPlayer[]
  matches: PlayMatch[]
  host: boolean
  onFinish: (match: PlayMatch, one: number, two: number) => Promise<void>
  busy: boolean
}) {
  return (
    <section className="grid gap-3">
      {Array.from({ length: room.court_count }, (_, index) => {
        const courtNumber = index + 1
        const match = matches.filter((item) => item.court_number === courtNumber && item.status !== 'cancelled').at(-1)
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
  const teamOneWon =
    match?.status === 'completed' &&
    match.score_one !== null &&
    match.score_two !== null &&
    match.score_one > match.score_two
  const teamTwoWon =
    match?.status === 'completed' &&
    match.score_one !== null &&
    match.score_two !== null &&
    match.score_two > match.score_one
  return (
    <article className="rounded-[4px] border border-[#dedfd5] bg-[#fffefa] p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <h3 className="m-0 text-xs font-semibold">Court {courtNumber}</h3>
        <span className="font-mono text-xs uppercase tracking-wide text-[#72786d]">{match?.status ?? 'Waiting'}</span>
      </div>
      {match ? (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Team
              players={teamOne}
              allPlayers={players}
              score={match?.status === 'completed' ? match.score_one : null}
              winner={teamOneWon}
            />
            <span className="font-mono text-xs uppercase text-[#72786d]">vs</span>
            <Team
              players={teamTwo}
              allPlayers={players}
              score={match?.status === 'completed' ? match.score_two : null}
              winner={teamTwoWon}
              right
            />
          </div>
          {match.status !== 'completed' && (
            <div className="mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-[#e5e5de] pt-2">
              {host ? (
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
                    className="rounded-[3px] bg-[#41624b] px-3 py-2 text-xs text-white disabled:opacity-50"
                  >
                    Finish
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[#72786d]">Score pending</span>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="mb-0 mt-2 text-xs text-[#9c3d32]">
              {error}
            </p>
          )}
        </>
      ) : (
        <p className="m-0 py-3 text-xs text-[#72786d]">No game has started on this court.</p>
      )}
    </article>
  )
}

function Team({
  players,
  allPlayers,
  score,
  winner = false,
  right = false,
}: {
  players: PlayMatch['players']
  allPlayers: PlayPlayer[]
  score?: number | null
  winner?: boolean
  right?: boolean
}) {
  return (
    <div
      className={`flex min-h-14 min-w-0 flex-wrap items-center justify-between gap-1 rounded-[8px] px-1.5 sm:gap-2
        sm:px-3 py-2 text-xs font-medium ${right ? 'flex-row-reverse bg-[#efe5d6] text-right' : 'bg-[#e5eee0]'}`}
    >
      <div className={`grid min-w-0 max-w-full gap-1 ${right ? 'justify-items-end' : ''}`}>
        {players.map((player) =>
          player.sub ? (
            <span
              key={player.id}
              aria-label="Substitute"
              className={`rounded-[2px] bg-[#d9d9d0] px-1.5 py-0.5 font-mono text-xs uppercase tracking-wide
                text-[#62685e] ${right ? 'justify-self-end' : 'justify-self-start'}`}
            >
              sub
            </span>
          ) : (
            <span key={player.id} className="max-w-full truncate">
              {allPlayers.find((item) => item.id === player.id)?.name ?? player.name}
            </span>
          ),
        )}
      </div>
      {score !== null && score !== undefined && (
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          {winner && (
            <span
              className={`shrink-0 rounded-[2px] bg-[#f0f0eb] px-1 py-0.5 font-mono text-xs font-semibold uppercase
              tracking-wide text-[#62685e]`}
            >
              won
            </span>
          )}
          <span className="font-mono text-sm font-semibold tabular-nums">{score}</span>
        </div>
      )}
    </div>
  )
}
