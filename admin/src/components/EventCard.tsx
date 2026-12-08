import { formatDate, getEventStatus } from "../lib/format";
import type { EventData } from "../types";
import { PromptList } from "./PromptList";
import { SubmissionTable } from "./SubmissionTable";

export const EventCard = ({
  event,
  onEnd,
  onClone,
  ending,
  cloning,
}: {
  event: EventData;
  onEnd: (eventId: string) => void;
  onClone: (eventId: string) => void;
  ending: boolean;
  cloning: boolean;
}) => {
  const { config, claims } = event;
  const completed = claims.filter(
    (claim) => claim.status === "completed",
  ).length;
  const activeLabel = getEventStatus(config.startTime, config.endTime);
  const ended = activeLabel === "Closed";

  return (
    <section className="event-card event-details">
      <header className="event-head">
        <div>
          <p className="eyebrow">Event / {event.id}</p>
          <h2>{config.name ?? event.id}</h2>
        </div>
        <div className="event-stats">
          <div>
            <strong>{claims.length}</strong>
            <span>submissions</span>
          </div>
          <div>
            <strong>{completed}</strong>
            <span>completed</span>
          </div>
        </div>
      </header>
      <div className="event-meta">
        <span>{formatLabel(config.format)}</span>
        <span className={`event-state${ended ? " event-state-closed" : ""}`}>
          {activeLabel}
        </span>
        <div className="event-detail-actions">
          {!ended && (
            <button
              className="end-event-button"
              type="button"
              onClick={() => onEnd(event.id)}
              disabled={ending}
            >
              {ending ? "Ending…" : "End event now"}
            </button>
          )}
          <button
            className="end-event-button"
            type="button"
            onClick={() => onClone(event.id)}
            disabled={cloning}
          >
            {cloning ? "Cloning…" : "Clone event"}
          </button>
        </div>
      </div>
      {config.format === "question" || config.format === "poll" ? (
        <section className="prompt-details">
          <strong>
            {config.format === "poll" ? "Poll question" : "Question"}
          </strong>
          <p>{config.question}</p>
          {config.format === "poll" && (
            <>
              <small>Options: {config.options?.join(" · ")}</small>
              {config.correctOption && (
                <p className="poll-correct-answer">
                  <strong>Correct answer</strong>
                  <span>{config.correctOption}</span>
                </p>
              )}
              <small>Maximum guesses: {config.maxGuesses ?? 1}</small>
            </>
          )}
        </section>
      ) : (
        <PromptList prompts={config.prompts ?? []} />
      )}
      <SubmissionTable
        submissions={claims}
        format={config.format ?? "challenge"}
        question={config.question}
        correctOption={config.correctOption}
      />
    </section>
  );
};

function formatLabel(format: string | undefined) {
  return format === "question"
    ? "Question"
    : format === "poll"
      ? "Poll"
      : "Challenge";
}
