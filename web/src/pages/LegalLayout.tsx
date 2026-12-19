import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle'

export const LegalLayout = ({ title, children }: { title: string; children: ReactNode }) => {
  usePageTitle(`${title} | Pasture`)

  return (
    <div className="min-h-screen bg-[var(--paper)] font-sans text-[#281b37]">
      <div
        className={`mx-auto w-[min(780px,calc(100%-48px))] py-[38px] pb-20 max-[560px]:w-[calc(100%-40px)]
          max-[560px]:pt-6`}
      >
        <header className="flex items-center justify-between pb-[70px] max-[560px]:pb-[55px]">
          <Link className="text-2xl font-extrabold tracking-[-0.1em] text-[#281b37]" to="/">
            pasture
          </Link>
          <Link className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#685b78]" to="/">
            back home ↗
          </Link>
        </header>
        <h1 className="mb-[18px] text-[clamp(46px,8vw,76px)] font-bold leading-[0.9] tracking-[-0.08em] text-[#281b37]">
          {title}
        </h1>
        <p className="mb-[65px] text-sm text-[#685b78]">Effective date: December 18, 2026</p>
        <div
          className={`border-t border-[rgba(40,27,55,0.22)] pt-9 [&_a]:underline [&_h2]:mb-[11px] [&_h2]:mt-[38px]
            [&_h2]:text-lg [&_h2]:font-bold [&_h2]:tracking-[-0.04em] [&_p]:text-sm [&_p]:leading-[1.75]
            [&_p]:text-[#685b78] [&_ul]:pl-5`}
        >
          {children}
        </div>
        <footer
          className={`mt-[55px] flex gap-[18px] border-t border-[rgba(40,27,55,0.22)] pt-5 font-mono text-[10px]
            uppercase tracking-[0.08em] text-[#685b78]`}
        >
          <Link to="/privacy">privacy</Link>
          <Link to="/terms">terms</Link>
          <Link to="/">pasture</Link>
        </footer>
      </div>
    </div>
  )
}
