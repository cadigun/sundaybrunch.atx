import eventEmailTemplate from "../../templates/event-invitation.html";
import { jsonHeaders, listValues, selectStore, type Env } from "./shared";

const fromEmail = "notifications@pasture.place";

const emailTemplates = {
  "event-invitation": {
    id: "event-invitation",
    name: "Pasture event invitation",
    html: eventEmailTemplate,
  },
} as const;

type EmailRequest = {
  templateId?: string;
  fields?: Record<string, unknown>;
  recipients?: string[];
  store?: string;
};

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}

function renderTemplate(template: string, fields: Record<string, unknown>) {
  return template.replace(
    /\{\{?\s*([^{}]+?)\s*\}\}?/g,
    (_, rawName: string) => {
      const name = rawName.trim();
      const value = stringValue(fields[name]).trim();
      return escapeHtml(name === "RSVP link" && !value ? "#" : value);
    },
  );
}

function getTemplate(templateId: unknown) {
  return typeof templateId === "string" &&
    Object.prototype.hasOwnProperty.call(emailTemplates, templateId)
    ? emailTemplates[templateId as keyof typeof emailTemplates]
    : null;
}

export async function handleEmailApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (url.pathname === "/api/email/templates") {
    if (request.method !== "GET")
      return new Response("Method not allowed", { status: 405 });
    return Response.json(
      { templates: Object.values(emailTemplates) },
      { headers: jsonHeaders },
    );
  }

  if (url.pathname === "/api/email/preview") {
    if (request.method !== "POST")
      return new Response("Method not allowed", { status: 405 });
    const body = (await request
      .json()
      .catch(() => null)) as EmailRequest | null;
    const template = getTemplate(body?.templateId);
    if (!template)
      return Response.json(
        { error: "Choose an available email template." },
        { status: 400, headers: jsonHeaders },
      );
    return new Response(renderTemplate(template.html, body?.fields ?? {}), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (url.pathname !== "/api/email/send") return null;
  if (request.method !== "POST")
    return new Response("Method not allowed", { status: 405 });
  if (!env.BREVO_API_KEY) {
    return Response.json(
      {
        error:
          "Email delivery is not configured. Provide BREVO_API_KEY to the admin Worker at runtime.",
      },
      { status: 503, headers: jsonHeaders },
    );
  }

  const body = (await request.json().catch(() => null)) as EmailRequest | null;
  const template = getTemplate(body?.templateId);
  const fields = body?.fields ?? {};
  const subject = stringValue(fields["Email subject"]).trim();
  const recipients = [
    ...new Set(
      (Array.isArray(body?.recipients) ? body.recipients : [])
        .filter(
          (email): email is string =>
            typeof email === "string" &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
        )
        .map((email) => email.trim().toLowerCase()),
    ),
  ];
  if (!template || !subject || !recipients.length) {
    return Response.json(
      {
        error:
          "Choose a template, enter its email subject, and select at least one waitlist recipient.",
      },
      { status: 400, headers: jsonHeaders },
    );
  }
  if (body?.store !== "local" && body?.store !== "production") {
    return Response.json(
      { error: "Choose the waitlist environment before sending." },
      { status: 400, headers: jsonHeaders },
    );
  }
  const waitlist = await listValues<{ email?: string }>(
    selectStore(env, body.store, "waitlist"),
    "signup:",
  );
  const waitlistEmails = new Set(
    waitlist
      .map((signup) => signup.email?.trim().toLowerCase())
      .filter((email): email is string => Boolean(email)),
  );
  if (recipients.some((email) => !waitlistEmails.has(email))) {
    return Response.json(
      { error: "Recipients must be selected from the chosen waitlist." },
      { status: 400, headers: jsonHeaders },
    );
  }
  const rsvpLink = stringValue(fields["RSVP link"]).trim();
  if (rsvpLink) {
    try {
      const rsvpUrl = new URL(rsvpLink);
      if (!["http:", "https:"].includes(rsvpUrl.protocol))
        throw new Error("Invalid protocol");
    } catch {
      return Response.json(
        { error: "Enter a valid http or https RSVP link." },
        { status: 400, headers: jsonHeaders },
      );
    }
  }
  if (recipients.length > 1000) {
    return Response.json(
      { error: "You can send to up to 1,000 waitlist recipients at a time." },
      { status: 400, headers: jsonHeaders },
    );
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: fromEmail, name: "Christianah @ Pasture" },
      subject,
      htmlContent: renderTemplate(template.html, fields),
      messageVersions: recipients.map((email) => ({ to: [{ email }] })),
    }),
  });
  if (!response.ok) {
    const details = await response.text().catch(() => "");
    console.error(
      `Email provider rejected the send (${response.status}): ${details}`,
    );
    return Response.json(
      {
        error: `Email provider rejected the send (${response.status}). Check the sender address and API key.`,
      },
      { status: 502, headers: jsonHeaders },
    );
  }
  return Response.json(
    { ok: true, sent: recipients.length },
    { headers: jsonHeaders },
  );
}
