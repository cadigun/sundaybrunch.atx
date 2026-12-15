import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import friendsImage from '../assets/friends.webp'
import foodImage from '../assets/food.webp'
import placesImage from '../assets/places.webp'
import { MediaSlot } from '../components/MediaSlot'
import { Asterisk, ArrowUpRight, Compass, Instagram } from '../components/icons'
import { EventPreview, type PreviewEvent } from '../components/EventPreview'
import { SignupCard } from '../components/SignupForm'
import { usePageTitle } from '../hooks/usePageTitle'
import { getLandingEvents } from '../api/events'

export const LandingPage = () => {
  const [upcomingEvents, setUpcomingEvents] = useState<PreviewEvent[]>([])
  usePageTitle('Pasture — Come solo. Leave with new friends.')

  useEffect(() => {
    let cancelled = false

    getLandingEvents()
      .then((events) => {
        if (cancelled) return
        const now = Date.now()
        const upcoming = events
          .filter(
            (event) =>
              event.status === 'open' &&
              Number.isFinite(Date.parse(event.start_time)) &&
              Date.parse(event.start_time) > now,
          )
          .sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time))
          .slice(0, 5)
        setUpcomingEvents(
          upcoming.map((event) => ({
            id: event.id,
            name: event.title,
            description: event.description,
            startsAt: event.start_time,
            location: event.location,
            shortLocation: event.short_location,
            rsvpUrl: event.url ?? undefined,
            rsvpTitle: event.url_label ?? undefined,
          })),
        )
      })
      .catch(() => {
        if (!cancelled) setUpcomingEvents([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const scrollToSignup = () => {
      if (window.location.hash !== '#signup') return
      document.getElementById('signup')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    requestAnimationFrame(scrollToSignup)
    window.addEventListener('hashchange', scrollToSignup)
    return () => window.removeEventListener('hashchange', scrollToSignup)
  }, [])

  return (
    <div className="min-h-screen overflow-hidden bg-[#211a2f] font-sans text-[#fff4e8]">
      <header
        className={`mx-auto flex h-[116px] w-[min(1220px,calc(100%-96px))] items-center justify-between
          max-[560px]:h-[88px] max-[560px]:w-[calc(100%-40px)]`}
      >
        <a className="text-[25px] font-extrabold leading-none tracking-[-0.1em]" href="#top" aria-label="Pasture home">
          pasture
        </a>
        <nav className="flex items-center gap-[13px]" aria-label="Main navigation">
          <a
            className={`inline-flex items-center gap-2.5 rounded-full border border-[rgba(255,244,232,0.22)] px-[22px]
              py-[13px] font-serif text-lg leading-[normal] transition-colors hover:bg-[#fff4e8] hover:text-[#211a2f]
              max-[560px]:px-[15px] max-[560px]:py-[11px] max-[560px]:text-base`}
            href="#upcoming"
          >
            explore <Compass />
          </a>
          <a
            className={`grid size-12 place-items-center rounded-full border border-[rgba(255,244,232,0.22)]
              text-[#fff4e8] transition-colors hover:bg-[#fff4e8] hover:text-[#211a2f]`}
            href="https://instagram.com/pasture.place"
            target="_blank"
            rel="noreferrer"
            aria-label="Pasture on Instagram"
          >
            <Instagram />
          </a>
        </nav>
      </header>

      <main id="top">
        <section
          className={`mx-auto grid min-h-[580px] w-[min(1220px,calc(100%-96px))] grid-cols-[47%_53%] items-center py-10
            max-[800px]:flex max-[800px]:min-h-0 max-[800px]:flex-col max-[800px]:items-stretch max-[800px]:gap-[45px]
            max-[800px]:pt-[55px] max-[800px]:pb-[75px] max-[560px]:w-[calc(100%-40px)] max-[560px]:gap-[30px]
            max-[560px]:pt-[24px] max-[560px]:pb-[50px]`}
        >
          <div className="relative z-[3] pb-[35px] max-[800px]:p-0">
            <h1
              className={`mb-[26px] max-w-[650px] text-[clamp(61px,7.7vw,105px)] font-bold leading-[0.88]
                tracking-[-0.08em] max-[800px]:text-[clamp(55px,14vw,85px)]`}
            >
              come solo.
              <br />
              <em className="font-serif font-normal italic tracking-[-0.07em]">leave with new friends.</em>
            </h1>
            <p className="mb-[26px] max-w-[370px] text-[14px] leading-[1.7] text-[#c5b7d0]">
              Pasture is a social platform for Christians to make friends over coffee, dinner and whatever makes a good
              plan.
            </p>
            <a
              className={`inline-flex items-center gap-2.5 rounded-full bg-[#ff8066] px-[22px] py-[15px] font-serif
                text-lg text-[#211a2f] transition hover:-translate-y-0.5 hover:bg-[#c5b7d0]`}
              href="#upcoming"
            >
              I'm interested <ArrowUpRight />
            </a>
            <p
              className={`mt-4 flex items-center gap-[9px] font-mono text-[9px] uppercase tracking-[0.08em]
                text-[#c5b7d0]`}
            >
              <span
                className={`inline-block size-[7px] shrink-0 rounded-full bg-[#ffd166]
                  shadow-[0_0_0_3px_rgba(255,209,102,0.2)]`}
              />{' '}
              first stop: Austin, TX
            </p>
          </div>

          <div
            className="relative mr-[2%] self-end max-[800px]:m-[0_4%_0_2%] max-[800px]:self-auto"
            aria-label="Pasture people and community media placeholders"
          >
            <div
              className={`relative ml-12 h-[500px] w-[520px] max-w-full max-[800px]:ml-0 max-[800px]:h-[360px]
                max-[800px]:w-full`}
            >
              <MediaSlot
                className="inset-[3%_12%_1%_10%] rounded-[48%_48%_3%_3%/34%_34%_3%_3%] bg-[#6f6797]"
                src={placesImage}
                alt="Places to gather in Austin"
              />
              <MediaSlot
                className="right-0 top-[18%] z-[1] h-[34%] w-[30%] rotate-[7deg] rounded-[46%_46%_4%_4%] bg-[#d76b86]"
                src={friendsImage}
                alt="Friends gathered around a fire outdoors"
              />
              <MediaSlot
                className={`bottom-[4%] left-[-1%] z-[1] h-[34%] w-[30%] -rotate-[7deg] rounded-[4%_4%_46%_46%]
                  bg-[#4e3b67]`}
                src={foodImage}
                alt="Food prepared for sharing"
                imageClassName="object-[78%_center]"
              />
              <Asterisk className="absolute bottom-[7%] left-0 size-[34px] rotate-[14deg] text-[#ffd166]" />
              <Asterisk className="absolute right-[12%] top-[8%] size-[22px] -rotate-12 text-[#ff8066]" />
              <Asterisk className="absolute bottom-[14%] right-[6%] size-[18px] rotate-[18deg] text-[#ddd7f4]" />
            </div>
          </div>
        </section>

        <div id="upcoming">
          <EventPreview events={upcomingEvents} />
        </div>

        <section
          className={`mx-auto flex w-[min(1220px,calc(100%-96px))] items-center justify-between gap-6 border-t
            border-[rgba(255,244,232,0.22)] py-[27px] pb-[30px] max-[800px]:block max-[560px]:w-[calc(100%-40px)]`}
        >
          <p className="m-0 font-serif text-[clamp(24px,3vw,37px)]">
            find your people. <em className="text-[#c5b7d0]">the table is set.</em>
          </p>
          <div className="flex gap-2 max-[800px]:mt-[18px]">
            <span
              className={`rounded-full border border-[rgba(255,244,232,0.22)] px-[11px] py-[7px] font-mono text-[8px]
                uppercase tracking-[0.08em] text-[#c5b7d0]`}
            >
              coffee
            </span>
            <span
              className={`rounded-full border border-[rgba(255,244,232,0.22)] px-[11px] py-[7px] font-mono text-[8px]
                uppercase tracking-[0.08em] text-[#c5b7d0]`}
            >
              dinner
            </span>
            <span
              className={`rounded-full border border-[rgba(255,244,232,0.22)] px-[11px] py-[7px] font-mono text-[8px]
                uppercase tracking-[0.08em] text-[#c5b7d0]`}
            >
              new friends
            </span>
          </div>
        </section>

        <section
          className={`mx-auto grid w-[min(1220px,calc(100%-96px))] grid-cols-[0.9fr_1.1fr] items-center gap-[12%]
            rounded-[34px] bg-[#ddd7f4] px-[6%] py-[125px] pb-[126px] max-[800px]:grid-cols-1 max-[800px]:gap-12
            max-[800px]:py-[85px] max-[800px]:pb-[90px] max-[560px]:w-[calc(100%-40px)]`}
          id="signup"
        >
          <div className="pl-[8%] max-[800px]:pl-0">
            <h2
              className={`mb-[25px] max-w-[420px] text-[clamp(50px,6vw,83px)] font-bold leading-[0.98]
                tracking-[-0.08em] text-[#211a2f]`}
            >
              <span className="mb-[0.14em] block">Living in</span>
              <em className="mt-[0.1em] block font-serif text-[0.88em] font-normal italic tracking-[-0.07em]">
                Austin, TX?
              </em>
            </h2>
            <p className="mb-0 max-w-[300px] text-[13px] leading-[1.7] text-[rgba(40,27,55,0.72)]">
              Get invites to upcoming events.
            </p>
          </div>
          <div
            className={`relative min-h-[390px] overflow-hidden rounded-[3px] bg-[#ffe9df] p-6 text-[#211a2f]
              shadow-[0_18px_45px_rgba(17,11,27,0.22)]`}
          >
            <div
              className={`flex justify-between border-b border-[rgba(40,27,55,0.18)] pb-4 text-xs font-extrabold
                tracking-[-0.04em]`}
            >
              <span>be the first to know.</span>
              <span className="text-[17px]">
                <Asterisk />
              </span>
            </div>
            <SignupCard />
          </div>
        </section>
      </main>

      <footer
        className={`mx-auto flex min-h-[120px] w-[min(1220px,calc(100%-96px))] items-center justify-between gap-6
          max-[800px]:min-h-[145px] max-[800px]:flex-wrap max-[800px]:py-[25px] max-[560px]:w-[calc(100%-40px)]`}
      >
        <a className="text-[25px] font-extrabold leading-none tracking-[-0.1em]" href="#top">
          pasture
        </a>
        <p className="m-0 text-[11px] text-[#c5b7d0] max-[800px]:order-3 max-[800px]:w-full">
          made for real life connections.
        </p>
        <div className="ml-auto flex gap-4 text-[10px] text-[#c5b7d0]">
          <Link className="hover:text-[#fff4e8]" to="/privacy">
            privacy
          </Link>
          <Link className="hover:text-[#fff4e8]" to="/terms">
            terms
          </Link>
          <a className="hover:text-[#fff4e8]" href="mailto:hello@pasture.place">
            hello@pasture.place
          </a>
        </div>
      </footer>
    </div>
  )
}
