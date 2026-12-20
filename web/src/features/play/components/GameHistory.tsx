import { useState } from 'react'
import type { PlayMatch } from '../types'

export function GameHistory({
  matches,
  busy,
  onDelete,
}: {
  matches: PlayMatch[]
  busy: boolean
  onDelete?: (id: string) => Promise<void>
}) {
  const [pendingId, setPendingId] = useState<string | null>(null)
  const completedGames = matches
    .filter((match) => match.status === 'completed')
    .slice()
    .sort((a, b) => a.round_number - b.round_number || a.court_number - b.court_number)

  return (
    <section
      className={`flex w-full flex-col border-t border-[#d9d9d0] pt-4 ${
        completedGames.length ? 'h-[420px] min-h-0' : ''
      }`}
    >
      <h2 id="play-game-history-heading" className="mb-3 shrink-0 text-xs font-medium text-[#41624b]">
        History
      </h2>
      <div id="play-game-history-content" className={completedGames.length ? 'min-h-0 flex-1' : ''}>
        {completedGames.length ? (
          <ol
            className={`m-0 h-full list-none divide-y divide-[#e5e5de] overflow-y-auto overscroll-contain rounded-[3px]
              border border-[#dedfd5] bg-[#fffefa] p-0`}
          >
            {completedGames.map((match, index) => {
              const teamOne = match.players.filter((player) => player.team === 1)
              const teamTwo = match.players.filter((player) => player.team === 2)
              const winner =
                match.score_one === match.score_two
                  ? null
                  : match.score_one !== null && match.score_two !== null
                    ? match.score_one > match.score_two
                      ? 1
                      : 2
                    : null

              return (
                <li key={match.id} className="px-2 py-2">
                  <div
                    className={`grid grid-flow-col auto-cols-max grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)]
                      items-center gap-1.5 text-xs font-medium`}
                  >
                    <span className="min-w-4 text-center font-mono text-[#72786d]">{index + 1}</span>
                    <TeamNames players={teamOne} winner={winner === 1} />
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {match.score_one ?? '—'}–{match.score_two ?? '—'}
                    </span>
                    <TeamNames players={teamTwo} right winner={winner === 2} />
                    {onDelete && (
                      <button
                        type="button"
                        aria-label={`Delete game ${index + 1} from history`}
                        aria-expanded={pendingId === match.id}
                        disabled={busy}
                        onClick={() => setPendingId(pendingId === match.id ? null : match.id)}
                        className={`grid size-8 place-items-center rounded text-[#9c3d32] hover:bg-[#f8eae7]
                          disabled:opacity-40`}
                      >
                        <svg
                          aria-hidden="true"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {!winner && match.score_one === match.score_two && (
                    <p className="m-0 pt-1 text-center font-mono text-xs uppercase tracking-wide text-[#72786d]">tie</p>
                  )}
                  {onDelete && pendingId === match.id && (
                    <div className="flex flex-wrap items-center justify-end gap-x-3 text-xs">
                      <span>Delete this result and update standings?</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          await onDelete(match.id)
                          setPendingId(null)
                        }}
                        className="min-h-8 text-[#9c3d32] underline disabled:opacity-40"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setPendingId(null)}
                        className="min-h-8 text-[#41624b] underline"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="m-0 text-xs italic text-[#989d93]">No completed games yet.</p>
        )}
      </div>
    </section>
  )
}

function TeamNames({
  players,
  right = false,
  winner,
}: {
  players: PlayMatch['players']
  right?: boolean
  winner: boolean
}) {
  const wonBadge = winner && (
    <span
      className={`shrink-0 max-sm:order-last rounded-[2px] bg-[#f0f0eb] px-1 py-0.5 font-mono text-xs font-semibold
        uppercase tracking-wide text-[#62685e]`}
    >
      won
    </span>
  )

  return (
    <div
      className={`flex min-h-10 min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-1.5 rounded-[4px] px-0.5
        py-1.5 sm:px-2 ${right ? 'items-end text-right sm:justify-end' : 'items-start'}`}
    >
      {right && wonBadge}
      <div className={`grid min-w-0 max-w-full gap-0.5 ${right ? 'justify-items-end' : ''}`}>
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
              {player.name}
            </span>
          ),
        )}
      </div>
      {!right && wonBadge}
    </div>
  )
}
