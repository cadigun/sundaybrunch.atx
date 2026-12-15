import { useEffect, useState } from "react";
import { PromptCard } from "../components/PromptCard";
import { PromptForm } from "../components/PromptForm";
import { PromptTable } from "../components/PromptTable";
import { EventsTable } from "../components/EventsTable";
import { CreateEventForm } from "../components/CreateEventForm";
import { EmailComposer } from "../components/EmailComposer";
import { WaitlistTable } from "../components/WaitlistTable";
import type { EventRecord, PromptData, WaitlistSignup } from "../types";

type Tab = "events" | "prompts" | "waitlist" | "email";
type Store = "local" | "production";

function tabFromPath(): Tab {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/events") return "events";
  if (path === "/prompts") return "prompts";
  if (path === "/waitlist") return "waitlist";
  if (path === "/emails" || path === "/email") return "email";
  return "prompts";
}

export const Dashboard = () => {
  const [tab] = useState<Tab>(tabFromPath);
  const [store, setStoreValue] = useState<Store>(() =>
    window.localStorage.getItem("pasture-admin-store") === "production"
      ? "production"
      : "local",
  );
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [prompts, setPrompts] = useState<PromptData[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [signups, setSignups] = useState<WaitlistSignup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [deletingPromptId, setDeletingPromptId] = useState<string | null>(null);
  const [endingPromptId, setEndingPromptId] = useState<string | null>(null);
  const [cloneSourceId, setCloneSourceId] = useState<string | null>(null);

  const setStore = (value: Store) => {
    window.localStorage.setItem("pasture-admin-store", value);
    setSelectedPromptId(null);
    setStoreValue(value);
  };

  const deletePrompt = async (
    promptId: string,
    promptName: string,
    submissionCount: number,
  ) => {
    const confirmed = window.confirm(
      `Delete "${promptName}" and its ${submissionCount} submissions? The prompt and its submissions cannot be restored.`,
    );
    if (!confirmed) return;

    setDeletingPromptId(promptId);
    try {
      const response = await fetch(
        `/admin/api/prompts/${encodeURIComponent(promptId)}?store=${store}`,
        {
          method: "DELETE",
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error ?? "Could not delete prompt.");
      setPrompts((current) => current.filter((prompt) => prompt.id !== promptId));
      setSelectedPromptId((current) => (current === promptId ? null : current));
      setError("");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete prompt.",
      );
    } finally {
      setDeletingPromptId(null);
    }
  };

  const endPrompt = async (promptId: string) => {
    setEndingPromptId(promptId);
    try {
      const response = await fetch(
        `/admin/api/prompts/${encodeURIComponent(promptId)}?store=${store}`,
        { method: "PATCH" },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not end prompt.");
      setPrompts((current) =>
        current.map((prompt) =>
          prompt.id === promptId ? { ...prompt, config: body.config } : prompt,
        ),
      );
      setError("");
    } catch (endError) {
      setError(
        endError instanceof Error ? endError.message : "Could not end prompt.",
      );
    } finally {
      setEndingPromptId(null);
    }
  };

  const setPollResultsRevealed = async (promptId: string, reveal: boolean) => {
    setEndingPromptId(promptId);
    try {
      const response = await fetch(
        `/admin/api/prompts/${encodeURIComponent(promptId)}?store=${store}`,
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
      setPrompts((current) =>
        current.map((prompt) =>
          prompt.id === promptId ? { ...prompt, config: body.config } : prompt,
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
      setEndingPromptId(null);
    }
  };

  const clonePrompt = (promptId: string) => setCloneSourceId(promptId);

  useEffect(() => {
    setLoading(true);
    const request =
      tab === "events"
        ? fetch("/admin/api/events").then(async (response) => {
            const body = await response.json();
            if (!response.ok) throw new Error(body.error ?? "Could not load events.");
            setEvents(Array.isArray(body.events) ? body.events : []);
          })
        : tab === "prompts"
          ? fetch(`/admin/api/prompts?store=${store}`).then(async (response) => {
            const body = await response.json();
            if (!response.ok)
              throw new Error(body.error ?? "Could not load prompts.");
            setPrompts(Array.isArray(body.prompts) ? body.prompts : []);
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
              fetch(`/admin/api/prompts?store=${store}`).then(
                async (response) => {
                  const body = await response.json();
                  if (!response.ok)
                    throw new Error(body.error ?? "Could not load prompts.");
                  setPrompts(Array.isArray(body.prompts) ? body.prompts : []);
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

  const selectedPrompt = prompts.find((prompt) => prompt.id === selectedPromptId);
  const pageTitle =
    tab === "events"
      ? "Events"
      : tab === "prompts"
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
            Events
          </a>
          <a
            href="/prompts"
            className={tab === "prompts" ? "side-link active" : "side-link"}
            aria-current={tab === "prompts" ? "page" : undefined}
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
{tab !== "events" && (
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
          )}
        </header>

        <div className="main-content">
          {tab === "events" && (
            <section className="admin-section">
              <div className="content-actions">
                <CreateEventForm onSaved={() => setReload((value) => value + 1)} />
              </div>
              {loading ? (
                <p className="empty">Loading events…</p>
              ) : (
                <EventsTable events={events} />
              )}
            </section>
          )}

          {tab === "prompts" && (
            <section className="admin-section">
              <div className="content-actions">
                <PromptForm
                  store={store}
                  onSaved={() => setReload((value) => value + 1)}
                  cloneSource={prompts.find((prompt) => prompt.id === cloneSourceId) ?? null}
                  onCloneHandled={() => setCloneSourceId(null)}
                />
              </div>
              {loading ? (
                <p className="empty">Loading prompts…</p>
              ) : prompts.length === 0 ? (
                <p className="empty">No prompts yet.</p>
              ) : (
                <>
                  <PromptTable
                    prompts={prompts}
                    selectedId={selectedPromptId}
                    store={store}
                    deletingId={deletingPromptId}
                    onSelect={setSelectedPromptId}
                    onDelete={deletePrompt}
                  />
                  {selectedPrompt && (
                    <PromptCard
                      prompt={selectedPrompt}
                      onEnd={endPrompt}
                      onSetResultsRevealed={setPollResultsRevealed}
                      onClone={clonePrompt}
                      ending={endingPromptId === selectedPrompt.id}
                    />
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
