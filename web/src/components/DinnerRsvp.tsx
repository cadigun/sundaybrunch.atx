import { ArrowUpRight, Asterisk } from "./icons";

const dinnerOptions = [
  {
    id: "easy-table",
    number: "01",
    name: "The easygoing table",
    price: "$35",
    description: "A relaxed dinner with a little something to sip.",
    includes: ["A meal", "One light drink", "Tax + gratuity included"],
    tone: "peach",
  },
  {
    id: "two-course",
    number: "02",
    name: "The two-course table",
    price: "$50",
    description: "A little more time around the table.",
    includes: ["Two-course meal", "Tax + gratuity included"],
    tone: "lavender",
  },
];

function makeRsvpUrl(name: string, price: string) {
  const subject = `Dinner RSVP — ${name} (${price})`;
  const body = `Hi Pasture!\n\nI'd like to RSVP for ${name} at ${price} per person.\n\nMy name:\nNumber of seats:\n\nPlease send me the date and restaurant details.\n`;
  return `mailto:hello@pasture.place?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const DinnerRsvp = () => (
  <section className="dinner-rsvp page-width" id="dinner">
    <div className="dinner-rsvp-heading">
      <div>
        <p className="dinner-rsvp-kicker">
          <span className="live-dot" /> next up · a pasture dinner
        </p>
        <h2>
          pick your <em>table.</em>
        </h2>
        <p className="dinner-rsvp-intro">
          Same good company, two ways to do dinner. Choose the evening that
          feels right for you.
        </p>
      </div>
      <div className="dinner-rsvp-stamp" aria-hidden="true">
        <Asterisk />
        <span>come hungry<br />leave connected</span>
      </div>
    </div>

    <div className="dinner-option-grid">
      {dinnerOptions.map((option) => (
        <article
          className={`dinner-option dinner-option-${option.tone}`}
          key={option.id}
        >
          <div className="dinner-option-topline">
            <span>table {option.number}</span>
            <span>per person</span>
          </div>
          <div className="dinner-option-title-row">
            <h3>{option.name}</h3>
            <p className="dinner-option-price">{option.price}</p>
          </div>
          <p className="dinner-option-description">{option.description}</p>
          <ul className="dinner-option-includes">
            {option.includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <a className="dinner-option-cta" href={makeRsvpUrl(option.name, option.price)}>
            Email to RSVP <ArrowUpRight />
          </a>
        </article>
      ))}
    </div>

    <p className="dinner-rsvp-note">
      Date and restaurant details are on the way. Email us to tell us which
      dinner you’re interested in, and we’ll follow up with the specifics.
    </p>
  </section>
);
