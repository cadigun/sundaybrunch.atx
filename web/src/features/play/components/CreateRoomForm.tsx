import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { createRoom } from '../api'
import { OpenPlayBrand } from './OpenPlayBrand'
import { OpenPlayFooter } from './OpenPlayFooter'

export function CreateRoomForm() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [courtCount, setCourtCount] = useState(2)
  const [targetGames, setTargetGames] = useState(6)
  const [password, setPassword] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [joinError, setJoinError] = useState('')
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
  const joinExistingRoom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = roomCode.trim().toUpperCase()
    if (code.length !== 4) {
      setJoinError('Enter the four-character room code.')
      return
    }
    navigate(`/play/${encodeURIComponent(code)}`)
  }

  return (
    <main className="min-h-screen bg-[#f3f1ea] px-5 pb-12 text-[#20251f] sm:px-8">
      <header
        className={`mx-auto flex min-h-[76px] w-full max-w-[1120px] flex-wrap items-center justify-between gap-3
          border-b border-[#d9d9d0] py-3 sm:flex-nowrap sm:py-0`}
      >
        <OpenPlayBrand />
        <span
          className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#72786d] max-[560px]:w-full"
        >
          Community game rooms
        </span>
      </header>
      <section
        className={`mx-auto grid w-full max-w-[1120px] gap-10 pt-10 md:grid-cols-[minmax(0,0.8fr)_minmax(390px,1fr)]
          md:gap-16 md:pt-16`}
      >
        <div className="pt-2">
          <p className="mb-3 mt-0 font-mono text-[9px] uppercase tracking-[0.12em] text-[#41624b]">Host a game</p>
          <h1
            className={`mb-4 mt-0 max-w-[460px] font-serif text-[clamp(34px,5vw,52px)] font-normal leading-[0.98]
              tracking-[-0.04em]`}
          >
            A good game starts with a good shuffle.
          </h1>
          <p className="m-0 max-w-[420px] text-[13px] leading-6 text-[#62685e]">
            Set up your courts, share the link, and let Open Play keep the games moving.
          </p>
          <div className="mt-7 max-w-[360px] border-t border-[#d9d9d0] pt-4">
            <p className="mb-2 mt-0 text-xs font-medium">Joining an existing game?</p>
            <form onSubmit={joinExistingRoom} className="flex gap-2">
              <input
                value={roomCode}
                onChange={(event) => {
                  setRoomCode(event.target.value.toUpperCase().slice(0, 4))
                  setJoinError('')
                }}
                maxLength={4}
                autoCapitalize="characters"
                autoComplete="off"
                aria-label="Four-character room code"
                placeholder="Room code"
                className={`h-9 min-w-0 flex-1 rounded-[3px] border border-[#d5d8ce] bg-white px-3 font-mono text-xs
                  uppercase tracking-[0.12em]`}
              />
              <button className="rounded-[3px] border border-[#41624b] px-3 text-xs text-[#41624b]">Join</button>
            </form>
            {joinError && (
              <p role="alert" className="mb-0 mt-2 text-[10px] text-[#9c3d32]">
                {joinError}
              </p>
            )}
          </div>
        </div>

        <form onSubmit={submit} className="grid gap-4 rounded-[5px] border border-[#dedfd5] bg-[#fffefa] p-5 sm:p-7">
          {error && (
            <p role="alert" className="m-0 rounded-[3px] bg-[#f9e5df] px-3 py-2 text-xs text-[#7b3d3d]">
              {error}
            </p>
          )}
          <label className="grid gap-1.5 text-xs font-medium">
            Title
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
          <label className="grid gap-1.5 text-xs font-medium">
            Sport
            <select
              value="pickleball"
              disabled
              className="h-10 rounded-[3px] border border-[#d5d8ce] bg-[#f4f4ee] px-3 text-sm text-[#20251f]"
            >
              <option value="pickleball">Pickleball</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <label className="grid gap-1.5 text-xs font-medium">
            Scoring system
            <select
              value="adaptive_shuffle"
              disabled
              className="h-10 rounded-[3px] border border-[#d5d8ce] bg-[#f4f4ee] px-3 text-sm text-[#20251f]"
            >
              <option value="adaptive_shuffle">Adaptive shuffle</option>
            </select>
            <span className="font-normal leading-5 text-[#72786d]">
              Players move between courts by performance. Partners rotate each round.
            </span>
          </label>
          <label className="grid gap-1.5 text-xs font-medium">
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
              hover:bg-[#304c38] disabled:opacity-60`}
          >
            {saving ? 'Creating room…' : 'Create Open Play'}
          </button>
          <p className="m-0 text-center text-[10px] leading-4 text-[#72786d]">
            Your private room link stays active for seven days.
          </p>
        </form>
      </section>
      <OpenPlayFooter />
    </main>
  )
}
