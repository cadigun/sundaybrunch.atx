import { useEffect, useState } from "react";

export type MeetupEventDetails = {
  name: string;
  startsAt: string;
  location: string;
  rsvpUrl: string;
  rsvpTitle?: string;
};

export const coffeeMeetupDetails: MeetupEventDetails | null = {
  name: "coffee & community",
  startsAt: "2027-01-09T10:00:00",
  location: "Medici Roasting - Springdale · 1023 Springdale Rd, Austin TX",
  rsvpUrl: "https://partiful.com/e/03a1UfcYop7lCFiY7jO4",
  rsvpTitle: "RSVP on Partiful",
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

const CountdownUnit = ({ value, label }: { value: number; label: string }) => (
  <div className="meetup-countdown-unit">
    <span className="meetup-countdown-value">
      {String(value).padStart(2, "0")}
    </span>
    <span className="meetup-countdown-label">{label}</span>
  </div>
);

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

export const MeetupCountdown = ({
  details,
}: {
  details: MeetupEventDetails | null;
}) => {
  const [countdown, setCountdown] = useState(() =>
    details ? getCountdownParts(details.startsAt) : null,
  );

  useEffect(() => {
    if (!details) {
      setCountdown(null);
      return;
    }

    const updateCountdown = () =>
      setCountdown(getCountdownParts(details.startsAt));
    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [details]);

  if (!details || !countdown) return null;

  return (
    <section
      className="meetup-countdown page-width"
      aria-label={`Countdown to ${details.name}`}
    >
      <div className="meetup-countdown-copy">
        <p className="meetup-countdown-kicker">coming up</p>
        <h2>
          <EventName name={details.name} />
        </h2>
        <p className="meetup-countdown-date">
          <time dateTime={details.startsAt}>
            {formatEventDate(details.startsAt)}
          </time>
        </p>
        <p className="meetup-countdown-location">{details.location}</p>
        <a
          className="meetup-countdown-cta"
          href={details.rsvpUrl}
          target="_blank"
          rel="noreferrer"
        >
          {details.rsvpTitle || "RSVP"}
        </a>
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
