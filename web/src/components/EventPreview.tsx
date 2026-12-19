export type PreviewEvent = {
  id: string
  name: string
  description?: string
  startsAt: string
  location: string
  shortLocation?: string
  rsvpUrl?: string
  rsvpTitle?: string
}

const getLocalDate = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!match) return null
  const [, year, month, day, hour, minute] = match
  return new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute))
}

const formatDayLabel = (startsAt: string) => {
  const eventDate = getLocalDate(startsAt)
  if (!eventDate) return ''

  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const startOfEvent = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate())
  const dayDifference = Math.round((startOfEvent.getTime() - startOfToday.getTime()) / 86400000)

  if (dayDifference === 0) return 'today'
  if (dayDifference === 1) return 'tomorrow'
  if (dayDifference > 1 && dayDifference < 7)
    return `this ${new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(eventDate).toLowerCase()}`

  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(eventDate).toLowerCase()
}

const formatCountdownLabel = (startsAt: string) => {
  const eventDate = getLocalDate(startsAt)
  if (!eventDate) return ''

  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const startOfEvent = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate())
  const dayDifference = Math.round((startOfEvent.getTime() - startOfToday.getTime()) / 86400000)

  if (dayDifference === 0) return 'today'
  if (dayDifference === 1) return 'tomorrow'
  if (dayDifference > 1 && dayDifference < 7) return `in ${dayDifference} days`
  return ''
}

const formatDateParts = (startsAt: string) => {
  const eventDate = getLocalDate(startsAt)
  if (!eventDate) return { month: '', day: '', weekday: '' }
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(eventDate).toLowerCase(),
    day: String(eventDate.getDate()).padStart(2, '0'),
    weekday: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(eventDate).toLowerCase(),
  }
}

const formatEventTime = (startsAt: string) => {
  const eventDate = getLocalDate(startsAt)
  if (!eventDate) return ''
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
    .format(eventDate)
    .replace(':00', '')
    .toLowerCase()
}

const getShortLocation = (event: PreviewEvent) =>
  event.shortLocation?.trim() || event.location.split(/[·,]/, 1)[0].trim() || event.location

const EventName = ({ name }: { name: string }) => {
  const [first, ...rest] = name.split(' & ')
  if (rest.length === 0) return <>{name}</>

  return (
    <>
      {first} <span className="text-[0.78em] text-[#c5b7d0]">&amp;</span> {rest.join(' & ')}
    </>
  )
}

const EventRow = ({ event }: { event: PreviewEvent }) => {
  const isExternal = Boolean(event.rsvpUrl)
  const href = event.rsvpUrl || `/e/${encodeURIComponent(event.id)}`
  const date = formatDateParts(event.startsAt)
  const countdownLabel = formatCountdownLabel(event.startsAt)

  return (
    <a
      id={`${isExternal ? 'event-rsvp' : 'event-details'}-link-${event.id}`}
      className={`group grid grid-cols-[54px_minmax(0,1fr)_40px] items-center gap-5 rounded-[14px] px-3 py-2.5
        text-inherit no-underline transition-all duration-200 hover:bg-[rgba(255,244,232,0.055)] focus-visible:outline
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd166] max-[800px]:gap-3
        max-[560px]:grid-cols-[42px_minmax(0,1fr)_32px] max-[560px]:gap-2 max-[560px]:px-1 max-[560px]:py-3`}
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${event.name}${event.description ? `: ${event.description}` : ''}; ${formatDayLabel(event.startsAt)} at ${formatEventTime(event.startsAt)}, ${getShortLocation(event)}. ${event.rsvpUrl ? event.rsvpTitle || 'RSVP' : 'View event details'}`}
    >
      <span className="grid justify-items-start border-r border-[rgba(255,244,232,0.16)] leading-none">
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#ffd166]">{date.month}</span>
        <span className="mt-1.5 font-serif text-[31px] tracking-[-0.05em] text-[#fffaf4] max-[560px]:text-[25px]">
          {date.day}
        </span>
        <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-[#c5b7d0]">{date.weekday}</span>
      </span>
      <span className="flex min-w-0 flex-col justify-between gap-1">
        <span
          className={`mb-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] uppercase leading-[1.35]
            tracking-[0.03em] text-[#c5b7d0] max-[560px]:text-[10px]`}
        >
          <span className="text-[#c5b7d0]">{formatEventTime(event.startsAt)}</span>
          <span aria-hidden="true" className="-mx-1.5 text-[#c5b7d0]">
            ·
          </span>
          <span>{getShortLocation(event)}</span>
          {countdownLabel && (
            <span
              className={`ml-1 rounded-full border border-[rgba(255,209,102,0.28)] bg-[rgba(255,209,102,0.09)] px-2 py-1
              text-[8px] leading-none text-[#ffd166]`}
            >
              {countdownLabel}
            </span>
          )}
        </span>
        <span
          className={`block truncate font-sans text-[clamp(14px,1.7vw,15px)] font-normal leading-[1.2] tracking-[0.01em]
            text-[#e8e0dc]`}
        >
          <EventName name={event.name} />
        </span>
        {event.description && (
          <span className="block truncate text-[11px] leading-relaxed text-[#c5b7d0]">{event.description}</span>
        )}
        {event.rsvpUrl && (
          <span
            className={`font-mono text-[9px] uppercase tracking-[0.04em] text-[#b7a7d3] transition
            group-hover:text-[#d1c5ff]`}
          >
            {event.rsvpTitle || 'RSVP'}
          </span>
        )}
      </span>
      <span
        className={`grid size-8 place-items-center rounded-full border border-[rgba(255,244,232,0.16)]
          text-[rgba(197,183,208,0.72)] transition-all duration-200 group-hover:translate-x-0.5
          group-hover:border-[#ffd166] group-hover:text-[#ffd166] group-focus-visible:translate-x-0.5
          max-[560px]:size-6`}
      >
        <svg aria-hidden="true" className="size-[15px]" viewBox="0 0 16 16" fill="none">
          <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </a>
  )
}

export const EventPreview = ({ events }: { events: PreviewEvent[] }) => {
  if (events.length === 0) return null

  return (
    <section
      className={`mx-auto mb-12 mt-2 w-[min(980px,calc(100%-64px))] rounded-[22px] border
        border-[rgba(255,244,232,0.16)] bg-[linear-gradient(145deg,rgba(255,244,232,0.045),rgba(255,244,232,0.025))]
        px-7 py-4 shadow-[inset_0_1px_0_rgba(255,244,232,0.055)] max-[800px]:px-[18px] max-[560px]:w-[calc(100%-40px)]`}
      aria-labelledby="upcoming-title"
    >
      <div className="mx-auto w-full max-w-[980px]">
        <h2
          id="upcoming-title"
          className="mb-3 font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-[#ffd166]"
        >
          coming up
        </h2>
        <div>
          {events.slice(0, 5).map((event, index) => (
            <div className={index > 0 ? 'border-t border-[rgba(255,244,232,0.14)] py-1' : 'pb-1'} key={event.id}>
              <EventRow event={event} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
