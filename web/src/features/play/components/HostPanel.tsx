import { useState, type FormEvent } from 'react'
import type { PlayMatch, PlayPlayer, PlayRoom } from '../types'
import { NextGame } from './NextGame'
import { Select } from './Select'

type SettingsDraft = { title: string; court_count: number; target_games: number }

export function HostPanel({
  room,
  players,
  matches,
  canAddAdditionalGame,
  hostToken,
  onUnlock,
  onLock,
  onSaveSettings,
  onSaveTarget,
  onAddPlayer,
  waitingPlayers,
  schedulingDisabled,
  onStartCourt,
  onStartAdditionalGame,
  onRemove,
}: {
  room: PlayRoom
  players: PlayPlayer[]
  matches: PlayMatch[]
  canAddAdditionalGame: boolean
  hostToken: string | null
  onUnlock: (password: string) => Promise<void>
  onLock: () => void
  onSaveSettings: (settings: SettingsDraft) => Promise<void>
  onSaveTarget: (playerId: string, target: number) => Promise<void>
  onAddPlayer: (name: string) => Promise<void>
  waitingPlayers: PlayPlayer[]
  schedulingDisabled: boolean
  onStartCourt: (courtNumber: number, playerIds: string[]) => Promise<void>
  onStartAdditionalGame: (courtNumber: number, playerIds: string[]) => Promise<void>
  onRemove: (playerId: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [playerName, setPlayerName] = useState('')
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([])
  const [selectedCourtNumber, setSelectedCourtNumber] = useState(1)
  const [additionalGameOpen, setAdditionalGameOpen] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState<SettingsDraft>({
    title: room.title,
    court_count: room.court_count,
    target_games: room.target_games,
  })
  const scheduledMatches = matches.filter((match) => match.status === 'scheduled')
  const playingPlayerIds = new Set(scheduledMatches.flatMap((match) => match.players.map((player) => player.id)))
  const availableCourts = Array.from({ length: room.court_count }, (_, index) => index + 1).filter(
    (courtNumber) => !scheduledMatches.some((match) => match.court_number === courtNumber),
  )
  const availablePlayers = players.filter((player) => player.active && !playingPlayerIds.has(player.id))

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
  const startAdditionalGame = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const courtNumber = availableCourts.includes(selectedCourtNumber) ? selectedCourtNumber : (availableCourts[0] ?? 0)
    if (selectedPlayerIds.length !== 4 || !courtNumber) return
    setBusy(true)
    setError('')
    try {
      await onStartAdditionalGame(courtNumber, selectedPlayerIds)
      setSelectedPlayerIds([])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add an additional game.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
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
          <form id="open-play-host-unlock-form" onSubmit={unlock} className="mt-3 flex flex-wrap gap-2">
            <div
              className={`flex h-9 min-w-0 flex-1 overflow-hidden rounded-[3px] border border-[#d5d8ce] bg-white
                focus-within:border-[#41624b]`}
            >
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                aria-label="Host password"
                placeholder="Host password"
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide host password' : 'Show host password'}
                aria-pressed={showPassword}
                className={`px-3 text-xs text-[#41624b] hover:bg-[#f3f1ea] focus-visible:outline focus-visible:outline-2
                  focus-visible:outline-[#41624b]`}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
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
          <div className="mt-3 grid gap-5 pb-2">
            {!canAddAdditionalGame && (
              <NextGame
                players={waitingPlayers}
                courts={availableCourts}
                busy={busy || schedulingDisabled}
                onStart={onStartCourt}
              />
            )}
            <form
              id="open-play-host-settings-form"
              onSubmit={saveSettings}
              className="grid gap-2 rounded-[3px] border border-[#dedfd5] bg-[#fffefa] p-3"
            >
              <p className="m-0 text-xs font-semibold">Game settings</p>
              <input
                value={settings.title}
                onChange={(event) => setSettings((current) => ({ ...current, title: event.target.value }))}
                aria-label="Game name"
                maxLength={90}
                className="h-9 rounded-[3px] border border-[#d5d8ce] bg-white px-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-xs text-[#72786d]">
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
                <label className="grid gap-1 text-xs text-[#72786d]">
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
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={busy}
                  className={`rounded-[3px] border border-[#41624b] px-3 py-2 text-xs text-[#41624b]
                    disabled:opacity-60`}
                >
                  Save settings
                </button>
                <button
                  type="button"
                  onClick={onLock}
                  className={`rounded-[3px] border border-[#cfd3c8] px-3 py-2 text-xs text-[#41624b] transition-colors
                    hover:bg-[#f3f1ea]`}
                >
                  Lock
                </button>
              </div>
            </form>
            {canAddAdditionalGame && (
              <section className="rounded-[3px] border border-[#dedfd5] bg-[#fffefa] p-3">
                <button
                  type="button"
                  aria-expanded={additionalGameOpen}
                  aria-controls="play-additional-game-form"
                  onClick={() => setAdditionalGameOpen((value) => !value)}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <span>
                    <span className="block text-xs font-semibold">Additional game</span>
                    <p className="m-0 text-xs text-[#72786d]">Choose players to play one more game.</p>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-xs text-[#41624b]">
                    {additionalGameOpen ? '−' : '+'}
                  </span>
                </button>
                <form
                  id="open-play-additional-game-form"
                  hidden={!additionalGameOpen}
                  onSubmit={startAdditionalGame}
                  className="mt-3 grid gap-2"
                >
                  <label className="grid gap-1 text-xs text-[#72786d]">
                    Court
                    <Select
                      value={
                        availableCourts.includes(selectedCourtNumber) ? selectedCourtNumber : (availableCourts[0] ?? '')
                      }
                      onChange={(event) => setSelectedCourtNumber(Number(event.target.value))}
                      disabled={!availableCourts.length}
                      textSize="xs"
                    >
                      {availableCourts.map((courtNumber) => (
                        <option key={courtNumber} value={courtNumber}>
                          Court {courtNumber}
                        </option>
                      ))}
                      {!availableCourts.length && <option value="">No available courts</option>}
                    </Select>
                  </label>
                  <div className="max-h-36 overflow-y-auto rounded-[3px] border border-[#e5e5de]">
                    {availablePlayers.map((player) => {
                      const checked = selectedPlayerIds.includes(player.id)
                      return (
                        <label
                          key={player.id}
                          className={`flex items-center gap-2 border-b border-[#e5e5de] px-2 py-1.5 text-xs
                            last:border-b-0`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!checked && selectedPlayerIds.length >= 4}
                            onChange={() =>
                              setSelectedPlayerIds((current) =>
                                checked ? current.filter((id) => id !== player.id) : [...current, player.id],
                              )
                            }
                          />
                          <span>{player.name}</span>
                        </label>
                      )
                    })}
                    {!availablePlayers.length && (
                      <p className="m-0 p-2 text-xs text-[#72786d]">No players available.</p>
                    )}
                  </div>
                  <button
                    disabled={busy || selectedPlayerIds.length !== 4 || !availableCourts.length}
                    className={`justify-self-start rounded-[3px] border border-[#41624b] px-3 py-2 text-xs
                      text-[#41624b] disabled:opacity-50`}
                  >
                    Add game ({selectedPlayerIds.length}/4)
                  </button>
                </form>
              </section>
            )}
            <div
              className={`flex h-[300px] min-h-0 flex-col rounded-[3px] border border-[#dedfd5] bg-[#fffefa] p-3
                lg:h-[420px]`}
            >
              <p className="mb-2 mt-0 shrink-0 text-xs font-semibold">Players</p>
              <form id="open-play-host-add-player-form" onSubmit={addPlayer} className="mb-3 flex shrink-0 gap-2">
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
                  <p className="m-0 text-xs text-[#72786d]">No players yet.</p>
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
  const confirmAction = async () => {
    setBusy(true)
    setError('')
    try {
      await onRemove(player.id)
      setConfirming(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update player.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[3px] bg-[#f2f2ec] px-2 py-1.5">
      <div className="flex min-w-24 flex-1 flex-col items-start text-xs leading-4">
        <span className="max-w-full break-words text-xs">{player.name}</span>
        {!confirming && (
          <button
            type="button"
            aria-label={`Remove ${player.name}`}
            onClick={() => setConfirming(true)}
            className="text-[#9c3d32] underline"
          >
            Remove
          </button>
        )}
      </div>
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
        className="text-xs text-[#41624b] disabled:opacity-40"
      >
        Save
      </button>
      {confirming && (
        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <button type="button" onClick={() => void confirmAction()} disabled={busy} className="text-[#9c3d32]">
            Confirm remove
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="text-[#72786d]">
            Cancel
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="m-0 w-full text-xs text-[#9c3d32]">
          {error}
        </p>
      )}
    </div>
  )
}
