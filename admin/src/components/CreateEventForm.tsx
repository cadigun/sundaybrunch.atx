import { useId, useState, type FormEvent } from 'react'
import type { EventRecord } from '../types'

type EventDraft = Omit<EventRecord, 'id' | 'created_time' | 'updated_time'>

export const CreateEventForm = ({
  onSaved,
  event: eventToEdit,
  store,
  action = 'edit',
  onClose,
}: {
  onSaved: () => void
  event?: EventRecord
  store: 'local' | 'production'
  action?: 'edit' | 'clone'
  onClose?: () => void
}) => {
  const isClone = !!eventToEdit && action === 'clone'
  const isEditing = !!eventToEdit && !isClone
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [form, setForm] = useState<EventDraft>({
    title: '',
    description: '',
    start_time: '',
    location: '',
    short_location: '',
    region_code: 'atx',
    status: 'pending',
    tags: [],
    url: '',
    url_label: '',
  })

  const suggestedTags = ['coffee', 'dinner', 'brunch', 'community']

  const openForm = () => {
    if (eventToEdit) {
      setForm({
        title: eventToEdit.title,
        description: eventToEdit.description ?? '',
        start_time: eventToEdit.start_time,
        location: eventToEdit.location,
        short_location: eventToEdit.short_location ?? '',
        region_code: eventToEdit.region_code,
        status: eventToEdit.status,
        tags: eventToEdit.tags,
        url: eventToEdit.url,
        url_label: eventToEdit.url_label ?? '',
      })
      setTagsText(eventToEdit.tags.join(', '))
    }
    setError('')
    setOpen(true)
  }

  const toggleSuggestedTag = (tag: string) => {
    const tags = tagsText
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
    setTagsText(tags.includes(tag) ? tags.filter((value) => value !== tag).join(', ') : [...tags, tag].join(', '))
  }

  const update = (field: keyof EventDraft, value: string) => setForm((current) => ({ ...current, [field]: value }))

  const close = () => {
    setOpen(false)
    setError('')
    onClose?.()
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await fetch(
        isEditing && eventToEdit
          ? `/admin/api/events/${encodeURIComponent(eventToEdit.id)}?store=${store}`
          : `/admin/api/events?store=${store}`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            title: form.title.trim(),
            location: form.location.trim(),
            region_code: form.region_code.trim().toLowerCase(),
            url: form.url.trim(),
            tags: tagsText
              .split(',')
              .map((tag) => tag.trim().toLowerCase())
              .filter(Boolean),
            url_label: form.url_label?.trim() || null,
          }),
        },
      )
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? `Could not ${isEditing ? 'update' : 'create'} event.`)
      if (!isEditing) {
        setForm({
          title: '',
          description: '',
          start_time: '',
          location: '',
          short_location: '',
          region_code: 'atx',
          status: 'pending',
          tags: [],
          url: '',
          url_label: '',
        })
        setTagsText('')
      }
      close()
      onSaved()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : `Could not ${isEditing ? 'update' : 'create'} event.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={eventToEdit ? 'flex w-full' : 'flex justify-end'}>
      <button
        className={
          eventToEdit
            ? `inline-flex w-full items-center justify-start gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2]
              rounded-[4px] text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
              [&:hover]:border-[color:#999] [&:hover]:text-[color:#111] [&:hover]:bg-[#f7f7f7]`
            : `min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff] bg-[var(--ink)]
              text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s]
              [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff]
              [&:disabled]:cursor-wait [&:disabled]:opacity-[0.45]`
        }
        type="button"
        onClick={openForm}
      >
        {isClone ? 'Clone' : eventToEdit ? 'Edit' : 'Create event'}
      </button>
      {open && (
        <div
          className="fixed [inset:0] z-[20] grid [place-items:center] p-[22px] bg-[#00000066]"
          onClick={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          <section
            className={`w-[min(900px,_100%)] max-h-[min(850px,_calc(100vh_-_32px))] [overflow-y:auto]
            border-[1px_solid_var(--line)] rounded-[10px] bg-[#fff] shadow-[0_24px_80px_#00000030]`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <header
              className={`sticky top-[0] z-[1] flex items-center justify-between p-5 sm:p-7
              [border-bottom:1px_solid_var(--line)] bg-[#fff] [&_.eyebrow]:mb-[5px] [&_h2]:text-[22px]`}
            >
              <div>
                <p
                  className={`m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase
                  eyebrow`}
                >
                  Events
                </p>
                <h2 id={titleId} className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]">
                  {isClone ? 'Clone event' : eventToEdit ? 'Edit event' : 'Create event'}
                </h2>
              </div>
              <button
                className={`grid w-[34px] h-[34px] [place-items:center] border-[1px_solid_var(--line)] rounded-[6px]
                text-[color:#555] bg-[#fff] text-[23px] leading-[1] cursor-pointer [&:hover]:text-[color:#111]
                [&:hover]:bg-[#f5f5f5]`}
                type="button"
                aria-label="Close dialog"
                onClick={close}
              >
                ×
              </button>
            </header>
            <form className="grid gap-5 p-5 sm:gap-6 sm:p-7" onSubmit={submit}>
              <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Title
                  <input
                    className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs
                    font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                    focus:ring-stone-200`}
                    value={form.title}
                    onChange={(event) => update('title', event.target.value)}
                    required
                  />
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Starts
                  <input
                    className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs
                    font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                    focus:ring-stone-200`}
                    type="datetime-local"
                    value={form.start_time}
                    onChange={(event) => update('start_time', event.target.value)}
                    required
                  />
                </label>
              </div>
              <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                Short description
                <textarea
                  className={`w-full min-h-[74px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal
                  text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200`}
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                  placeholder="Girls night: dinner, martinis, & craft-cocktail haven"
                  rows={2}
                />
              </label>
              <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                Location
                <input
                  className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal
                  text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200`}
                  value={form.location}
                  onChange={(event) => update('location', event.target.value)}
                  required
                />
              </label>
              <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Short location
                  <input
                    className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs
                    font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                    focus:ring-stone-200`}
                    value={form.short_location}
                    onChange={(event) => update('short_location', event.target.value)}
                    placeholder="East Austin"
                  />
                  <span className="font-normal text-stone-400">
                    Shown in the upcoming events list; defaults to Location.
                  </span>
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Region code
                  <span className="relative block">
                    <select
                      className={`w-full min-h-[42px] appearance-none rounded border border-stone-300 bg-white py-2 pl-3
                      pr-12 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                      focus:ring-stone-200`}
                      value={form.region_code}
                      onChange={(event) => update('region_code', event.target.value)}
                      required
                    >
                      <option value="atx">ATX</option>
                    </select>
                    <svg
                      className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-700"
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="m5 7.5 5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </label>
              </div>
              <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                <label className="grid content-start gap-1.5 text-[11px] font-semibold text-stone-700">
                  Tags
                  <input
                    className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs
                    font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                    focus:ring-stone-200`}
                    value={tagsText}
                    onChange={(event) => setTagsText(event.target.value)}
                    placeholder="Add custom tags, separated by commas"
                  />
                  <div className="flex flex-wrap gap-1.5" aria-label="Suggested tags">
                    {suggestedTags.map((tag) => {
                      const selected = tagsText.split(',').some((value) => value.trim().toLowerCase() === tag)
                      return (
                        <button
                          className={`cursor-pointer rounded-full border px-2 py-1 font-mono text-[9px] lowercase
                          hover:bg-stone-100
                          ${selected ? 'border-stone-900 bg-stone-200 text-stone-900' : 'border-stone-300 bg-white text-stone-600'}`}
                          type="button"
                          key={tag}
                          aria-pressed={selected}
                          onClick={() => toggleSuggestedTag(tag)}
                        >
                          {tag}
                        </button>
                      )
                    })}
                  </div>
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Status
                  <span className="relative block">
                    <select
                      className={`w-full min-h-[42px] appearance-none rounded border border-stone-300 bg-white py-2 pl-3
                      pr-12 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                      focus:ring-stone-200`}
                      value={form.status}
                      onChange={(event) => update('status', event.target.value as EventDraft['status'])}
                    >
                      <option value="pending">Pending</option>
                      <option value="open">Open</option>
                      <option value="closed">Closed</option>
                    </select>
                    <svg
                      className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-700"
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="m5 7.5 5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  RSVP link label
                  <input
                    className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs
                    font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                    focus:ring-stone-200`}
                    value={form.url_label ?? ''}
                    onChange={(event) => update('url_label', event.target.value)}
                    placeholder="RSVP on Partiful"
                  />
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  <span>
                    RSVP URL <span className="font-normal text-stone-400">(optional)</span>
                  </span>
                  <input
                    className={`w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs
                    font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2
                    focus:ring-stone-200`}
                    type="url"
                    value={form.url}
                    onChange={(event) => update('url', event.target.value)}
                    placeholder="https://…"
                  />
                </label>
              </div>
              {error && (
                <p
                  className="m-[0] text-[color:#444] text-[11px] [&.success]:text-[color:#333] text-[color:#333] error"
                  role="alert"
                >
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-3 pt-2 modal-actions">
                <button
                  className={`min-h-[39px] p-[0_16px] border-[1px_solid_var(--line)] rounded-[5px] text-[color:#333]
                  bg-[#fff] text-[11px] cursor-pointer [&:hover]:bg-[#f5f5f5]`}
                  type="button"
                  onClick={close}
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
                  {saving ? 'Saving…' : isEditing ? 'Save changes' : isClone ? 'Create clone' : 'Create event'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
