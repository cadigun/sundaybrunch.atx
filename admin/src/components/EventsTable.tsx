import { useMemo, useState } from "react";
import { formatDate } from "../lib/format";
import type { EventRecord } from "../types";

type StatusFilter = "all" | EventRecord["status"];

export const EventsTable = ({ events }: { events: EventRecord[] }) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [tagFilter, setTagFilter] = useState("all");
  const availableTags = useMemo(
    () => [...new Set(events.flatMap((event) => event.tags))].sort(),
    [events],
  );
  const visibleEvents = events.filter(
    (event) =>
      (statusFilter === "all" || event.status === statusFilter) &&
      (tagFilter === "all" || event.tags.includes(tagFilter)),
  );

  return (
    <section className="p-[20px_0] border-[0] [border-bottom:1px_solid_var(--line)] rounded-[0] bg-[var(--surface)] shadow-[none] max-[680px]:p-[17px_0] max-[680px]:rounded-[0]">
      <header className="flex items-center justify-between gap-[20px] [&_.eyebrow]:mb-[8px] max-[680px]:items-start max-[680px]:flex-col max-[680px]:gap-[14px]">
        <div>
          <p className="m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase eyebrow">Upcoming gatherings</p>
          <h2 className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]">Events</h2>
        </div>
        <div className="flex gap-[22px] [&_div]:grid [&_div]:gap-[3px] [&_div]:text-right [&_strong]:text-[color:var(--ink)] [&_strong]:text-[24px] [&_strong]:font-medium [&_strong]:leading-[1] [&_strong]:tracking-[-0.07em] [&_span]:text-[color:var(--muted)] [&_span]:text-[9px] [&_span]:font-mono [&_span]:uppercase max-[680px]:[&_div]:text-left max-[680px]:[&_strong]:text-[21px]">
          <div>
            <strong>{events.length}</strong>
            <span>events</span>
          </div>
        </div>
      </header>
      {events.length > 0 && (
        <div className="my-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
          <label className="grid gap-1.5 font-mono text-[9px] uppercase text-stone-500">
            Status
            <select className="min-h-9 min-w-36 rounded border border-stone-200 bg-white px-3 text-xs text-stone-900" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <label className="grid gap-1.5 font-mono text-[9px] uppercase text-stone-500">
            Tag
            <select className="min-h-9 min-w-36 rounded border border-stone-200 bg-white px-3 text-xs text-stone-900" value={tagFilter} onChange={(event) => setTagFilter(event.target.value)}>
              <option value="all">All tags</option>
              {availableTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
            </select>
          </label>
          <p className="m-0 self-end font-mono text-[9px] text-stone-500">{visibleEvents.length} shown</p>
        </div>
      )}
      {!events.length ? (
        <p className="m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)] text-[12px] [&.error]:text-[color:#333] empty">No events yet.</p>
      ) : !visibleEvents.length ? (
        <p className="m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)] text-[12px] [&.error]:text-[color:#333] empty">No events match those filters.</p>
      ) : (
        <div className="[overflow-x:auto] border-[0] rounded-[0] bg-transparent">
          <table className="min-w-[860px] w-full border-collapse text-left text-[11px]">
            <thead>
              <tr>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Title</th>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Starts</th>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Location</th>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Region</th>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Tags</th>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Status</th>
                <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Link</th>
              </tr>
            </thead>
            <tbody>
              {visibleEvents.map((event) => (
                <tr key={event.id}>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                <strong className="font-semibold text-[var(--ink)]">{event.title}</strong></td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{formatDate(event.start_time)}</td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{event.location}</td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{event.region_code.toUpperCase()}</td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    <div className="flex flex-wrap items-center gap-1">
                      {event.tags.length ? event.tags.map((tag) => (
                        <span className="rounded-full border border-stone-300 bg-stone-50 px-2 py-1 font-mono text-[9px] lowercase text-stone-600" key={tag}>{tag}</span>
                      )) : "—"}
                    </div>
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    <span className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase ${event.status === "closed" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-stone-200 bg-stone-50 text-stone-600"}`}>
                      {event.status}
                    </span>
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    <a className="text-stone-900 underline underline-offset-2" href={event.url} target="_blank" rel="noreferrer">
                      {event.url_label || "Open"}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
