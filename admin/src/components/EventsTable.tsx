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
    <section className="event-card">
      <header className="event-head">
        <div>
          <p className="eyebrow">Upcoming gatherings</p>
          <h2>Events</h2>
        </div>
        <div className="event-stats">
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
        <p className="empty">No events yet.</p>
      ) : !visibleEvents.length ? (
        <p className="empty">No events match those filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="min-w-[860px]">
            <thead>
              <tr>
                <th>Title</th>
                <th>Starts</th>
                <th>Location</th>
                <th>Region</th>
                <th>Tags</th>
                <th>Status</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {visibleEvents.map((event) => (
                <tr key={event.id}>
                  <td><strong>{event.title}</strong></td>
                  <td>{formatDate(event.start_time)}</td>
                  <td>{event.location}</td>
                  <td>{event.region_code.toUpperCase()}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1">
                      {event.tags.length ? event.tags.map((tag) => (
                        <span className="rounded-full border border-stone-300 bg-stone-50 px-2 py-1 font-mono text-[9px] lowercase text-stone-600" key={tag}>{tag}</span>
                      )) : "—"}
                    </div>
                  </td>
                  <td>
                    <span className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase ${event.status === "closed" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-stone-200 bg-stone-50 text-stone-600"}`}>
                      {event.status}
                    </span>
                  </td>
                  <td>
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
