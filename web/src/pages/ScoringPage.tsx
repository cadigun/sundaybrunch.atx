import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiBaseUrl } from '../api/constant'
import { usePageTitle } from '../hooks/usePageTitle'

type Player = { id: string; name: string; groupId: string; active: boolean; targetGames: number; playedGames: number }
type Group = { id: string; name: string }
type Match = {
  id: string
  groupId: string
  round?: number
  players: string[]
  status: 'scheduled' | 'completed' | 'cancelled'
  scores: [number, number]
}
type SessionState = { defaultGames: number; players: Player[]; groups: Group[]; matches: Match[] }
type Session = { id: string; event_title: string; game_type: string; state: SessionState }
const makeId = () => crypto.randomUUID()
const emptyState: SessionState = { defaultGames: 6, players: [], groups: [], matches: [] }

export function ScoringPage() {
  const { sessionId = '' } = useParams()
  const [session, setSession] = useState<Session | null>(null)
  const [state, setState] = useState<SessionState>(emptyState)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saveStatus, setSaveStatus] = useState('')
  const [playerDrafts, setPlayerDrafts] = useState<Record<string, string>>({})
  const [groupPendingDelete, setGroupPendingDelete] = useState<string | null>(null)
  const [setupOpen, setSetupOpen] = useState(true)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  const url = `${apiBaseUrl}/api/v1/scoring/${encodeURIComponent(sessionId)}`

  usePageTitle(`${session?.event_title || 'Pickleball'} | Pasture`)

  useEffect(() => {
    let cancelled = false
    fetch(url)
      .then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.error ?? 'Could not load scoring session.')
        if (!cancelled) {
          setSession(body.session)
          setState(body.session.state)
          setSetupOpen(!body.session.state.players.length)
          setError('')
        }
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load scoring session.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [url])

  useEffect(() => {
    if (!session) return
    const timer = window.setTimeout(() => {
      setSaveStatus('Saving…')
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const response = await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state }),
          })
          const body = await response.json().catch(() => ({}))
          if (!response.ok) throw new Error(body.error ?? 'Could not save changes.')
        })
        .then(() => setSaveStatus('Saved'))
        .catch((cause) => {
          setSaveStatus('Save failed')
          setError(cause instanceof Error ? cause.message : 'Could not save changes.')
        })
    }, 450)
    return () => window.clearTimeout(timer)
  }, [state, session, url])

  const groupCounts = useMemo(() => {
    const counts = new Map<string, { played: number; scheduled: number }>()
    for (const player of state.players) counts.set(player.id, { played: 0, scheduled: 0 })
    for (const match of state.matches)
      if (match.status !== 'cancelled')
        for (const id of match.players) {
          const count = counts.get(id)
          if (count) count[match.status === 'completed' ? 'played' : 'scheduled']++
        }
    return counts
  }, [state])

  const patchState = (change: (current: SessionState) => SessionState) => setState((current) => change(current))
  const addGroup = () =>
    patchState((current) => ({
      ...current,
      groups: [...current.groups, { id: makeId(), name: `Court ${current.groups.length + 1}` }],
    }))
  const addPlayer = (groupId: string, draft: string) => {
    const name = draft.trim()
    if (!name) return
    patchState((current) => ({
      ...current,
      players: [
        ...current.players,
        { id: makeId(), name, groupId, active: true, targetGames: current.defaultGames, playedGames: 0 },
      ],
    }))
    setPlayerDrafts((current) => ({ ...current, [groupId]: '' }))
  }
  const deleteGroup = (groupId: string) => {
    const group = state.groups.find((item) => item.id === groupId)
    const destination = state.groups.find((item) => item.id !== groupId)
    if (!group || !destination || state.groups.length < 2) return
    const playerCount = state.players.filter((player) => player.groupId === groupId).length
    const matchCount = state.matches.filter((match) => match.groupId === groupId).length
    patchState((current) => ({
      ...current,
      groups: current.groups.filter((item) => item.id !== groupId),
      players: current.players.map((player) =>
        player.groupId === groupId ? { ...player, groupId: destination.id } : player,
      ),
      matches: current.matches.flatMap((match) => {
        if (match.groupId !== groupId) return [match]
        if (match.status === 'completed') return [{ ...match, groupId: destination.id }]
        return []
      }),
    }))
    setPlayerDrafts((current) => {
      const next = { ...current }
      delete next[groupId]
      return next
    })
    setGroupPendingDelete(null)
    setSaveStatus(matchCount ? 'Court removed; saving…' : 'Saving…')
  }
  const updatePlayer = (id: string, changes: Partial<Player>) =>
    patchState((current) => {
      const players = current.players.map((player) =>
        player.id === id
          ? { ...player, ...changes, targetGames: Math.max(0, Number(changes.targetGames ?? player.targetGames) || 0) }
          : player,
      )
      const updated = players.find((player) => player.id === id)
      const previous = current.players.find((player) => player.id === id)
      const invalidateQueue = updated && previous && (!updated.active || updated.groupId !== previous.groupId)
      const matches = invalidateQueue
        ? current.matches.map((match) =>
            match.status === 'scheduled' && match.players.includes(id)
              ? { ...match, status: 'cancelled' as const }
              : match,
          )
        : current.matches
      return { ...current, players, matches }
    })
  const scheduleNextRound = () =>
    patchState((current) => {
      const latestRound = Math.max(
        0,
        ...current.matches.filter((match) => match.status !== 'cancelled').map((match) => match.round ?? 1),
      )
      if (current.matches.some((match) => (match.round ?? 1) === latestRound && match.status === 'scheduled'))
        return current
      const nextRound = latestRound + 1
      let next = current
      for (const group of current.groups) next = createMatch(next, group.id, nextRound)
      return next
    })

  const createMatch = (current: SessionState, groupId: string, round: number): SessionState => {
    const assignments = new Map<string, number>()
    const pairHistory = new Map<string, number>()
    for (const match of current.matches)
      if (match.groupId === groupId && match.status !== 'cancelled') {
        for (const id of match.players) assignments.set(id, (assignments.get(id) ?? 0) + 1)
        for (let i = 0; i < match.players.length; i++)
          for (let j = i + 1; j < match.players.length; j++) {
            const pair = [match.players[i], match.players[j]].sort().join(':')
            pairHistory.set(pair, (pairHistory.get(pair) ?? 0) + 1)
          }
      }
    const eligible = current.players
      .filter(
        (player) =>
          player.groupId === groupId && player.active && (assignments.get(player.id) ?? 0) < player.targetGames,
      )
      .sort((a, b) => (assignments.get(a.id) ?? 0) - (assignments.get(b.id) ?? 0))
    if (eligible.length < 4) return current
    const chosen = eligible.slice(0, 4)
    const variants = [
      [
        [0, 1],
        [2, 3],
      ],
      [
        [0, 2],
        [1, 3],
      ],
      [
        [0, 3],
        [1, 2],
      ],
    ]
    const team = variants
      .map((teams) => ({
        teams,
        cost: teams.reduce(
          (sum, pair) => sum + (pairHistory.get([chosen[pair[0]].id, chosen[pair[1]].id].sort().join(':')) ?? 0),
          0,
        ),
      }))
      .sort((a, b) => a.cost - b.cost)[0].teams
    const match: Match = {
      id: makeId(),
      groupId,
      round,
      players: team.flat().map((index) => chosen[index].id),
      status: 'scheduled',
      scores: [0, 0],
    }
    return { ...current, matches: [...current.matches, match] }
  }
  const completeMatch = (id: string) =>
    patchState((current) => ({
      ...current,
      matches: current.matches.map((match) => (match.id === id ? { ...match, status: 'completed' } : match)),
    }))

  const roundNumber = Math.max(
    1,
    ...state.matches.filter((match) => match.status !== 'cancelled').map((match) => match.round ?? 1),
  )
  const roundMatches = state.matches.filter(
    (match) => (match.round ?? 1) === roundNumber && match.status !== 'cancelled',
  )
  const playingIds = new Set(
    roundMatches.filter((match) => match.status === 'scheduled').flatMap((match) => match.players),
  )
  const waitingPlayers = state.players.filter(
    (player) =>
      player.active && player.targetGames > (groupCounts.get(player.id)?.played ?? 0) && !playingIds.has(player.id),
  )
  const canStartNextRound =
    !roundMatches.some((match) => match.status === 'scheduled') &&
    state.groups.some(
      (group) =>
        state.players.filter(
          (player) =>
            player.groupId === group.id &&
            player.active &&
            player.targetGames > (groupCounts.get(player.id)?.played ?? 0),
        ).length >= 4,
    )

  if (loading)
    return <main className="min-h-screen bg-[#211a2f] px-5 py-8 text-sm text-[#c5b7d0]">Loading scoring session…</main>
  if (error && !session)
    return (
      <main className="min-h-screen bg-[#211a2f] px-5 py-8 text-[#fff4e8]">
        <h1>Scoring link unavailable</h1>
        <p role="alert">{error}</p>
      </main>
    )

  return (
    <main className="min-h-screen bg-[#211a2f] px-5 pb-10 text-[#fff4e8] sm:px-8">
      <header className="mx-auto flex h-[76px] w-full max-w-[1220px] items-center justify-between sm:h-[92px]">
        <Link
          className="text-[21px] font-extrabold tracking-[-0.1em] text-[#fff4e8] sm:text-[25px]"
          to="/"
          aria-label="Pasture home"
        >
          pasture
        </Link>
        <span aria-live="polite" className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#c5b7d0]">
          {saveStatus}
        </span>
      </header>
      <section className="mx-auto w-full max-w-[1220px]">
        <div className="mb-5 border-b border-white/20 pb-4">
          <p className="mb-2 mt-0 font-mono text-[8px] uppercase tracking-[0.1em] text-[#c5b7d0]">
            Pickleball / live score
          </p>
          <h1 className="m-0 font-serif text-[clamp(26px,4vw,34px)] leading-[1.02] tracking-[-0.04em] text-[#fff4e8]">
            {session?.event_title}
          </h1>
        </div>
        {error && (
          <p role="alert" className="rounded-[3px] bg-[#ffe9df] p-2.5 text-xs text-[#7b3d3d]">
            {error}
          </p>
        )}
        <div
          className={`mb-4 flex flex-wrap items-center gap-x-2 font-mono text-[8px] uppercase tracking-[0.08em]
            text-[#c5b7d0]`}
        >
          <span>{state.players.filter((player) => player.active).length} players</span>
          <span aria-hidden="true">·</span>
          <span>{state.groups.length} courts</span>
          <span aria-hidden="true">·</span>
          <span>Round {roundNumber}</span>
        </div>
        <section className="grid gap-2.5">
          {roundMatches.map((match) => {
            const group = state.groups.find((item) => item.id === match.groupId)
            const players = match.players.map(
              (id) => state.players.find((player) => player.id === id)?.name ?? 'Player',
            )
            return (
              <article key={match.id} className="rounded-[10px] border border-white/15 bg-[#281f37] p-3 sm:p-4">
                <h2 className="mb-2 mt-0 font-mono text-[8px] font-medium uppercase tracking-[0.1em] text-[#c5b7d0]">
                  {group?.name ?? 'Court'}
                </h2>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
                  <div
                    className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-[10px] bg-[#e5eee0]
                    px-2 py-2 text-center text-[13px] font-medium leading-5 text-[#211a2f]`}
                  >
                    <span>{players[0]}</span>
                    <span>{players[1]}</span>
                  </div>
                  <span className="font-mono text-[8px] uppercase text-[#c5b7d0]">vs</span>
                  <div
                    className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-[10px] bg-[#efe5d6]
                    px-2 py-2 text-center text-[13px] font-medium leading-5 text-[#211a2f]`}
                  >
                    <span>{players[2]}</span>
                    <span>{players[3]}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[8px] leading-4 text-[#c5b7d0]">
                    {match.players
                      .map((id) => {
                        const player = state.players.find((item) => item.id === id)
                        return player ? `${player.name}: ${groupCounts.get(id)?.played ?? 0}/${player.targetGames}` : ''
                      })
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {match.status === 'scheduled' ? (
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={`${group?.name} team one score`}
                        type="number"
                        min="0"
                        value={match.scores[0]}
                        onChange={(event) =>
                          patchState((current) => ({
                            ...current,
                            matches: current.matches.map((item) =>
                              item.id === match.id
                                ? { ...item, scores: [Number(event.target.value), item.scores[1]] }
                                : item,
                            ),
                          }))
                        }
                        className={`w-11 rounded-[2px] border border-[#211a2f]/25 bg-[#fff4e8] px-1.5 py-1 text-center
                          text-xs text-[#211a2f]`}
                      />
                      <span>–</span>
                      <input
                        aria-label={`${group?.name} team two score`}
                        type="number"
                        min="0"
                        value={match.scores[1]}
                        onChange={(event) =>
                          patchState((current) => ({
                            ...current,
                            matches: current.matches.map((item) =>
                              item.id === match.id
                                ? { ...item, scores: [item.scores[0], Number(event.target.value)] }
                                : item,
                            ),
                          }))
                        }
                        className={`w-11 rounded-[2px] border border-[#211a2f]/25 bg-[#fff4e8] px-1.5 py-1 text-center
                          text-xs text-[#211a2f]`}
                      />
                      <button
                        onClick={() => completeMatch(match.id)}
                        className="rounded-full bg-[#ff8066] px-3 py-1.5 text-[10px] font-semibold text-[#211a2f]"
                      >
                        Finish game
                      </button>
                    </div>
                  ) : (
                    <strong>
                      {match.scores[0]} – {match.scores[1]}
                    </strong>
                  )}
                </div>
              </article>
            )
          })}
          {!roundMatches.length && <p className="m-0 py-2 text-[10px] text-[#c5b7d0]">No games scheduled yet.</p>}
        </section>
        <section className="py-3">
          <p className="mb-1.5 mt-0 font-mono text-[8px] uppercase tracking-[0.08em] text-[#c5b7d0]">
            Waiting for next round
          </p>
          <div className="flex flex-wrap gap-1">
            {waitingPlayers.map((player) => (
              <span key={player.id} className="rounded-full bg-white/5 px-2 py-1 text-[10px] text-[#fff4e8]">
                {player.name}
              </span>
            ))}
            {!waitingPlayers.length && <span className="text-[10px] text-[#c5b7d0]">No players waiting</span>}
          </div>
        </section>
        <button
          disabled={!canStartNextRound}
          onClick={scheduleNextRound}
          className={`rounded-full bg-[#ff8066] px-4 py-2 text-xs font-semibold text-[#211a2f] transition
            hover:bg-[#ffd166] disabled:cursor-not-allowed disabled:opacity-40`}
        >
          Next round
        </button>
        {!canStartNextRound && (
          <p className="mt-2 text-xs text-[#c5b7d0]">Finish active games or add four eligible players to a group.</p>
        )}
        <details
          open={setupOpen}
          onToggle={(event) => setSetupOpen(event.currentTarget.open)}
          className="mt-7 border-t border-white/20 pt-4"
        >
          <summary className="cursor-pointer font-mono text-[9px] uppercase tracking-[0.1em] text-[#c5b7d0]">
            Manage players and courts
          </summary>
          <section className="mb-5 rounded-[3px] border border-[#211a2f]/15 bg-[#fff4e8] p-4 text-[#211a2f]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-sm font-semibold">Player groups</h2>
                <p className="mb-0 mt-1 text-[10px] text-[#745e91]">
                  Groups stay separate. Add players, set their game targets, and mark them inactive when they leave.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs">
                Default games per player{' '}
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={state.defaultGames}
                  onChange={(e) =>
                    patchState((s) => ({ ...s, defaultGames: Math.max(0, Number(e.target.value) || 0) }))
                  }
                  className="w-14 rounded-[2px] border border-[#211a2f]/25 bg-white px-2 py-1 text-xs text-[#211a2f]"
                />
              </label>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {state.groups.map((group) => (
                <div key={group.id} className="rounded-[3px] border border-[#211a2f]/15 p-3">
                  <div className="mb-3 flex items-center gap-2 border-b border-[#211a2f]/15">
                    <input
                      aria-label="Group name"
                      value={group.name}
                      onChange={(e) =>
                        patchState((s) => ({
                          ...s,
                          groups: s.groups.map((g) => (g.id === group.id ? { ...g, name: e.target.value } : g)),
                        }))
                      }
                      className="min-w-0 flex-1 border-0 bg-transparent px-0 py-2 text-xs font-semibold outline-none"
                    />
                    <button
                      type="button"
                      disabled={state.groups.length < 2}
                      onClick={() => setGroupPendingDelete(group.id)}
                      className={`rounded px-2 py-1 text-[10px] text-[#b45b50] hover:bg-[#ffe9df]
                      disabled:cursor-not-allowed disabled:opacity-30`}
                      aria-label={`Delete ${group.name}`}
                      title={state.groups.length < 2 ? 'Keep at least one court' : 'Delete this court'}
                      aria-expanded={groupPendingDelete === group.id}
                    >
                      Delete court
                    </button>
                  </div>
                  {groupPendingDelete === group.id && (
                    <div
                      role="alertdialog"
                      aria-labelledby={`delete-court-title-${group.id}`}
                      className="mb-3 rounded-[3px] border border-[#b45b50]/20 bg-[#ffe9df] p-3 text-xs text-[#281b37]"
                    >
                      <p id={`delete-court-title-${group.id}`} className="m-0 font-semibold">
                        Delete {group.name}?
                      </p>
                      <p className="mb-3 mt-1 text-xs">
                        {state.players.filter((player) => player.groupId === group.id).length} player(s) and completed
                        game history will move to {state.groups.find((item) => item.id !== group.id)?.name}. Queued
                        games will be cleared.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => deleteGroup(group.id)}
                          className="rounded-full bg-[#b45b50] px-3 py-1.5 text-[10px] text-white"
                        >
                          Delete court
                        </button>
                        <button
                          type="button"
                          onClick={() => setGroupPendingDelete(null)}
                          className="rounded-full border border-[#281b37]/25 px-3 py-1.5 text-[10px] text-[#281b37]"
                        >
                          Keep court
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="grid gap-2">
                    {state.players
                      .filter((player) => player.groupId === group.id)
                      .map((player) => {
                        const counts = groupCounts.get(player.id) ?? { played: 0, scheduled: 0 }
                        return (
                          <div
                            key={player.id}
                            className={`grid grid-cols-[minmax(80px,1fr)_74px_74px_auto] items-center gap-2
                            rounded-[2px] bg-white/65 p-2 ${player.active ? '' : 'opacity-50'}`}
                          >
                            <div className="min-w-0">
                              <input
                                aria-label="Player name"
                                value={player.name}
                                onChange={(e) => updatePlayer(player.id, { name: e.target.value })}
                                className={`w-full border-0 bg-transparent text-xs font-medium text-[#211a2f]
                                outline-none`}
                              />
                              <span className="text-[9px] text-[#745e91]">
                                {counts.played} played{counts.scheduled ? ` · ${counts.scheduled} queued` : ''}
                              </span>
                            </div>
                            <label className="text-[9px] text-[#745e91]">
                              Target
                              <input
                                aria-label={`${player.name} game target`}
                                type="number"
                                min="0"
                                max="99"
                                value={player.targetGames}
                                onChange={(e) => updatePlayer(player.id, { targetGames: Number(e.target.value) })}
                                className={`mt-1 w-full rounded-[2px] border border-[#211a2f]/20 bg-white px-1.5 py-1
                                text-[10px] text-[#211a2f]`}
                              />
                            </label>
                            <label className="text-[9px] text-[#745e91]">
                              Games left
                              <span className="mt-1 block text-[10px] text-[#211a2f]">
                                {Math.max(0, player.targetGames - counts.played - counts.scheduled)}
                              </span>
                            </label>
                            <div className="flex flex-col gap-1">
                              <select
                                aria-label={`${player.name} group`}
                                value={player.groupId}
                                onChange={(e) => updatePlayer(player.id, { groupId: e.target.value })}
                                className={`max-w-20 rounded-[2px] border border-[#211a2f]/20 bg-white px-1 py-1
                                text-[9px] text-[#211a2f]`}
                              >
                                {state.groups.map((g) => (
                                  <option key={g.id} value={g.id}>
                                    {g.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                onClick={() => updatePlayer(player.id, { active: !player.active })}
                                className="rounded-full border border-[#211a2f]/25 px-2 py-1 text-[9px] text-[#211a2f]"
                              >
                                {player.active ? 'Left' : 'Rejoin'}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                  <form
                    className="mt-3 flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault()
                      addPlayer(group.id, playerDrafts[group.id] ?? '')
                    }}
                  >
                    <input
                      aria-label={`New player for ${group.name}`}
                      value={playerDrafts[group.id] ?? ''}
                      onChange={(event) =>
                        setPlayerDrafts((current) => ({ ...current, [group.id]: event.target.value }))
                      }
                      placeholder="Player name"
                      className={`min-w-0 flex-1 rounded-[2px] border border-[#211a2f]/25 bg-white px-2.5 py-2 text-xs
                      text-[#211a2f] placeholder:text-[#745e91]/60`}
                    />
                    <button
                      type="submit"
                      disabled={!(playerDrafts[group.id] ?? '').trim()}
                      className="rounded-full bg-[#211a2f] px-3 py-2 text-[10px] text-[#fff4e8] disabled:opacity-40"
                    >
                      + Add
                    </button>
                  </form>
                </div>
              ))}
              <button
                onClick={addGroup}
                className="min-h-16 rounded-[3px] border border-dashed border-[#211a2f]/25 text-xs text-[#745e91]"
              >
                + Add a group / court
              </button>
            </div>
          </section>
        </details>
      </section>
    </main>
  )
}
