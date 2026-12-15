import { formatDate, getEventStatus } from '../lib/format'
import type { PromptData } from '../types'
import { PromptList } from './PromptList'
import { SubmissionTable } from './SubmissionTable'

export const PromptCard = ({
  prompt,
  onEnd,
  onSetResultsRevealed,
  onClone,
  ending,
}: {
  prompt: PromptData
  onEnd: (promptId: string) => void
  onSetResultsRevealed: (promptId: string, reveal: boolean) => void
  onClone: (promptId: string) => void
  ending: boolean
}) => {
  const { config, claims } = prompt
  const completed = claims.filter((claim) => claim.status === 'completed').length
  const activeLabel = getEventStatus(config.startTime, config.endTime)
  const ended = activeLabel === 'Closed'

  return (
    <section
      className={`p-[20px_0] border-[0] [border-bottom:1px_solid_var(--line)] rounded-[0] bg-[var(--surface)]
        shadow-[none] max-[680px]:p-[17px_0] max-[680px]:rounded-[0] event-details`}
    >
      <header
        className={`flex items-center justify-between gap-[20px] [&_.eyebrow]:mb-[8px] max-[680px]:items-start
          max-[680px]:flex-col max-[680px]:gap-[14px]`}
      >
        <div>
          <p className="m-[0_0_8px] text-[color:var(--muted)] text-[10px] font-mono tracking-[0.09em] uppercase eyebrow">
            Prompt / {prompt.id}
          </p>
          <h2 className="m-0 text-[22px] font-semibold tracking-[-0.055em] text-[var(--ink)]">
            {config.name ?? prompt.id}
          </h2>
        </div>
        <div
          className={`flex gap-[22px] [&_div]:grid [&_div]:gap-[3px] [&_div]:text-right
            [&_strong]:text-[color:var(--ink)] [&_strong]:text-[24px] [&_strong]:font-medium [&_strong]:leading-[1]
            [&_strong]:tracking-[-0.07em] [&_span]:text-[color:var(--muted)] [&_span]:text-[9px] [&_span]:font-mono
            [&_span]:uppercase max-[680px]:[&_div]:text-left max-[680px]:[&_strong]:text-[21px]`}
        >
          <div>
            <strong>{claims.length}</strong>
            <span>submissions</span>
          </div>
          <div>
            <strong>{completed}</strong>
            <span>completed</span>
          </div>
        </div>
      </header>
      <div
        className={`flex flex-wrap items-center gap-[9px_16px] p-[15px_0] m-[17px_0]
          [border-block:1px_solid_var(--line)] text-[color:var(--muted)] text-[10px] font-mono`}
      >
        <span>{formatLabel(config.format)}</span>
        <span
          className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase
            ${ended ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-stone-200 bg-stone-50 text-stone-600'}`}
        >
          {activeLabel}
        </span>
        <div className="flex flex-wrap gap-[7px] ml-[auto]">
          {!ended && (
            <button
              className={`p-[6px_9px] border-[1px_solid_#d5d5d5] rounded-[4px] text-[color:#555] bg-transparent
              text-[9px] font-mono cursor-pointer [&:hover:not(:disabled)]:border-[color:#888]
              [&:hover:not(:disabled)]:text-[color:#111] [&:hover:not(:disabled)]:bg-[#f7f7f7] [&:disabled]:cursor-wait
              [&:disabled]:opacity-[0.5]`}
              type="button"
              onClick={() => onEnd(prompt.id)}
              disabled={ending}
            >
              {ending ? 'Ending…' : 'End now'}
            </button>
          )}
          {config.format === 'poll' && ended && (
            <button
              className={`p-[6px_9px] border-[1px_solid_#d5d5d5] rounded-[4px] text-[color:#555] bg-transparent
              text-[9px] font-mono cursor-pointer [&:hover:not(:disabled)]:border-[color:#888]
              [&:hover:not(:disabled)]:text-[color:#111] [&:hover:not(:disabled)]:bg-[#f7f7f7] [&:disabled]:cursor-wait
              [&:disabled]:opacity-[0.5]`}
              type="button"
              onClick={() => onSetResultsRevealed(prompt.id, !config.revealResults)}
              disabled={ending}
            >
              {ending ? 'Updating…' : config.revealResults ? 'Hide results' : 'Reveal results'}
            </button>
          )}
          <button
            className={`p-[6px_9px] border-[1px_solid_#d5d5d5] rounded-[4px] text-[color:#555] bg-transparent text-[9px]
              font-mono cursor-pointer [&:hover:not(:disabled)]:border-[color:#888]
              [&:hover:not(:disabled)]:text-[color:#111] [&:hover:not(:disabled)]:bg-[#f7f7f7] [&:disabled]:cursor-wait
              [&:disabled]:opacity-[0.5]`}
            type="button"
            onClick={() => onClone(prompt.id)}
          >
            Clone prompt
          </button>
        </div>
      </div>
      {config.format === 'question' || config.format === 'poll' ? (
        config.format === 'poll' ? (
          <div className="grid gap-3 m-[0_0_16px]">
            <div
              className={`grid gap-1 [&>_span]:text-[color:var(--muted)] [&>_span]:text-[9px] [&>_span]:font-mono
                [&>_span]:tracking-[0.06em] [&>_span]:uppercase [&>_strong]:text-[color:var(--ink)]
                [&>_strong]:text-[13px] [&>_strong]:font-medium [&>_strong]:leading-[1.45]`}
            >
              <span>Poll question</span>
              <strong>{config.question}</strong>
            </div>
            <div className="grid [justify-items:start] gap-2">
              <div
                className={`grid gap-1 [&>_span]:text-[color:var(--muted)] [&>_span]:text-[9px] [&>_span]:font-mono
                  [&>_span]:tracking-[0.06em] [&>_span]:uppercase [&>_p]:m-[0] [&>_p]:text-[color:#444]
                  [&>_p]:text-[11px] [&>_p]:leading-[1.4]`}
              >
                <span>Options</span>
                <p>{config.options?.join(' · ')}</p>
              </div>
              <div
                className={`grid gap-1 [&>_span]:text-[color:var(--muted)] [&>_span]:text-[9px] [&>_span]:font-mono
                  [&>_span]:tracking-[0.06em] [&>_span]:uppercase [&>_p]:m-[0] [&>_p]:text-[color:#444]
                  [&>_p]:text-[11px] [&>_p]:leading-[1.4]`}
              >
                <span>Maximum guesses</span>
                <p>{config.maxGuesses ?? 1}</p>
              </div>
              {config.correctOption && (
                <div
                  className={`[&>_span]:text-[color:var(--muted)] [&>_span]:text-[9px] [&>_span]:font-mono
                    [&>_span]:tracking-[0.06em] [&>_span]:uppercase flex [align-items:baseline] gap-2 w-full p-[7px_9px]
                    [border-left:2px_solid_#a47a24] bg-[#f5f0df] [&>_strong]:text-[color:#57451e]
                    [&>_strong]:text-[11px] [&>_strong]:font-semibold`}
                >
                  <span>Correct answer</span>
                  <strong>{config.correctOption}</strong>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`m-[0_0_18px] [&_ul]:grid [&_ul]:gap-[10px] [&_ul]:pl-[19px] [&_ul]:text-[color:#555]
              [&_ul]:text-[11px] [&_ul]:leading-[1.6] [&_li_small]:block [&_li_small]:mt-[4px]
              [&_li_small]:text-[color:var(--muted)] [&_li_small]:text-[9px] [&_li_small]:font-mono grid gap-[5px]
              [&>_p]:m-[0]`}
          >
            <strong>Question</strong>
            <p>{config.question}</p>
          </div>
        )
      ) : (
        <PromptList prompts={config.prompts ?? []} />
      )}
      <SubmissionTable
        submissions={claims}
        format={config.format ?? 'challenge'}
        question={config.question}
        correctOption={config.correctOption}
      />
    </section>
  )
}

function formatLabel(format: string | undefined) {
  return format === 'question' ? 'Question' : format === 'poll' ? 'Poll' : 'Challenge'
}
