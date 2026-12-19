import { Link } from 'react-router-dom'
import { ArrowUpRight } from '../../../components/icons'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { OpenPlayBrand } from './OpenPlayBrand'
import { OpenPlayFooter } from './OpenPlayFooter'

export function OpenPlayNotFound() {
  usePageTitle('Page not found | Open Play')

  return (
    <div className="flex min-h-screen flex-col bg-[var(--paper)] px-5 text-[#20251f] sm:px-8">
      <header
        className={`mx-auto flex min-h-[76px] w-full max-w-[1120px] items-center justify-between gap-4 border-b
          border-[#d9d9d0]`}
      >
        <OpenPlayBrand />
      </header>
      <main className="mx-auto w-full max-w-[1120px] flex-1 pb-[12vh] pt-[14vh]">
        <p className="mb-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#72786d]">404 / page not found</p>
        <h1
          className={`mb-5 max-w-[760px] text-[clamp(48px,8vw,88px)] font-semibold leading-[0.9] tracking-[-0.07em]
            text-[#41624b]`}
        >
          looks like this page wandered off.
        </h1>
        <p className="mb-7 font-serif text-[22px] text-[#72786d]">Let’s get you back to the game.</p>
        <Link
          className={`inline-flex items-center gap-2 rounded-[3px] bg-[#41624b] px-5 py-3 font-mono text-[10px]
            uppercase tracking-[0.08em] text-white transition hover:bg-[#334f3b]`}
          to="/play"
        >
          back to Open Play <ArrowUpRight />
        </Link>
      </main>
      <OpenPlayFooter />
    </div>
  )
}
