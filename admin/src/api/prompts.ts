import {
  getEvents,
  jsonHeaders,
  listKeys,
  selectStore,
  type Env,
  type EventConfig,
} from "./shared";

export async function handlePromptsApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (url.pathname === "/api/prompts") {
    if (request.method === "GET") {
      const store = url.searchParams.get("store");
      return Response.json(
        { prompts: await getEvents(selectStore(env, store, "challenge")) },
        { headers: jsonHeaders },
      );
    }
    if (request.method === "POST") {
      const body = (await request.json().catch(() => null)) as {
        id?: string;
        config?: EventConfig;
        store?: string;
      } | null;
      if (!body?.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.id)) {
        return Response.json(
          {
            error:
              "Use a lowercase event ID with letters, numbers, and hyphens.",
          },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (!body.config?.name?.trim()) {
        return Response.json(
          { error: "Event name is required." },
          { status: 400, headers: jsonHeaders },
        );
      }
      const format = body.config.format ?? "challenge";
      if (!["challenge", "question", "poll"].includes(format)) {
        return Response.json(
          { error: "Choose a valid event format." },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (format === "challenge" && !body.config.prompts?.length) {
        return Response.json(
          { error: "Add at least one challenge prompt." },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (format === "question" && !body.config.question?.trim()) {
        return Response.json(
          { error: "Enter the question participants will answer." },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (
        format === "poll" &&
        (!body.config.question?.trim() ||
          (body.config.options ?? []).filter((option) => option.trim()).length <
            2)
      ) {
        return Response.json(
          { error: "Enter a poll question and at least two answer options." },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (
        format === "poll" &&
        body.config.correctOption &&
        !(body.config.options ?? []).includes(body.config.correctOption)
      ) {
        return Response.json(
          { error: "Choose a correct answer from the poll options." },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (
        format === "poll" &&
        (!Number.isInteger(body.config.maxGuesses ?? 1) ||
          (body.config.maxGuesses ?? 1) < 1)
      ) {
        return Response.json(
          { error: "Maximum guesses must be a whole number of at least one." },
          { status: 400, headers: jsonHeaders },
        );
      }
      if (
        body.config.startTime &&
        body.config.endTime &&
        Date.parse(body.config.endTime) <= Date.parse(body.config.startTime)
      ) {
        return Response.json(
          { error: "End time must be later than start time." },
          { status: 400, headers: jsonHeaders },
        );
      }
      const namespace = selectStore(env, body.store ?? "local", "challenge");
      const key = `event:${body.id}`;
      if ((await namespace.get(key)) !== null) {
        return Response.json(
          { error: "That event ID already exists in this store." },
          { status: 409, headers: jsonHeaders },
        );
      }
      await namespace.put(key, JSON.stringify(body.config));
      return Response.json(
        { ok: true, id: body.id },
        { status: 201, headers: jsonHeaders },
      );
    }
    return new Response("Method not allowed", { status: 405 });
  }

  const match = url.pathname.match(/^\/api\/prompts\/([^/]+)$/);
  if (!match) return null;
  if (
    request.method !== "DELETE" &&
    request.method !== "PATCH" &&
    request.method !== "POST"
  )
    return new Response("Method not allowed", { status: 405 });
  if (request.method === "POST") {
    let sourceId: string;
    try {
      sourceId = decodeURIComponent(match[1]);
    } catch {
      return Response.json(
        { error: "Invalid event ID." },
        { status: 400, headers: jsonHeaders },
      );
    }
    const namespace = selectStore(
      env,
      url.searchParams.get("store"),
      "challenge",
    );
    const source = await namespace.get<EventConfig>(
      `event:${sourceId}`,
      "json",
    );
    if (!source)
      return Response.json(
        { error: "Event not found." },
        { status: 404, headers: jsonHeaders },
      );
    const baseId = `${sourceId}-copy`;
    let newId = baseId;
    let suffix = 2;
    while ((await namespace.get(`event:${newId}`)) !== null)
      newId = `${baseId}-${suffix++}`;
    const config: EventConfig = {
      ...source,
      active: null,
      startTime: null,
      endTime: null,
      revealResults: false,
    };
    await namespace.put(`event:${newId}`, JSON.stringify(config));
    return Response.json(
      { ok: true, id: newId, config },
      { status: 201, headers: jsonHeaders },
    );
  }
  if (request.method !== "DELETE" && request.method !== "PATCH")
    return new Response("Method not allowed", { status: 405 });
  let eventId: string;
  try {
    eventId = decodeURIComponent(match[1]);
  } catch {
    return Response.json(
      { error: "Invalid event ID." },
      { status: 400, headers: jsonHeaders },
    );
  }
  if (
    !eventId ||
    eventId.includes(":") ||
    eventId.includes("/") ||
    eventId.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(eventId)
  ) {
    return Response.json(
      { error: "Invalid event ID." },
      { status: 400, headers: jsonHeaders },
    );
  }
  const namespace = selectStore(
    env,
    url.searchParams.get("store"),
    "challenge",
  );
  const eventKey = `event:${eventId}`;
  const config = await namespace.get<EventConfig>(eventKey, "json");
  if (!config) {
    return Response.json(
      { error: "Event not found." },
      { status: 404, headers: jsonHeaders },
    );
  }
  if (request.method === "PATCH") {
    const body = (await request.json().catch(() => null)) as {
      action?: string;
    } | null;
    if (body?.action === "reveal" || body?.action === "hide") {
      if (config.format !== "poll") {
        return Response.json(
          { error: "Only poll results can be revealed." },
          { status: 409, headers: jsonHeaders },
        );
      }
      if (
        body.action === "reveal" &&
        (!config.endTime || Date.parse(config.endTime) > Date.now())
      ) {
        return Response.json(
          { error: "End the poll before revealing its results." },
          { status: 409, headers: jsonHeaders },
        );
      }
      const updated = { ...config, revealResults: body.action === "reveal" };
      await namespace.put(eventKey, JSON.stringify(updated));
      return Response.json(
        { ok: true, config: updated },
        { headers: jsonHeaders },
      );
    }
    if (config.endTime && Date.parse(config.endTime) <= Date.now()) {
      return Response.json(
        { error: "This event has already ended." },
        { status: 409, headers: jsonHeaders },
      );
    }
    const updated = { ...config, endTime: new Date().toISOString() };
    await namespace.put(eventKey, JSON.stringify(updated));
    return Response.json(
      { ok: true, config: updated },
      { headers: jsonHeaders },
    );
  }
  if (request.method !== "DELETE")
    return new Response("Method not allowed", { status: 405 });
  const keys = await listKeys(namespace, `event:${eventId}:`);
  await Promise.all([...keys, eventKey].map((key) => namespace.delete(key)));
  return Response.json({ ok: true, id: eventId }, { headers: jsonHeaders });
}
