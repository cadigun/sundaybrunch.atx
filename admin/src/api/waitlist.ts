import { jsonHeaders, listKeys, selectStore, type Env } from "./shared";

export async function handleWaitlistApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (url.pathname !== "/api/waitlist") return null;
  if (request.method !== "GET" && request.method !== "DELETE")
    return new Response("Method not allowed", { status: 405 });
  const namespace = selectStore(
    env,
    url.searchParams.get("store"),
    "waitlist",
  );

  if (request.method === "DELETE") {
    const email = url.searchParams.get("email")?.trim().toLowerCase();
    const requestedKey = url.searchParams.get("key");
    if (!requestedKey && !email)
      return Response.json(
        { error: "A waitlist entry key or signup email is required." },
        { status: 400, headers: jsonHeaders },
      );
    try {
      const keys = await listKeys(namespace, "signup:");
      const key = requestedKey
        ? requestedKey.startsWith("signup:") && keys.includes(requestedKey)
          ? requestedKey
          : undefined
        : keys.find((candidate) => {
            try {
              return decodeURIComponent(candidate.slice("signup:".length))
                .trim()
                .toLowerCase() === email;
            } catch {
              return false;
            }
          });
      if (!key || !(await namespace.get(key)))
        return Response.json(
          { error: "Waitlist entry not found." },
          { status: 404, headers: jsonHeaders },
        );
      await namespace.delete(key);
      return Response.json({ ok: true }, { headers: jsonHeaders });
    } catch {
      return Response.json(
        { error: "Could not delete waitlist entry." },
        { status: 500, headers: jsonHeaders },
      );
    }
  }

  const keys = await listKeys(namespace, "signup:");
  const signups = (await Promise.all(
    keys.map(async (key) => {
      const signup = await namespace.get<Record<string, any>>(key, "json");
      return signup ? { ...signup, kv_key: key } : null;
    }),
  )).filter((signup): signup is NonNullable<typeof signup> => signup !== null);
  signups.sort((a, b) =>
    (b.submitted_at ?? "").localeCompare(a.submitted_at ?? ""),
  );
  return Response.json({ signups }, { headers: jsonHeaders });
}
