import type { PlayPlayer } from '../types'

export function WaitingArea({
  players,
  host,
  canAddAdditionalGame,
  subCount,
  requiredSubs,
  onSubCountChange,
}: {
  players: PlayPlayer[]
  host: boolean
  canAddAdditionalGame: boolean
  subCount: number
  requiredSubs: number
  onSubCountChange: (count: number) => void
}) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9d9d0] pt-3">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[10px] uppercase tracking-wide text-[#72786d]">Waiting</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          {players.length ? (
            <span>{players.map((player) => player.name).join(' · ')}</span>
          ) : canAddAdditionalGame ? (
            <span className="text-[11px] italic text-[#989d93]">
              No players waiting. The host can add an extra round.
            </span>
          ) : (
            <span className="text-[11px] italic text-[#989d93]">No players waiting</span>
          )}
          {host &&
            Array.from({ length: subCount }, (_, index) => (
              <span
                key={index}
                aria-label="Substitute"
                className={`rounded-[2px] bg-[#d9d9d0] px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-wide
                text-[#62685e]`}
              >
                sub
              </span>
            ))}
        </div>
      </div>
      {host && players.length >= 2 && players.length < 4 && subCount < requiredSubs && (
        <button
          type="button"
          onClick={() => onSubCountChange(subCount + 1)}
          className="rounded-[3px] border border-[#41624b] px-3 py-2 text-[10px] text-[#41624b]"
        >
          Add sub #{subCount + 1}
        </button>
      )}
      {host && subCount > 0 && (
        <button
          type="button"
          onClick={() => onSubCountChange(Math.max(0, subCount - 1))}
          className="px-2 text-[10px] text-[#72786d] underline"
        >
          Remove sub #{subCount}
        </button>
      )}
    </section>
  )
}
