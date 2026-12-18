import { useState, type FormEvent } from 'react'
import type { PlayPlayer, PlayRoom } from '../types'

type SettingsDraft = { title: string; court_count: number; target_games: number }

export function HostPanel({
  room,
  players,
  hostToken,
  onUnlock,
  onLock,
  onSaveSettings,
  onSaveTarget,
  onAddPlayer,
  onRemove,
}: {
  room: PlayRoom
  players: PlayPlayer[]
  hostToken: string | null
  onUnlock: (password: string) => Promise<void>
  onLock: () => void
  onSaveSettings: (settings: SettingsDraft) => Promise<void>
  onSaveTarget: (playerId: string, target: number) => Promise<void>
  onAddPlayer: (name: string) => Promise<void>
  onRemove: (playerId: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState<SettingsDraft>({
    title: room.title,
    court_count: room.court_count,
    target_games: room.target_games,
  })

  const unlock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onUnlock(password)
      setPassword('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not unlock Host view.')
    } finally {
      setBusy(false)
    }
  }
  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSaveSettings(settings)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save settings.')
    } finally {
      setBusy(false)
    }
  }
  const addPlayer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = playerName.trim()
    if (!name) return
    setBusy(true)
    setError('')
    try {
      await onAddPlayer(name)
      setPlayerName('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add player.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mt-6 border-t border-[#d9d9d0] pt-4">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between text-left text-xs font-medium text-[#41624b]"
      >
        <span>{hostToken ? 'Host view · unlocked' : 'Host view'}</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open &&
        (!hostToken ? (
          <form onSubmit={unlock} className="mt-3 flex flex-wrap gap-2">
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              aria-label="Host password"
              placeholder="Host password"
              className={`h-9 min-w-0 flex-1 rounded-[3px] border border-[#d5d8ce] bg-white px-3 text-xs outline-none
                focus:border-[#41624b]`}
            />
            <button
              disabled={busy}
              className="rounded-[3px] bg-[#41624b] px-3 py-2 text-xs text-white disabled:opacity-60"
            >
              {busy ? 'Checking…' : 'Unlock'}
            </button>
            {error && (
              <p role="alert" className="m-0 w-full text-xs text-[#9c3d32]">
                {error}
              </p>
            )}
          </form>
        ) : (
          <div className="mt-4 grid gap-5 pb-2">
            <div className="flex items-center justify-between">
              <p className="m-0 text-[10px] text-[#72786d]">
                Host controls are available on this device until the session expires.
              </p>
              <button type="button" onClick={onLock} className="text-[10px] text-[#41624b] underline">
                Lock
              </button>
            </div>
            <form onSubmit={saveSettings} className="grid gap-2 rounded-[3px] border border-[#dedfd5] bg-[#fffefa] p-3">
              <p className="m-0 text-xs font-semibold">Game settings</p>
              <input
                value={settings.title}
                onChange={(event) => setSettings((current) => ({ ...current, title: event.target.value }))}
                aria-label="Game name"
                maxLength={90}
                className="h-9 rounded-[3px] border border-[#d5d8ce] bg-white px-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-[10px] text-[#72786d]">
                  Courts
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={settings.court_count}
                    onChange={(event) =>
                      setSettings((current) => ({ ...current, court_count: Number(event.target.value) }))
                    }
                    className="h-9 rounded-[3px] border border-[#d5d8ce] bg-white px-2 text-xs text-[#20251f]"
                  />
                </label>
                <label className="grid gap-1 text-[10px] text-[#72786d]">
                  Default games
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={settings.target_games}
                    onChange={(event) =>
                      setSettings((current) => ({ ...current, target_games: Number(event.target.value) }))
                    }
                    className="h-9 rounded-[3px] border border-[#d5d8ce] bg-white px-2 text-xs text-[#20251f]"
                  />
                </label>
              </div>
              <button
                disabled={busy}
                className={`justify-self-start rounded-[3px] border border-[#41624b] px-3 py-2 text-[10px]
                  text-[#41624b] disabled:opacity-60`}
              >
                Save settings
              </button>
            </form>
            <div className="flex h-[300px] min-h-0 flex-col rounded-[3px] border border-[#dedfd5] bg-[#fffefa] p-3 lg:h-[420px]">
              <p className="mb-2 mt-0 shrink-0 text-xs font-semibold">Players</p>
              <form onSubmit={addPlayer} className="mb-3 flex shrink-0 gap-2">
                <input
                  value={playerName}
                  onChange={(event) => setPlayerName(event.target.value)}
                  required
                  maxLength={40}
                  placeholder="Player name"
                  aria-label="New player name"
                  className="h-9 min-w-0 flex-1 rounded-[3px] border border-[#d5d8ce] bg-white px-2 text-xs"
                />
                <button
                  disabled={busy}
                  className="rounded-[3px] bg-[#41624b] px-3 text-xs text-white disabled:opacity-60"
                >
                  Add
                </button>
              </form>
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain pr-1">
                {players
                  .filter((player) => player.active)
                  .map((player) => (
                    <HostPlayerRow key={player.id} player={player} onSaveTarget={onSaveTarget} onRemove={onRemove} />
                  ))}
                {!players.some((player) => player.active) && (
                  <p className="m-0 text-[10px] text-[#72786d]">No players yet.</p>
                )}
              </div>
            </div>
            {error && (
              <p role="alert" className="m-0 text-xs text-[#9c3d32]">
                {error}
              </p>
            )}
          </div>
        ))}
    </section>
  )
}

function HostPlayerRow({
  player,
  onSaveTarget,
  onRemove,
}: {
  player: PlayPlayer
  onSaveTarget: (id: string, target: number) => Promise<void>
  onRemove: (id: string) => Promise<void>
}) {
  const [target, setTarget] = useState(player.target_games)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await onSaveTarget(player.id, target)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update player.')
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      await onRemove(player.id)
      setConfirming(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove player.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[3px] bg-[#f2f2ec] px-2 py-2">
      <span className="min-w-24 flex-1 text-xs">{player.name}</span>
      <input
        type="number"
        min="0"
        max="30"
        value={target}
        onChange={(event) => setTarget(Number(event.target.value))}
        aria-label={`${player.name} game target`}
        className="h-8 w-14 rounded-[3px] border border-[#d5d8ce] bg-white px-2 text-xs"
      />
      <button
        type="button"
        onClick={() => void save()}
        disabled={busy || target === player.target_games}
        className="text-[10px] text-[#41624b] disabled:opacity-40"
      >
        Save
      </button>
      {confirming ? (
        <>
          <button type="button" onClick={() => void remove()} disabled={busy} className="text-[10px] text-[#9c3d32]">
            Confirm remove
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="text-[10px] text-[#72786d]">
            Cancel
          </button>
        </>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="text-[10px] text-[#9c3d32]">
          Remove
        </button>
      )}
      {error && (
        <p role="alert" className="m-0 w-full text-[10px] text-[#9c3d32]">
          {error}
        </p>
      )}
    </div>
  )
}
