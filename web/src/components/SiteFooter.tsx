import { Link } from 'react-router-dom'

type SiteFooterProps = {
  brandColor: string
  mutedColor: string
  containerClassName: string
  homeHref?: string
  footerClassName?: string
}

export function SiteFooter({
  brandColor,
  mutedColor,
  containerClassName,
  homeHref = '/',
  footerClassName = '',
}: SiteFooterProps) {
  return (
    <footer className={`w-full ${footerClassName}`}>
      <div
        className={`mx-auto flex min-h-[120px] items-center justify-between gap-6 py-6 max-[800px]:min-h-[145px]
          max-[800px]:flex-wrap max-[800px]:gap-x-6 max-[800px]:gap-y-3 max-[800px]:py-[25px] ${containerClassName}`}
      >
        <div className="flex items-center gap-4">
          <Link
            className="-mt-0.5 flex h-[25px] items-center text-[25px] font-extrabold tracking-[-0.1em] no-underline"
            style={{ color: brandColor, lineHeight: 1 }}
            to={homeHref}
          >
            pasture
          </Link>
          <p className="m-0 flex h-[25px] items-center text-[11px]" style={{ color: mutedColor }}>
            made for real life connections.
          </p>
        </div>
        <div
          className={`ml-auto flex h-[25px] items-center gap-4 text-[10px] max-[560px]:ml-0 max-[560px]:w-full
            max-[560px]:justify-between`}
        >
          <Link className="hover:opacity-70" style={{ color: mutedColor }} to="/privacy">
            privacy
          </Link>
          <Link className="hover:opacity-70" style={{ color: mutedColor }} to="/terms">
            terms
          </Link>
          <a className="hover:opacity-70" style={{ color: mutedColor }} href="mailto:hello@pasture.place">
            hello@pasture.place
          </a>
        </div>
      </div>
    </footer>
  )
}
