import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { getLandingEvent, type EventRecord } from '../api/events'
import { ArrowUpRight, Asterisk, Checkmark } from '../components/icons'
import { usePageTitle } from '../hooks/usePageTitle'

const ageRanges = ['20-24', '25-29', '30-34', '35-39']

type PageState = 'loading' | 'ready' | 'not-found' | 'error'

const getEventDate = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!match) return new Date(value)
  const [, year, month, day, hour, minute] = match
  return new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute))
}

export const EventPage = () => {
  const { eventId = '' } = useParams()
  const [event, setEvent] = useState<EventRecord | null>(null)
  const [pageState, setPageState] = useState<PageState>('loading')
  const [loadError, setLoadError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [maxBudget, setMaxBudget] = useState(50)
  const hasRsvpUrl = Boolean(event?.url?.trim())

  usePageTitle(`${event?.title || 'Event'} | Pasture`)

  useEffect(() => {
    let cancelled = false
    setPageState('loading')
    setEvent(null)
    getLandingEvent(eventId)
      .then((result) => {
        if (cancelled) return
        if (!result) {
          setPageState('not-found')
          return
        }
        setEvent(result)
        setPageState('ready')
      })
      .catch((error: Error) => {
        if (cancelled) return
        setLoadError(error.message)
        setPageState('error')
      })

    return () => {
      cancelled = true
    }
  }, [eventId])

  const eventDate = event ? getEventDate(event.start_time) : null
  const dateLabel =
    eventDate && Number.isFinite(eventDate.getTime())
      ? new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'short' }).format(eventDate)
      : 'date coming soon'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 pb-12 text-[#fff4e8] sm:px-8 sm:pb-[72px]">
      <header className="mx-auto flex h-[76px] w-full max-w-[1220px] items-center justify-between sm:h-[92px]">
        <Link className="text-[21px] font-extrabold tracking-[-0.1em] sm:text-[25px]" to="/" aria-label="Pasture home">
          pasture
        </Link>
        <Link
          className={`font-mono text-[8px] uppercase tracking-[0.1em] text-[#c5b7d0] transition hover:text-[#fff4e8]
            sm:text-[9px]`}
          to="/#upcoming"
        >
          upcoming events
        </Link>
      </header>

      {pageState === 'loading' && (
        <section
          className={`mx-auto mt-[12vh] w-full max-w-[650px] p-5 text-center font-mono text-[10px] uppercase
          tracking-[0.08em] text-[#c5b7d0]`}
        >
          Loading event…
        </section>
      )}
      {pageState === 'not-found' && <Navigate to="/404" replace />}
      {pageState === 'ready' && hasRsvpUrl && <Navigate to="/404" replace />}
      {pageState === 'error' && (
        <section className="mx-auto mt-[12vh] w-full max-w-[650px] rounded-[22px] bg-[#eadbd2] p-6 text-[#281b37]">
          <h1 className="mb-2 text-3xl font-semibold">This event isn’t loading.</h1>
          <p className="mb-5 text-sm">{loadError}</p>
          <Link className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#745e91]" to="/#upcoming">
            Back to upcoming events
          </Link>
        </section>
      )}
      {pageState === 'ready' && event && !hasRsvpUrl && (
        <section
          className={`mx-auto mt-[4vh] grid w-full max-w-[1220px] items-stretch gap-6 rounded-[30px] bg-[#ddd7f4] p-5
          text-[#211a2f] sm:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1fr)] lg:gap-8 lg:p-12`}
        >
          <div className="flex flex-col justify-center py-3 lg:py-8">
            <h1
              className={`mb-8 max-w-[620px] text-[clamp(42px,6vw,72px)] font-semibold leading-[0.98]
              tracking-[-0.065em]`}
            >
              {event.title}
            </h1>
            <div
              className={`grid gap-4 border-t border-[rgba(33,26,47,0.18)] pt-5 text-[13px] leading-[1.6]
              sm:grid-cols-2`}
            >
              <p className="m-0">
                <span className="mb-1 block font-mono text-[8px] uppercase tracking-[0.12em] text-[#745e91]">when</span>
                {dateLabel}
              </p>
              <p className="m-0">
                <span className="mb-1 block font-mono text-[8px] uppercase tracking-[0.12em] text-[#745e91]">
                  where
                </span>
                {event.location}
              </p>
            </div>
            {event.description && (
              <p className="mb-0 mt-6 max-w-[500px] text-[13px] leading-[1.7] text-[rgba(33,26,47,0.72)]">
                {event.description}
              </p>
            )}
          </div>

          <section
            className="rounded-[24px] bg-[#ffe9df] p-5 text-[#281b37] sm:rounded-[28px] sm:p-8"
            aria-labelledby="waitlist-title"
          >
            <div className="mb-5 flex items-center justify-between border-b border-[rgba(40,27,55,0.16)] pb-4">
              <h2 className="m-0 font-sans text-[22px] font-semibold tracking-[-0.04em]" id="waitlist-title">
                RSVP
              </h2>
              <span className="grid size-9 place-items-center rounded-full border border-[#281b37]/20 text-[#b45b50]">
                <Asterisk />
              </span>
            </div>

            {submitted ? (
              <div className="flex items-start gap-4 border border-[#281b37]/20 p-[22px]" role="status">
                <Checkmark className="size-[22px] shrink-0 text-[#b45b50]" />
                <div>
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.1em] text-[#745e91]">
                    you’re on the list.
                  </p>
                  <h2 className="mb-2 font-serif text-[27px] font-normal tracking-[-0.04em]">
                    We’ll be in touch soon.
                  </h2>
                  <p className="m-0 text-xs leading-[1.6] text-[#281b37]/75">
                    Thanks for your interest in joining us around the table.
                  </p>
                </div>
              </div>
            ) : (
              <form
                id="event-rsvp-form"
                className="grid grid-cols-1 gap-x-3.5 gap-y-3.5 sm:grid-cols-2 sm:gap-y-[17px]"
                onSubmit={handleSubmit}
              >
                <label className="grid gap-1.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[#281b37]/80">
                  Your name
                  <input
                    className={`min-h-12 w-full border border-[#281b37]/30 bg-[#fff4e8]/50 px-3 text-[13px] normal-case
                      text-[#281b37] outline-none focus:border-[#745e91] focus:ring-2 focus:ring-[#745e91]/15`}
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                  />
                </label>
                <label className="grid gap-1.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[#281b37]/80">
                  Email address
                  <input
                    className={`min-h-12 w-full border border-[#281b37]/30 bg-[#fff4e8]/50 px-3 text-[13px] normal-case
                      text-[#281b37] outline-none focus:border-[#745e91] focus:ring-2 focus:ring-[#745e91]/15`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
                <label className="grid gap-1.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[#281b37]/80">
                  Phone number
                  <input
                    className={`min-h-12 w-full border border-[#281b37]/30 bg-[#fff4e8]/50 px-3 text-[13px] normal-case
                      text-[#281b37] outline-none focus:border-[#745e91] focus:ring-2 focus:ring-[#745e91]/15`}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                  />
                </label>
                <label className="grid gap-1.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[#281b37]/80">
                  Age range
                  <select
                    className={`min-h-12 w-full border border-[#281b37]/30 bg-[#fff4e8]/50 px-3 text-[13px] normal-case
                      text-[#281b37] outline-none focus:border-[#745e91] focus:ring-2 focus:ring-[#745e91]/15`}
                    name="ageRange"
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>
                      Select your age range
                    </option>
                    {ageRanges.map((range) => (
                      <option key={range} value={range}>
                        {range}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="col-span-full pt-1">
                  <label
                    className={`flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.06em]
                      text-[#281b37]/80`}
                    htmlFor="dinner-max-budget"
                  >
                    <span>Maximum budget per person</span>
                    <output className="text-[13px] font-medium normal-case text-[#745e91]" htmlFor="dinner-max-budget">
                      ${maxBudget}
                    </output>
                  </label>
                  <input
                    className="mt-2.5 h-6 w-full accent-[#745e91]"
                    id="dinner-max-budget"
                    name="maxBudget"
                    type="range"
                    min="20"
                    max="100"
                    step="5"
                    value={maxBudget}
                    onChange={(event) => setMaxBudget(Number(event.target.value))}
                  />
                  <div
                    className="mt-0.5 flex justify-between font-mono text-[8px] tracking-[0.08em] text-[#281b37]/60"
                    aria-hidden="true"
                  >
                    <span>$20</span>
                    <span>$100</span>
                  </div>
                </div>
                <button
                  className={`col-span-full mt-1.5 flex min-h-[50px] items-center justify-between gap-3 bg-[#281b37]
                    px-4 font-serif text-[19px] text-[#fff4e8] transition hover:-translate-y-0.5 hover:bg-[#49385e]`}
                  type="submit"
                >
                  save my seat <ArrowUpRight />
                </button>
              </form>
            )}
          </section>
        </section>
      )}
    </main>
  )
}
