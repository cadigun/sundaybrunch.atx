import { Asterisk, Instagram } from './icons'

type ChallengeStatusCardProps = {
  title: string
  emphasis: string
  message: string
  eventName?: string
  endTime?: string | null
  live?: 'polite' | 'assertive'
}

const formatEventEndTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export const ChallengeStatusCard = ({
  title,
  emphasis,
  message,
  eventName,
  endTime,
  live = 'polite',
}: ChallengeStatusCardProps) => (
  <section
    className="scroll-mt-4 overflow-hidden rounded-[3px] bg-[#ffe9df] p-6 shadow-[0_22px_55px_rgba(33,26,47,0.18)]"
    aria-live={live}
  >
    <div
      className={`flex items-center justify-between border-b border-[rgba(40,27,55,0.18)] pb-[17px] font-mono text-[9px]
        uppercase tracking-[0.09em] text-[rgba(40,27,55,0.58)]`}
    >
      <span>{eventName || "we've hit a bump"}</span>
      <Asterisk />
    </div>
    <div className="py-[42px] pb-[30px]">
      <h1
        className={`mb-[22px] max-w-[460px] text-[clamp(52px,12vw,78px)] font-bold leading-[0.86] tracking-[-0.065em]
          text-[#211a2f]`}
      >
        {title} <em>{emphasis}</em>
      </h1>
      {message && <p className="mb-0 max-w-[430px] text-[13px] leading-[1.65] text-[rgba(40,27,55,0.7)]">{message}</p>}
    </div>
    <div className="mt-0 flex items-center gap-[10px]">
      <Instagram className="size-[17px] shrink-0" />
      <p className="m-0 text-[11px] leading-[1.5] text-[rgba(40,27,55,0.7)]">
        Follow{' '}
        <a href="https://instagram.com/pasture.place" target="_blank" rel="noreferrer">
          <strong>@pasture.place</strong>
        </a>{' '}
        for event updates and winner announcements.
      </p>
    </div>
    {endTime && formatEventEndTime(endTime) && (
      <p
        className={`mt-[18px] mb-0 border-t border-[rgba(40,27,55,0.18)] pt-[13px] font-mono text-[9px]
        tracking-[0.04em] text-[rgba(40,27,55,0.62)]`}
      >
        Challenge ends {formatEventEndTime(endTime)}
      </p>
    )}
  </section>
)
