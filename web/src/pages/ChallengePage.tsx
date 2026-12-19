import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { claimChallenge, completeChallenge, getChallenge, submitEvent, type ChallengeEvent } from '../api/challenges'
import { ChallengeStatusCard } from '../components/ChallengeStatusCard'
import { Asterisk, Checkmark, Instagram } from '../components/icons'
import { usePageTitle } from '../hooks/usePageTitle'

type ChallengeStage = 'claim' | 'challenge' | 'complete'
type EventState = 'loading' | 'ready' | 'upcoming' | 'ended' | 'closed' | 'error'
type PollVote = {
  selected_option: string
  guess_count: number
  max_guesses: number
}

type ChallengeForm = {
  instagram: string
  email: string
  first_name: string
  joinInterestList: boolean
}

const defaultFormValue = {
  instagram: '',
  email: '',
  first_name: '',
  joinInterestList: true,
}

const formatEventEndTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

const EventEndNote = ({ endTime }: { endTime?: string | null }) => {
  if (!endTime) return null
  const formatted = formatEventEndTime(endTime)
  return formatted ? (
    <p
      className={`mb-0 mt-[18px] border-t border-[rgba(40,27,55,0.18)] pt-[13px] font-mono text-[9px] tracking-[0.04em]
        text-[rgba(40,27,55,0.62)]`}
    >
      Event ends {formatted}
    </p>
  ) : null
}

export const ChallengePage = () => {
  const { eventId = 'preview' } = useParams()
  const [eventState, setEventState] = useState<EventState>('loading')
  const [event, setEvent] = useState<ChallengeEvent | null>(null)
  const [stage, setStage] = useState<ChallengeStage>('claim')
  const [assignedPrompt, setAssignedPrompt] = useState('')
  const [funFact, setFunFact] = useState('')
  const [answer, setAnswer] = useState('')
  const [selectedOption, setSelectedOption] = useState('')
  const [pollVote, setPollVote] = useState<PollVote | null>(null)
  const [claimId, setClaimId] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [form, setForm] = useState<ChallengeForm>(defaultFormValue)

  usePageTitle(`${event?.name || 'Challenge'} | Pasture`)

  useEffect(() => {
    let cancelled = false

    getChallenge(eventId)
      .then(({ event: challengeEvent }) => {
        if (cancelled) return
        setEvent(challengeEvent)
        setEventState(
          challengeEvent.open ? 'ready' : challengeEvent.status === 'open' ? 'ready' : challengeEvent.status,
        )
      })
      .catch((requestError: Error) => {
        if (cancelled) return
        setError(requestError.message)
        setEventState('error')
      })

    return () => {
      cancelled = true
    }
  }, [eventId])

  const updateForm = (field: keyof ChallengeForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }))
  }
  const participantFields = event?.participant_fields ?? ['email', 'instagram']

  const handleClaim = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const participation = {
        instagram: form.instagram,
        email: form.email,
        first_name: form.first_name,
        interest_opt_in: form.joinInterestList,
      }
      if ((event?.format ?? 'challenge') === 'challenge') {
        const response = await claimChallenge(eventId, participation)
        setClaimId(response.claim.claim_id)
        setAssignedPrompt(response.claim.prompt)
        setStage(response.claim.status === 'completed' ? 'complete' : 'challenge')
      } else {
        const response = await submitEvent(eventId, {
          ...participation,
          ...(event?.format === 'question' ? { answer } : {}),
          ...(event?.format === 'poll' ? { selected_option: selectedOption } : {}),
        })
        if (event?.format === 'poll') {
          const vote = {
            selected_option: response.entry.selected_option ?? selectedOption,
            guess_count: response.entry.guess_count ?? (pollVote?.guess_count ?? 0) + 1,
            max_guesses: response.entry.max_guesses ?? event.max_guesses,
          }
          setPollVote(vote)
          setSelectedOption(vote.selected_option)
        }
        setStage('complete')
      }
      requestAnimationFrame(() => {
        document.getElementById('challenge-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleComplete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await completeChallenge(eventId, claimId, funFact)
      setStage('complete')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main
      className={`flex min-h-screen flex-col bg-[var(--paper)] px-5 text-[#211a2f] [&_h1_em]:font-serif
        [&_h1_em]:font-normal [&_h1_em]:italic [&_h1_em]:tracking-[-0.065em]`}
    >
      <header className="mx-auto flex w-full max-w-[560px] items-center justify-between py-[25px] max-[480px]:pt-5">
        <Link
          className="text-[25px] font-extrabold leading-none tracking-[-0.1em] text-[#211a2f]"
          to="/"
          aria-label="Pasture home"
        >
          pasture
        </Link>
      </header>

      <div
        className={`mx-auto grid w-full max-w-[560px] flex-1 items-center py-[38px] pb-[70px] max-[480px]:pt-6
          max-[480px]:pb-[45px]`}
      >
        {eventState === 'loading' && (
          <ChallengeStatusCard
            title="finding the"
            emphasis="table."
            message="Checking whether this event is ready for you."
          />
        )}

        {eventState === 'error' && (
          <ChallengeStatusCard
            title={error.toLowerCase().includes('not found') ? 'we couldn’t find' : 'this invite is'}
            emphasis={error.toLowerCase().includes('not found') ? 'this event.' : 'not ready.'}
            message={error.toLowerCase().includes('not found') ? 'Check the link and try again.' : error}
            live="assertive"
          />
        )}

        {eventState === 'ended' && event?.format === 'poll' && event.reveal_results ? (
          <section
            className={`scroll-mt-4 overflow-hidden rounded-[3px] bg-[#ffe9df] p-6
              shadow-[0_22px_55px_rgba(33,26,47,0.18)] max-[480px]:p-5`}
            aria-labelledby="poll-results-title"
          >
            <div
              className={`flex items-center justify-between border-b border-[rgba(40,27,55,0.18)] pb-[17px] font-mono
                text-[9px] uppercase tracking-[0.09em] text-[rgba(40,27,55,0.58)]`}
            >
              <span>{event.name}</span>
              <Asterisk />
            </div>
            <div className="py-7 pb-[18px]">
              <h1
                className={`mb-[14px] max-w-full text-[clamp(36px,9vw,56px)] font-bold leading-[0.96]
                  tracking-[-0.065em] text-[#211a2f]`}
                id="poll-results-title"
              >
                The votes are <em>in.</em>
              </h1>
              <p className="mb-[10px] text-[13px] font-bold leading-[1.45] text-[#211a2f]">{event.question}</p>
            </div>
            <div
              className={`mb-[18px] grid gap-2 [&>p]:m-0 [&>p]:grid [&>p]:gap-1 [&>p]:text-[11px] [&>p]:leading-[1.45]
                [&>p]:text-[rgba(40,27,55,0.72)] [&_span]:font-mono [&_span]:text-[8px] [&_span]:uppercase
                [&_span]:tracking-[0.08em] [&_span]:text-[rgba(40,27,55,0.54)] [&_strong]:font-semibold
                [&_strong]:text-[#211a2f]`}
            >
              <p>
                <span>Options</span>
                <strong>{event.options.join(' · ')}</strong>
              </p>
              {event.correct_answer && (
                <p className="border-l-2 border-[#a47a24] bg-[#f5f0df] px-[9px] py-[11px]">
                  <span>Correct answer</span>
                  <strong>{event.correct_answer}</strong>
                </p>
              )}
            </div>
            <div className="overflow-x-auto border-t border-[rgba(40,27,55,0.2)]">
              <table className="w-full border-collapse text-left text-[10px]">
                <thead>
                  <tr>
                    <th
                      className={`border-b border-[rgba(40,27,55,0.16)] px-2 py-[9px] font-mono text-[8px] font-medium
                        uppercase tracking-[0.07em] text-[rgba(40,27,55,0.56)]`}
                    >
                      Participant
                    </th>
                    <th
                      className={`border-b border-[rgba(40,27,55,0.16)] px-2 py-[9px] font-mono text-[8px] font-medium
                        uppercase tracking-[0.07em] text-[rgba(40,27,55,0.56)]`}
                    >
                      Vote
                    </th>
                    <th
                      className={`border-b border-[rgba(40,27,55,0.16)] px-2 py-[9px] font-mono text-[8px] font-medium
                        uppercase tracking-[0.07em] text-[rgba(40,27,55,0.56)]`}
                    >
                      Submitted
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(event.poll_submissions ?? []).map((submission, index) => (
                    <tr
                      className={
                        submission.winner ? 'font-bold text-[#211a2f] [&_td]:bg-[rgba(255,255,255,0.35)]' : undefined
                      }
                      key={`${submission.participant}-${submission.submitted_at}-${index}`}
                    >
                      <td
                        className={`border-b border-[rgba(40,27,55,0.1)] px-2 py-[10px] align-top text-[9px]
                          leading-[1.45]`}
                      >
                        {submission.participant}
                        {submission.winner && (
                          <span className="text-[13px] text-[#a47a24]" aria-label="First correct answer">
                            {' '}
                            ★
                          </span>
                        )}
                      </td>
                      <td
                        className={`border-b border-[rgba(40,27,55,0.1)] px-2 py-[10px] align-top text-[9px]
                          leading-[1.45]`}
                      >
                        {submission.vote}
                      </td>
                      <td
                        className={`border-b border-[rgba(40,27,55,0.1)] px-2 py-[10px] align-top text-[9px]
                          leading-[1.45]`}
                      >
                        {new Date(submission.submitted_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {!event.poll_submissions?.length && (
                    <tr>
                      <td className="px-2 py-[10px] italic text-[rgba(40,27,55,0.56)]" colSpan={3}>
                        No submissions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          (eventState === 'upcoming' || eventState === 'ended' || eventState === 'closed') && (
            <ChallengeStatusCard
              eventName={event?.name}
              endTime={event?.end_time}
              title={eventState === 'closed' ? 'this event is' : 'this event has'}
              emphasis={eventState === 'upcoming' ? 'not started yet.' : eventState === 'ended' ? 'ended.' : 'closed.'}
              message=""
            />
          )
        )}

        {eventState === 'ready' && stage === 'claim' && (
          <section
            id="challenge-card"
            className={`scroll-mt-4 overflow-hidden rounded-[3px] bg-[#ffe9df] p-6
            shadow-[0_22px_55px_rgba(33,26,47,0.18)] max-[480px]:p-5`}
            aria-labelledby="challenge-title"
          >
            <div
              className={`flex items-center justify-between border-b border-[rgba(40,27,55,0.18)] pb-[17px] font-mono
              text-[9px] uppercase tracking-[0.09em] text-[rgba(40,27,55,0.58)]`}
            >
              <span>{event?.name}</span>
              <Asterisk />
            </div>
            <div className="py-7 pb-[30px]">
              <h1
                className={`mb-[22px] max-w-[460px] text-[clamp(52px,12vw,78px)] font-bold leading-[0.86]
                tracking-[-0.065em] text-[#211a2f] max-[480px]:text-[clamp(49px,14vw,65px)]`}
                id="challenge-title"
              >
                {event?.format === 'question' ? (
                  <>
                    share your <em>answer.</em>
                  </>
                ) : event?.format === 'poll' ? (
                  <>
                    cast your <em>vote.</em>
                  </>
                ) : (
                  <>
                    make a new <em>connection.</em>
                  </>
                )}
              </h1>
              <p className="mb-0 max-w-[430px] text-[13px] leading-[1.65] text-[rgba(40,27,55,0.7)]">
                {event?.format === 'question'
                  ? 'Answer this question to take part.'
                  : event?.format === 'poll'
                    ? 'Choose one option to cast your vote.'
                    : 'Meet someone new and share a fun fact you learned for a chance to win a $100 gift card.'}
              </p>
            </div>

            <form id="challenge-claim-form" className="grid gap-[9px]" onSubmit={handleClaim}>
              {!pollVote && participantFields.includes('first_name') && (
                <>
                  <label
                    className="mt-2 flex justify-between text-[11px] font-bold text-[#211a2f]"
                    htmlFor="challenge-first-name"
                  >
                    First name
                  </label>
                  <input
                    className={`min-h-[49px] w-full border border-[rgba(40,27,55,0.25)] bg-[rgba(255,255,255,0.25)]
                    px-[14px] text-xs text-[#211a2f] outline-none placeholder:text-[rgba(40,27,55,0.5)]
                    focus:border-[#211a2f] focus:ring-[3px] focus:ring-[rgba(40,27,55,0.11)]`}
                    id="challenge-first-name"
                    name="first_name"
                    autoComplete="given-name"
                    value={form.first_name}
                    onChange={(change) => updateForm('first_name', change.target.value)}
                    required
                  />
                </>
              )}
              {!pollVote && participantFields.includes('instagram') && (
                <>
                  <label
                    className="mt-2 flex justify-between text-[11px] font-bold text-[#211a2f]"
                    htmlFor="challenge-instagram"
                  >
                    Instagram username
                  </label>
                  <div className="relative">
                    <Instagram className="absolute left-[14px] top-[15px] size-[17px] text-[rgba(40,27,55,0.55)]" />
                    <input
                      className={`min-h-[49px] w-full border border-[rgba(40,27,55,0.25)] bg-[rgba(255,255,255,0.25)]
                      py-0 pl-[41px] pr-[14px] text-xs text-[#211a2f] outline-none placeholder:text-[rgba(40,27,55,0.5)]
                      focus:border-[#211a2f] focus:ring-[3px] focus:ring-[rgba(40,27,55,0.11)]`}
                      id="challenge-instagram"
                      name="instagram"
                      type="text"
                      placeholder="@yourusername"
                      autoComplete="username"
                      value={form.instagram}
                      onChange={(event) => updateForm('instagram', event.target.value)}
                    />
                  </div>
                </>
              )}
              {!pollVote && participantFields.includes('email') && (
                <>
                  <label
                    className="mt-2 flex justify-between text-[11px] font-bold text-[#211a2f]"
                    htmlFor="challenge-email"
                  >
                    Email address{' '}
                    <span
                      className={`font-mono text-[8px] font-normal uppercase tracking-[0.06em]
                      text-[rgba(40,27,55,0.5)]`}
                    >
                      required
                    </span>
                  </label>
                  <input
                    className={`min-h-[49px] w-full border border-[rgba(40,27,55,0.25)] bg-[rgba(255,255,255,0.25)]
                    px-[14px] text-xs text-[#211a2f] outline-none placeholder:text-[rgba(40,27,55,0.5)]
                    focus:border-[#211a2f] focus:ring-[3px] focus:ring-[rgba(40,27,55,0.11)]`}
                    id="challenge-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => updateForm('email', event.target.value)}
                    required
                  />
                </>
              )}
              {event?.format === 'question' && (
                <>
                  <label
                    className="mt-2 flex justify-between text-[11px] font-bold text-[#211a2f]"
                    htmlFor="event-answer"
                  >
                    {event.question}
                  </label>
                  <textarea
                    className={`min-h-[110px] w-full resize-y border border-[rgba(40,27,55,0.25)]
                    bg-[rgba(255,255,255,0.25)] px-[14px] py-3 text-xs text-[#211a2f] outline-none
                    focus:border-[#211a2f] focus:ring-[3px] focus:ring-[rgba(40,27,55,0.11)]`}
                    id="event-answer"
                    value={answer}
                    onChange={(change) => setAnswer(change.target.value)}
                    maxLength={1000}
                    required
                  />
                </>
              )}
              {event?.format === 'poll' && (
                <fieldset className="my-[5px] grid gap-[7px] border-0 p-0">
                  <legend className="mb-[5px] text-[11px] font-semibold text-[rgba(40,27,55,0.7)]">
                    {event.question}
                  </legend>
                  {event.options.map((option) => (
                    <label
                      className={`flex cursor-pointer items-center gap-2.5 border border-[rgba(40,27,55,0.25)] p-3
                      text-[11px]`}
                      key={option}
                    >
                      <input
                        className="accent-[#211a2f]"
                        type="radio"
                        name="poll-option"
                        value={option}
                        checked={selectedOption === option}
                        onChange={() => setSelectedOption(option)}
                        required
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {!pollVote && participantFields.includes('email') && (
                <label
                  className={`my-[12px] mb-[7px] flex cursor-pointer items-start gap-[10px] text-[11px] leading-[1.45]
                  text-[rgba(40,27,55,0.7)]`}
                >
                  <input
                    className="peer sr-only"
                    type="checkbox"
                    checked={form.joinInterestList}
                    onChange={(event) => updateForm('joinInterestList', event.target.checked)}
                  />
                  <span
                    className={`grid size-[18px] shrink-0 place-items-center border border-[#211a2f] bg-transparent
                    peer-checked:bg-[#211a2f] peer-not-checked:[&>svg]:opacity-0 [&>svg]:size-[13px]
                    [&>svg]:text-[#fff4e8]`}
                  >
                    <Checkmark />
                  </span>
                  <span>I'm interested in future events</span>
                </label>
              )}
              <button
                className={`mt-[15px] flex min-h-[52px] items-center justify-between gap-[14px] border border-[#211a2f]
                bg-[#211a2f] px-4 font-serif text-xl text-[#fff4e8] transition-colors hover:bg-transparent
                hover:text-[#211a2f] disabled:cursor-pointer disabled:opacity-65`}
                type="submit"
                disabled={
                  isSubmitting ||
                  (!pollVote && participantFields.includes('email') && !form.email.trim()) ||
                  (!pollVote && participantFields.includes('first_name') && !form.first_name.trim()) ||
                  (!pollVote && participantFields.includes('instagram') && !form.instagram.trim()) ||
                  (event?.format === 'question' && !answer.trim()) ||
                  (event?.format === 'poll' && !selectedOption)
                }
              >
                {isSubmitting
                  ? 'Saving your response…'
                  : pollVote
                    ? 'Update my vote'
                    : event?.format === 'question'
                      ? 'Submit my answer'
                      : event?.format === 'poll'
                        ? 'Submit my vote'
                        : 'Take the challenge'}
                <span className="size-[18px]">→</span>
              </button>
              {error && (
                <p className="m-0 mt-[3px] text-[11px] font-bold leading-[1.4] text-[#a63232]" role="alert">
                  {error}
                </p>
              )}
            </form>
            <EventEndNote endTime={event?.end_time} />
          </section>
        )}

        {eventState === 'ready' && stage === 'challenge' && (
          <section
            id="challenge-card"
            className={`scroll-mt-4 overflow-hidden rounded-[3px] bg-[#ffd166] p-6
            shadow-[0_22px_55px_rgba(33,26,47,0.18)] max-[480px]:p-5`}
            aria-labelledby="assignment-title"
          >
            <div
              className={`flex items-center justify-between border-b border-[rgba(40,27,55,0.18)] pb-[17px] font-mono
              text-[9px] uppercase tracking-[0.09em] text-[rgba(40,27,55,0.58)]`}
            >
              <span>{event?.name}</span>
            </div>
            <div className="pb-[14px] pt-[52px]">
              <h1
                className={`mb-[22px] max-w-[460px] text-[clamp(52px,12vw,78px)] font-bold leading-[0.86]
                tracking-[-0.065em] text-[#211a2f] max-[480px]:text-[clamp(49px,14vw,65px)]`}
                id="assignment-title"
              >
                break the <em>ice.</em>
              </h1>
              <div
                className={`my-9 mb-8 border border-[rgba(40,27,55,0.25)] bg-[rgba(255,244,232,0.42)] px-[25px]
                pb-[27px] pt-[29px]`}
              >
                <p
                  className={`m-0 max-w-[400px] font-serif text-[clamp(30px,7vw,48px)] leading-[0.98] tracking-[-0.04em]
                  text-[#211a2f]`}
                >
                  {assignedPrompt}
                </p>
              </div>
              <form id="challenge-completion-form" className="mt-[30px] grid gap-[9px]" onSubmit={handleComplete}>
                <label
                  className="mt-2 flex justify-between text-[11px] font-bold text-[#211a2f]"
                  htmlFor="challenge-fun-fact"
                >
                  What fun fact did you learn from your conversation?
                </label>
                <textarea
                  className={`min-h-[120px] w-full resize-y border border-[rgba(40,27,55,0.25)]
                  bg-[rgba(255,255,255,0.25)] px-4 py-[15px] text-xs leading-[1.7] text-[#211a2f] outline-none
                  focus:border-[#211a2f] focus:ring-[3px] focus:ring-[rgba(40,27,55,0.11)]`}
                  id="challenge-fun-fact"
                  name="fun_fact"
                  placeholder="Share something fun you learned…"
                  value={funFact}
                  onChange={(event) => setFunFact(event.target.value)}
                  maxLength={500}
                  required
                />
                <p
                  className="m-0 -mt-[3px] font-mono text-[8px] tracking-[0.04em] text-[rgba(40,27,55,0.5)]"
                  aria-live="polite"
                >
                  50 characters minimum · {funFact.trim().length}/50
                </p>
                <div
                  className={`mt-2 grid gap-[6px] text-[10px] leading-[1.5] text-[rgba(40,27,55,0.58)]
                  [&_strong]:text-[#211a2f]`}
                >
                  <span className="flex items-start gap-[6px]">
                    <Instagram className="mt-px size-[13px] shrink-0" />
                    <p className="m-0">
                      We’ll announce the winners on Instagram. Follow{' '}
                      <a href="https://instagram.com/pasture.place" target="_blank" rel="noreferrer">
                        <strong>@pasture.place</strong>
                      </a>{' '}
                      so you don’t miss it.
                    </p>
                  </span>
                </div>
                <button
                  className={`mt-[15px] flex min-h-[52px] items-center justify-between gap-[14px] border
                  border-[#211a2f] bg-[#211a2f] px-4 font-serif text-xl text-[#fff4e8] transition-colors
                  hover:bg-transparent hover:text-[#211a2f] disabled:cursor-pointer disabled:opacity-65`}
                  type="submit"
                  disabled={isSubmitting || funFact.trim().length < 50}
                >
                  {isSubmitting ? 'Saving your entry…' : 'Submit my fun fact'} <Checkmark />
                </button>
                {error && (
                  <p className="m-0 mt-[3px] text-[11px] font-bold leading-[1.4] text-[#a63232]" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </div>
            <EventEndNote endTime={event?.end_time} />
          </section>
        )}

        {stage === 'complete' && (
          <section
            id="challenge-card"
            className={`scroll-mt-4 overflow-hidden rounded-[3px] bg-[#ff8066] p-6
            shadow-[0_22px_55px_rgba(33,26,47,0.18)] max-[480px]:p-5`}
            aria-labelledby="complete-title"
          >
            <div
              className={`flex items-center justify-between border-b border-[rgba(40,27,55,0.18)] pb-[17px] font-mono
              text-[9px] uppercase tracking-[0.09em] text-[rgba(40,27,55,0.58)]`}
            >
              <span>{event?.name}</span>
              <Asterisk />
            </div>
            <div className="pb-[22px] pt-[58px]">
              <div
                className={`mb-[38px] grid size-12 place-items-center rounded-full border border-[rgba(40,27,55,0.72)]
                text-[#211a2f] [&>svg]:size-[25px]`}
              >
                <Checkmark />
              </div>
              <p className="mb-[13px] font-mono text-[9px] uppercase tracking-[0.13em] text-[rgba(40,27,55,0.58)]">
                you're in.
              </p>
              <h1
                className={`mb-[23px] max-w-[460px] text-[clamp(52px,12vw,78px)] font-bold leading-[0.86]
                tracking-[-0.065em] text-[#211a2f] max-[480px]:text-[clamp(49px,14vw,65px)]`}
                id="complete-title"
              >
                {event?.format === 'question' ? (
                  <>
                    thanks for your <em>answer.</em>
                  </>
                ) : event?.format === 'poll' ? (
                  <>
                    your vote is <em>in.</em>
                  </>
                ) : (
                  <>
                    look at you <em>making friends.</em>
                  </>
                )}
              </h1>
              <p className="mb-0 max-w-[430px] text-[13px] leading-[1.65] text-[rgba(40,27,55,0.7)]">
                {event?.format === 'question'
                  ? 'Thanks for sharing your thoughts.'
                  : event?.format === 'poll'
                    ? 'Thanks for taking part in the poll.'
                    : 'Thanks for sharing a fun fact and making a new connection!'}
              </p>
              {event?.format === 'poll' && pollVote && (
                <div
                  className={`mt-5 grid gap-[7px] border-t border-[rgba(40,27,55,0.2)] pt-[15px] text-[11px]
                  text-[rgba(40,27,55,0.72)] [&>p]:m-0 [&_strong]:text-[#211a2f]`}
                >
                  <p className="m-0">
                    Your vote: <strong>{pollVote.selected_option}</strong>
                  </p>
                  <p className="m-0">
                    Guess {pollVote.guess_count} of {pollVote.max_guesses} used.
                  </p>
                  {pollVote.guess_count < pollVote.max_guesses ? (
                    <button
                      className={`justify-self-start border-0 bg-transparent p-0 font-mono text-[10px] text-[#211a2f]
                        underline`}
                      type="button"
                      onClick={() => setStage('claim')}
                    >
                      Change my vote
                    </button>
                  ) : (
                    <p className="m-0 font-bold text-[#211a2f]">Your vote can’t be changed anymore.</p>
                  )}
                </div>
              )}
              {(!event?.format || event.format === 'challenge') && (
                <div
                  className={`mt-[34px] flex items-center gap-[10px] border-t border-[rgba(40,27,55,0.2)] pt-[19px]
                  [&_strong]:text-[#211a2f]`}
                >
                  <Instagram className="size-[17px] shrink-0" />
                  <p className="m-0 text-[11px] leading-[1.5] text-[rgba(40,27,55,0.7)]">
                    We’ll announce the winners on Instagram. Follow{' '}
                    <a href="https://instagram.com/pasture.place" target="_blank" rel="noreferrer">
                      <strong>@pasture.place</strong>
                    </a>{' '}
                    so you don’t miss it.
                  </p>
                </div>
              )}
              <Link
                className={`mt-[30px] inline-flex gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-[#211a2f]
                hover:underline`}
                to="/"
              >
                learn more about pasture <span>↗</span>
              </Link>
            </div>
            <EventEndNote endTime={event?.end_time} />
          </section>
        )}
      </div>

      <footer
        className={`mx-auto flex w-full max-w-[560px] items-center justify-between gap-[14px] py-[22px] pb-[27px]
          max-[480px]:items-start max-[480px]:flex-col`}
      >
        <p className="mb-0 font-serif text-lg leading-normal text-[rgba(139,98,24,0.55)]">
          find your people. <em>the table is set.</em>
        </p>
        <div className="flex flex-wrap justify-end gap-[5px] max-[480px]:justify-start" aria-label="Gathering types">
          <span
            className={`rounded-full border border-[rgba(40,27,55,0.22)] px-[7px] py-[5px] text-[7px] uppercase
              tracking-[0.07em] text-[rgba(40,27,55,0.62)]`}
          >
            coffee
          </span>
          <span
            className={`rounded-full border border-[rgba(40,27,55,0.22)] px-[7px] py-[5px] text-[7px] uppercase
              tracking-[0.07em] text-[rgba(40,27,55,0.62)]`}
          >
            dinner
          </span>
          <span
            className={`rounded-full border border-[rgba(40,27,55,0.22)] px-[7px] py-[5px] text-[7px] uppercase
              tracking-[0.07em] text-[rgba(40,27,55,0.62)]`}
          >
            new friends
          </span>
        </div>
      </footer>
    </main>
  )
}
