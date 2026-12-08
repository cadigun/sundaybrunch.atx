import { useEffect, useState, type FormEvent } from "react";
import type { EventData, EventConfig } from "../types";

type PromptDraft = { template: string; optionsText: string };

const newPrompt = (): PromptDraft => ({ template: "", optionsText: "" });
const generateEventId = () => {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const random = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(random, (byte) => alphabet[byte % alphabet.length]).join(
    "",
  );
};

function parseOptions(value: string) {
  const options: Record<string, string[]> = {};
  for (const line of value
    .split("\n")
    .map((part) => part.trim())
    .filter(Boolean)) {
    const [name, ...rawValues] = line.split(":");
    const values = rawValues
      .join(":")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (!name.trim() || !values.length)
      throw new Error("Write options like “color: red, blue”.");
    options[name.trim()] = values;
  }
  return options;
}

export const EventForm = ({
  store,
  onSaved,
  cloneSource,
  onCloneHandled,
}: {
  store: "local" | "production";
  onSaved: () => void;
  cloneSource: EventData | null;
  onCloneHandled: () => void;
}) => {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [format, setFormat] = useState<"challenge" | "question" | "poll">(
    "challenge",
  );
  const [participantFields, setParticipantFields] = useState<
    Array<"email" | "instagram" | "first_name">
  >(["email", "instagram"]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [prompts, setPrompts] = useState<PromptDraft[]>([]);
  const [question, setQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("");
  const [correctOption, setCorrectOption] = useState("");
  const [maxGuesses, setMaxGuesses] = useState("1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const resetFields = () => {
    setId("");
    setName("");
    setFormat("challenge");
    setParticipantFields(["email", "instagram"]);
    setStartTime("");
    setEndTime("");
    setPrompts([]);
    setQuestion("");
    setPollOptionsText("");
    setCorrectOption("");
    setMaxGuesses("1");
    setError("");
  };

  useEffect(() => {
    if (!cloneSource) return;
    const config = cloneSource.config;
    setId(generateEventId());
    setName(config.name ?? cloneSource.id);
    setFormat(config.format ?? "challenge");
    setParticipantFields(config.participantFields ?? ["email", "instagram"]);
    setStartTime("");
    setEndTime("");
    setPrompts(
      (config.prompts ?? []).map((prompt) =>
        typeof prompt === "string"
          ? { template: prompt, optionsText: "" }
          : {
              template: prompt.template,
              optionsText: Object.entries(prompt.options ?? {})
                .map(([name, values]) => `${name}: ${values.join(", ")}`)
                .join("\n"),
            },
      ),
    );
    setQuestion(config.question ?? "");
    setPollOptionsText(config.options?.join("\n") ?? "");
    setCorrectOption(config.correctOption ?? "");
    setMaxGuesses(String(config.maxGuesses ?? 1));
    setError("");
    setOpen(true);
  }, [cloneSource]);

  const closeModal = () => {
    setOpen(false);
    resetFields();
    onCloneHandled();
  };

  const updatePrompt = (
    index: number,
    field: keyof PromptDraft,
    value: string,
  ) => {
    setPrompts((current) =>
      current.map((prompt, promptIndex) =>
        promptIndex === index ? { ...prompt, [field]: value } : prompt,
      ),
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (format === "challenge" && prompts.length === 0)
        throw new Error("Add at least one challenge prompt.");
      if (participantFields.length === 0)
        throw new Error("Choose at least one participant detail.");
      const options = pollOptionsText
        .split("\n")
        .map((option) => option.trim())
        .filter(Boolean);
      if (format === "poll" && new Set(options).size < 2)
        throw new Error("Add at least two different poll options.");
      const config: EventConfig = {
        name: name.trim(),
        format,
        participantFields,
        active: null,
        startTime: startTime ? new Date(startTime).toISOString() : null,
        endTime: endTime ? new Date(endTime).toISOString() : null,
        prompts:
          format === "challenge"
            ? prompts.map(({ template, optionsText }) => {
                const options = parseOptions(optionsText);
                return Object.keys(options).length
                  ? { template: template.trim(), options }
                  : template.trim();
              })
            : [],
        ...(format === "question" || format === "poll"
          ? { question: question.trim() }
          : {}),
        ...(format === "poll"
          ? {
              options: [...new Set(options)],
              ...(correctOption ? { correctOption } : {}),
              maxGuesses: Number(maxGuesses) || 1,
            }
          : {}),
      };
      const response = await fetch("/admin/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id.trim(), config, store }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save event.");

      closeModal();
      onSaved();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save event.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="event-form-launcher">
      <button
        className="refresh-button"
        type="button"
        onClick={() => {
          resetFields();
          onCloneHandled();
          setOpen(true);
        }}
      >
        Create event
      </button>
      {open && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="event-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-event-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") closeModal();
            }}
          >
            <header className="modal-header">
              <div>
                <p className="eyebrow">Events</p>
                <h2 id="create-event-title">{cloneSource ? "Clone event" : "Create event"}</h2>
              </div>
              <button
                className="modal-close"
                type="button"
                aria-label="Close dialog"
                onClick={closeModal}
              >
                ×
              </button>
            </header>
            <form className="event-form" onSubmit={submit}>
              <div className="form-grid">
                <label>
                  Event title
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Sunday Table"
                    required
                  />
                </label>
                <label>
                  Event ID
                  <div className="event-id-field">
                    <input
                      value={id}
                      onChange={(event) =>
                        setId(
                          event.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "-"),
                        )
                      }
                      placeholder="sunday-table"
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      required
                    />
                    <button
                      className="icon-button generate-id"
                      type="button"
                      aria-label="Generate random event ID"
                      title="Generate random event ID"
                      onClick={() => setId(generateEventId())}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 7h3l10 10h3M4 17h3L17 7h3M17 4h3v3M17 17h3v3" />
                      </svg>
                    </button>
                  </div>
                </label>
                <label>
                  Event format
                  <select
                    value={format}
                    onChange={(event) => {
                      setFormat(event.target.value as typeof format);
                      setError("");
                    }}
                  >
                    <option value="challenge">Challenge</option>
                    <option value="question">Question</option>
                    <option value="poll">Poll</option>
                  </select>
                </label>
              </div>
              <div className="form-grid schedule-grid">
                <label>
                  Starts
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                  />
                </label>
                <label>
                  Ends
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                  />
                </label>
              </div>
              {format === "challenge" && (
                <>
                  <div className="prompt-editor-heading">
                    <h3>Challenge prompt pool</h3>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() =>
                        setPrompts((current) => [...current, newPrompt()])
                      }
                    >
                      + Add prompt
                    </button>
                  </div>
                  <div className="prompt-editor-list">
                    {prompts.map((prompt, index) => (
                      <fieldset className="prompt-editor" key={index}>
                        <legend>Prompt {index + 1}</legend>
                        <label>
                          Prompt text
                          <textarea
                            value={prompt.template}
                            onChange={(event) =>
                              updatePrompt(
                                index,
                                "template",
                                event.target.value,
                              )
                            }
                            placeholder="Take a picture with someone wearing {color}."
                            required
                          />
                        </label>
                        <label>
                          Optional choices, one placeholder per line
                          <textarea
                            value={prompt.optionsText}
                            onChange={(event) =>
                              updatePrompt(
                                index,
                                "optionsText",
                                event.target.value,
                              )
                            }
                            placeholder={
                              "color: red, yellow, white, blue\ncontinent: Europe, Asia, Africa"
                            }
                          />
                        </label>
                        {prompts.length > 1 && (
                          <button
                            className="remove-button"
                            type="button"
                            onClick={() =>
                              setPrompts((current) =>
                                current.filter(
                                  (_, promptIndex) => promptIndex !== index,
                                ),
                              )
                            }
                          >
                            Remove prompt
                          </button>
                        )}
                      </fieldset>
                    ))}
                  </div>
                </>
              )}
              {(format === "question" || format === "poll") && (
                <label>
                  {format === "poll" ? "Poll question" : "Question"}
                  <textarea
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder={
                      format === "poll"
                        ? "What should we do next?"
                        : "What would you like to ask attendees?"
                    }
                    required
                  />
                </label>
              )}
              <fieldset className="participant-fields">
                <legend>Participant details</legend>
                <small>Choose what participants should provide.</small>
                {(
                  [
                    ["email", "Email"],
                    ["instagram", "Instagram"],
                    ["first_name", "First name"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    <input
                      type="checkbox"
                      checked={participantFields.includes(field)}
                      onChange={() =>
                        setParticipantFields((current) =>
                          current.includes(field)
                            ? current.filter((value) => value !== field)
                            : [...current, field],
                        )
                      }
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
              {format === "poll" && (
                <>
                  <label>
                    Answer options, one per line
                    <textarea
                      value={pollOptionsText}
                      onChange={(event) => {
                        setPollOptionsText(event.target.value);
                        setCorrectOption("");
                      }}
                      placeholder={"Coffee meetup\nPark picnic\nDinner"}
                      required
                    />
                    <small>Add at least two different options.</small>
                  </label>
                  <label>
                    Correct answer{" "}
                    <small>
                      Optional. Choose this to identify a poll winner.
                    </small>
                    <select
                      value={correctOption}
                      onChange={(event) => setCorrectOption(event.target.value)}
                    >
                      <option value="">No correct answer</option>
                      {[
                        ...new Set(
                          pollOptionsText
                            .split("\n")
                            .map((option) => option.trim())
                            .filter(Boolean),
                        ),
                      ].map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Maximum guesses
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={maxGuesses}
                      onChange={(event) => setMaxGuesses(event.target.value)}
                      required
                    />
                    <small>
                      Participants can submit up to this many votes. Default: 1.
                    </small>
                  </label>
                </>
              )}
              {error && (
                <p className="form-feedback error" role="alert">
                  {error}
                </p>
              )}
              <div className="modal-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  className="refresh-button save-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Saving…" : cloneSource ? "Create cloned event" : "Save event"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
