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
    <div className="flex justify-end">
      <button className="min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff] bg-[var(--ink)] text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s] [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff] [&:disabled]:cursor-wait [&:disabled]:opacity-[0.45]" type="button" onClick={() => setOpen(true)}>
        Create event
      </button>
      {open && (
        <div className="fixed [inset:0] z-[20] grid [place-items:center] p-[22px] bg-[#00000066]" onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
          <section className="w-[min(640px,_100%)] max-h-[min(850px,_calc(100vh_-_32px))] [overflow-y:auto] border-[1px_solid_var(--line)] rounded-[8px] bg-[#fff] shadow-[0_24px_80px_#00000030]" role="dialog" aria-modal="true" aria-labelledby="create-event-title">
            <header className="sticky top-[0] z-[1] flex items-center justify-between p-4 sm:p-5 [border-bottom:1px_solid_var(--line)] bg-[#fff] [&_.eyebrow]:mb-[5px] [&_h2]:text-[20px]">
              <div>
                <p className="m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase eyebrow">Events</p>
                <h2 id="create-event-title" className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]">Create event</h2>
              </div>
              <button className="grid w-[34px] h-[34px] [place-items:center] border-[1px_solid_var(--line)] rounded-[6px] text-[color:#555] bg-[#fff] text-[23px] leading-[1] cursor-pointer [&:hover]:text-[color:#111] [&:hover]:bg-[#f5f5f5]" type="button" aria-label="Close dialog" onClick={close}>×</button>
            </header>
            <form className="grid gap-4 p-4 sm:gap-5 sm:p-5" onSubmit={submit}>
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
              {error && <p className="m-[0] text-[color:#444] text-[11px] [&.success]:text-[color:#333] text-[color:#333] error" role="alert">{error}</p>}
              <div className="flex justify-end gap-2 pt-[5px] modal-actions">
                <button className="min-h-[39px] p-[0_16px] border-[1px_solid_var(--line)] rounded-[5px] text-[color:#333] bg-[#fff] text-[11px] cursor-pointer [&:hover]:bg-[#f5f5f5]" type="button" onClick={close}>Cancel</button>
                <button className="min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff] bg-[var(--ink)] text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s] [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff] [&:disabled]:cursor-wait [&:disabled]:opacity-[0.45] [justify-self:start]" type="submit" disabled={saving}>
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
