import { jsonHeaders, listValues, selectStore, type Env } from "./shared";

export async function handleWaitlistApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (url.pathname !== "/api/waitlist") return null;
  if (request.method !== "GET")
    return new Response("Method not allowed", { status: 405 });
  const signups = await listValues<Record<string, any>>(
    selectStore(env, url.searchParams.get("store"), "waitlist"),
    "signup:",
  );
  signups.sort((a, b) =>
    (b.submitted_at ?? "").localeCompare(a.submitted_at ?? ""),
  );
  return Response.json({ signups }, { headers: jsonHeaders });
}
