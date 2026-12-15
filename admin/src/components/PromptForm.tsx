import { useEffect, useState, type FormEvent } from 'react'
import { generateIdToken } from '../lib/ids'
import type { PromptData, EventConfig } from '../types'

type PromptDraft = { template: string; optionsText: string }

const newPrompt = (): PromptDraft => ({ template: '', optionsText: '' })

function parseOptions(value: string) {
  const options: Record<string, string[]> = {}
  for (const line of value
    .split('\n')
    .map((part) => part.trim())
    .filter(Boolean)) {
    const [name, ...rawValues] = line.split(':')
    const values = rawValues
      .join(':')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    if (!name.trim() || !values.length) throw new Error('Write options like “color: red, blue”.')
    options[name.trim()] = values
  }
  return options
}

export const PromptForm = ({
  store,
  onSaved,
  cloneSource,
  onCloneHandled,
}: {
  store: 'local' | 'production'
  onSaved: () => void
  cloneSource: PromptData | null
  onCloneHandled: () => void
}) => {
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [format, setFormat] = useState<'challenge' | 'question' | 'poll'>('challenge')
  const [participantFields, setParticipantFields] = useState<Array<'email' | 'instagram' | 'first_name'>>([
    'email',
    'instagram',
  ])
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [prompts, setPrompts] = useState<PromptDraft[]>([])
  const [question, setQuestion] = useState('')
  const [pollOptionsText, setPollOptionsText] = useState('')
  const [correctOption, setCorrectOption] = useState('')
  const [maxGuesses, setMaxGuesses] = useState('1')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  const resetFields = () => {
    setId('')
    setName('')
    setFormat('challenge')
    setParticipantFields(['email', 'instagram'])
    setStartTime('')
    setEndTime('')
    setPrompts([])
    setQuestion('')
    setPollOptionsText('')
    setCorrectOption('')
    setMaxGuesses('1')
    setError('')
  }

  useEffect(() => {
    if (!cloneSource) return
    const config = cloneSource.config
    setId(generateIdToken())
    setName(config.name ?? cloneSource.id)
    setFormat(config.format ?? 'challenge')
    setParticipantFields(config.participantFields ?? ['email', 'instagram'])
    setStartTime('')
    setEndTime('')
    setPrompts(
      (config.prompts ?? []).map((prompt) =>
        typeof prompt === 'string'
          ? { template: prompt, optionsText: '' }
          : {
              template: prompt.template,
              optionsText: Object.entries(prompt.options ?? {})
                .map(([name, values]) => `${name}: ${values.join(', ')}`)
                .join('\n'),
            },
      ),
    )
    setQuestion(config.question ?? '')
    setPollOptionsText(config.options?.join('\n') ?? '')
    setCorrectOption(config.correctOption ?? '')
    setMaxGuesses(String(config.maxGuesses ?? 1))
    setError('')
    setOpen(true)
  }, [cloneSource])

  const closeModal = () => {
    setOpen(false)
    resetFields()
    onCloneHandled()
  }

  const updatePrompt = (index: number, field: keyof PromptDraft, value: string) => {
    setPrompts((current) =>
      current.map((prompt, promptIndex) => (promptIndex === index ? { ...prompt, [field]: value } : prompt)),
    )
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      if (format === 'challenge' && prompts.length === 0) throw new Error('Add at least one challenge.')
      if (participantFields.length === 0) throw new Error('Choose at least one participant detail.')
      const options = pollOptionsText
        .split('\n')
        .map((option) => option.trim())
        .filter(Boolean)
      if (format === 'poll' && new Set(options).size < 2) throw new Error('Add at least two different poll options.')
      const config: EventConfig = {
        name: name.trim(),
        format,
        participantFields,
        active: null,
        startTime: startTime ? new Date(startTime).toISOString() : null,
        endTime: endTime ? new Date(endTime).toISOString() : null,
        prompts:
          format === 'challenge'
            ? prompts.map(({ template, optionsText }) => {
                const options = parseOptions(optionsText)
                return Object.keys(options).length ? { template: template.trim(), options } : template.trim()
              })
            : [],
        ...(format === 'question' || format === 'poll' ? { question: question.trim() } : {}),
        ...(format === 'poll'
          ? {
              options: [...new Set(options)],
              ...(correctOption ? { correctOption } : {}),
              maxGuesses: Number(maxGuesses) || 1,
            }
          : {}),
      }
      const response = await fetch('/admin/api/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.trim(), config, store }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not save prompt.')

      closeModal()
      onSaved()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save prompt.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex justify-end">
      <button
        className={`min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff]
          bg-[var(--ink)] text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s]
          [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff] [&:disabled]:cursor-wait
          [&:disabled]:opacity-[0.45]`}
        type="button"
        onClick={() => {
          resetFields()
          onCloneHandled()
          setOpen(true)
        }}
      >
        Create prompt
      </button>
      {open && (
        <div
          className="fixed [inset:0] z-[20] grid [place-items:center] p-[22px] bg-[#00000066]"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal()
          }}
        >
          <section
            className={`w-[min(720px,_100%)] max-h-[min(850px,_calc(100vh_-_44px))] [overflow-y:auto]
            border-[1px_solid_var(--line)] rounded-[8px] bg-[#fff] shadow-[0_24px_80px_#00000030]`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-prompt-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') closeModal()
            }}
          >
            <header
              className={`sticky top-[0] z-[1] flex items-center justify-between p-[19px_22px]
              [border-bottom:1px_solid_var(--line)] bg-[#fff] [&_.eyebrow]:mb-[5px] [&_h2]:text-[20px]`}
            >
              <div>
                <h2
                  id="create-prompt-title"
                  className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]"
                >
                  {cloneSource ? 'Clone' : 'Create'}
                </h2>
              </div>
              <button
                className={`grid w-[34px] h-[34px] [place-items:center] border-[1px_solid_var(--line)] rounded-[6px]
                text-[color:#555] bg-[#fff] text-[23px] leading-[1] cursor-pointer [&:hover]:text-[color:#111]
                [&:hover]:bg-[#f5f5f5]`}
                type="button"
                aria-label="Close dialog"
                onClick={closeModal}
              >
                ×
              </button>
            </header>
            <form className="grid gap-5 p-5" onSubmit={submit}>
              <div
                className={`grid grid-cols-[repeat(2,_minmax(0,_1fr))] [align-items:start] gap-[14px]
                max-[680px]:grid-cols-[1fr] form-grid`}
              >
                <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                  Title
                  <input
                    className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                    text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Sunday Table"
                    required
                  />
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                  ID
                  <div className="flex items-center gap-2 [&_input]:min-w-0">
                    <input
                      className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                      text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                      value={id}
                      onChange={(event) => setId(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                      placeholder="sunday-table"
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      required
                    />
                    <button
                      className={`grid w-[40px] h-[40px] flex-none [place-items:center] border-[1px_solid_var(--line)]
                      rounded-[5px] text-[color:var(--ink)] bg-[#fff] cursor-pointer [&:hover]:bg-[#f2f2f2]
                      [&_svg]:w-[18px] [&_svg]:h-[18px] [&_svg]:[fill:none] [&_svg]:[stroke:currentColor]
                      [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.7]
                      generate-id`}
                      type="button"
                      aria-label="Generate random ID"
                      title="Generate random ID"
                      onClick={() => setId(generateIdToken())}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 7h3l10 10h3M4 17h3L17 7h3M17 4h3v3M17 17h3v3" />
                      </svg>
                    </button>
                  </div>
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                  Format
                  <select
                    className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                    text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                    value={format}
                    onChange={(event) => {
                      setFormat(event.target.value as typeof format)
                      setError('')
                    }}
                  >
                    <option value="challenge">Challenge</option>
                    <option value="question">Question</option>
                    <option value="poll">Poll</option>
                  </select>
                </label>
              </div>
              <div
                className={`grid grid-cols-[repeat(2,_minmax(0,_1fr))] [align-items:start] gap-[14px]
                max-[680px]:grid-cols-[1fr] form-grid schedule-grid`}
              >
                <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                  Start Time
                  <input
                    className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                    text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                    type="datetime-local"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                  End Time
                  <input
                    className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                    text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                    type="datetime-local"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                  />
                </label>
              </div>
              {format === 'challenge' && (
                <>
                  <div
                    className={`flex items-center justify-between gap-3 [&_h3]:m-[0] [&_h3]:text-[color:var(--ink)]
                    [&_h3]:text-[13px] [&_h3]:font-semibold`}
                  >
                    <h3>Topics</h3>
                    <button
                      className={`p-[0] border-[0] text-[color:#555] bg-transparent text-[10px] font-mono cursor-pointer
                      [&:hover]:text-[color:#000] [&:hover]:[text-decoration:underline] [&:disabled]:[cursor:default]
                      [&:disabled]:opacity-[0.4]`}
                      type="button"
                      onClick={() => setPrompts((current) => [...current, newPrompt()])}
                    >
                      + Add
                    </button>
                  </div>
                  <div className="grid gap-[10px]">
                    {prompts.map((prompt, index) => (
                      <fieldset
                        className={`grid grid-cols-[1fr_1fr] gap-[11px] p-[14px] border-[1px_solid_var(--line)]
                        rounded-[4px] [&_legend]:p-[0_6px] [&_legend]:text-[color:var(--muted)] [&_legend]:text-[9px]
                        [&_legend]:font-mono [&_legend]:uppercase max-[680px]:grid-cols-[1fr]
                        max-[680px]:[&_label:first-of-type]:[grid-column:auto] max-[680px]:p-[11px]
                        max-[680px]:rounded-[4px]`}
                        key={index}
                      >
                        <legend>Topic {index + 1}</legend>
                        <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                          Description
                          <textarea
                            className={`w-full min-h-[76px] resize-y rounded border border-[#dedede] bg-white px-3 py-2
                            text-xs text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                            value={prompt.template}
                            onChange={(event) => updatePrompt(index, 'template', event.target.value)}
                            placeholder="Take a picture with someone wearing {color}."
                            required
                          />
                        </label>
                        <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                          Optional parameters
                          <textarea
                            className={`w-full min-h-[76px] resize-y rounded border border-[#dedede] bg-white px-3 py-2
                            text-xs text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                            value={prompt.optionsText}
                            onChange={(event) => updatePrompt(index, 'optionsText', event.target.value)}
                            placeholder={'color: red, yellow, white, blue\ncontinent: Europe, Asia, Africa'}
                          />
                        </label>
                        {prompts.length > 1 && (
                          <button
                            className={`p-[0] border-[0] text-[color:#555] bg-transparent text-[10px] font-mono
                            cursor-pointer [&:hover]:text-[color:#000] [&:hover]:[text-decoration:underline]
                            [justify-self:start]`}
                            type="button"
                            onClick={() =>
                              setPrompts((current) => current.filter((_, promptIndex) => promptIndex !== index))
                            }
                          >
                            Remove
                          </button>
                        )}
                      </fieldset>
                    ))}
                  </div>
                </>
              )}
              {(format === 'question' || format === 'poll') && (
                <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                  {format === 'poll' ? 'Poll question' : 'Question'}
                  <textarea
                    className={`w-full min-h-[76px] resize-y rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                    text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder={
                      format === 'poll' ? 'What should we do next?' : 'What would you like to ask attendees?'
                    }
                    required
                  />
                </label>
              )}
              <fieldset
                className={`flex flex-wrap items-center gap-[8px_18px] m-[0] p-[12px_14px]
                border-[1px_solid_var(--line)] [&_legend]:p-[0_5px] [&_legend]:text-[color:var(--ink)]
                [&_legend]:text-[11px] [&_legend]:font-semibold [&>_small]:[flex-basis:100%] [&>_small]:mt-[-5px]
                [&>_small]:text-[color:var(--muted)] [&>_small]:text-[9px] [&>_small]:font-mono participant-fields`}
              >
                <legend>Participant details</legend>
                <small>Choose what participants should provide.</small>
                {(
                  [
                    ['email', 'Email'],
                    ['instagram', 'Instagram'],
                    ['first_name', 'First name'],
                  ] as const
                ).map(([field, label]) => (
                  <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]" key={field}>
                    <input
                      type="checkbox"
                      className="size-4 accent-stone-900"
                      checked={participantFields.includes(field)}
                      onChange={() =>
                        setParticipantFields((current) =>
                          current.includes(field) ? current.filter((value) => value !== field) : [...current, field],
                        )
                      }
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
              {format === 'poll' && (
                <>
                  <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                    Answer options, one per line
                    <textarea
                      className={`w-full min-h-[76px] resize-y rounded border border-[#dedede] bg-white px-3 py-2
                      text-xs text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                      value={pollOptionsText}
                      onChange={(event) => {
                        setPollOptionsText(event.target.value)
                        setCorrectOption('')
                      }}
                      placeholder={'Coffee meetup\nPark picnic\nDinner'}
                      required
                    />
                    <small>Add at least two different options.</small>
                  </label>
                  <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                    Correct answer <small>Optional. Choose this to identify a poll winner.</small>
                    <select
                      className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                      text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                      value={correctOption}
                      onChange={(event) => setCorrectOption(event.target.value)}
                    >
                      <option value="">No correct answer</option>
                      {[
                        ...new Set(
                          pollOptionsText
                            .split('\n')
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
                  <label className="grid gap-1.5 text-[11px] font-semibold text-[#444]">
                    Maximum guesses
                    <input
                      className={`w-full min-h-[42px] rounded border border-[#dedede] bg-white px-3 py-2 text-xs
                      text-[#111] focus:outline-none focus:ring-2 focus:ring-stone-200`}
                      type="number"
                      min="1"
                      step="1"
                      value={maxGuesses}
                      onChange={(event) => setMaxGuesses(event.target.value)}
                      required
                    />
                    <small>Participants can submit up to this many votes. Default: 1.</small>
                  </label>
                </>
              )}
              {error && (
                <p
                  className="m-[0] text-[color:#444] text-[11px] [&.success]:text-[color:#333] text-[color:#333] error"
                  role="alert"
                >
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-[5px] modal-actions">
                <button
                  className={`min-h-[39px] p-[0_16px] border-[1px_solid_var(--line)] rounded-[5px] text-[color:#333]
                  bg-[#fff] text-[11px] cursor-pointer [&:hover]:bg-[#f5f5f5]`}
                  type="button"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  className={`min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff]
                  bg-[var(--ink)] text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s]
                  [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff]
                  [&:disabled]:cursor-wait [&:disabled]:opacity-[0.45] [justify-self:start]`}
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
