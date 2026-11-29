import { useEffect, useMemo, useRef, useState } from 'react'
import type { WaitlistSignup } from '../types'

type EmailTemplate = { id: string; name: string; html: string }

function templateFields(template: EmailTemplate | undefined) {
  if (!template) return []
  return [...new Set([...template.html.matchAll(/\{\{?\s*([^{}]+?)\s*\}\}?/g)].map((match) => match[1].trim()))]
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

const exampleFields: Record<string, string> = {
  'Event title': 'Coffee & Community',
  'Event description': 'Join me for a slow morning of coffee, faith & good company. A little space to slow down, meet new Christian friends and enjoy meaningful conversations.',
  'Event date': 'Saturday, January 9',
  'Event time': '10 AM – 11:30 AM',
  Venue: 'Medici Roasting',
  Location: '1023 Springdale Rd, Austin, TX',
  'Additional details': 'Come solo or bring a friend. There’s room for you at the table. 🤎',
  'Host name': 'Christianah',
}

function editablePreview(template: EmailTemplate | undefined, subjectField: string) {
  if (!template) return ''
  let html = template.html.replace(/([\w:-]+)\s*=\s*(["'])\{\{?\s*([^{}]+?)\s*\}\}?\2/g, (_, attribute: string, _quote: string, rawName: string) => {
    const name = rawName.trim()
    const external = name === 'RSVP link'
    return `${attribute}="${attribute.toLowerCase() === 'href' ? '#' : ''}" data-template-attribute="${escapeHtml(name)}" data-template-attribute-name="${attribute}"${external ? ' data-template-link-external="true"' : ''}`
  })

  html = html.replace(/\{\{?\s*([^{}]+?)\s*\}\}?/g, (_, rawName: string) => {
    const name = rawName.trim()
    if (name === subjectField) return ''
    const safeName = escapeHtml(name)
    const example = escapeHtml(exampleFields[name] ?? name)
    return `<span class="template-editable" contenteditable="true" role="textbox" aria-label="${safeName}" data-template-field="${safeName}" data-template-placeholder="${example}">${example}</span>`
  })

  const editorStyles = `<style>
    .template-editable { display:inline-block; min-width:3ch; outline:none; border-bottom:1px dashed #999; cursor:text; }
    .template-editable[data-placeholder-active="true"] { color:#777 !important; }
    .template-editable:focus { border-bottom:1px solid #111; }
    .template-link-editor { display:block; margin:8px 0 16px; color:#666; font:11px Arial,sans-serif; }
    .template-link-editor input { display:block; width:min(100%,360px); margin-top:4px; padding:7px 9px; border:1px solid #ccc; border-radius:3px; color:#111; background:#fff; font:12px Arial,sans-serif; }
  </style>`
  const editorScript = `<script>
    (function () {
      function markPlaceholder(element) {
        if (!element.textContent.trim()) {
          element.textContent = element.dataset.templatePlaceholder;
          element.dataset.placeholderActive = 'true';
        }
      }
      document.querySelectorAll('[data-template-field]').forEach(function (element) {
        element.dataset.placeholderActive = 'true';
        element.addEventListener('focus', function () {
          if (element.dataset.placeholderActive === 'true') {
            element.textContent = '';
            element.dataset.placeholderActive = 'false';
          }
        });
        element.addEventListener('blur', function () { markPlaceholder(element); });
      });
      document.addEventListener('input', function (event) {
        var element = event.target.closest('[data-template-field]');
        if (!element) return;
        document.querySelectorAll('[data-template-field]').forEach(function (other) {
          if (other !== element && other.dataset.templateField === element.dataset.templateField) {
            other.textContent = element.textContent;
            other.dataset.placeholderActive = element.dataset.placeholderActive;
          }
        });
      });
      document.querySelectorAll('[data-template-attribute]').forEach(function (element) {
        var name = element.dataset.templateAttribute;
        var attribute = element.dataset.templateAttributeName;
        if (element.dataset.templateLinkExternal === 'true') {
          var buttonTable = element.closest('table');
          if (buttonTable) buttonTable.style.display = 'none';
          return;
        }
        var editor = document.createElement('label');
        editor.className = 'template-link-editor';
        editor.textContent = name;
        var input = document.createElement('input');
        input.type = /link|url/i.test(name) ? 'url' : 'text';
        input.value = element.getAttribute(attribute) === '#' ? '' : element.getAttribute(attribute);
        input.placeholder = 'https://pasture.place/rsvp';
        input.setAttribute('aria-label', name);
        input.addEventListener('input', function () {
          var value = input.value.trim();
          if (attribute.toLowerCase() === 'href') {
            try {
              var url = new URL(value);
              element.setAttribute(attribute, ['http:', 'https:'].indexOf(url.protocol) >= 0 ? value : '#');
            } catch (_) { element.setAttribute(attribute, '#'); }
          } else {
            element.setAttribute(attribute, value);
          }
        });
        element.insertAdjacentElement('afterend', editor);
        editor.appendChild(input);
      });
      document.addEventListener('click', function (event) {
        if (event.target.closest('a[data-template-attribute]')) event.preventDefault();
      });
      window.addEventListener('message', function (event) {
        if (!event.data || event.data.type !== 'set-rsvp-link') return;
        var value = typeof event.data.value === 'string' ? event.data.value.trim() : '';
        var valid = false;
        try {
          var url = new URL(value);
          valid = ['http:', 'https:'].indexOf(url.protocol) >= 0;
        } catch (_) {}
        document.querySelectorAll('[data-template-link-external="true"]').forEach(function (element) {
          element.setAttribute('href', valid ? value : '#');
          var buttonTable = element.closest('table');
          if (buttonTable) buttonTable.style.display = valid ? '' : 'none';
        });
      });
      window.addEventListener('message', function (event) {
        if (!event.data || event.data.type !== 'collect-template-fields') return;
        var fields = {};
        document.querySelectorAll('[data-template-field]').forEach(function (element) {
          fields[element.dataset.templateField] = element.dataset.placeholderActive === 'true' ? '' : element.innerText.trim();
        });
        document.querySelectorAll('[data-template-attribute]').forEach(function (element) {
          fields[element.dataset.templateAttribute] = element.getAttribute(element.dataset.templateAttributeName) === '#' ? '' : element.getAttribute(element.dataset.templateAttributeName);
        });
        window.parent.postMessage({ type: 'template-fields-collected', fields: fields }, '*');
      });
    })();
  </script>`
  html = html.includes('</head>') ? html.replace('</head>', `${editorStyles}</head>`) : `${editorStyles}${html}`
  return html.includes('</body>') ? html.replace('</body>', `${editorScript}</body>`) : `${html}${editorScript}`
}

export const EmailComposer = ({ signups, store }: { signups: WaitlistSignup[]; store: 'local' | 'production' }) => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [templateId, setTemplateId] = useState('')
  const [subject, setSubject] = useState('')
  const [rsvpLink, setRsvpLink] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [recipientModal, setRecipientModal] = useState(false)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [previewReady, setPreviewReady] = useState(false)
  const previewFrame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    fetch('/admin/api/email/templates')
      .then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.error ?? 'Could not load email templates.')
        const available = Array.isArray(body.templates) ? body.templates as EmailTemplate[] : []
        setTemplates(available)
        if (available[0]) setTemplateId(available[0].id)
      })
      .catch((error: Error) => setMessage(error.message))
  }, [])

  const template = templates.find((item) => item.id === templateId)
  const fields = templateFields(template)
  const subjectField = fields.find((field) => /subject/i.test(field)) ?? ''
  const preview = useMemo(() => editablePreview(template, subjectField), [template, subjectField])
  const recipients = useMemo(() => [...new Set(signups.map((signup) => signup.email.trim().toLowerCase()).filter(Boolean))].sort(), [signups])
  const filteredRecipients = recipients.filter((email) => email.includes(search.trim().toLowerCase()))

  useEffect(() => {
    if (!previewReady) return
    previewFrame.current?.contentWindow?.postMessage({ type: 'set-rsvp-link', value: rsvpLink }, '*')
  }, [rsvpLink, previewReady])

  const selectTemplate = (id: string) => {
    setTemplateId(id)
    setSubject('')
    setRsvpLink('')
    setPreviewReady(false)
  }

  const toggleRecipient = (email: string) => {
    setSelected((current) => current.includes(email) ? current.filter((item) => item !== email) : [...current, email])
  }

  const collectFields = () => new Promise<Record<string, string>>((resolve) => {
    const frameWindow = previewFrame.current?.contentWindow
    if (!frameWindow) return resolve({})
    let timeout: number | undefined
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameWindow || event.data?.type !== 'template-fields-collected') return
      if (timeout !== undefined) window.clearTimeout(timeout)
      window.removeEventListener('message', onMessage)
      resolve(event.data.fields as Record<string, string>)
    }
    window.addEventListener('message', onMessage)
    frameWindow.postMessage({ type: 'collect-template-fields' }, '*')
    timeout = window.setTimeout(() => {
      window.removeEventListener('message', onMessage)
      resolve({})
    }, 1500)
  })

  const send = async () => {
    if (!template || !selected.length || !subject.trim()) return
    const previewFields = await collectFields()
    if (rsvpLink.trim()) {
      try {
        const url = new URL(rsvpLink.trim())
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
      } catch {
        setMessage('Enter a valid http or https RSVP link.')
        return
      }
    }
    if (!window.confirm(`Send “${subject}” to ${selected.length} waitlist ${selected.length === 1 ? 'recipient' : 'recipients'}?`)) return

    setSending(true)
    setMessage('')
    try {
      const response = await fetch('/admin/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId, fields: { ...previewFields, 'RSVP link': rsvpLink.trim(), [subjectField]: subject }, recipients: selected, store }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not send email.')
      setMessage(`Email sent to ${body.sent} ${body.sent === 1 ? 'recipient' : 'recipients'}.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not send email.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="email-composer">
      <div className="email-template-toolbar">
        <label>Email template<select value={templateId} onChange={(event) => selectTemplate(event.target.value)} disabled={!templates.length}>
          {!templates.length && <option value="">Loading templates…</option>}
          {templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        {subjectField && <label className="email-subject-field">Email subject<input value={subject} placeholder="Coffee & Community — You’re invited" onChange={(event) => setSubject(event.target.value)} required /></label>}
        {fields.includes('RSVP link') && <label>RSVP link (optional)<input type="url" value={rsvpLink} placeholder="https://pasture.place/rsvp" onChange={(event) => setRsvpLink(event.target.value)} /></label>}
      </div>

      <div className="email-live-preview">
        <p className="eyebrow">Live preview</p>
        {template ? <iframe ref={previewFrame} title="Editable event email preview" sandbox="allow-scripts" srcDoc={preview} onLoad={() => setPreviewReady(true)} /> : <p className="empty">Select an email template to preview it.</p>}
      </div>

      <div className="recipient-picker">
        <div className="prompt-editor-heading"><h3>Recipients <span>{selected.length}</span></h3><button className="text-button" type="button" onClick={() => { setSearch(''); setRecipientModal(true) }}>Add recipients</button></div>
        {!selected.length ? <p className="recipient-empty">No recipients selected.</p> : <div className="recipient-badges">{selected.map((email) => <span className="recipient-badge" key={email}>{email}<button type="button" aria-label={`Remove ${email}`} onClick={() => toggleRecipient(email)}>×</button></span>)}</div>}
      </div>

      <div className="email-actions"><button className="refresh-button" type="button" onClick={() => void send()} disabled={sending || !selected.length || !subject.trim() || !template || !previewReady}>{sending ? 'Sending…' : `Send to ${selected.length}`}</button></div>
      {message && <p className="form-feedback" role="status">{message}</p>}

      {recipientModal && <div className="modal-backdrop recipient-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setRecipientModal(false) }}>
        <section className="recipient-modal" role="dialog" aria-modal="true" aria-labelledby="recipient-modal-title" onKeyDown={(event) => { if (event.key === 'Escape') setRecipientModal(false) }}>
          <header className="modal-header"><div><p className="eyebrow">Waitlist</p><h2 id="recipient-modal-title">Add recipients</h2></div><button className="modal-close" type="button" aria-label="Close dialog" onClick={() => setRecipientModal(false)}>×</button></header>
          <div className="recipient-modal-content">
            <input className="recipient-search" type="search" placeholder="Search waitlist emails" value={search} onChange={(event) => setSearch(event.target.value)} />
            <div className="recipient-modal-actions"><span>{selected.length} selected</span><button className="text-button" type="button" onClick={() => setSelected((current) => current.length === recipients.length ? [] : recipients)}>{selected.length === recipients.length && recipients.length ? 'Clear all' : 'Select all'}</button></div>
            <div className="recipient-modal-list">{filteredRecipients.map((email) => <label key={email}><input type="checkbox" checked={selected.includes(email)} onChange={() => toggleRecipient(email)} />{email}</label>)}{!filteredRecipients.length && <p className="recipient-empty">No matching waitlist recipients.</p>}</div>
          </div>
          <footer className="modal-actions"><button className="secondary-button" type="button" onClick={() => setRecipientModal(false)}>Done</button></footer>
        </section>
      </div>}
    </section>
  )
}
