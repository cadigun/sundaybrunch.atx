import { useEffect, useState } from 'react'

export type PreviewEvent = {
  id: string
  name: string
  startsAt: string
  location: string
  rsvpUrl?: string
  rsvpTitle?: string
}

type CountdownParts = {
  days: number
  hours: number
  minutes: number
  seconds: number
}

const getCountdownParts = (startsAt: string): CountdownParts | null => {
  const millisecondsRemaining = new Date(startsAt).getTime() - Date.now()
  if (millisecondsRemaining <= 0) return null

  const totalSeconds = Math.floor(millisecondsRemaining / 1000)
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

const formatEventDate = (startsAt: string) => {
  const match = startsAt.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!match) return ''

  const [, year, month, day, hour, minute] = match
  const eventDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)))

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(eventDate)
}

const EventName = ({ name }: { name: string }) => {
  const [first, ...rest] = name.split(' & ')

  if (rest.length === 0) return <>{name}</>

  return (
    <>
      {first} <span className="text-[0.78em] text-[#c5b7d0]">&amp;</span> {rest.join(' & ')}
    </>
  )
}

const CountdownUnit = ({ value, label }: { value: number; label: string }) => (
  <div className="grid justify-items-center gap-2">
    <span
      className={`grid size-[76px] place-items-center rounded-full border border-[rgba(255,209,102,0.52)] font-serif
        text-[34px] tabular-nums leading-none text-[#fff4e8] max-[800px]:size-[min(17vw,70px)]
        max-[800px]:text-[clamp(25px,7vw,32px)]`}
    >
      {String(value).padStart(2, '0')}
    </span>
    <span
      className={`font-mono text-[8px] uppercase tracking-[0.12em] text-[#c5b7d0] max-[800px]:text-[7px]
        max-[800px]:tracking-[0.08em]`}
    >
      {label}
    </span>
  </div>
)

const EventCountdown = ({ event }: { event: PreviewEvent }) => {
  const [countdown, setCountdown] = useState(() => getCountdownParts(event.startsAt))

  useEffect(() => {
    const updateCountdown = () => setCountdown(getCountdownParts(event.startsAt))
    updateCountdown()
    const intervalId = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(intervalId)
  }, [event.startsAt])

  if (!countdown) return null

  return (
    <section
      className={`mx-auto mb-6 mt-2 flex w-[min(1220px,calc(100%-96px))] items-center justify-between gap-[30px]
        rounded-[28px] border border-[rgba(255,244,232,0.22)] bg-[rgba(255,244,232,0.035)] px-9 py-[30px]
        max-[800px]:items-start max-[800px]:flex-col max-[800px]:gap-6 max-[800px]:px-[22px] max-[800px]:py-[26px]
        max-[560px]:w-[calc(100%-40px)]`}
      aria-label={`Countdown to ${event.name}`}
    >
      <div className="flex-1">
        <p className="mb-[10px] font-mono text-[9px] uppercase tracking-[0.14em] text-[#ffd166]">coming up</p>
        <h2 className="mb-[9px] font-serif text-[clamp(29px,3.4vw,42px)] font-normal leading-[0.95] tracking-[-0.04em]">
          <EventName name={event.name} />
        </h2>
        <p className="m-0 text-[11px] text-[#c5b7d0]">
          <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
        </p>
        <p className="mb-0 mt-[5px] text-[11px] text-[#c5b7d0]">{event.location}</p>
        {event.rsvpUrl && (
          <a
            className={`mt-[13px] inline-flex text-[11px] text-[rgba(255,244,232,0.82)] underline
            decoration-[rgba(255,244,232,0.52)] underline-offset-[3px]`}
            href={event.rsvpUrl}
            target="_blank"
            rel="noreferrer"
          >
            {event.rsvpTitle || 'RSVP'}
          </a>
        )}
      </div>
      <div
        className="grid grid-cols-4 gap-3 max-[800px]:w-full max-[800px]:gap-1.5"
        aria-label={`${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`}
      >
        <CountdownUnit value={countdown.days} label="days" />
        <CountdownUnit value={countdown.hours} label="hours" />
        <CountdownUnit value={countdown.minutes} label="minutes" />
        <CountdownUnit value={countdown.seconds} label="seconds" />
      </div>
    </section>
  )
}

export const EventPreview = ({ events }: { events: PreviewEvent[] }) => (
  <>
    {events.slice(0, 3).map((event) => (
      <EventCountdown event={event} key={event.id} />
    ))}
  </>
)
