import eventEmailTemplate from '../../templates/event-invitation.html'
import { jsonHeaders, type Env } from './shared'

type EventEmail = {
  subject?: string
  title?: string
  intro?: string
  eventDate?: string
  location?: string
  details?: string
  rsvpUrl?: string
  recipients?: string[]
}

function stringValue(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

function renderEventEmail(input: EventEmail) {
  const values: Record<string, string> = {
    title: stringValue(input.title), intro: stringValue(input.intro), event_date: stringValue(input.eventDate),
    location: stringValue(input.location), details: stringValue(input.details), rsvp_url: stringValue(input.rsvpUrl),
  }
  return eventEmailTemplate.replace(/{{\s*([a-z_]+)\s*}}/g, (_, key: string) => escapeHtml(values[key] ?? ''))
}

function validRsvpUrl(raw: string) {
  try {
    const url = new URL(raw)
    return ['http:', 'https:'].includes(url.protocol)
  } catch { return false }
}

export async function handleEmailApi(request: Request, env: Env, url: URL): Promise<Response | null> {
  if (url.pathname === '/api/email/preview') {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })
    const body = await request.json().catch(() => null) as EventEmail | null
    return new Response(renderEventEmail(body ?? {}), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }

  if (url.pathname !== '/api/email/send') return null
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!env.SENDGRID_API_KEY || !env.SENDGRID_FROM_EMAIL) {
    return Response.json({ error: 'SendGrid is not configured. Add SENDGRID_API_KEY and SENDGRID_FROM_EMAIL to the admin Worker environment.' }, { status: 503, headers: jsonHeaders })
  }
  const body = await request.json().catch(() => null) as EventEmail | null
  const recipients = [...new Set((Array.isArray(body?.recipients) ? body.recipients : [])
    .filter((email): email is string => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    .map((email) => email.trim().toLowerCase()))]
  const subject = stringValue(body?.subject).trim()
  const title = stringValue(body?.title).trim()
  const rsvpUrl = stringValue(body?.rsvpUrl).trim()
  if (!subject || !title || !rsvpUrl || !recipients.length) {
    return Response.json({ error: 'Subject, event title, RSVP link, and at least one valid recipient are required.' }, { status: 400, headers: jsonHeaders })
  }
  if (!validRsvpUrl(rsvpUrl)) {
    return Response.json({ error: 'Enter a valid http or https RSVP URL.' }, { status: 400, headers: jsonHeaders })
  }
  if (recipients.length > 1000) {
    return Response.json({ error: 'SendGrid allows up to 1,000 recipients per email. Select a smaller group.' }, { status: 400, headers: jsonHeaders })
  }

  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.SENDGRID_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: recipients.map((email) => ({ to: [{ email }], subject })),
      from: { email: env.SENDGRID_FROM_EMAIL, name: 'Pasture' },
      content: [{ type: 'text/html', value: renderEventEmail(body) }],
    }),
  })
  if (!response.ok) {
    const details = await response.text().catch(() => '')
    console.error(`SendGrid send failed (${response.status}): ${details}`)
    return Response.json({ error: `SendGrid rejected the email (${response.status}). Check the sender address and API key.` }, { status: 502, headers: jsonHeaders })
  }
  return Response.json({ ok: true, sent: recipients.length }, { headers: jsonHeaders })
}
