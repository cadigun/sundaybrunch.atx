import { Link } from 'react-router-dom'
import { ArrowUpRight } from '../components/icons'
import { usePageTitle } from '../hooks/usePageTitle'

export const NotFoundPage = () => {
  usePageTitle('Page not found | Pasture')

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="mx-auto flex w-[min(1220px,calc(100%-96px))] items-center justify-between pt-9">
        <Link className="text-[25px] font-extrabold leading-none tracking-[-0.1em] text-[#fff4e8]" to="/">
          pasture
        </Link>
        <Link
          className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-[#c5b7d0]"
          to="/"
        >
          back home <ArrowUpRight />
        </Link>
      </header>
      <main className="mx-auto w-[min(1220px,calc(100%-96px))] pb-[20vh] pt-[18vh]">
        <p className="mb-[22px] font-mono text-[10px] uppercase tracking-[0.12em] text-[#c5b7d0]">
          404 / page not found
        </p>
        <h1
          className={`mb-6 max-w-[760px] text-[clamp(61px,7.7vw,105px)] font-bold leading-[0.88] tracking-[-0.08em]
            text-[#fff4e8]`}
        >
          looks like this page wandered off.
        </h1>
        <p className="mb-7 font-serif text-[25px] text-[#c5b7d0]">let’s get you back to the table.</p>
        <Link
          className={`inline-flex items-center gap-2.5 rounded-full bg-[#ff8066] px-[22px] py-[15px] font-serif text-lg
            text-[#211a2f] transition hover:-translate-y-0.5 hover:bg-[#c5b7d0]`}
          to="/"
        >
          return home <ArrowUpRight />
        </Link>
      </main>
    </div>
  )
}
