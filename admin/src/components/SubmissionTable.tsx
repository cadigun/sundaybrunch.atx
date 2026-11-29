import { formatDate } from '../lib/format'
import type { Submission } from '../types'

export const SubmissionTable = ({ submissions, format, question }: { submissions: Submission[]; format: 'challenge' | 'question' | 'poll'; question?: string }) => {
  if (!submissions.length) return <p className="empty">No submissions yet.</p>

  return (
    <div className="table-wrap">
      <table>
        <thead><tr>
          <th>Participant</th>
          {format === 'challenge'
            ? <><th>Assigned challenge</th><th>Fun fact</th><th>Status</th></>
            : <><th>{format === 'poll' ? 'Poll' : 'Question'}</th><th>{format === 'poll' ? 'Vote' : 'Answer'}</th></>}
          <th>Waitlist</th><th>Submitted</th>
        </tr></thead>
        <tbody>
          {submissions.map((submission) => (
            <tr key={submission.claim_id}>
              <td>{submission.instagram ? <strong>@{submission.instagram}</strong> : <strong>{submission.email}</strong>}{submission.instagram && submission.email && <small>{submission.email}</small>}</td>
              {format === 'challenge'
                ? <><td>{submission.prompt}</td><td>{submission.fun_fact || '—'}</td><td><span className={`status status-${submission.status}`}>{submission.status}</span></td></>
                : <><td>{question}</td><td>{format === 'poll' ? submission.selected_option : submission.answer}</td></>}
              <td>{submission.interest_opt_in ? 'Yes' : 'No'}</td>
              <td>{formatDate(submission.claimed_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
