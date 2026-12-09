import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  claimChallenge,
  completeChallenge,
  getChallenge,
  submitEvent,
  type ChallengeEvent,
} from "../api/challenges";
import { ChallengeStatusCard } from "../components/ChallengeStatusCard";
import { Asterisk, Checkmark, Instagram } from "../components/icons";
import { usePageTitle } from "../hooks/usePageTitle";

type ChallengeStage = "claim" | "challenge" | "complete";
type EventState =
  | "loading"
  | "ready"
  | "upcoming"
  | "ended"
  | "closed"
  | "error";
type PollVote = {
  selected_option: string;
  guess_count: number;
  max_guesses: number;
};

type ChallengeForm = {
  instagram: string;
  email: string;
  first_name: string;
  joinInterestList: boolean;
};

const defaultFormValue = {
  instagram: "",
  email: "",
  first_name: "",
  joinInterestList: true,
};

const formatEventEndTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const EventEndNote = ({ endTime }: { endTime?: string | null }) => {
  if (!endTime) return null;
  const formatted = formatEventEndTime(endTime);
  return formatted ? (
    <p className="challenge-event-end">Event ends {formatted}</p>
  ) : null;
};

export const ChallengePage = () => {
  const { eventId = "preview" } = useParams();
  const [eventState, setEventState] = useState<EventState>("loading");
  const [event, setEvent] = useState<ChallengeEvent | null>(null);
  const [stage, setStage] = useState<ChallengeStage>("claim");
  const [assignedPrompt, setAssignedPrompt] = useState("");
  const [funFact, setFunFact] = useState("");
  const [answer, setAnswer] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [pollVote, setPollVote] = useState<PollVote | null>(null);
  const [claimId, setClaimId] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<ChallengeForm>(defaultFormValue);

  usePageTitle(`${event?.name || "Challenge"} | Pasture`);

  useEffect(() => {
    let cancelled = false;

    getChallenge(eventId)
      .then(({ event: challengeEvent }) => {
        if (cancelled) return;
        setEvent(challengeEvent);
        setEventState(
          challengeEvent.open
            ? "ready"
            : challengeEvent.status === "open"
              ? "ready"
              : challengeEvent.status,
        );
      })
      .catch((requestError: Error) => {
        if (cancelled) return;
        setError(requestError.message);
        setEventState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const updateForm = (field: keyof ChallengeForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };
  const participantFields = event?.participant_fields ?? ["email", "instagram"];

  const handleClaim = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const participation = {
        instagram: form.instagram,
        email: form.email,
        first_name: form.first_name,
        interest_opt_in: form.joinInterestList,
      };
      if ((event?.format ?? "challenge") === "challenge") {
        const response = await claimChallenge(eventId, participation);
        setClaimId(response.claim.claim_id);
        setAssignedPrompt(response.claim.prompt);
        setStage(
          response.claim.status === "completed" ? "complete" : "challenge",
        );
      } else {
        const response = await submitEvent(eventId, {
          ...participation,
          ...(event?.format === "question" ? { answer } : {}),
          ...(event?.format === "poll"
            ? { selected_option: selectedOption }
            : {}),
        });
        if (event?.format === "poll") {
          const vote = {
            selected_option: response.entry.selected_option ?? selectedOption,
            guess_count:
              response.entry.guess_count ?? (pollVote?.guess_count ?? 0) + 1,
            max_guesses: response.entry.max_guesses ?? event.max_guesses,
          };
          setPollVote(vote);
          setSelectedOption(vote.selected_option);
        }
        setStage("complete");
      }
      requestAnimationFrame(() => {
        document
          .getElementById("challenge-card")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await completeChallenge(eventId, claimId, funFact);
      setStage("complete");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="challenge-page">
      <header className="challenge-header">
        <Link className="challenge-brand" to="/" aria-label="Pasture home">
          pasture
        </Link>
      </header>

      <div className="challenge-content">
        {eventState === "loading" && (
          <ChallengeStatusCard
            title="finding the"
            emphasis="table."
            message="Checking whether this event is ready for you."
          />
        )}

        {eventState === "error" && (
          <ChallengeStatusCard
            title={
              error.toLowerCase().includes("not found")
                ? "we couldn’t find"
                : "this invite is"
            }
            emphasis={
              error.toLowerCase().includes("not found")
                ? "this event."
                : "not ready."
            }
            message={
              error.toLowerCase().includes("not found")
                ? "Check the link and try again."
                : error
            }
            live="assertive"
          />
        )}

        {eventState === "ended" && event?.format === "poll" && event.reveal_results ? (
          <section
            className="challenge-card challenge-poll-results"
            aria-labelledby="poll-results-title"
          >
            <div className="challenge-card-topline">
              <span>{event.name}</span>
              <Asterisk />
            </div>
            <div className="challenge-intro">
              <h1 id="poll-results-title">
                The votes are <em>in.</em>
              </h1>
              <p className="poll-results-question">{event.question}</p>
            </div>
            <div className="poll-results-summary">
              <p>
                <span>Options</span>
                <strong>{event.options.join(" · ")}</strong>
              </p>
              {event.correct_answer && (
                <p className="poll-results-answer">
                  <span>Correct answer</span>
                  <strong>{event.correct_answer}</strong>
                </p>
              )}
            </div>
            <div className="poll-results-table-wrap">
              <table className="poll-results-table">
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Vote</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {(event.poll_submissions ?? []).map((submission, index) => (
                    <tr
                      className={submission.winner ? "poll-results-winner" : undefined}
                      key={`${submission.participant}-${submission.submitted_at}-${index}`}
                    >
                      <td>
                        {submission.participant}
                        {submission.winner && (
                          <span className="poll-results-star" aria-label="First correct answer">
                            {" "}★
                          </span>
                        )}
                      </td>
                      <td>{submission.vote}</td>
                      <td>{new Date(submission.submitted_at).toLocaleString()}</td>
                    </tr>
                  ))}
                  {!event.poll_submissions?.length && (
                    <tr>
                      <td className="poll-results-empty" colSpan={3}>
                        No submissions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (eventState === "upcoming" ||
          eventState === "ended" ||
          eventState === "closed") && (
          <ChallengeStatusCard
            eventName={event?.name}
            endTime={event?.end_time}
            title={eventState === "closed" ? "this event is" : "this event has"}
            emphasis={
              eventState === "upcoming"
                ? "not started yet."
                : eventState === "ended"
                  ? "ended."
                  : "closed."
            }
            message=""
          />
        )}

        {eventState === "ready" && stage === "claim" && (
          <section
            id="challenge-card"
            className="challenge-card"
            aria-labelledby="challenge-title"
          >
            <div className="challenge-card-topline">
              <span>{event?.name}</span>
              <Asterisk />
            </div>
            <div className="challenge-intro">
              <h1 id="challenge-title">
                {event?.format === "question" ? (
                  <>
                    share your <em>answer.</em>
                  </>
                ) : event?.format === "poll" ? (
                  <>
                    cast your <em>vote.</em>
                  </>
                ) : (
                  <>
                    make a new <em>connection.</em>
                  </>
                )}
              </h1>
              <p className="challenge-copy">
                {event?.format === "question"
                  ? "Answer this question to take part."
                  : event?.format === "poll"
                    ? "Choose one option to cast your vote."
                    : "Meet someone new and share a fun fact you learned for a chance to win a $100 gift card."}
              </p>
            </div>

            <form className="challenge-form" onSubmit={handleClaim}>
              {!pollVote && participantFields.includes("first_name") && (
                <>
                  <label
                    className="challenge-label"
                    htmlFor="challenge-first-name"
                  >
                    First name
                  </label>
                  <input
                    className="challenge-input challenge-input-plain"
                    id="challenge-first-name"
                    name="first_name"
                    autoComplete="given-name"
                    value={form.first_name}
                    onChange={(change) =>
                      updateForm("first_name", change.target.value)
                    }
                    required
                  />
                </>
              )}
              {!pollVote && participantFields.includes("instagram") && (
                <>
                  <label
                    className="challenge-label"
                    htmlFor="challenge-instagram"
                  >
                    Instagram username
                  </label>
                  <div className="challenge-input-wrap">
                    <Instagram />
                    <input
                      className="challenge-input"
                      id="challenge-instagram"
                      name="instagram"
                      type="text"
                      placeholder="@yourusername"
                      autoComplete="username"
                      value={form.instagram}
                      onChange={(event) =>
                        updateForm("instagram", event.target.value)
                      }
                    />
                  </div>
                </>
              )}
              {!pollVote && participantFields.includes("email") && (
                <>
                  <label className="challenge-label" htmlFor="challenge-email">
                    Email address <span>required</span>
                  </label>
                  <input
                    className="challenge-input challenge-input-plain"
                    id="challenge-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) =>
                      updateForm("email", event.target.value)
                    }
                    required
                  />
                </>
              )}
              {event?.format === "question" && (
                <>
                  <label className="challenge-label" htmlFor="event-answer">
                    {event.question}
                  </label>
                  <textarea
                    className="challenge-input event-answer"
                    id="event-answer"
                    value={answer}
                    onChange={(change) => setAnswer(change.target.value)}
                    maxLength={1000}
                    required
                  />
                </>
              )}
              {event?.format === "poll" && (
                <fieldset className="poll-options">
                  <legend>{event.question}</legend>
                  {event.options.map((option) => (
                    <label key={option}>
                      <input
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
              {!pollVote && participantFields.includes("email") && (
                <label className="challenge-checkbox">
                  <input
                    type="checkbox"
                    checked={form.joinInterestList}
                    onChange={(event) =>
                      updateForm("joinInterestList", event.target.checked)
                    }
                  />
                  <span className="challenge-checkmark">
                    <Checkmark />
                  </span>
                  <span>I'm interested in future events</span>
                </label>
              )}
              <button
                className="challenge-button"
                type="submit"
                disabled={
                  isSubmitting ||
                  (!pollVote &&
                    participantFields.includes("email") &&
                    !form.email.trim()) ||
                  (!pollVote &&
                    participantFields.includes("first_name") &&
                    !form.first_name.trim()) ||
                  (!pollVote &&
                    participantFields.includes("instagram") &&
                    !form.instagram.trim()) ||
                  (event?.format === "question" && !answer.trim()) ||
                  (event?.format === "poll" && !selectedOption)
                }
              >
                {isSubmitting
                  ? "Saving your response…"
                  : pollVote
                    ? "Update my vote"
                    : event?.format === "question"
                      ? "Submit my answer"
                      : event?.format === "poll"
                        ? "Submit my vote"
                        : "Take the challenge"}
                <span>→</span>
              </button>
              {error && (
                <p className="challenge-form-error" role="alert">
                  {error}
                </p>
              )}
            </form>
            <EventEndNote endTime={event?.end_time} />
          </section>
        )}

        {eventState === "ready" && stage === "challenge" && (
          <section
            id="challenge-card"
            className="challenge-card challenge-card-assignment"
            aria-labelledby="assignment-title"
          >
            <div className="challenge-card-topline">
              <span>{event?.name}</span>
            </div>
            <div className="assignment-content">
              <h1 id="assignment-title">
                break the <em>ice.</em>
              </h1>
              <div className="prompt-card">
                <p>{assignedPrompt}</p>
              </div>
              <form
                className="challenge-form assignment-form"
                onSubmit={handleComplete}
              >
                <label className="challenge-label" htmlFor="challenge-fun-fact">
                  What fun fact did you learn from your conversation?
                </label>
                <textarea
                  className="challenge-input challenge-fun-fact"
                  id="challenge-fun-fact"
                  name="fun_fact"
                  placeholder="Share something fun you learned…"
                  value={funFact}
                  onChange={(event) => setFunFact(event.target.value)}
                  maxLength={500}
                  required
                />
                <p className="challenge-character-count" aria-live="polite">
                  50 characters minimum · {funFact.trim().length}/50
                </p>
                <p className="challenge-optional-note">
                  <span className="challenge-winner-note">
                    <Instagram />
                    <p>
                      We’ll announce the winners on Instagram. Follow{" "}
                      <a
                        href="https://instagram.com/pasture.place"
                        target="_blank"
                        rel="noreferrer"
                      >
                        <strong>@pasture.place</strong>
                      </a>{" "}
                      so you don’t miss it.
                    </p>
                  </span>
                </p>
                <button
                  className="challenge-button"
                  type="submit"
                  disabled={isSubmitting || funFact.trim().length < 50}
                >
                  {isSubmitting ? "Saving your entry…" : "Submit my fun fact"}{" "}
                  <Checkmark />
                </button>
                {error && (
                  <p className="challenge-form-error" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </div>
            <EventEndNote endTime={event?.end_time} />
          </section>
        )}

        {stage === "complete" && (
          <section
            id="challenge-card"
            className="challenge-card challenge-card-complete"
            aria-labelledby="complete-title"
          >
            <div className="challenge-card-topline">
              <span>{event?.name}</span>
              <Asterisk />
            </div>
            <div className="complete-content">
              <div className="complete-mark">
                <Checkmark />
              </div>
              <p className="challenge-kicker">you're in.</p>
              <h1 id="complete-title">
                {event?.format === "question" ? (
                  <>
                    thanks for your <em>answer.</em>
                  </>
                ) : event?.format === "poll" ? (
                  <>
                    your vote is <em>in.</em>
                  </>
                ) : (
                  <>
                    look at you <em>making friends.</em>
                  </>
                )}
              </h1>
              <p className="challenge-copy">
                {event?.format === "question"
                  ? "Thanks for sharing your thoughts."
                  : event?.format === "poll"
                    ? "Thanks for taking part in the poll."
                    : "Thanks for sharing a fun fact and making a new connection!"}
              </p>
              {event?.format === "poll" && pollVote && (
                <div className="poll-vote-status">
                  <p>
                    Your vote: <strong>{pollVote.selected_option}</strong>
                  </p>
                  <p>
                    Guess {pollVote.guess_count} of {pollVote.max_guesses} used.
                  </p>
                  {pollVote.guess_count < pollVote.max_guesses ? (
                    <button
                      className="poll-change-button"
                      type="button"
                      onClick={() => setStage("claim")}
                    >
                      Change my vote
                    </button>
                  ) : (
                    <p className="poll-locked-note">
                      Your vote can’t be changed anymore.
                    </p>
                  )}
                </div>
              )}
              {(!event?.format || event.format === "challenge") && (
                <div className="complete-reminder">
                  <Instagram />
                  <p>
                    We’ll announce the winners on Instagram. Follow{" "}
                    <a
                      href="https://instagram.com/pasture.place"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <strong>@pasture.place</strong>
                    </a>{" "}
                    so you don’t miss it.
                  </p>
                </div>
              )}
              <Link className="challenge-secondary-link" to="/">
                learn more about pasture <span>↗</span>
              </Link>
            </div>
            <EventEndNote endTime={event?.end_time} />
          </section>
        )}
      </div>

      <footer className="challenge-footer">
        <p>
          find your people. <em>the table is set.</em>
        </p>
        <div className="challenge-footer-tags" aria-label="Gathering types">
          <span>coffee</span>
          <span>dinner</span>
          <span>new friends</span>
        </div>
      </footer>
    </main>
  );
};
