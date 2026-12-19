import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  addPlayer,
  finishMatch,
  getRoom,
  joinRoom,
  leaveRoom,
  removePlayer,
  startAdditionalGame,
  startCourtGame,
  unlockHost,
  updatePlayerTarget,
  updateRoomSettings,
} from './api'
import { HostPanel } from './components/HostPanel'
import { GameHistory } from './components/GameHistory'
import { Leaderboard } from './components/Leaderboard'
import { LiveCourts } from './components/LiveCourts'
import { WaitingArea } from './components/WaitingArea'
import type { PlayRoomData } from './types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { Checkmark } from '../../components/icons'
import { OpenPlayBrand } from './components/OpenPlayBrand'
import { OpenPlayFooter } from './components/OpenPlayFooter'
import { OpenPlayNotFound } from './components/OpenPlayNotFound'

const tokenKey = (id: string) => `open-play-player:${id.toUpperCase()}`

export function RoomPage({ roomId, initialHostToken }: { roomId: string; initialHostToken?: string }) {
  const [data, setData] = useState<PlayRoomData | null>(null)
  const [playerToken, setPlayerToken] = useState(() => localStorage.getItem(tokenKey(roomId)) ?? '')
  const [hostToken, setHostToken] = useState(initialHostToken ?? '')
  const [name, setName] = useState('')
  const [subCount, setSubCount] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const isRoomNotFound = error === 'Game room not found.'
  usePageTitle(isRoomNotFound ? 'Game room not found | Open Play' : `${data?.room.title ?? 'Game room'} | Open Play`)
  const load = useCallback(async () => {
    const result = await getRoom(roomId, playerToken || undefined)
    setData(result)
    setError('')
  }, [roomId, playerToken])

  useEffect(() => {
    let alive = true
    const refresh = async () => {
      try {
        const result = await getRoom(roomId, playerToken || undefined)
        if (alive) {
          setData(result)
          setError('')
        }
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : 'Could not load this game room.')
      }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 5000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [roomId, playerToken])

  const currentPlayer = data?.players.find((player) => player.id === data.current_player_id)
  const waitingPlayers = useMemo(() => {
    if (!data) return []
    const playing = new Set(
      data.matches
        .filter((match) => match.status === 'scheduled')
        .flatMap((match) => match.players.map((player) => player.id)),
    )
    return data.players.filter(
      (player) => player.active && player.played < player.target_games && !playing.has(player.id),
    )
  }, [data])
  const requiredSubs = waitingPlayers.length < 4 ? 4 - waitingPlayers.length : 0
  const canStartCourtGame = waitingPlayers.length >= 4 || (waitingPlayers.length >= 2 && subCount === requiredSubs)
  const regularGamesStillInProgress = Boolean(
    data &&
    data.matches.some(
      (match) =>
        match.status === 'scheduled' &&
        match.players.some((participant) => {
          if (participant.sub) return false
          const player = data.players.find((candidate) => candidate.id === participant.id)
          return player?.active && player.played < player.target_games
        }),
    ),
  )
  const canAddAdditionalGame = Boolean(
    data &&
    waitingPlayers.length === 0 &&
    !regularGamesStillInProgress &&
    data.players.filter((player) => player.active).length >= 4,
  )

  useEffect(() => {
    setSubCount((current) => Math.min(current, requiredSubs))
  }, [requiredSubs])

  const runHostAction = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await action()
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not complete that action.')
    } finally {
      setBusy(false)
    }
  }
  const submitJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await joinRoom(roomId, name.trim())
      localStorage.setItem(tokenKey(roomId), result.player_token)
      setPlayerToken(result.player_token)
      setName('')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not join the game.')
    } finally {
      setBusy(false)
    }
  }
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Copy failed. You can copy the room link from your browser address bar.')
    }
  }
  const room = data?.room
  const expires = room
    ? new Date(room.expires_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : ''

  if (isRoomNotFound) return <OpenPlayNotFound />

  return (
    <div className={'flex min-h-screen flex-col overflow-visible bg-[#f3f1ea] text-[#20251f]'}>
      <div className="px-5 sm:px-8">
        <header
          className={`mx-auto flex min-h-[76px] w-full max-w-[1120px] flex-wrap items-center justify-between
            gap-3 py-3 sm:flex-nowrap sm:py-0`}
        >
          <OpenPlayBrand />
          <div className="flex items-center gap-3 max-[560px]:w-full max-[560px]:justify-between">
            <span className="font-mono text-[9px] text-[#72786d]">This link expires {expires || 'in 7 days'}</span>
            <button
              onClick={() => void copyLink()}
              aria-label={copied ? 'Room link copied' : 'Share room link'}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#cfd3c8] px-3 py-1.5 text-[10px]"
            >
              Share link
              {copied && <Checkmark className="h-3 w-3" />}
            </button>
          </div>
        </header>
      </div>
      <div className="border-b border-[#d9d9d0]" />
      <div className="px-5 sm:px-8">
        <div
          className={`mx-auto grid w-full max-w-[1120px] flex-1 gap-6 overflow-visible pt-7
            lg:grid-cols-[minmax(0,1fr)_290px]`}
        >
          {data && (
            <div className="col-span-full">
              <p className="mb-1 mt-0 font-mono text-[8px] uppercase tracking-[0.12em] text-[#41624b]">
                Pickleball · Adaptive shuffle
              </p>
              <h1 className="m-0 text-[clamp(28px,4vw,30px)] font-semibold leading-none tracking-[-0.05em]">
                {room?.title}
              </h1>
            </div>
          )}
          <div className="grid content-start gap-5 overflow-visible">
            {data && (
              <>
                <LiveCourts
                  room={data.room}
                  players={data.players}
                  matches={data.matches}
                  host={Boolean(hostToken)}
                  canStart={canStartCourtGame}
                  subCount={requiredSubs ? subCount : 0}
                  busy={busy}
                  onStartCourt={async (courtNumber, subCount) => {
                    setBusy(true)
                    setError('')
                    try {
                      await startCourtGame(roomId, courtNumber, hostToken, subCount)
                      await load()
                      setSubCount(0)
                      return true
                    } catch (cause) {
                      setError(cause instanceof Error ? cause.message : 'Could not start the game.')
                      return false
                    } finally {
                      setBusy(false)
                    }
                  }}
                  onFinish={(match, one, two) =>
                    runHostAction(() => finishMatch(roomId, match.id, hostToken, one, two))
                  }
                />
                {currentPlayer ? (
                  <div
                    className={`flex items-center justify-between gap-3 rounded-[4px] border border-[#dedfd5]
                      bg-[#fffefa] px-3 py-2`}
                  >
                    <div className="flex min-w-0 items-baseline gap-2">
                      <p className="m-0 truncate text-xs font-medium">
                        Hello, <strong>{currentPlayer.name}</strong>
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        void runHostAction(async () => {
                          await leaveRoom(roomId, playerToken)
                          localStorage.removeItem(tokenKey(roomId))
                          setPlayerToken('')
                        })
                      }
                      className="shrink-0 text-[9px] text-[#72786d] underline"
                    >
                      Leave this game
                    </button>
                  </div>
                ) : (
                  data && (
                    <form
                      id="open-play-join-form"
                      onSubmit={submitJoin}
                      className="grid gap-2 rounded-[4px] border border-[#dedfd5] bg-[#fffefa] p-4"
                    >
                      <p className="m-0 text-sm font-medium">Join the game</p>
                      <p className="m-0 text-[10px] leading-4 text-[#72786d]">
                        Choose the name everyone will see on the courts. If the host already added you, enter that same
                        name.
                      </p>
                      <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        maxLength={40}
                        placeholder="Your name (e.g. Jordan T.)"
                        className={`h-9 rounded-[3px] border border-[#d5d8ce] px-2.5 text-xs outline-none
                          focus:border-[#41624b]`}
                      />
                      <button
                        disabled={busy}
                        className="rounded-[3px] bg-[#41624b] px-3 py-2.5 text-xs text-white disabled:opacity-50"
                      >
                        Join
                      </button>
                    </form>
                  )
                )}
                <WaitingArea
                  players={waitingPlayers}
                  host={Boolean(hostToken)}
                  canAddAdditionalGame={canAddAdditionalGame}
                  subCount={subCount}
                  requiredSubs={requiredSubs}
                  onSubCountChange={setSubCount}
                />
                <GameHistory matches={data.matches} />
              </>
            )}
            {!data && <p className="text-xs text-[#72786d]">{error || 'Loading game room…'}</p>}
            {error && (
              <p role="alert" className="m-0 rounded-[3px] bg-[#f9e5df] px-3 py-2 text-xs text-[#7b3d3d]">
                {error}
              </p>
            )}
          </div>
          <aside className="flex flex-col gap-4 overflow-visible lg:min-h-0">
            {data && room && (
              <HostPanel
                room={room}
                players={data.players}
                matches={data.matches}
                canAddAdditionalGame={canAddAdditionalGame}
                hostToken={hostToken || null}
                onUnlock={async (password) => {
                  const result = await unlockHost(roomId, password)
                  setHostToken(result.host_token)
                  await load()
                }}
                onLock={() => setHostToken('')}
                onSaveSettings={(settings) => runHostAction(() => updateRoomSettings(roomId, hostToken, settings))}
                onSaveTarget={(playerId, target) =>
                  runHostAction(() => updatePlayerTarget(roomId, playerId, hostToken, target))
                }
                onAddPlayer={(playerName) => runHostAction(() => addPlayer(roomId, hostToken, playerName))}
                onStartAdditionalGame={async (courtNumber, playerIds) => {
                  await startAdditionalGame(roomId, hostToken, courtNumber, playerIds)
                  await load()
                }}
                onRemove={(playerId) => runHostAction(() => removePlayer(roomId, playerId, hostToken))}
              />
            )}
            {data && <Leaderboard players={data.players} />}
          </aside>
        </div>
        <OpenPlayFooter />
      </div>
    </div>
  )
}
