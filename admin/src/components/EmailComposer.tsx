import { useMemo, useState } from 'react'
import type { EventData, WaitlistSignup } from '../types'

type RecipientSource = 'waitlist' | `event:${string}`
type EmailFields = { subject: string; title: string; intro: string; eventDate: string; location: string; details: string; rsvpUrl: string }

const initialFields: EmailFields = {
  subject: '', title: '', intro: '', eventDate: '', location: '', details: '', rsvpUrl: '',
}

export const EmailComposer = ({ events, signups }: { events: EventData[]; signups: WaitlistSignup[] }) => {
  const [source, setSource] = useState<RecipientSource>('waitlist')
  const [fields, setFields] = useState(initialFields)
  const [selected, setSelected] = useState<string[]>([])
  const [preview, setPreview] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  const recipients = useMemo(() => {
    const sourceEmails = source === 'waitlist'
      ? signups.map((signup) => signup.email)
      : (events.find((event) => `event:${event.id}` === source)?.claims ?? []).map((claim) => claim.email)
    return [...new Set(sourceEmails.filter((email) => Boolean(email?.trim())).map((email) => email.trim().toLowerCase()))].sort()
  }, [events, signups, source])

  const update = (key: keyof EmailFields, value: string) => setFields((current) => ({ ...current, [key]: value }))
  const changeSource = (value: RecipientSource) => { setSource(value); setSelected([]); setMessage('') }
  const toggleAll = () => setSelected((current) => current.length === recipients.length ? [] : recipients)
  const toggleRecipient = (email: string) => setSelected((current) => current.includes(email) ? current.filter((item) => item !== email) : [...current, email])

  const requestPreview = async () => {
    setMessage('')
    const response = await fetch('/admin/api/email/preview', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields),
    })
    if (!response.ok) throw new Error('Could not render the email preview.')
    setPreview(await response.text())
  }

  const send = async () => {
    if (!selected.length) return
    if (!fields.subject.trim() || !fields.title.trim() || !fields.rsvpUrl.trim()) {
      setMessage('Add an email subject, event title, and RSVP link before sending.')
      return
    }
    if (!window.confirm(`Send “${fields.subject}” to ${selected.length} ${selected.length === 1 ? 'recipient' : 'recipients'}?`)) return
    setSending(true); setMessage('')
    try {
      const response = await fetch('/admin/api/email/send', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...fields, recipients: selected }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not send email.')
      setMessage(`Email sent to ${body.sent} ${body.sent === 1 ? 'recipient' : 'recipients'}.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not send email.')
    } finally { setSending(false) }
  }

  return (
    <section className="event-card email-composer">
      <header className="event-head"><div><p className="eyebrow">SendGrid / HTML invitation</p><h2>Compose event email</h2></div><div className="event-stats"><div><strong>{selected.length}</strong><span>selected</span></div></div></header>
      <p className="section-note">Choose a recipient list and fill in the invitation details. Review the preview before sending.</p>
      <div className="email-layout">
        <div className="email-controls">
          <div className="form-grid">
            <label>Recipient list<select value={source} onChange={(event) => changeSource(event.target.value as RecipientSource)}><option value="waitlist">Waitlist signups</option>{events.map((item) => <option key={item.id} value={`event:${item.id}`}>{item.config.name ?? item.id} participants</option>)}</select></label>
            <label>Email template<select value="event-invitation"><option value="event-invitation">Pasture event invitation</option></select><small>HTML file: templates/event-invitation.html</small></label>
            <label>Email subject<input value={fields.subject} onChange={(event) => update('subject', event.target.value)} placeholder="Join us this Sunday" required /></label>
            <label>Event title<input value={fields.title} onChange={(event) => update('title', event.target.value)} placeholder="Sunday Table" required /></label>
            <label>Event date and time<input value={fields.eventDate} onChange={(event) => update('eventDate', event.target.value)} placeholder="Sunday, June 14 at 11:00 AM" /></label>
            <label>Location<input value={fields.location} onChange={(event) => update('location', event.target.value)} placeholder="East Austin, exact address after RSVP" /></label>
            <label className="email-wide">Opening message<textarea value={fields.intro} onChange={(event) => update('intro', event.target.value)} placeholder="Come share a slow Sunday morning with us." /></label>
            <label className="email-wide">Event details<textarea value={fields.details} onChange={(event) => update('details', event.target.value)} placeholder="Coffee and brunch provided. Bring a friend if you like." /></label>
            <label className="email-wide">RSVP link<input type="url" value={fields.rsvpUrl} onChange={(event) => update('rsvpUrl', event.target.value)} placeholder="https://pasture.place/rsvp" required /></label>
          </div>
          <section className="recipient-picker">
            <div className="prompt-editor-heading"><h3>Recipients <span>{recipients.length}</span></h3><button type="button" className="text-button" onClick={toggleAll} disabled={!recipients.length}>{selected.length === recipients.length && recipients.length ? 'Clear all' : 'Select all'}</button></div>
            {!recipients.length ? <p className="empty">No email addresses in this list.</p> : <div className="recipient-list">{recipients.map((email) => <label key={email}><input type="checkbox" checked={selected.includes(email)} onChange={() => toggleRecipient(email)} />{email}</label>)}</div>}
          </section>
          <div className="email-actions"><button className="refresh-button" type="button" onClick={() => void requestPreview().catch((error) => setMessage(error.message))}>Preview email</button><button className="refresh-button" type="button" onClick={() => void send()} disabled={sending || !selected.length}>{sending ? 'Sending…' : `Send to ${selected.length}`}</button></div>
          {message && <p className="form-feedback" role="status">{message}</p>}
        </div>
        <div className="email-preview"><p className="eyebrow">Preview</p>{preview ? <iframe title="Event email preview" sandbox="" srcDoc={preview} /> : <p className="empty">Choose Preview email to see the HTML template.</p>}</div>
      </div>
    </section>
  )
}
