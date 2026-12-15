import { useState, type FormEvent } from "react";
import type { EventRecord } from "../types";

type EventDraft = Omit<EventRecord, "id" | "created_time" | "updated_time">;

export const CreateEventForm = ({ onSaved }: { onSaved: () => void }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [form, setForm] = useState<EventDraft>({
    title: "",
    start_time: "",
    location: "",
    region_code: "atx",
    status: "pending",
    tags: [],
    url: "",
    url_label: "",
  });

  const suggestedTags = ["coffee", "dinner", "brunch", "community"];

  const toggleSuggestedTag = (tag: string) => {
    const tags = tagsText.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
    setTagsText(tags.includes(tag) ? tags.filter((value) => value !== tag).join(", ") : [...tags, tag].join(", "));
  };

  const update = (field: keyof EventDraft, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const close = () => {
    setOpen(false);
    setError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/admin/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          title: form.title.trim(),
          location: form.location.trim(),
          region_code: form.region_code.trim().toLowerCase(),
          url: form.url.trim(),
          tags: tagsText.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean),
          url_label: form.url_label?.trim() || null,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not create event.");
      setForm({
        title: "",
        start_time: "",
        location: "",
        region_code: "atx",
        status: "pending",
        tags: [],
        url: "",
        url_label: "",
      });
      setTagsText("");
      close();
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not create event.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="event-form-launcher">
      <button className="refresh-button" type="button" onClick={() => setOpen(true)}>
        Create event
      </button>
      {open && (
        <div className="modal-backdrop" onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
          <section className="event-modal" role="dialog" aria-modal="true" aria-labelledby="create-event-title">
            <header className="modal-header">
              <div>
                <p className="eyebrow">Events</p>
                <h2 id="create-event-title">Create event</h2>
              </div>
              <button className="modal-close" type="button" aria-label="Close dialog" onClick={close}>×</button>
            </header>
            <form className="event-form" onSubmit={submit}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Title
                  <input className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" value={form.title} onChange={(event) => update("title", event.target.value)} required />
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Starts
                  <input className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" type="datetime-local" value={form.start_time} onChange={(event) => update("start_time", event.target.value)} required />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Location
                  <input className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" value={form.location} onChange={(event) => update("location", event.target.value)} required />
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Region code
                  <select className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" value={form.region_code} onChange={(event) => update("region_code", event.target.value)} required>
                    <option value="atx">ATX</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Tags
                  <input className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" value={tagsText} onChange={(event) => setTagsText(event.target.value)} placeholder="Add custom tags, separated by commas" />
                  <div className="flex flex-wrap gap-1.5" aria-label="Suggested tags">
                    {suggestedTags.map((tag) => {
                      const selected = tagsText.split(",").some((value) => value.trim().toLowerCase() === tag);
                      return (
                        <button className={`cursor-pointer rounded-full border px-2 py-1 font-mono text-[9px] lowercase hover:bg-stone-100 ${selected ? "border-stone-900 bg-stone-200 text-stone-900" : "border-stone-300 bg-white text-stone-600"}`} type="button" key={tag} aria-pressed={selected} onClick={() => toggleSuggestedTag(tag)}>
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  Status
                  <select className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" value={form.status} onChange={(event) => update("status", event.target.value as EventDraft["status"])}>
                    <option value="pending">Pending</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>
                <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                  RSVP link label
                  <input className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" value={form.url_label ?? ""} onChange={(event) => update("url_label", event.target.value)} placeholder="RSVP on Partiful" />
                </label>
              </div>
              <label className="grid gap-1.5 text-[11px] font-semibold text-stone-700">
                RSVP URL
                <input className="w-full min-h-[42px] rounded border border-stone-300 bg-white px-3 py-2 text-xs font-normal text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200" type="url" value={form.url} onChange={(event) => update("url", event.target.value)} placeholder="https://…" required />
              </label>
              {error && <p className="form-feedback error" role="alert">{error}</p>}
              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={close}>Cancel</button>
                <button className="refresh-button save-button" type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Create event"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
