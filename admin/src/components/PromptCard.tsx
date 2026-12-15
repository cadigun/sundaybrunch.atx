import { formatDate, getEventStatus } from "../lib/format";
import type { PromptData } from "../types";
import { PromptList } from "./PromptList";
import { SubmissionTable } from "./SubmissionTable";

export const PromptCard = ({
  prompt,
  onEnd,
  onSetResultsRevealed,
  onClone,
  ending,
}: {
  prompt: PromptData;
  onEnd: (promptId: string) => void;
  onSetResultsRevealed: (promptId: string, reveal: boolean) => void;
  onClone: (promptId: string) => void;
  ending: boolean;
}) => {
  const { config, claims } = prompt;
  const completed = claims.filter(
    (claim) => claim.status === "completed",
  ).length;
  const activeLabel = getEventStatus(config.startTime, config.endTime);
  const ended = activeLabel === "Closed";

  return (
    <section className="event-card event-details">
      <header className="event-head">
        <div>
          <p className="eyebrow">Prompt / {prompt.id}</p>
          <h2>{config.name ?? prompt.id}</h2>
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
        <span className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase ${ended ? "border-rose-200 bg-rose-50 text-rose-800" : "border-stone-200 bg-stone-50 text-stone-600"}`}>
          {activeLabel}
        </span>
        <div className="event-detail-actions">
          {!ended && (
            <button
              className="end-event-button"
              type="button"
              onClick={() => onEnd(prompt.id)}
              disabled={ending}
            >
              {ending ? "Ending…" : "End now"}
            </button>
          )}
          {config.format === "poll" && ended && (
            <button
              className="end-event-button"
              type="button"
              onClick={() =>
                onSetResultsRevealed(prompt.id, !config.revealResults)
              }
              disabled={ending}
            >
              {ending
                ? "Updating…"
                : config.revealResults
                  ? "Hide results"
                  : "Reveal results"}
            </button>
          )}
          <button
            className="end-event-button"
            type="button"
            onClick={() => onClone(prompt.id)}
          >
            Clone prompt
          </button>
        </div>
      </div>
      {config.format === "question" || config.format === "poll" ? (
        config.format === "poll" ? (
          <div className="event-poll-details">
            <div className="event-poll-question">
              <span>Poll question</span>
              <strong>{config.question}</strong>
            </div>
            <div className="event-poll-facts">
              <div className="event-poll-fact">
                <span>Options</span>
                <p>{config.options?.join(" · ")}</p>
              </div>
              <div className="event-poll-fact">
                <span>Maximum guesses</span>
                <p>{config.maxGuesses ?? 1}</p>
              </div>
              {config.correctOption && (
                <div className="event-poll-correct">
                  <span>Correct answer</span>
                  <strong>{config.correctOption}</strong>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="prompt-details event-prompt-details">
            <strong>Question</strong>
            <p>{config.question}</p>
          </div>
        )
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
