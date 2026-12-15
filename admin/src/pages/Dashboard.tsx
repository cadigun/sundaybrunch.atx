import { useEffect, useState } from "react";
import { EventCard } from "../components/EventCard";
import { EventForm } from "../components/EventForm";
import { EventTable } from "../components/EventTable";
import { EmailComposer } from "../components/EmailComposer";
import { WaitlistTable } from "../components/WaitlistTable";
import type { EventData, WaitlistSignup } from "../types";

type Tab = "events" | "waitlist" | "email";
type Store = "local" | "production";

function tabFromPath(): Tab {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/waitlist") return "waitlist";
  if (path === "/emails" || path === "/email") return "email";
  return "events";
}

export const Dashboard = () => {
  const [tab] = useState<Tab>(tabFromPath);
  const [store, setStoreValue] = useState<Store>(() =>
    window.localStorage.getItem("pasture-admin-store") === "production"
      ? "production"
      : "local",
  );
  const [events, setEvents] = useState<EventData[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [signups, setSignups] = useState<WaitlistSignup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [endingEventId, setEndingEventId] = useState<string | null>(null);
  const [cloneSourceId, setCloneSourceId] = useState<string | null>(null);

  const setStore = (value: Store) => {
    window.localStorage.setItem("pasture-admin-store", value);
    setSelectedEventId(null);
    setStoreValue(value);
  };

  const deleteEvent = async (
    eventId: string,
    eventName: string,
    submissionCount: number,
  ) => {
    const confirmed = window.confirm(
      `Delete "${eventName}" and its ${submissionCount} submissions? The prompt and its submissions cannot be restored.`,
    );
    if (!confirmed) return;

    setDeletingEventId(eventId);
    try {
      const response = await fetch(
        `/admin/api/events/${encodeURIComponent(eventId)}?store=${store}`,
        {
          method: "DELETE",
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error ?? "Could not delete prompt.");
      setEvents((current) => current.filter((event) => event.id !== eventId));
      setSelectedEventId((current) => (current === eventId ? null : current));
      setError("");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete prompt.",
      );
    } finally {
      setDeletingEventId(null);
    }
  };

  const endEvent = async (eventId: string) => {
    setEndingEventId(eventId);
    try {
      const response = await fetch(
        `/admin/api/events/${encodeURIComponent(eventId)}?store=${store}`,
        { method: "PATCH" },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not end prompt.");
      setEvents((current) =>
        current.map((event) =>
          event.id === eventId ? { ...event, config: body.config } : event,
        ),
      );
      setError("");
    } catch (endError) {
      setError(
        endError instanceof Error ? endError.message : "Could not end prompt.",
      );
    } finally {
      setEndingEventId(null);
    }
  };

  const setPollResultsRevealed = async (eventId: string, reveal: boolean) => {
    setEndingEventId(eventId);
    try {
      const response = await fetch(
        `/admin/api/events/${encodeURIComponent(eventId)}?store=${store}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: reveal ? "reveal" : "hide" }),
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          body.error ??
            `Could not ${reveal ? "reveal" : "hide"} poll results.`,
        );
      setEvents((current) =>
        current.map((event) =>
          event.id === eventId ? { ...event, config: body.config } : event,
        ),
      );
      setError("");
    } catch (revealError) {
      setError(
        revealError instanceof Error
          ? revealError.message
          : `Could not ${reveal ? "reveal" : "hide"} poll results.`,
      );
    } finally {
      setEndingEventId(null);
    }
  };

  const cloneEvent = (eventId: string) => setCloneSourceId(eventId);

  useEffect(() => {
    setLoading(true);
    const request =
      tab === "events"
        ? fetch(`/admin/api/events?store=${store}`).then(async (response) => {
            const body = await response.json();
            if (!response.ok)
              throw new Error(body.error ?? "Could not load prompts.");
            setEvents(Array.isArray(body.events) ? body.events : []);
          })
        : tab === "waitlist"
          ? fetch(`/admin/api/waitlist?store=${store}`).then(
              async (response) => {
                const body = await response.json();
                if (!response.ok)
                  throw new Error(body.error ?? "Could not load waitlist.");
                setSignups(Array.isArray(body.signups) ? body.signups : []);
              },
            )
          : Promise.all([
              fetch(`/admin/api/events?store=${store}`).then(
                async (response) => {
                  const body = await response.json();
                  if (!response.ok)
                    throw new Error(body.error ?? "Could not load prompts.");
                  setEvents(Array.isArray(body.events) ? body.events : []);
                },
              ),
              fetch(`/admin/api/waitlist?store=${store}`).then(
                async (response) => {
                  const body = await response.json();
                  if (!response.ok)
                    throw new Error(body.error ?? "Could not load waitlist.");
                  setSignups(Array.isArray(body.signups) ? body.signups : []);
                },
              ),
            ]);

    request
      .then(() => setError(""))
      .catch((loadError: Error) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [tab, store, reload]);

  const selectedEvent = events.find((event) => event.id === selectedEventId);
  const pageTitle =
    tab === "events"
      ? "Prompts"
      : tab === "waitlist"
        ? "Waitlist"
        : "Send emails";
  return (
    <main className="admin-layout">
      <aside className="sidebar">
        <a className="brand" href="#">
          pasture<span> / admin</span>
        </a>
        <p className="sidebar-label">Workspace</p>
        <nav className="side-nav" aria-label="Admin sections">
          <a
            href="/events"
            className={tab === "events" ? "side-link active" : "side-link"}
            aria-current={tab === "events" ? "page" : undefined}
          >
            Prompts
          </a>
          <a
            href="/waitlist"
            className={tab === "waitlist" ? "side-link active" : "side-link"}
            aria-current={tab === "waitlist" ? "page" : undefined}
          >
            Waitlist
          </a>
          <a
            href="/emails"
            className={tab === "email" ? "side-link active" : "side-link"}
            aria-current={tab === "email" ? "page" : undefined}
          >
            Send emails
          </a>
        </nav>
      </aside>

      <div className="main-panel">
        <header className="main-header">
          <h1>{pageTitle}</h1>
          <div
            className="environment-toggle"
            role="group"
            aria-label="Data environment"
          >
            <button
              className={store === "local" ? "selected" : ""}
              onClick={() => setStore("local")}
            >
              Local
            </button>
            <button
              className={store === "production" ? "selected" : ""}
              onClick={() => setStore("production")}
            >
              Production
            </button>
          </div>
        </header>

        <div className="main-content">
          {error && (
            <p className="empty error" role="alert">
              {error} Check your Wrangler session and admin Worker.
            </p>
          )}

          {tab === "events" && (
            <section className="admin-section">
              <div className="content-actions">
                <EventForm
                  store={store}
                  onSaved={() => setReload((value) => value + 1)}
                  cloneSource={events.find((event) => event.id === cloneSourceId) ?? null}
                  onCloneHandled={() => setCloneSourceId(null)}
                />
              </div>
              {loading ? (
                <p className="empty">Loading prompts…</p>
              ) : events.length === 0 ? (
                <p className="empty">No prompts yet.</p>
              ) : (
                <>
                  <EventTable
                    events={events}
                    selectedId={selectedEventId}
                    store={store}
                    deletingId={deletingEventId}
                    onSelect={setSelectedEventId}
                    onDelete={deleteEvent}
                  />
                  {selectedEvent ? (
                    <EventCard
                      event={selectedEvent}
                      onEnd={endEvent}
                      onSetResultsRevealed={setPollResultsRevealed}
                      onClone={cloneEvent}
                      ending={endingEventId === selectedEvent.id}
                    />
                  ) : (
                    <p className="empty event-selection-hint">
                      Select a prompt to see its details.
                    </p>
                  )}
                </>
              )}
            </section>
          )}

          {tab === "waitlist" && (
            <section className="admin-section">
              {loading ? (
                <p className="empty">Loading waitlist…</p>
              ) : (
                <WaitlistTable signups={signups} />
              )}
            </section>
          )}

          {tab === "email" && (
            <section className="admin-section">
              {loading ? (
                <p className="empty">Loading recipients…</p>
              ) : (
                <EmailComposer key={store} signups={signups} store={store} />
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
};
