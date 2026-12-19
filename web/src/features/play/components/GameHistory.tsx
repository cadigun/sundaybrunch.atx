import type { PlayMatch } from '../types'

export function GameHistory({ matches }: { matches: PlayMatch[] }) {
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
                    className={`grid grid-cols-[18px_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 text-[10px]
                      leading-tight`}
                  >
                    <span className="text-center font-mono text-[8px] text-[#989d93]">{index + 1}</span>
                    <TeamNames players={teamOne} winner={winner === 1} />
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {match.score_one ?? '—'}–{match.score_two ?? '—'}
                    </span>
                    <TeamNames players={teamTwo} right winner={winner === 2} />
                  </div>
                  {!winner && match.score_one === match.score_two && (
                    <p className="m-0 pt-1 text-center font-mono text-[7px] uppercase tracking-wide text-[#72786d]">
                      tie
                    </p>
                  )}
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="m-0 text-[11px] italic text-[#989d93]">No completed games yet.</p>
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
      className={`shrink-0 rounded-[2px] bg-[#f0f0eb] px-1 py-0.5 font-mono text-[8px] font-semibold uppercase
        tracking-wide text-[#62685e]`}
    >
      won
    </span>
  )

  return (
    <div
      className={`flex min-h-10 min-w-0 items-center gap-1.5 rounded-[4px] px-2 py-1.5
        ${right ? 'justify-end text-right' : ''}`}
    >
      {right && wonBadge}
      <div className={`grid min-w-0 max-w-[75%] gap-0.5 ${right ? 'justify-items-end' : ''}`}>
        {players.map((player) =>
          player.sub ? (
            <span
              key={player.id}
              aria-label="Substitute"
              className={`rounded-[2px] bg-[#d9d9d0] px-1 py-0.5 font-mono text-[6px] uppercase tracking-wide
                text-[#62685e] ${right ? 'justify-self-end' : 'justify-self-start'}`}
            >
              sub
            </span>
          ) : (
            <span key={player.id} className="truncate">
              {player.name}
            </span>
          ),
        )}
      </div>
      {!right && wonBadge}
    </div>
  )
}
