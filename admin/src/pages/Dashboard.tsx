import { useEffect, useState } from 'react'
import { PromptCard } from '../components/PromptCard'
import { PromptForm } from '../components/PromptForm'
import { PromptTable } from '../components/PromptTable'
import { EventsTable } from '../components/EventsTable'
import { CreateEventForm } from '../components/CreateEventForm'
import { EmailComposer } from '../components/EmailComposer'
import { WaitlistTable } from '../components/WaitlistTable'
import { PlayRoomsTable, type PlayRoom } from '../components/PlayRoomsTable'
import type { EventRecord, PromptData, WaitlistSignup } from '../types'

type Tab = 'events' | 'prompts' | 'play' | 'waitlist' | 'email'
type Store = 'local' | 'production'

function tabFromPath(): Tab {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/events') return 'events'
  if (path === '/prompts') return 'prompts'
  if (path === '/scoring' || path === '/play') return 'play'
  if (path === '/waitlist') return 'waitlist'
  if (path === '/emails' || path === '/email') return 'email'
  return 'events'
}

export const Dashboard = () => {
  const [tab] = useState<Tab>(tabFromPath)
  const [store, setStoreValue] = useState<Store>(() =>
    window.localStorage.getItem('pasture-admin-store') === 'production' ? 'production' : 'local',
  )
  const [events, setEvents] = useState<EventRecord[]>([])
  const [prompts, setPrompts] = useState<PromptData[]>([])
  const [playRooms, setPlayRooms] = useState<PlayRoom[]>([])
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null)
  const [signups, setSignups] = useState<WaitlistSignup[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [deletingPromptId, setDeletingPromptId] = useState<string | null>(null)
  const [pendingPromptDelete, setPendingPromptDelete] = useState<{
    id: string
    name: string
    submissionCount: number
  } | null>(null)
  const [endingPromptId, setEndingPromptId] = useState<string | null>(null)
  const [cloneSourceId, setCloneSourceId] = useState<string | null>(null)

  const setStore = (value: Store) => {
    window.localStorage.setItem('pasture-admin-store', value)
    setSelectedPromptId(null)
    setStoreValue(value)
  }

  const deletePrompt = async (promptId: string) => {
    setDeletingPromptId(promptId)
    try {
      const response = await fetch(`/admin/api/prompts/${encodeURIComponent(promptId)}?store=${store}`, {
        method: 'DELETE',
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not delete prompt.')
      setPrompts((current) => current.filter((prompt) => prompt.id !== promptId))
      setSelectedPromptId((current) => (current === promptId ? null : current))
      setPendingPromptDelete(null)
      setError('')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete prompt.')
    } finally {
      setDeletingPromptId(null)
    }
  }

  const endPrompt = async (promptId: string) => {
    setEndingPromptId(promptId)
    try {
      const response = await fetch(`/admin/api/prompts/${encodeURIComponent(promptId)}?store=${store}`, {
        method: 'PATCH',
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not end prompt.')
      setPrompts((current) =>
        current.map((prompt) => (prompt.id === promptId ? { ...prompt, config: body.config } : prompt)),
      )
      setError('')
    } catch (endError) {
      setError(endError instanceof Error ? endError.message : 'Could not end prompt.')
    } finally {
      setEndingPromptId(null)
    }
  }

  const setPollResultsRevealed = async (promptId: string, reveal: boolean) => {
    setEndingPromptId(promptId)
    try {
      const response = await fetch(`/admin/api/prompts/${encodeURIComponent(promptId)}?store=${store}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: reveal ? 'reveal' : 'hide' }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? `Could not${reveal ? 'reveal' : 'hide'} poll results.`)
      setPrompts((current) =>
        current.map((prompt) => (prompt.id === promptId ? { ...prompt, config: body.config } : prompt)),
      )
      setError('')
    } catch (revealError) {
      setError(
        revealError instanceof Error ? revealError.message : `Could not${reveal ? 'reveal' : 'hide'} poll results.`,
      )
    } finally {
      setEndingPromptId(null)
    }
  }

  const clonePrompt = (promptId: string) => setCloneSourceId(promptId)

  useEffect(() => {
    setLoading(true)
    setError('')
    if (tab === 'events') setEvents([])
    const request =
      tab === 'events'
        ? fetch(`/admin/api/events?store=${store}`).then(async (response) => {
            const body = await response.json()
            if (!response.ok) throw new Error(body.error ?? 'Could not load events.')
            setEvents(Array.isArray(body.events) ? body.events : [])
          })
        : tab === 'prompts'
          ? fetch(`/admin/api/prompts?store=${store}`).then(async (response) => {
              const body = await response.json()
              if (!response.ok) throw new Error(body.error ?? 'Could not load prompts.')
              setPrompts(Array.isArray(body.prompts) ? body.prompts : [])
            })
          : tab === 'play'
            ? fetch(`/admin/api/play?store=${store}`).then(async (response) => {
                const body = await response.json()
                if (!response.ok) throw new Error(body.error ?? 'Could not load Open Play rooms.')
                setPlayRooms(Array.isArray(body.rooms) ? body.rooms : [])
              })
            : tab === 'waitlist'
              ? fetch(`/admin/api/waitlist?store=${store}`).then(async (response) => {
                  const body = await response.json()
                  if (!response.ok) throw new Error(body.error ?? 'Could not load waitlist.')
                  setSignups(Array.isArray(body.signups) ? body.signups : [])
                })
              : Promise.all([
                  fetch(`/admin/api/prompts?store=${store}`).then(async (response) => {
                    const body = await response.json()
                    if (!response.ok) throw new Error(body.error ?? 'Could not load prompts.')
                    setPrompts(Array.isArray(body.prompts) ? body.prompts : [])
                  }),
                  fetch(`/admin/api/waitlist?store=${store}`).then(async (response) => {
                    const body = await response.json()
                    if (!response.ok) throw new Error(body.error ?? 'Could not load waitlist.')
                    setSignups(Array.isArray(body.signups) ? body.signups : [])
                  }),
                ])

    request
      .then(() => setError(''))
      .catch((loadError: Error) => setError(loadError.message))
      .finally(() => setLoading(false))
  }, [tab, store, reload])

  const selectedPrompt = prompts.find((prompt) => prompt.id === selectedPromptId)
  const pageTitle =
    tab === 'events'
      ? 'Events'
      : tab === 'prompts'
        ? 'Prompts'
        : tab === 'play'
          ? 'Open Play'
          : tab === 'waitlist'
            ? 'Waitlist'
            : 'Send emails'
  return (
    <main className="flex min-h-screen max-[680px]:block">
      <aside
        className={`sticky top-[0] flex [flex:0_0_250px] flex-col w-[250px] h-screen p-[0_15px_18px]
          [border-right:1px_solid_#dcdede] bg-[#eceeee] max-[900px]:[flex-basis:210px] max-[900px]:w-[210px]
          max-[680px]:[position:static] max-[680px]:flex max-[680px]:w-full max-[680px]:h-[auto]
          max-[680px]:p-[0_12px_8px] max-[680px]:[border-right:0] max-[680px]:[border-bottom:1px_solid_#dcdede]`}
      >
        <a
          className={`block flex-none p-[23px_11px] [border-bottom:1px_solid_#dcdede] text-[color:var(--ink)]
            text-[19px] font-extrabold tracking-[-0.075em] [text-decoration:none] [&_span]:text-[color:var(--muted)]
            [&_span]:text-[11px] [&_span]:font-medium [&_span]:tracking-[-0.02em] max-[680px]:p-[13px_4px_10px]
            max-[680px]:border-[0] max-[680px]:text-[18px]`}
          href="#"
        >
          pasture<span> / admin</span>
        </a>
        <p
          className={`m-[27px_11px_11px] text-[color:var(--muted)] text-[9px] font-mono tracking-[0.08em] uppercase
            max-[680px]:hidden`}
        >
          Workspace
        </p>
        <nav
          className="grid gap-[3px] max-[680px]:flex max-[680px]:gap-[3px] max-[680px]:[overflow-x:auto]"
          aria-label="Admin sections"
        >
          <a
            href="/events"
            className={
              tab === 'events'
                ? `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap active`
                : `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap`
            }
            aria-current={tab === 'events' ? 'page' : undefined}
          >
            Events
          </a>
          <a
            href="/prompts"
            className={
              tab === 'prompts'
                ? `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap active`
                : `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap`
            }
            aria-current={tab === 'prompts' ? 'page' : undefined}
          >
            Prompts
          </a>
          <a
            href="/play"
            className={
              tab === 'play'
                ? `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap active`
                : `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap`
            }
            aria-current={tab === 'play' ? 'page' : undefined}
          >
            Open Play
          </a>
          <a
            href="/waitlist"
            className={
              tab === 'waitlist'
                ? `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap active`
                : `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap`
            }
            aria-current={tab === 'waitlist' ? 'page' : undefined}
          >
            Waitlist
          </a>
          <a
            href="/emails"
            className={
              tab === 'email'
                ? `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap active`
                : `block w-full p-[11px] border-[1px_solid_transparent] rounded-[5px] text-[color:#444] bg-transparent
                  text-[12px] text-left [text-decoration:none] cursor-pointer [&:hover]:text-[color:var(--ink)]
                  [&:hover]:bg-[#e4e6e6] [&.active]:border-[color:#d7d9d9] [&.active]:text-[color:var(--ink)]
                  [&.active]:bg-[#fff] [&.active]:font-semibold max-[680px]:w-[auto] max-[680px]:flex-none
                  max-[680px]:p-[9px_11px] max-[680px]:whitespace-nowrap`
            }
            aria-current={tab === 'email' ? 'page' : undefined}
          >
            Send emails
          </a>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header
          className={`sticky top-[0] z-[5] flex items-center justify-between min-h-[76px] p-[0_30px]
            [border-bottom:1px_solid_var(--line)] bg-[var(--canvas)] [&_h1]:m-[0] [&_h1]:text-[color:var(--ink)]
            [&_h1]:text-[24px] [&_h1]:font-semibold [&_h1]:tracking-[-0.055em] max-[900px]:[padding-inline:22px]
            max-[680px]:[position:static] max-[680px]:min-h-[60px] max-[680px]:p-[0_16px] max-[680px]:[&_h1]:text-[21px]
            flex justify-between`}
        >
          <div />
          <div
            className={`inline-flex items-center gap-[7px] p-[0] border-[0] bg-transparent [&_button]:p-[8px_13px]
              [&_button]:border-[0] [&_button]:rounded-full [&_button]:text-[color:#666] [&_button]:bg-transparent
              [&_button]:text-[10px] [&_button]:font-mono [&_button]:cursor-pointer
              [&_button.selected]:text-[color:#fff] [&_button.selected]:bg-[var(--ink)]
              max-[680px]:[&_button]:p-[7px_9px] max-[680px]:[&_button]:text-[9px]`}
            role="group"
            aria-label="Data environment"
          >
            <button className={store === 'local' ? 'selected' : ''} onClick={() => setStore('local')}>
              Local
            </button>
            <button className={store === 'production' ? 'selected' : ''} onClick={() => setStore('production')}>
              Production
            </button>
          </div>
        </header>

        <div
          className={`w-[min(1500px,_100%)] p-[22px_30px_40px] max-[900px]:[padding-inline:22px]
            max-[680px]:p-[16px_16px_30px]`}
        >
          {error && (
            <p
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-800"
              role="alert"
            >
              {error}
            </p>
          )}
          {pendingPromptDelete && (
            <div
              className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200
              bg-red-50 px-4 py-3`}
            >
              <p className="m-0 text-[12px] text-red-800">
                Delete “{pendingPromptDelete.name}” and its {pendingPromptDelete.submissionCount} submissions? This
                cannot be undone.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPendingPromptDelete(null)}
                  className="rounded border border-stone-300 bg-white px-3 py-1.5 text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingPromptId === pendingPromptDelete.id}
                  onClick={() => void deletePrompt(pendingPromptDelete.id)}
                  className={`rounded border border-red-700 bg-red-700 px-3 py-1.5 text-[11px] text-white
                  disabled:opacity-60`}
                >
                  {deletingPromptId === pendingPromptDelete.id ? 'Deleting…' : 'Delete prompt'}
                </button>
              </div>
            </div>
          )}
          {tab === 'events' && (
            <section className="grid gap-4 pb-[42px]">
              <div className="flex justify-end">
                <CreateEventForm store={store} onSaved={() => setReload((value) => value + 1)} />
              </div>
              {loading ? (
                <p
                  className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
                    text-[12px] [&.error]:text-[color:#333] empty`}
                >
                  Loading events…
                </p>
              ) : (
                <EventsTable events={events} store={store} onChanged={() => setReload((value) => value + 1)} />
              )}
            </section>
          )}

          {tab === 'prompts' && (
            <section className="grid gap-4 pb-[42px]">
              <div className="flex justify-end">
                <PromptForm
                  store={store}
                  onSaved={() => setReload((value) => value + 1)}
                  cloneSource={prompts.find((prompt) => prompt.id === cloneSourceId) ?? null}
                  onCloneHandled={() => setCloneSourceId(null)}
                />
              </div>
              {loading ? (
                <p
                  className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
                    text-[12px] [&.error]:text-[color:#333] empty`}
                >
                  Loading prompts…
                </p>
              ) : prompts.length === 0 ? (
                <p
                  className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
                    text-[12px] [&.error]:text-[color:#333] empty`}
                >
                  No prompts yet.
                </p>
              ) : (
                <>
                  <PromptTable
                    prompts={prompts}
                    selectedId={selectedPromptId}
                    store={store}
                    deletingId={deletingPromptId}
                    onSelect={setSelectedPromptId}
                    onDelete={(id, name, submissionCount) => setPendingPromptDelete({ id, name, submissionCount })}
                  />
                  {selectedPrompt && (
                    <PromptCard
                      prompt={selectedPrompt}
                      onEnd={endPrompt}
                      onSetResultsRevealed={setPollResultsRevealed}
                      onClone={clonePrompt}
                      ending={endingPromptId === selectedPrompt.id}
                    />
                  )}
                </>
              )}
            </section>
          )}

          {tab === 'play' &&
            (loading ? (
              <p className="py-5 text-sm text-[var(--muted)]">Loading Open Play rooms…</p>
            ) : (
              <PlayRoomsTable
                rooms={playRooms}
                store={store}
                onDeleted={(roomId) => setPlayRooms((current) => current.filter((room) => room.id !== roomId))}
              />
            ))}

          {tab === 'waitlist' && (
            <section className="grid gap-4 pb-[42px]">
              {loading ? (
                <p
                  className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
                    text-[12px] [&.error]:text-[color:#333] empty`}
                >
                  Loading waitlist…
                </p>
              ) : (
                <WaitlistTable
                  signups={signups}
                  store={store}
                  onDeleted={(key) =>
                    setSignups((current) =>
                      current.filter(
                        (signup) => (signup.kv_key ?? `signup:${encodeURIComponent(signup.email)}`) !== key,
                      ),
                    )
                  }
                />
              )}
            </section>
          )}

          {tab === 'email' && (
            <section className="grid gap-4 pb-[42px]">
              {loading ? (
                <p
                  className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
                    text-[12px] [&.error]:text-[color:#333] empty`}
                >
                  Loading recipients…
                </p>
              ) : (
                <EmailComposer key={store} signups={signups} store={store} />
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
