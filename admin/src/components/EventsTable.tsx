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
        <div className="events-filters">
          <label>
            Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <label>
            Tag
            <select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)}>
              <option value="all">All tags</option>
              {availableTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
            </select>
          </label>
          <p>{visibleEvents.length} shown</p>
        </div>
      )}
      {!events.length ? (
        <p className="empty">No events yet.</p>
      ) : !visibleEvents.length ? (
        <p className="empty">No events match those filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="events-table">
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
                    <div className="event-tags">
                      {event.tags.length ? event.tags.map((tag) => (
                        <span className="event-tag" key={tag}>{tag}</span>
                      )) : "—"}
                    </div>
                  </td>
                  <td>
                    <span className={`event-state${event.status === "closed" ? " event-state-closed" : ""}`}>
                      {event.status}
                    </span>
                  </td>
                  <td>
                    <a className="events-table-link" href={event.url} target="_blank" rel="noreferrer">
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
