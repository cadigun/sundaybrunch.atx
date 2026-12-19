import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { createRoom, getRoom, PlayApiError } from '../api'
import { OpenPlayBrand } from './OpenPlayBrand'
import { OpenPlayFooter } from './OpenPlayFooter'
import { Select } from './Select'

export function CreateRoomForm() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [courtCount, setCourtCount] = useState(2)
  const [targetGames, setTargetGames] = useState(6)
  const [password, setPassword] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [checkingRoom, setCheckingRoom] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  usePageTitle('Start a game | Open Play')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const created = await createRoom({
        title: title.trim(),
        sport: 'pickleball',
        court_count: courtCount,
        target_games: targetGames,
        host_password: password,
      })
      navigate(`/play/${encodeURIComponent(created.room_id)}`, {
        state: { hostToken: created.host_token },
        replace: true,
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the game room.')
    } finally {
      setSaving(false)
    }
  }
  const joinExistingRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = roomCode.trim().toUpperCase()
    if (code.length !== 4) {
      setJoinError('Enter the 4-character code.')
      return
    }
    setJoinError('')
    setCheckingRoom(true)
    try {
      await getRoom(code)
      navigate(`/play/${encodeURIComponent(code)}`)
    } catch (cause) {
      setJoinError(
        cause instanceof PlayApiError && cause.status === 404
          ? 'No game found with that code.'
          : cause instanceof Error
            ? cause.message
            : 'Could not check that code. Please try again.',
      )
    } finally {
      setCheckingRoom(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--paper)] text-[#20251f]">
      <div className="px-5 sm:px-8">
        <header
          className={`mx-auto flex min-h-[76px] w-full max-w-[1120px] flex-wrap items-center justify-between gap-3
            py-3 sm:flex-nowrap sm:py-0`}
        >
          <OpenPlayBrand />
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#72786d] max-[560px]:w-full">
            public preview
          </span>
        </header>
      </div>
      <div className="border-b border-[#d9d9d0]" />
      <div className="px-5 sm:px-8">
        <section className="mx-auto w-full max-w-[1120px] flex-1 py-8 md:py-12">
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.1fr)] lg:gap-6">
            <section className="self-start lg:pt-7">
              <h1 className="mb-7 mt-0 text-[clamp(28px,4vw,38px)] font-semibold leading-none tracking-[-0.05em]">
                A good game starts with the right plan.
              </h1>
              <div>
                <p className="mb-1.5 mt-0 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#41624b]">
                  Join a game
                </p>
                <p className="m-0 max-w-[460px] text-xs leading-5 text-[#8b9087]">
                  Enter the code your host shared to join.
                </p>
              </div>
              <form
                id="open-play-join-by-code-form"
                onSubmit={joinExistingRoom}
                className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
              >
                <input
                  id="open-play-room-code"
                  value={roomCode}
                  onChange={(event) => {
                    setRoomCode(event.target.value.toUpperCase().slice(0, 4))
                    setJoinError('')
                  }}
                  maxLength={4}
                  autoCapitalize="characters"
                  autoComplete="off"
                  aria-label="Four-character room code"
                  placeholder="xq2f"
                  className={`h-11 min-w-0 rounded-[3px] border border-[#d5d8ce] bg-white px-3 font-mono text-sm
                    uppercase tracking-[0.5em] outline-none focus:border-[#41624b]`}
                />
                {joinError && (
                  <p role="alert" className="col-span-2 row-start-2 m-0 text-[10px] text-[#9c3d32]">
                    {joinError}
                  </p>
                )}
                <button
                  disabled={checkingRoom}
                  className={`col-start-2 row-start-1 h-11 rounded-[3px] border border-[#41624b] bg-transparent px-3
                    text-xs text-[#41624b] transition hover:bg-[#41624b] hover:text-white disabled:opacity-60`}
                >
                  {checkingRoom ? 'Checking…' : 'Join'}
                </button>
              </form>
            </section>
            <form
              id="open-play-create-room-form"
              onSubmit={submit}
                className={`grid items-start gap-x-5 gap-y-4 rounded-[5px] border border-[#dedfd5] bg-[#fffefa] p-5
                  sm:grid-cols-2 sm:p-7`}
            >
              <div className="mb-1 border-b border-[#e5e5de] pb-4 sm:col-span-2">
                <p className="mb-1.5 mt-0 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#41624b]">
                  Host a game
                </p>
                <p className="m-0 max-w-[460px] text-xs leading-5 text-[#8b9087]">
                  Set up your courts, share the link, and let Open Play keep the games moving.
                </p>
              </div>
              {error && (
                <p
                  role="alert"
                  className="m-0 rounded-[3px] bg-[#f9e5df] px-3 py-2 text-xs text-[#7b3d3d] sm:col-span-2"
                >
                  {error}
                </p>
              )}
              <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">
                Game title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  maxLength={90}
                  placeholder="Saturday pickleball"
                  className={`h-10 rounded-[3px] border border-[#d5d8ce] bg-white px-3 text-sm outline-none
                    focus:border-[#41624b]`}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">
                Sport
                <Select value="pickleball" disabled>
                  <option value="pickleball">Pickleball</option>
                </Select>
              </label>
              <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">
                Scoring system
                <Select value="adaptive_shuffle" disabled>
                  <option value="adaptive_shuffle">Adaptive shuffle</option>
                </Select>
                <span className="font-normal leading-5 text-[#72786d]">
                  Players move between courts by performance.
                </span>
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Courts
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={courtCount}
                  onChange={(event) => setCourtCount(Number(event.target.value))}
                  className={`h-10 rounded-[3px] border border-[#d5d8ce] bg-white px-3 text-sm outline-none
                    focus:border-[#41624b]`}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Games per player
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={targetGames}
                  onChange={(event) => setTargetGames(Number(event.target.value))}
                  className={`h-10 rounded-[3px] border border-[#d5d8ce] bg-white px-3 text-sm outline-none
                    focus:border-[#41624b]`}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">
                Host password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className={`h-10 rounded-[3px] border border-[#d5d8ce] bg-white px-3 text-sm outline-none
                    focus:border-[#41624b]`}
                />
                <span className="font-normal leading-5 text-[#72786d]">
                  Only the host password can change settings, remove players, or enter scores.
                </span>
              </label>
              <button
                disabled={saving}
                className={`mt-1 h-11 rounded-[3px] bg-[#41624b] px-4 text-sm font-medium text-white transition
                  sm:col-span-2 hover:bg-[#304c38] disabled:opacity-60`}
              >
                {saving ? 'Creating room…' : 'Create Open Play'}
              </button>
            </form>
          </div>
        </section>
        <OpenPlayFooter />
      </div>
    </div>
  )
}
