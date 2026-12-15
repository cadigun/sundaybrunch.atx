import { useEffect, useMemo, useRef, useState } from 'react'
import type { WaitlistSignup } from '../types'
import { recurringEmails } from './recurringEmails'

type EmailTemplate = { id: string; name: string; html: string }

function templateFields(template: EmailTemplate | undefined) {
  if (!template) return []
  return [...new Set([...template.html.matchAll(/\{\{?\s*([^{}]+?)\s*\}\}?/g)].map((match) => match[1].trim()))]
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )
}

function editablePreview(template: EmailTemplate | undefined, subjectField: string) {
  if (!template) return ''
  let html = template.html.replace(
    /([\w:-]+)\s*=\s*(["'])\{\{?\s*([^{}]+?)\s*\}\}?\2/g,
    (_, attribute: string, _quote: string, rawName: string) => {
      const name = rawName.trim()
      const external = name === 'RSVP link'
      return `${attribute}="${attribute.toLowerCase() === 'href' ? '#' : ''}" data-template-attribute="${escapeHtml(name)}" data-template-attribute-name="${attribute}"${external ? ' data-template-link-external="true"' : ''}`
    },
  )

  html = html.replace(/\{\{?\s*([^{}]+?)\s*\}\}?/g, (_, rawName: string) => {
    const name = rawName.trim()
    if (name === subjectField) return ''
    const safeName = escapeHtml(name)
    const example = escapeHtml(recurringEmails[0]?.fields[name] ?? name)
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
        });
      });
      window.addEventListener('message', function (event) {
        if (!event.data || event.data.type !== 'fill-template-fields') return;
        document.querySelectorAll('[data-template-field]').forEach(function (element) {
          var value = event.data.fields[element.dataset.templateField];
          if (typeof value !== 'string') return;
          element.textContent = value;
          element.dataset.placeholderActive = 'false';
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
  const [recurringEmailId, setRecurringEmailId] = useState('')
  const [prefillFields, setPrefillFields] = useState<Record<string, string>>({})
  const [subject, setSubject] = useState('')
  const [rsvpLink, setRsvpLink] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [recipientModal, setRecipientModal] = useState(false)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [pendingSend, setPendingSend] = useState<{
    templateId: string
    subject: string
    fields: Record<string, string>
    recipients: string[]
    store: 'local' | 'production'
  } | null>(null)
  const [previewReady, setPreviewReady] = useState(false)
  const previewFrame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    fetch('/admin/api/email/templates')
      .then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.error ?? 'Could not load email templates.')
        const available = Array.isArray(body.templates) ? (body.templates as EmailTemplate[]) : []
        setTemplates(available)
        if (available[0]) setTemplateId(available[0].id)
      })
      .catch((error: Error) => setMessage(error.message))
  }, [])

  const template = templates.find((item) => item.id === templateId)
  const fields = templateFields(template)
  const subjectField = fields.find((field) => /subject/i.test(field)) ?? ''
  const preview = useMemo(() => editablePreview(template, subjectField), [template, subjectField])
  const recipients = useMemo(
    () => [...new Set(signups.map((signup) => signup.email.trim().toLowerCase()).filter(Boolean))].sort(),
    [signups],
  )
  const filteredRecipients = recipients.filter((email) => email.includes(search.trim().toLowerCase()))

  useEffect(() => {
    if (!previewReady) return
    const frameWindow = previewFrame.current?.contentWindow
    frameWindow?.postMessage({ type: 'set-rsvp-link', value: rsvpLink }, '*')
    frameWindow?.postMessage({ type: 'fill-template-fields', fields: prefillFields }, '*')
  }, [rsvpLink, previewReady, prefillFields])

  const selectTemplate = (id: string) => {
    setTemplateId(id)
    setRecurringEmailId('')
    setPrefillFields({})
    setSubject('')
    setRsvpLink('')
    setPreviewReady(false)
  }

  const selectRecurringEmail = (id: string) => {
    setRecurringEmailId(id)
    const recurringEmail = recurringEmails.find((item) => item.id === id)
    if (!recurringEmail) return
    setSubject(recurringEmail.subject)
    setRsvpLink(recurringEmail.fields['RSVP link'] ?? '')
    setPrefillFields({ ...recurringEmail.fields })
  }

  const toggleRecipient = (email: string) => {
    setSelected((current) => (current.includes(email) ? current.filter((item) => item !== email) : [...current, email]))
  }

  const collectFields = () =>
    new Promise<Record<string, string>>((resolve) => {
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

  const requestSend = async () => {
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
    setPendingSend({
      templateId,
      subject,
      fields: {
        ...previewFields,
        'RSVP link': rsvpLink.trim(),
        [subjectField]: subject,
      },
      recipients: [...selected],
      store,
    })
  }

  const confirmSend = async () => {
    if (!pendingSend) return
    const outgoing = pendingSend
    setPendingSend(null)
    setSending(true)
    setMessage('')
    try {
      const response = await fetch('/admin/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outgoing),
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
    <section className="grid gap-[20px]">
      <div
        className={`grid grid-cols-[repeat(3,_minmax(0,_1fr))] [align-items:end] gap-[14px] [&_label]:grid
          [&_label]:gap-[7px] [&_label]:text-[color:#444] [&_label]:text-[11px] [&_label]:font-semibold [&_input]:w-full
          [&_input]:min-h-[42px] [&_input]:p-[10px_12px] [&_input]:border-[1px_solid_#dedede] [&_input]:rounded-[5px]
          [&_input]:outline-none [&_input]:text-[color:var(--ink)] [&_input]:bg-[#fff] [&_input]:text-[12px]
          [&_input]:font-normal [&_select]:w-full [&_select]:min-h-[42px] [&_select]:p-[10px_12px]
          [&_select]:border-[1px_solid_#dedede] [&_select]:rounded-[5px] [&_select]:outline-none
          [&_select]:text-[color:var(--ink)] [&_select]:bg-[#fff] [&_select]:text-[12px] [&_select]:font-normal
          [&_input:focus]:border-[color:#777] [&_input:focus]:shadow-[0_0_0_3px_#0000000a]
          [&_select:focus]:border-[color:#777] [&_select:focus]:shadow-[0_0_0_3px_#0000000a]
          [&_select]:[appearance:none] [&_select]:pr-[38px]
          [&_select]:[background-image:url('data:image/svg+xml,%3Csvg_xmlns='http://www.w3.org/2000/svg'_width='12'_height='8'_viewBox='0_0_12_8'%3E%3Cpath_d='m1_1_5_5_5-5'_fill='none'_stroke='%23737373'_stroke-width='1.5'/%3E%3C/svg%3E')]
          [&_select]:[background-repeat:no-repeat] [&_select]:[background-position:right_13px_center]
          [&_select]:[background-size:12px_8px] max-[680px]:grid-cols-[1fr]`}
      >
        <label>
          Email template
          <select
            value={templateId}
            onChange={(event) => selectTemplate(event.target.value)}
            disabled={!templates.length}
          >
            {!templates.length && <option value="">Loading templates…</option>}
            {templates.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {subjectField && (
          <label className="email-subject-field">
            Email subject
            <input
              value={subject}
              placeholder="Coffee & Community — You’re invited"
              onChange={(event) => setSubject(event.target.value)}
              required
            />
          </label>
        )}
        {fields.includes('RSVP link') && (
          <label>
            RSVP link (optional)
            <input
              type="url"
              value={rsvpLink}
              placeholder="https://pasture.place/rsvp"
              onChange={(event) => setRsvpLink(event.target.value)}
            />
          </label>
        )}
        <label className="[grid-column:1_/_-1] max-w-[360px]">
          Prefill from
          <select value={recurringEmailId} onChange={(event) => selectRecurringEmail(event.target.value)}>
            <option value="">Choose a saved email…</option>
            {recurringEmails.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        className={`grid gap-[9px] min-w-0 [&_.eyebrow]:m-[0] [&_iframe]:block [&_iframe]:w-full
          [&_iframe]:min-h-[620px] [&_iframe]:h-[min(76vh,_900px)] [&_iframe]:border-[1px_solid_#d8d8d8]
          [&_iframe]:bg-[#fff] [&_.empty]:min-h-[200px] max-[680px]:[&_iframe]:min-h-[520px]
          max-[680px]:[&_iframe]:h-[68vh]`}
      >
        <p className="m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase eyebrow">
          Live preview
        </p>
        {template ? (
          <iframe
            ref={previewFrame}
            title="Editable event email preview"
            sandbox="allow-scripts"
            srcDoc={preview}
            onLoad={() => setPreviewReady(true)}
          />
        ) : (
          <p
            className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)]
              text-[12px] [&.error]:text-[color:#333] empty`}
          >
            Select an email template to preview it.
          </p>
        )}
      </div>

      <div
        className={`[&_h3]:m-[0] [&_h3]:text-[color:var(--ink)] [&_h3]:text-[13px] [&_h3]:font-semibold grid gap-[10px]
          pt-[5px] [&_h3_span]:ml-[5px] [&_h3_span]:text-[color:var(--muted)] [&_h3_span]:text-[10px]
          [&_h3_span]:font-mono`}
      >
        <div
          className={`flex items-center justify-between gap-3 [&_h3]:m-[0] [&_h3]:text-[color:var(--ink)]
            [&_h3]:text-[13px] [&_h3]:font-semibold`}
        >
          <h3>
            Recipients <span>{selected.length}</span>
          </h3>
          <button
            className={`p-[0] border-[0] text-[color:#555] bg-transparent text-[10px] font-mono cursor-pointer
              [&:hover]:text-[color:#000] [&:hover]:[text-decoration:underline] [&:disabled]:[cursor:default]
              [&:disabled]:opacity-[0.4]`}
            type="button"
            onClick={() => {
              setSearch('')
              setRecipientModal(true)
            }}
          >
            Add recipients
          </button>
        </div>
        {!selected.length ? (
          <p className="m-[0] p-[10px_0] text-[color:var(--muted)] text-[11px]">No recipients selected.</p>
        ) : (
          <div className="flex flex-wrap gap-[7px]">
            {selected.map((email) => (
              <span
                className={`inline-flex items-center gap-2 p-[6px_8px_6px_10px] border-[1px_solid_#dedede]
                  text-[color:#333] bg-[#ececec] text-[10px] [&_button]:w-[18px] [&_button]:h-[18px] [&_button]:p-[0]
                  [&_button]:border-[0] [&_button]:text-[color:#555] [&_button]:bg-transparent [&_button]:text-[17px]
                  [&_button]:leading-[1] [&_button]:cursor-pointer`}
                key={email}
              >
                {email}
                <button type="button" aria-label={`Remove ${email}`} onClick={() => toggleRecipient(email)}>
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-[9px]">
        <button
          className={`min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff]
            bg-[var(--ink)] text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s]
            [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff] [&:disabled]:cursor-wait
            [&:disabled]:opacity-[0.45]`}
          type="button"
          onClick={() => void requestSend()}
          disabled={sending || !selected.length || !subject.trim() || !template || !previewReady}
        >
          {sending ? 'Sending…' : `Send to ${selected.length}`}
        </button>
      </div>
      {message && (
        <p className="m-[0] text-[color:#444] text-[11px] [&.success]:text-[color:#333]" role="status">
          {message}
        </p>
      )}

      {pendingSend && (
        <div
          className="fixed [inset:0] z-[20] grid [place-items:center] p-[22px] bg-[#00000066] recipient-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPendingSend(null)
          }}
        >
          <section
            className={`grid [grid-template-rows:auto_minmax(0,_1fr)_auto] w-[min(540px,_100%)]
            max-h-[min(680px,_calc(100vh_-_44px))] overflow-hidden border-[1px_solid_var(--line)] rounded-[8px]
            bg-[#fff] shadow-[0_24px_80px_#00000030] [&>_.modal-actions]:p-[12px_22px]
            [&>_.modal-actions]:[border-top:1px_solid_var(--line)] w-[min(440px,_100%)] max-h-[none]`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="send-email-modal-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setPendingSend(null)
            }}
          >
            <header
              className={`sticky top-[0] z-[1] flex items-center justify-between p-[19px_22px]
              [border-bottom:1px_solid_var(--line)] bg-[#fff] [&_.eyebrow]:mb-[5px] [&_h2]:text-[20px]`}
            >
              <div>
                <p
                  className={`m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase
                  eyebrow`}
                >
                  Confirm send
                </p>
                <h2
                  id="send-email-modal-title"
                  className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]"
                >
                  Send this email?
                </h2>
              </div>
              <button
                className={`grid w-[34px] h-[34px] [place-items:center] border-[1px_solid_var(--line)] rounded-[6px]
                text-[color:#555] bg-[#fff] text-[23px] leading-[1] cursor-pointer [&:hover]:text-[color:#111]
                [&:hover]:bg-[#f5f5f5]`}
                type="button"
                aria-label="Close dialog"
                onClick={() => setPendingSend(null)}
              >
                ×
              </button>
            </header>
            <div
              className={`grid gap-[13px] min-h-[0] p-[16px_22px] gap-2 [&_p]:m-[0] [&_p]:text-[color:#555]
              [&_p]:text-[12px] [&_p]:leading-[1.5] [&_p_strong]:text-[color:var(--ink)] [&_p_strong]:font-semibold`}
            >
              <p>
                <strong>{pendingSend.subject}</strong>
              </p>
              <p>
                This will send to {pendingSend.recipients.length} waitlist{' '}
                {pendingSend.recipients.length === 1 ? 'recipient' : 'recipients'} in{' '}
                {pendingSend.store === 'local' ? 'Local' : 'Production'}.
              </p>
            </div>
            <footer className="flex justify-end gap-2 pt-[5px] modal-actions items-center">
              <button
                className={`min-h-[39px] p-[0_16px] border-[1px_solid_var(--line)] rounded-[5px] text-[color:#333]
                bg-[#fff] text-[11px] cursor-pointer [&:hover]:bg-[#f5f5f5]`}
                type="button"
                onClick={() => setPendingSend(null)}
              >
                Cancel
              </button>
              <button
                className={`min-h-[39px] p-[0_17px] border-[1px_solid_var(--ink)] rounded-[5px] text-[color:#fff]
                bg-[var(--ink)] text-[11px] font-semibold cursor-pointer [transition:background_0.15s,_color_0.15s]
                [&:hover:not(:disabled)]:text-[color:var(--ink)] [&:hover:not(:disabled)]:bg-[#fff]
                [&:disabled]:cursor-wait [&:disabled]:opacity-[0.45]`}
                type="button"
                onClick={() => void confirmSend()}
                disabled={sending}
              >
                {sending ? 'Sending…' : 'Send email'}
              </button>
            </footer>
          </section>
        </div>
      )}

      {recipientModal && (
        <div
          className="fixed [inset:0] z-[20] grid [place-items:center] p-[22px] bg-[#00000066] recipient-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setRecipientModal(false)
          }}
        >
          <section
            className={`grid [grid-template-rows:auto_minmax(0,_1fr)_auto] w-[min(540px,_100%)]
            max-h-[min(680px,_calc(100vh_-_44px))] overflow-hidden border-[1px_solid_var(--line)] rounded-[8px]
            bg-[#fff] shadow-[0_24px_80px_#00000030] [&>_.modal-actions]:p-[12px_22px]
            [&>_.modal-actions]:[border-top:1px_solid_var(--line)]`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipient-modal-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setRecipientModal(false)
            }}
          >
            <header
              className={`sticky top-[0] z-[1] flex items-center justify-between p-[19px_22px]
              [border-bottom:1px_solid_var(--line)] bg-[#fff] [&_.eyebrow]:mb-[5px] [&_h2]:text-[20px]`}
            >
              <div>
                <p
                  className={`m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase
                  eyebrow`}
                >
                  Waitlist
                </p>
                <h2
                  id="recipient-modal-title"
                  className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]"
                >
                  Add recipients
                </h2>
              </div>
              <button
                className={`grid w-[34px] h-[34px] [place-items:center] border-[1px_solid_var(--line)] rounded-[6px]
                text-[color:#555] bg-[#fff] text-[23px] leading-[1] cursor-pointer [&:hover]:text-[color:#111]
                [&:hover]:bg-[#f5f5f5]`}
                type="button"
                aria-label="Close dialog"
                onClick={() => setRecipientModal(false)}
              >
                ×
              </button>
            </header>
            <div className="grid gap-[13px] min-h-[0] p-[16px_22px]">
              <input
                className={`w-full min-h-[40px] p-[9px_11px] border-[1px_solid_#dedede] rounded-[5px] outline-none
                bg-[#fff] text-[12px] [&:focus]:border-[color:#777]`}
                type="search"
                placeholder="Search waitlist emails"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <div className="flex items-center justify-between text-[color:var(--muted)] text-[9px] font-mono">
                <span>{selected.length} selected</span>
                <button
                  className={`p-[0] border-[0] text-[color:#555] bg-transparent text-[10px] font-mono cursor-pointer
                  [&:hover]:text-[color:#000] [&:hover]:[text-decoration:underline] [&:disabled]:[cursor:default]
                  [&:disabled]:opacity-[0.4]`}
                  type="button"
                  onClick={() => setSelected((current) => (current.length === recipients.length ? [] : recipients))}
                >
                  {selected.length === recipients.length && recipients.length ? 'Clear all' : 'Select all'}
                </button>
              </div>
              <div
                className={`grid [align-content:start] [overflow-y:auto] [border-block:1px_solid_var(--line)]
                [&_label]:flex [&_label]:items-center [&_label]:gap-[10px] [&_label]:p-[9px_3px]
                [&_label]:[border-bottom:1px_solid_#eee] [&_label]:text-[color:#444] [&_label]:text-[11px]
                [&_label]:cursor-pointer [&_label:last-child]:[border-bottom:0] [&_input]:[accent-color:#111]`}
              >
                {filteredRecipients.map((email) => (
                  <label key={email}>
                    <input type="checkbox" checked={selected.includes(email)} onChange={() => toggleRecipient(email)} />
                    {email}
                  </label>
                ))}
                {!filteredRecipients.length && (
                  <p className="m-[0] p-[10px_0] text-[color:var(--muted)] text-[11px]">
                    No matching waitlist recipients.
                  </p>
                )}
              </div>
            </div>
            <footer className="flex justify-end gap-2 pt-[5px] modal-actions">
              <button
                className={`min-h-[39px] p-[0_16px] border-[1px_solid_var(--line)] rounded-[5px] text-[color:#333]
                bg-[#fff] text-[11px] cursor-pointer [&:hover]:bg-[#f5f5f5]`}
                type="button"
                onClick={() => setRecipientModal(false)}
              >
                Done
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  )
}
