import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { formatDate } from '../lib/format'
import type { EventRecord } from '../types'
import { CreateEventForm } from './CreateEventForm'

type StatusFilter = 'all' | EventRecord['status']
type OpenFilter = 'status' | 'tag' | null
const copyActionClass =
  'inline-flex w-full items-center justify-start gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2] rounded-[4px] text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer [&:hover]:border-[color:#999] [&:hover]:text-[color:#111] [&:hover]:bg-[#f7f7f7] [&.copied]:border-[color:#888] [&.copied]:text-[color:#111] [&.copied]:bg-[#f1f1f1]'

export const EventsTable = ({
  events,
  onChanged,
  store,
}: {
  events: EventRecord[]
  onChanged: () => void
  store: 'local' | 'production'
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [searchText, setSearchText] = useState('')
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [deletedId, setDeletedId] = useState<string | null>(null)
  const [openActionsId, setOpenActionsId] = useState<string | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const actionButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  const availableTags = useMemo(() => [...new Set(events.flatMap((event) => event.tags))].sort(), [events])
  const visibleEvents = events.filter((event) => {
    const query = searchText.trim().toLowerCase()
    const matchesText =
      !query ||
      [
        event.title,
        event.id,
        event.location,
        event.region_code,
        event.url_label ?? '',
        event.url ?? '',
        ...event.tags,
      ].some((value) => value.toLowerCase().includes(query))
    return (
      matchesText &&
      (statusFilter === 'all' || event.status === statusFilter) &&
      (tagFilter === 'all' || event.tags.includes(tagFilter))
    )
  })
  const hasFilters = searchText.trim() !== '' || statusFilter !== 'all' || tagFilter !== 'all'

  const closeActions = useCallback(() => {
    setOpenActionsId(null)
    setMenuPosition(null)
  }, [])

  const toggleActions = (event: ReactMouseEvent<HTMLButtonElement>, id: string) => {
    if (openActionsId === id) {
      closeActions()
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const menuWidth = 180
    const top = Math.min(window.innerHeight - 8, rect.bottom + 6)
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth))
    setOpenActionsId(id)
    setMenuPosition({ top, left })
  }

  useLayoutEffect(() => {
    if (!openActionsId || !menuRef.current) return
    const button = actionButtonRefs.current.get(openActionsId)
    if (!button) return

    const buttonRect = button.getBoundingClientRect()
    const menuRect = menuRef.current.getBoundingClientRect()
    const gap = 6
    const edge = 8
    const top =
      buttonRect.bottom + gap + menuRect.height <= window.innerHeight - edge
        ? buttonRect.bottom + gap
        : Math.max(edge, buttonRect.top - menuRect.height - gap)
    const left = Math.max(edge, Math.min(window.innerWidth - menuRect.width - edge, buttonRect.right - menuRect.width))

    setMenuPosition((current) => (current?.top === top && current.left === left ? current : { top, left }))
  }, [openActionsId])

  useEffect(() => {
    if (!openActionsId) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || actionButtonRefs.current.get(openActionsId)?.contains(target)) return
      closeActions()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeActions()
    }
    const onScroll = () => {
      if (!document.querySelector('[role="dialog"][aria-modal="true"]')) closeActions()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('scroll', onScroll, true)
    }
  }, [closeActions, openActionsId])

  const copy = async (event: EventRecord, kind: 'id' | 'url') => {
    const value = kind === 'id' ? event.id : event.url || eventPageUrl(event.id, store)
    try {
      await navigator.clipboard.writeText(value)
      setCopied(`${event.id}:${kind}`)
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied(`${event.id}:error`)
      window.setTimeout(() => setCopied(''), 1600)
    }
  }

  const deleteEvent = async (eventRecord: EventRecord) => {
    setDeletingId(eventRecord.id)
    setError('')
    try {
      const response = await fetch(`/admin/api/events/${encodeURIComponent(eventRecord.id)}?store=${store}`, {
        method: 'DELETE',
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not delete event.')
      setDeletedId(eventRecord.id)
      window.setTimeout(() => {
        closeActions()
        onChanged()
      }, 900)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete event.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="grid gap-5 border-b border-[var(--line)] py-5">
      <header className="flex items-end justify-between gap-5 max-[680px]:items-start max-[680px]:flex-col">
        <div>
          <p className="m-[0_0_8px] font-mono text-[10px] uppercase tracking-[0.09em] text-[var(--muted)]">
            Upcoming gatherings
          </p>
          <h2 className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]">Events</h2>
        </div>
        <p className="m-0 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
          <strong className="mr-1.5 text-[20px] font-semibold tracking-[-0.06em] text-[var(--ink)]">
            {events.length}
          </strong>
          {events.length === 1 ? 'event' : 'events'}
        </p>
      </header>

      {events.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`flex min-h-9 min-w-[220px] flex-1 items-center gap-2 rounded-full border border-stone-200
            bg-white px-3.5 text-stone-500 focus-within:border-stone-400`}
          >
            <SearchIcon />
            <input
              className={`min-w-0 flex-1 border-0 bg-transparent py-2 text-xs text-stone-900 outline-none
              placeholder:text-stone-400`}
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search events, locations, tags…"
              aria-label="Search events"
            />
          </label>
          <FilterBadge
            label="Status"
            value={statusFilter === 'all' ? 'Any' : statusFilter}
            open={openFilter === 'status'}
            active={statusFilter !== 'all'}
            onToggle={() => setOpenFilter(openFilter === 'status' ? null : 'status')}
          >
            {(['all', 'pending', 'open', 'closed'] as StatusFilter[]).map((value) => (
              <MenuOption
                key={value}
                selected={statusFilter === value}
                onClick={() => {
                  setStatusFilter(value)
                  setOpenFilter(null)
                }}
              >
                {value === 'all' ? 'Any status' : capitalize(value)}
              </MenuOption>
            ))}
          </FilterBadge>
          <FilterBadge
            label="Tag"
            value={tagFilter === 'all' ? 'Any' : tagFilter}
            open={openFilter === 'tag'}
            active={tagFilter !== 'all'}
            onToggle={() => setOpenFilter(openFilter === 'tag' ? null : 'tag')}
          >
            <MenuOption
              selected={tagFilter === 'all'}
              onClick={() => {
                setTagFilter('all')
                setOpenFilter(null)
              }}
            >
              Any tag
            </MenuOption>
            {availableTags.map((tag) => (
              <MenuOption
                key={tag}
                selected={tagFilter === tag}
                onClick={() => {
                  setTagFilter(tag)
                  setOpenFilter(null)
                }}
              >
                {tag}
              </MenuOption>
            ))}
          </FilterBadge>
          {hasFilters && (
            <button
              className={`rounded-full border border-transparent px-2.5 py-2 text-[11px] text-stone-500
              hover:text-stone-900`}
              type="button"
              onClick={() => {
                setSearchText('')
                setStatusFilter('all')
                setTagFilter('all')
                setOpenFilter(null)
              }}
            >
              Clear
            </button>
          )}
          <span className="ml-auto whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.06em] text-stone-400">
            {visibleEvents.length} shown
          </span>
        </div>
      )}

      {error && (
        <p className="m-0 text-[12px] text-red-700" role="alert">
          {error}
        </p>
      )}
      {!events.length ? (
        <p className="m-0 border-t border-[var(--line)] py-[18px] text-[12px] text-[var(--muted)]">No events yet.</p>
      ) : !visibleEvents.length ? (
        <p className="m-0 border-t border-[var(--line)] py-[18px] text-[12px] text-[var(--muted)]">
          No events match those filters.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[980px] w-full border-collapse text-left text-[11px]">
            <thead>
              <tr>
                {['ID', 'Title', 'Starts', 'Location', 'Region', 'Tags', 'Status', 'Link', 'Actions'].map((heading) => (
                  <th
                    key={heading}
                    className={`border-b border-[#c9c9c9] px-[9px] py-[8px] font-mono text-[9px] uppercase
                      tracking-[0.07em] text-[var(--muted)]`}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleEvents.map((event) => (
                <tr key={event.id}>
                  <td
                    className={`border-t border-[#dedede] px-[9px] py-3 align-middle font-mono text-[10px]
                      text-stone-500`}
                  >
                    {event.id}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                    <strong className="font-semibold text-[var(--ink)]">{event.title}</strong>
                  </td>
                  <td className="whitespace-nowrap border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                    {formatDate(event.start_time)}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">{event.location}</td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                    {event.region_code.toUpperCase()}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                    <div className="flex flex-wrap items-center gap-1">
                      {event.tags.length
                        ? event.tags.map((tag) => (
                            <span
                              className={`rounded-full border border-stone-300 bg-white px-2 py-1 font-mono text-[9px]
                                lowercase text-stone-600`}
                              key={tag}
                            >
                              {tag}
                            </span>
                          ))
                        : '—'}
                    </div>
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                    <span
                      className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase ${
                        event.status === 'closed'
                          ? 'border-rose-200 bg-rose-50 text-rose-800'
                          : event.status === 'open'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-stone-200 bg-stone-50 text-stone-600'
                        }`}
                    >
                      {event.status}
                    </span>
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle text-[#555]">
                    <a
                      className="text-stone-900 underline underline-offset-2"
                      href={event.url || eventPageUrl(event.id, store)}
                      target="_blank"
                      rel="noreferrer"
                      title={event.url || eventPageUrl(event.id, store)}
                    >
                      {event.url ? event.url_label || 'Open RSVP' : 'View event'}
                    </a>
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-3 align-middle">
                    <div className="min-w-[92px]">
                      <button
                        className={`inline-flex min-h-8 items-center gap-2 rounded-md border border-stone-200 bg-white
                          px-3 text-[11px] font-medium text-stone-700 hover:border-stone-400 hover:text-stone-950`}
                        type="button"
                        aria-expanded={openActionsId === event.id}
                        ref={(node) => {
                          if (node) actionButtonRefs.current.set(event.id, node)
                          else actionButtonRefs.current.delete(event.id)
                        }}
                        onClick={(clickEvent) => toggleActions(clickEvent, event.id)}
                      >
                        Actions
                      </button>
                      {openActionsId === event.id &&
                        menuPosition &&
                        createPortal(
                          <div
                            ref={menuRef}
                            role="group"
                            aria-label={`Actions for ${event.title}`}
                            className={`grid gap-1 rounded-md border border-stone-200 bg-white p-1.5
                              shadow-[0_8px_20px_#00000018]`}
                            style={{
                              position: 'fixed',
                              top: menuPosition.top,
                              left: menuPosition.left,
                              width: 180,
                              zIndex: 30,
                            }}
                          >
                            <CreateEventForm event={event} onSaved={onChanged} onClose={closeActions} store={store} />
                            <button
                              className={copied === `${event.id}:id` ? `${copyActionClass} copied` : copyActionClass}
                              type="button"
                              aria-label={copied === `${event.id}:id` ? 'Event ID copied' : 'Copy event ID'}
                              title={copied === `${event.id}:id` ? 'Copied' : 'Copy event ID'}
                              onClick={() => void copy(event, 'id')}
                            >
                              {copied === `${event.id}:id` ? 'Copied ID ✓' : 'Copy ID'}
                            </button>
                            <button
                              className={copied === `${event.id}:url` ? `${copyActionClass} copied` : copyActionClass}
                              type="button"
                              aria-label={copied === `${event.id}:url` ? 'Event URL copied' : 'Copy event URL'}
                              title={copied === `${event.id}:url` ? 'Copied' : 'Copy event URL'}
                              onClick={() => void copy(event, 'url')}
                            >
                              {copied === `${event.id}:url` ? 'Copied URL ✓' : 'Copy URL'}
                            </button>
                            {copied === `${event.id}:error` && <small role="status">Copy failed</small>}
                            <CreateEventForm
                              event={event}
                              action="clone"
                              onSaved={onChanged}
                              onClose={closeActions}
                              store={store}
                            />
                            {confirmingDeleteId === event.id ? (
                              <div className="grid gap-1 rounded border border-red-200 bg-red-50 p-2">
                                <span className="text-[10px] text-red-800">Delete this event permanently?</span>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={deletingId === event.id}
                                    onClick={() => void deleteEvent(event)}
                                    className="font-mono text-[9px] text-red-700 underline disabled:opacity-50"
                                  >
                                    {deletingId === event.id ? 'Deleting…' : 'Confirm delete'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmingDeleteId(null)}
                                    className="font-mono text-[9px] text-stone-600 underline"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                className={`inline-flex w-full items-center justify-start gap-1.5 rounded-[4px] border
                                  border-red-200 bg-red-50 p-[6px_9px] text-left font-mono text-[9px] text-red-700
                                  cursor-pointer transition-colors hover:border-red-300 hover:bg-red-100
                                  hover:text-red-800 disabled:cursor-wait disabled:opacity-50`}
                                type="button"
                                aria-label={`Delete ${event.title}`}
                                title="Delete event"
                                disabled={deletingId === event.id}
                                onClick={() => setConfirmingDeleteId(event.id)}
                              >
                                <span>
                                  {deletedId === event.id
                                    ? 'Deleted ✓'
                                    : deletingId === event.id
                                      ? 'Deleting…'
                                      : 'Delete'}
                                </span>
                              </button>
                            )}
                          </div>,
                          document.body,
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function FilterBadge({
  label,
  value,
  active,
  open,
  onToggle,
  children,
}: {
  label: string
  value: string
  active: boolean
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div className="relative">
      <button
        className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-[11px] transition
          ${active ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'}`}
        type="button"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className={active ? 'text-white/65' : 'text-stone-400'}>{label}</span>
        <span className="font-medium">{value}</span>
        <ChevronIcon />
      </button>
      {open && (
        <div
          className={`absolute left-0 top-[calc(100%+8px)] z-10 min-w-40 rounded-xl border border-stone-200 bg-white
          p-1.5 shadow-[0_12px_30px_#00000018]`}
        >
          {children}
        </div>
      )}
    </div>
  )
}

function MenuOption({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[11px] capitalize
        ${selected ? 'bg-stone-100 font-semibold text-stone-900' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
      type="button"
      onClick={onClick}
    >
      {children}
      {selected && <span className="ml-4 text-[10px]">✓</span>}
    </button>
  )
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function eventPageUrl(id: string, store: 'local' | 'production') {
  const baseUrl = store === 'production' ? 'https://pasture.place' : 'http://localhost:5173'
  return `${baseUrl}/e/${encodeURIComponent(id)}`
}

function SearchIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
