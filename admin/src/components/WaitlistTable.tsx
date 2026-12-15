import { formatDate } from "../lib/format";
import type { WaitlistSignup } from "../types";

export const WaitlistTable = ({ signups }: { signups: WaitlistSignup[] }) => (
  <section className="p-[20px_0] border-[0] [border-bottom:1px_solid_var(--line)] rounded-[0] bg-[var(--surface)] shadow-[none] max-[680px]:p-[17px_0] max-[680px]:rounded-[0] grid gap-[17px]">
    <header className="flex items-center justify-between gap-[20px] [&_.eyebrow]:mb-[8px] max-[680px]:items-start max-[680px]:flex-col max-[680px]:gap-[14px]">
      <div className="flex gap-[22px] [&_div]:grid [&_div]:gap-[3px] [&_div]:text-right [&_strong]:text-[color:var(--ink)] [&_strong]:text-[24px] [&_strong]:font-medium [&_strong]:leading-[1] [&_strong]:tracking-[-0.07em] [&_span]:text-[color:var(--muted)] [&_span]:text-[9px] [&_span]:font-mono [&_span]:uppercase max-[680px]:[&_div]:text-left max-[680px]:[&_strong]:text-[21px]">
          <div>
            <strong>{signups.length}</strong>
            <span>signups</span>
          </div>
      </div>
    </header>
    {!signups.length ? (
      <p className="m-[0] p-[18px_0] border-[0] [border-top:1px_solid_var(--line)] text-[color:var(--muted)] text-[12px] [&.error]:text-[color:#333] empty">No waitlist signups found.</p>
    ) : (
      <div className="[overflow-x:auto] border-[0] rounded-[0] bg-transparent">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead>
            <tr>
              <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Email</th>
              <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">City</th>
              <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Instagram</th>
              <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Source</th>
              <th className="border-b border-[#c9c9c9] bg-transparent px-[9px] py-[7px] font-mono text-[9px] uppercase tracking-[0.07em] text-[var(--muted)]">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {signups.map((signup) => (
              <tr key={`${signup.email}-${signup.submitted_at}`}>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">
                <strong className="font-semibold text-[var(--ink)]">{signup.email}</strong>
                </td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{signup.city || "—"}</td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{signup.instagram ? `@${signup.instagram}` : "—"}</td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{signup.source ?? "website"}</td>
                <td className="border-t border-[#dedede] px-[9px] py-2 align-middle text-[#555]">{formatDate(signup.submitted_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
);
