export interface Env {
  EVENTS_DB_LOCAL: D1Database;
  EVENTS_DB_PRODUCTION: D1Database;
  CHALLENGES_LOCAL: KVNamespace;
  CHALLENGES_PRODUCTION: KVNamespace;
  WAITLIST_LOCAL: KVNamespace;
  WAITLIST_PRODUCTION: KVNamespace;
  BREVO_API_KEY?: string;
}

export function selectEventsDatabase(env: Env, store: string | null) {
  return store === "local" ? env.EVENTS_DB_LOCAL : env.EVENTS_DB_PRODUCTION;
}

export type EventConfig = {
  name: string;
  format?: "challenge" | "question" | "poll";
  participantFields?: ("email" | "instagram" | "first_name")[];
  active: boolean | null;
  startTime: string | null;
  endTime: string | null;
  revealResults?: boolean;
  prompts?: (
    | string
    | { template: string; options: Record<string, string[]> }
  )[];
  question?: string;
  options?: string[];
  correctOption?: string;
  maxGuesses?: number;
};

export const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

export function selectStore(
  env: Env,
  store: string | null,
  kind: "challenge" | "waitlist",
) {
  if (store === "local")
    return kind === "challenge" ? env.CHALLENGES_LOCAL : env.WAITLIST_LOCAL;
  return kind === "challenge"
    ? env.CHALLENGES_PRODUCTION
    : env.WAITLIST_PRODUCTION;
}

export async function listValues<T>(
  namespace: KVNamespace,
  prefix: string,
): Promise<T[]> {
  const values: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await namespace.list({ prefix, cursor });
    const pageValues = await Promise.all(
      page.keys.map(async ({ name }) => {
        const value = await namespace.get<T>(name, "json");
        return value ?? null;
      }),
    );
    values.push(...pageValues.filter((value): value is T => value !== null));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return values;
}

export async function listKeys(namespace: KVNamespace, prefix: string) {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await namespace.list({ prefix, cursor });
    keys.push(...page.keys.map(({ name }) => name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return keys;
}

export async function getEvents(namespace: KVNamespace) {
  const eventKeys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await namespace.list({ prefix: "event:", cursor });
    eventKeys.push(
      ...page.keys
        .map(({ name }) => name)
        .filter((name) => /^event:[^:]+$/.test(name)),
    );
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  const events = await Promise.all(
    eventKeys.map(async (key) => {
      const id = key.slice("event:".length);
      const config = await namespace.get<EventConfig>(key, "json");
      if (!config || typeof config !== "object" || Array.isArray(config))
        return null;
      const claims = await listValues<Record<string, any>>(
        namespace,
        `event:${id}:claim:`,
      );
      claims.sort((a, b) =>
        (b.claimed_at ?? "").localeCompare(a.claimed_at ?? ""),
      );
      return { id, config, claims };
    }),
  );
  return events.filter(
    (event): event is NonNullable<typeof event> => event !== null,
  );
}
