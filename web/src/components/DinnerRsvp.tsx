import { ArrowUpRight, Asterisk } from './icons'

const dinnerOptions = [
  {
    id: 'easy-table',
    number: '01',
    name: 'The easygoing table',
    price: '$35',
    description: 'A relaxed dinner with a little something to sip.',
    includes: ['A meal', 'One light drink', 'Tax + gratuity included'],
    tone: 'peach',
  },
  {
    id: 'two-course',
    number: '02',
    name: 'The two-course table',
    price: '$50',
    description: 'A little more time around the table.',
    includes: ['Two-course meal', 'Tax + gratuity included'],
    tone: 'lavender',
  },
]

function makeRsvpUrl(name: string, price: string) {
  const subject = `Dinner RSVP — ${name} (${price})`
  const body = `Hi Pasture!\n\nI'd like to RSVP for ${name} at ${price} per person.\n\nMy name:\nNumber of seats:\n\nPlease send me the date and restaurant details.\n`
  return `mailto:hello@pasture.place?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export const DinnerRsvp = () => (
  <section
    className="mx-auto my-20 w-[min(1220px,calc(100%-96px))] max-[800px]:my-14 max-[800px]:w-[calc(100%-40px)]"
    id="dinner"
  >
    <div className="mb-9 flex items-end justify-between gap-8 max-[640px]:items-start">
      <div>
        <p className="mb-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-[#ffd166]">
          <span className="size-[7px] rounded-full bg-[#ff8066] shadow-[0_0_0_4px_rgba(255,128,102,0.14)]" /> next up ·
          a pasture dinner
        </p>
        <h2 className="m-0 text-[clamp(38px,6vw,72px)] font-bold leading-[0.92] tracking-[-0.07em] text-[#fff4e8]">
          pick your <em>table.</em>
        </h2>
        <p className="mb-0 mt-4 max-w-[480px] text-[14px] leading-[1.6] text-[#c5b7d0]">
          Same good company, two ways to do dinner. Choose the evening that feels right for you.
        </p>
      </div>
      <div
        className={`grid size-[100px] shrink-0 place-items-center rounded-full border border-[rgba(255,244,232,0.22)]
          text-center font-mono text-[8px] uppercase leading-[1.5] tracking-[0.08em] text-[#c5b7d0] max-[640px]:hidden`}
        aria-hidden="true"
      >
        <div className="grid justify-items-center gap-1">
          <Asterisk />
          <span>
            come hungry
            <br />
            leave connected
          </span>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-4 max-[640px]:grid-cols-1">
      {dinnerOptions.map((option) => (
        <article
          className={`flex min-h-[310px] flex-col rounded-[3px] p-6 text-[#211a2f] max-[640px]:min-h-0
          ${option.tone === 'peach' ? 'bg-[#ff8066]' : 'bg-[#ddd7f4]'}`}
          key={option.id}
        >
          <div
            className={`mb-7 flex justify-between border-b border-[rgba(33,26,47,0.22)] pb-3 font-mono text-[8px]
            uppercase tracking-[0.08em]`}
          >
            <span>table {option.number}</span>
            <span>per person</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <h3 className="m-0 text-[clamp(25px,3vw,38px)] font-bold leading-[0.98] tracking-[-0.06em]">
              {option.name}
            </h3>
            <p className="m-0 font-serif text-[30px] leading-none">{option.price}</p>
          </div>
          <p className="mb-4 mt-3 text-[12px] leading-[1.55]">{option.description}</p>
          <ul className="mb-6 mt-0 grid list-none gap-2 p-0 text-[11px] [&_li]:before:mr-2 [&_li]:before:content-['+']">
            {option.includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <a
            className={`mt-auto flex min-h-[46px] items-center justify-between border border-[#211a2f] px-3.5 font-serif
            text-lg transition-colors hover:bg-[#211a2f] hover:text-[#fff4e8]`}
            href={makeRsvpUrl(option.name, option.price)}
          >
            Email to RSVP <ArrowUpRight />
          </a>
        </article>
      ))}
    </div>

    <p className="mb-0 mt-5 max-w-[680px] text-[11px] leading-[1.6] text-[#c5b7d0]">
      Date and restaurant details are on the way. Email us to tell us which dinner you’re interested in, and we’ll
      follow up with the specifics.
    </p>
  </section>
)
