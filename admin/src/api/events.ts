import type { EventRecord } from "../types";
import { jsonHeaders, type Env } from "./shared";

type EventRow = Omit<EventRecord, "tags"> & { tags: string };

export async function handleEventsApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (url.pathname !== "/api/events") return null;
  if (request.method !== "GET" && request.method !== "POST")
    return new Response("Method not allowed", { status: 405 });

  if (request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Partial<EventRecord> | null;
    if (!body?.title?.trim() || !body.start_time || !body.location?.trim() || !body.region_code?.trim() || !body.url?.trim()) {
      return Response.json({ error: "Add a title, start time, location, region code, and RSVP URL." }, { status: 400, headers: jsonHeaders });
    }
    if (!["pending", "open", "closed"].includes(body.status ?? "")) {
      return Response.json({ error: "Choose a valid event status." }, { status: 400, headers: jsonHeaders });
    }
    try {
      const tags = Array.isArray(body.tags)
        ? [...new Set(body.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim().toLowerCase()).filter(Boolean))]
        : [];
      const result = await env.EVENTS_DB.prepare(
        `INSERT INTO events (title, start_time, location, region_code, status, tags, url, url_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id, created_time, updated_time, title, start_time, location, region_code, status, tags, url, url_label`,
      ).bind(
        body.title.trim(), body.start_time, body.location.trim(), body.region_code.trim().toLowerCase(),
        body.status, JSON.stringify(tags), body.url.trim(), body.url_label?.trim() || null,
      ).first<EventRow>();
      if (!result) throw new Error("Event was not returned after creation.");
      return Response.json({ event: { ...result, tags } }, { status: 201, headers: jsonHeaders });
    } catch {
      return Response.json({ error: "Could not create event." }, { status: 500, headers: jsonHeaders });
    }
  }

  try {
    const result = await env.EVENTS_DB.prepare(
      `SELECT id, created_time, updated_time, title, start_time, location,
        region_code, status, tags, url, url_label
       FROM events
       ORDER BY start_time ASC, id ASC`,
    ).all<EventRow>();
    const events = (result.results ?? []).map((event) => ({
      ...event,
      tags: parseTags(event.tags),
    }));
    return Response.json({ events }, { headers: jsonHeaders });
  } catch {
    return Response.json(
      { error: "Could not load events." },
      { status: 500, headers: jsonHeaders },
    );
  }
}

function parseTags(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((tag): tag is string => typeof tag === "string")
      : [];
  } catch {
    return [];
  }
}
