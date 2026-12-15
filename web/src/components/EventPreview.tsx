import { useEffect, useState } from "react";

export type PreviewEvent = {
  id: string;
  name: string;
  startsAt: string;
  location: string;
  rsvpUrl?: string;
  rsvpTitle?: string;
};

type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

const getCountdownParts = (startsAt: string): CountdownParts | null => {
  const millisecondsRemaining = new Date(startsAt).getTime() - Date.now();
  if (millisecondsRemaining <= 0) return null;

  const totalSeconds = Math.floor(millisecondsRemaining / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
};

const formatEventDate = (startsAt: string) => {
  const match = startsAt.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return "";

  const [, year, month, day, hour, minute] = match;
  const eventDate = new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
    ),
  );

  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(eventDate);
};

const EventName = ({ name }: { name: string }) => {
  const [first, ...rest] = name.split(" & ");

  if (rest.length === 0) return <>{name}</>;

  return (
    <>
      {first} <span className="meetup-countdown-separator">&amp;</span>{" "}
      {rest.join(" & ")}
    </>
  );
};

const CountdownUnit = ({ value, label }: { value: number; label: string }) => (
  <div className="meetup-countdown-unit">
    <span className="meetup-countdown-value">
      {String(value).padStart(2, "0")}
    </span>
    <span className="meetup-countdown-label">{label}</span>
  </div>
);

const EventCountdown = ({ event }: { event: PreviewEvent }) => {
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(event.startsAt),
  );

  useEffect(() => {
    const updateCountdown = () => setCountdown(getCountdownParts(event.startsAt));
    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [event.startsAt]);

  if (!countdown) return null;

  return (
    <section
      className="meetup-countdown page-width"
      aria-label={`Countdown to ${event.name}`}
    >
      <div className="meetup-countdown-copy">
        <p className="meetup-countdown-kicker">coming up</p>
        <h2><EventName name={event.name} /></h2>
        <p className="meetup-countdown-date">
          <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
        </p>
        <p className="meetup-countdown-location">{event.location}</p>
        {event.rsvpUrl && (
          <a
            className="meetup-countdown-cta"
            href={event.rsvpUrl}
            target="_blank"
            rel="noreferrer"
          >
            {event.rsvpTitle || "RSVP"}
          </a>
        )}
      </div>
      <div
        className="meetup-countdown-units"
        aria-label={`${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`}
      >
        <CountdownUnit value={countdown.days} label="days" />
        <CountdownUnit value={countdown.hours} label="hours" />
        <CountdownUnit value={countdown.minutes} label="minutes" />
        <CountdownUnit value={countdown.seconds} label="seconds" />
      </div>
    </section>
  );
};

export const EventPreview = ({ events }: { events: PreviewEvent[] }) => (
  <>
    {events.slice(0, 3).map((event) => (
      <EventCountdown event={event} key={event.id} />
    ))}
  </>
);
