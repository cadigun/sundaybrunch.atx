import { useState } from 'react'
import { formatDate, getEventStatus } from '../lib/format'
import type { PromptData } from '../types'

type Props = {
  prompts: PromptData[]
  selectedId: string | null
  store: 'local' | 'production'
  deletingId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string, name: string, submissionCount: number) => void
}

export const PromptTable = ({ prompts, selectedId, store, deletingId, onSelect, onDelete }: Props) => {
  const [copied, setCopied] = useState('')

  const copy = async (promptId: string, kind: 'id' | 'url') => {
    const value =
      kind === 'id'
        ? promptId
        : store === 'production'
          ? `https://pasture.place/c/${encodeURIComponent(promptId)}`
          : `http://localhost:5173/c/${encodeURIComponent(promptId)}`

    try {
      await navigator.clipboard.writeText(value)
      setCopied(`${promptId}:${kind}`)
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied(`${promptId}:error`)
      window.setTimeout(() => setCopied(''), 1600)
    }
  }

  return (
    <div className="[overflow-x:auto] border-[0] rounded-[0] bg-transparent event-table-wrap">
      <table
        className={`min-w-[700px] [&_tbody_tr]:[transition:background_0.12s] [&_tbody_tr:hover]:bg-[#f7f7f7]
          [&_tbody_tr.selected]:bg-[#f7f7f7] w-full border-collapse text-left text-[11px]`}
      >
        <thead>
          <tr>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Prompt
            </th>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Status
            </th>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Starts
            </th>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Ends
            </th>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Submissions
            </th>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {prompts.map((prompt) => {
            const status = getEventStatus(prompt.config.startTime, prompt.config.endTime)
            return (
              <tr key={prompt.id} className={selectedId === prompt.id ? 'selected' : ''}>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  <button
                    className={`grid gap-1 p-[0] border-[0] text-[color:var(--ink)] bg-transparent text-left
                    cursor-pointer [&_strong]:font-sans [&_small]:text-[color:var(--muted)] [&_small]:text-[9px]
                    [&_small]:font-mono [&:focus-visible]:[outline:2px_solid_#777]
                    [&:focus-visible]:[outline-offset:3px]`}
                    type="button"
                    aria-pressed={selectedId === prompt.id}
                    onClick={() => onSelect(prompt.id)}
                  >
                    <strong>{prompt.config.name ?? prompt.id}</strong>
                    <small>
                      {formatLabel(prompt.config.format)} · {prompt.id}
                    </small>
                  </button>
                </td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  <span
                    className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase
                    ${status === 'Closed' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-stone-200 bg-stone-50 text-stone-600'}`}
                  >
                    {status}
                  </span>
                </td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  {formatDate(prompt.config.startTime)}
                </td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  {formatDate(prompt.config.endTime)}
                </td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  {prompt.claims.length}
                </td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  <div className="flex items-center gap-1.5 max-[680px]:flex-wrap">
                    <button
                      className={
                        copied === `${prompt.id}:id`
                          ? `inline-flex items-center gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2] rounded-[4px]
                            text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
                            [&:hover]:border-[color:#999] [&:hover]:text-[color:#111] [&:hover]:bg-[#f7f7f7]
                            [&.copied]:border-[color:#888] [&.copied]:text-[color:#111] [&.copied]:bg-[#f1f1f1]
                            [&_svg]:w-[12px] [&_svg]:h-[12px] [&_svg]:[fill:none] [&_svg]:[stroke:currentColor]
                            [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.5]
                            copied`
                          : `inline-flex items-center gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2] rounded-[4px]
                            text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
                            [&:hover]:border-[color:#999] [&:hover]:text-[color:#111] [&:hover]:bg-[#f7f7f7]
                            [&.copied]:border-[color:#888] [&.copied]:text-[color:#111] [&.copied]:bg-[#f1f1f1]
                            [&_svg]:w-[12px] [&_svg]:h-[12px] [&_svg]:[fill:none] [&_svg]:[stroke:currentColor]
                            [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.5]`
                      }
                      type="button"
                      aria-label={copied === `${prompt.id}:id` ? 'Prompt ID copied' : 'Copy prompt ID'}
                      title={copied === `${prompt.id}:id` ? 'Copied' : 'Copy prompt ID'}
                      onClick={() => void copy(prompt.id, 'id')}
                    >
                      <span>ID</span>
                      {copied === `${prompt.id}:id` ? <CheckIcon /> : <CopyIcon />}
                    </button>
                    <button
                      className={
                        copied === `${prompt.id}:url`
                          ? `inline-flex items-center gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2] rounded-[4px]
                            text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
                            [&:hover]:border-[color:#999] [&:hover]:text-[color:#111] [&:hover]:bg-[#f7f7f7]
                            [&.copied]:border-[color:#888] [&.copied]:text-[color:#111] [&.copied]:bg-[#f1f1f1]
                            [&_svg]:w-[12px] [&_svg]:h-[12px] [&_svg]:[fill:none] [&_svg]:[stroke:currentColor]
                            [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.5]
                            copied`
                          : `inline-flex items-center gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2] rounded-[4px]
                            text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
                            [&:hover]:border-[color:#999] [&:hover]:text-[color:#111] [&:hover]:bg-[#f7f7f7]
                            [&.copied]:border-[color:#888] [&.copied]:text-[color:#111] [&.copied]:bg-[#f1f1f1]
                            [&_svg]:w-[12px] [&_svg]:h-[12px] [&_svg]:[fill:none] [&_svg]:[stroke:currentColor]
                            [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.5]`
                      }
                      type="button"
                      aria-label={copied === `${prompt.id}:url` ? 'Prompt URL copied' : 'Copy prompt URL'}
                      title={copied === `${prompt.id}:url` ? 'Copied' : 'Copy prompt URL'}
                      onClick={() => void copy(prompt.id, 'url')}
                    >
                      <span>URL</span>
                      {copied === `${prompt.id}:url` ? <CheckIcon /> : <CopyIcon />}
                    </button>
                    {copied === `${prompt.id}:error` && <small role="status">Copy failed</small>}
                    <button
                      className={`inline-flex items-center gap-1.5 p-[6px_9px] border-[1px_solid_#e2e2e2] rounded-[4px]
                      text-[color:#555] bg-transparent text-[9px] font-mono cursor-pointer
                      [&:hover:not(:disabled)]:border-[color:#999] [&:hover:not(:disabled)]:text-[color:#111]
                      [&:hover:not(:disabled)]:bg-[#f7f7f7] [&_svg]:w-[12px] [&_svg]:h-[12px] [&_svg]:[fill:none]
                      [&_svg]:[stroke:currentColor] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]
                      [&_svg]:[stroke-width:1.5] [&:disabled]:cursor-wait [&:disabled]:opacity-[0.5]`}
                      type="button"
                      aria-label={`Delete ${prompt.config.name ?? prompt.id}`}
                      title="Delete prompt and submissions"
                      disabled={deletingId === prompt.id}
                      onClick={() => onDelete(prompt.id, prompt.config.name ?? prompt.id, prompt.claims.length)}
                    >
                      <TrashIcon />
                      <span>{deletingId === prompt.id ? 'Deleting' : 'Delete'}</span>
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function formatLabel(format: string | undefined) {
  return format === 'question' ? 'Question' : format === 'poll' ? 'Poll' : 'Challenge'
}

function CopyIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16">
      <rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
      <path d="M10.75 5.25v-1A1.5 1.5 0 0 0 9.25 2.75h-5A1.5 1.5 0 0 0 2.75 4.25v5A1.5 1.5 0 0 0 4.25 10.75h1" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16">
      <path d="m3 8.25 3.25 3.25L13 4.75" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16">
      <path d="M2.75 4.25h10.5M6 4.25V2.75h4v1.5m2.25 0-.6 8.5H4.35l-.6-8.5m3.5 2.25v4m3.5-4v4" />
    </svg>
  )
}
