import { formatDate } from '../lib/format'
import type { Submission } from '../types'

export const SubmissionTable = ({
  submissions,
  format,
  question,
  correctOption,
}: {
  submissions: Submission[]
  format: 'challenge' | 'question' | 'poll'
  question?: string
  correctOption?: string
}) => {
  if (!submissions.length)
    return (
      <p
        className={`m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)] text-[12px]
          [&.error]:text-[color:#333] empty`}
      >
        No submissions yet.
      </p>
    )
  const winner =
    format === 'poll' && correctOption
      ? [...submissions]
          .filter((submission) => submission.selected_option === correctOption)
          .sort((a, b) => (a.correct_at ?? a.claimed_at).localeCompare(b.correct_at ?? b.claimed_at))[0]
      : undefined

  return (
    <div className="[overflow-x:auto] border-[0] rounded-[0] bg-transparent">
      <table className="w-full border-collapse text-left text-[11px]">
        <thead>
          <tr>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Participant
            </th>
            {format === 'challenge' ? (
              <>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Assigned challenge
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Fun fact
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Status
                </th>
              </>
            ) : format === 'question' ? (
              <>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Question
                </th>
                <th
                  className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                    tracking-[0.07em] text-[var(--muted)]`}
                >
                  Answer
                </th>
              </>
            ) : (
              <th
                className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                  tracking-[0.07em] text-[var(--muted)]`}
              >
                Vote
              </th>
            )}
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Waitlist
            </th>
            <th
              className={`border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase
                tracking-[0.07em] text-[var(--muted)]`}
            >
              Submitted
            </th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((submission) => (
            <tr
              key={submission.claim_id}
              className={
                winner?.claim_id === submission.claim_id ? '[&_td]:bg-[#f5f0df] [&_td]:text-[color:#333]' : undefined
              }
            >
              <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                <strong className="font-semibold text-[var(--ink)]">
                  {submission.first_name?.trim() ||
                    (submission.instagram ? `@${submission.instagram}` : submission.email)}
                </strong>
                {winner?.claim_id === submission.claim_id && (
                  <span className="text-[color:#a47a24] text-[14px]" title="First correct answer">
                    {' '}
                    ★
                  </span>
                )}
                {(submission.first_name || submission.instagram) && submission.email && (
                  <small>{submission.email}</small>
                )}
              </td>
              {format === 'challenge' ? (
                <>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {submission.prompt}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {submission.fun_fact || '—'}
                  </td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    <span
                      className={`inline-flex items-center gap-1.5 p-[5px_8px] border-[1px_solid_#dedede] rounded-[4px]
                        text-[color:#444] bg-transparent text-[9px] font-mono uppercase
                        ${submission.status === 'completed' ? 'border-[#d7d7d7] bg-[#f1f1f1] text-[#222]' : 'border-[#dedede] text-[#444]'}`}
                    >
                      {submission.status}
                    </span>
                  </td>
                </>
              ) : format === 'question' ? (
                <>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{question}</td>
                  <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                    {submission.answer}
                  </td>
                </>
              ) : (
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                  {submission.selected_option}
                </td>
              )}
              <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                {submission.interest_opt_in ? 'Yes' : 'No'}
              </td>
              <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                {formatDate(
                  format === 'poll' ? (submission.vote_updated_at ?? submission.claimed_at) : submission.claimed_at,
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
