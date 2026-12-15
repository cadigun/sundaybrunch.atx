import { formatDate } from "../lib/format";
import type { Submission } from "../types";

export const SubmissionTable = ({
  submissions,
  format,
  question,
  correctOption,
}: {
  submissions: Submission[];
  format: "challenge" | "question" | "poll";
  question?: string;
  correctOption?: string;
}) => {
  if (!submissions.length) return <p className="empty">No submissions yet.</p>;
  const winner =
    format === "poll" && correctOption
      ? [...submissions]
          .filter((submission) => submission.selected_option === correctOption)
          .sort((a, b) =>
            (a.correct_at ?? a.claimed_at).localeCompare(
              b.correct_at ?? b.claimed_at,
            ),
          )[0]
      : undefined;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Participant</th>
            {format === "challenge" ? (
              <>
                <th>Assigned icebreaker</th>
                <th>Fun fact</th>
                <th>Status</th>
              </>
            ) : format === "question" ? (
              <>
                <th>Question</th>
                <th>Answer</th>
              </>
            ) : (
              <th>Vote</th>
            )}
            <th>Waitlist</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((submission) => (
            <tr
              key={submission.claim_id}
              className={
                winner?.claim_id === submission.claim_id
                  ? "poll-winner-row"
                  : undefined
              }
            >
              <td>
                <strong>
                  {submission.first_name?.trim() ||
                    (submission.instagram
                      ? `@${submission.instagram}`
                      : submission.email)}
                </strong>
                {winner?.claim_id === submission.claim_id && (
                  <span className="winner-star" title="First correct answer">
                    {" "}★
                  </span>
                )}
                {(submission.first_name || submission.instagram) &&
                  submission.email && <small>{submission.email}</small>}
              </td>
              {format === "challenge" ? (
                <>
                  <td>{submission.prompt}</td>
                  <td>{submission.fun_fact || "—"}</td>
                  <td>
                    <span className={`status status-${submission.status}`}>
                      {submission.status}
                    </span>
                  </td>
                </>
              ) : format === "question" ? (
                <>
                  <td>{question}</td>
                  <td>{submission.answer}</td>
                </>
              ) : (
                <td>{submission.selected_option}</td>
              )}
              <td>{submission.interest_opt_in ? "Yes" : "No"}</td>
              <td>{formatDate(format === "poll" ? submission.vote_updated_at ?? submission.claimed_at : submission.claimed_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
