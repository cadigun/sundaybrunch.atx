import { useState } from 'react'
import type { PlayPlayer } from '../types'
import { Select } from './Select'

export function NextGame({
  players,
  courts,
  busy,
  onStart,
}: {
  players: PlayPlayer[]
  courts: number[]
  busy: boolean
  onStart: (court: number, playerIds: string[]) => Promise<void>
}) {
  const [chosenCourt, setChosenCourt] = useState<number>()
  const [lineup, setLineup] = useState<string[]>()
  const [error, setError] = useState('')
  const queue = [...players].sort(
    (a, b) => a.played - b.played || b.rating - a.rating || a.joined_at.localeCompare(b.joined_at),
  )
  const suggested = queue.slice(0, 4).map((player) => player.id)
  const selected = lineup ?? suggested
  const court = chosenCourt ?? courts[0]
  const stale = selected.length !== suggested.length || selected.some((id) => !players.some((p) => p.id === id))
  const canStart = !busy && !stale && selected.length >= 2 && courts.includes(court)
  const subs = 4 - selected.length

  return (
    <form
      className="grid min-w-0 gap-2 rounded-[3px] border border-[#dedfd5] bg-[#fffefa] p-3 text-xs"
      onSubmit={async (event) => {
        event.preventDefault()
        if (!canStart) return
        setError('')
        try {
          await onStart(court, selected)
          setLineup(undefined)
          setChosenCourt(undefined)
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'Could not schedule the game.')
        }
      }}
    >
      <h3 className="m-0 text-xs font-semibold">Next game</h3>
      <label className="grid gap-1 text-[#72786d]">
        Court
        <Select
          textSize="xs"
          disabled={busy || !courts.length}
          value={courts.includes(court) ? court : ''}
          onChange={(event) => setChosenCourt(Number(event.target.value))}
        >
          {!courts.includes(court) && (
            <option value="" disabled>
              {courts.length ? 'Choose another court' : 'All courts in use'}
            </option>
          )}
          {courts.map((number) => (
            <option key={number} value={number}>
              Court {number}
            </option>
          ))}
        </Select>
      </label>
      <div className="flex items-center justify-between">
        <span className="font-medium">Up next</span>
        {lineup && (
          <button
            type="button"
            disabled={busy}
            className="text-[#41624b] underline"
            onClick={() => {
              setLineup(undefined)
              setError('')
            }}
          >
            Reset lineup
          </button>
        )}
      </div>
      {stale ? (
        <p role="alert" className="m-0 text-[#9c3d32]">
          The waiting list changed. Reset the lineup to continue.
        </p>
      ) : selected.length < 2 ? (
        <p className="m-0 text-[#72786d]">At least two waiting players are needed.</p>
      ) : (
        <>
          {selected.map((id, index) => (
            <Select
              key={index}
              aria-label={`Player ${index + 1} for next game`}
              textSize="xs"
              value={id}
              disabled={busy || queue.length <= 4}
              onChange={(event) => {
                setLineup(selected.map((current, slot) => (slot === index ? event.target.value : current)))
                setError('')
              }}
            >
              {queue
                .filter((player) => player.id === id || !selected.includes(player.id))
                .map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name} · {player.played}/{player.target_games} played
                  </option>
                ))}
            </Select>
          ))}
          {subs > 0 && (
            <p className="m-0 text-[#41624b]">
              Includes {subs} {subs === 1 ? 'substitute' : 'substitutes'} to fill the court.
            </p>
          )}
          <p className="m-0 text-[#72786d]">
            {queue.length > 4 && 'Choose a name to swap in another waiting player. '}Teams are balanced automatically.
          </p>
        </>
      )}
      <button
        type="submit"
        disabled={!canStart}
        className="rounded-[3px] bg-[#41624b] px-3 py-2 font-medium text-white disabled:opacity-50"
      >
        {courts.includes(court) ? `Confirm game on Court ${court}` : 'Confirm game'}
      </button>
      {error && (
        <p role="alert" className="m-0 text-[#9c3d32]">
          {error}
        </p>
      )}
    </form>
  )
}
