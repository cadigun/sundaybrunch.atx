import type { PlayPlayer } from '../types'

function percentage(player: PlayPlayer) {
  return player.played ? Math.round(((player.wins + player.ties / 2) / player.played) * 100) : 0
}

export function Leaderboard({ players }: { players: PlayPlayer[] }) {
  const standings = players
    .filter((player) => player.played > 0)
    .slice()
    .sort(
      (a, b) =>
        percentage(b) - percentage(a) ||
        b.points_for - b.points_against - (a.points_for - a.points_against) ||
        b.rating - a.rating ||
        a.name.localeCompare(b.name),
    )

  return (
    <section
      aria-labelledby="play-leaderboard-heading"
      className={`flex flex-col border-t border-[#d9d9d0] pt-4
        ${standings.length ? 'h-[420px] min-h-0 lg:h-auto lg:min-h-0 lg:flex-1' : ''}`}
    >
      <div className="mb-3 flex shrink-0 items-baseline justify-between gap-2">
        <h2 id="play-leaderboard-heading" className="m-0 text-xs font-medium text-[#41624b]">
          Leaderboard
        </h2>
      </div>
      {standings.length ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[3px] border border-[#dedfd5] bg-[#fffefa]">
          <div
            className={`grid grid-cols-[26px_minmax(0,1fr)_48px_40px_40px] gap-2 border-b border-[#e5e5de] px-3 py-2
              shrink-0 font-mono text-[8px] uppercase tracking-[0.08em] text-[#72786d]`}
          >
            <span>#</span>
            <span>Player</span>
            <span className="text-right">Played</span>
            <span className="text-right">Wins</span>
            <span className="text-right">%</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {standings.map((player, index) => (
              <div
                key={player.id}
                className={`grid grid-cols-[26px_minmax(0,1fr)_48px_40px_40px] gap-2 px-3 py-2 text-xs
                  ${index === 0 ? 'bg-[#edf2e9] text-[#304c38]' : 'text-[#20251f]'}
                  ${index < standings.length - 1 ? 'border-b border-[#e5e5de]' : ''}`}
              >
                <span className="font-mono text-[10px]">{index + 1}</span>
                <span className="truncate">{player.name}</span>
                <span className="text-right font-mono text-[10px]">
                  {player.played}/{player.target_games}
                </span>
                <span className="text-right font-mono text-[10px]">{player.wins}</span>
                <span className="text-right font-mono text-[10px]">{percentage(player)}%</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="m-0 text-[11px] italic text-[#989d93]">No standings yet.</p>
      )}
    </section>
  )
}
