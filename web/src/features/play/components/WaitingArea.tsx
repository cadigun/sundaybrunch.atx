import type { PlayPlayer } from '../types'

export function WaitingArea({
  players,
  canAddAdditionalGame,
}: {
  players: PlayPlayer[]
  canAddAdditionalGame: boolean
}) {
  return (
    <section className="border-t border-[#d9d9d0] pt-3">
      <p className="m-0 text-xs uppercase tracking-wide text-[#72786d]">Waiting</p>
      <div className="mt-1 text-xs">
        {players.length ? (
          players.map((player) => player.name).join(' · ')
        ) : (
          <span className="italic text-[#989d93]">
            No players waiting{canAddAdditionalGame ? '. The host can add an extra round.' : ''}
          </span>
        )}
      </div>
    </section>
  )
}
