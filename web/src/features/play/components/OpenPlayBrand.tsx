import { Link } from 'react-router-dom'

export function OpenPlayBrand() {
  return (
    <Link to="/play" className="inline-flex items-center gap-2 text-[#41624b] no-underline">
      <span className="flex h-7 items-center gap-2 sm:h-6">
        <span className="font-mono text-xs font-medium uppercase tracking-[0.05em]">Open Play</span>
        <span aria-hidden="true" className="text-[16px] text-[#a2a69b]">
          |
        </span>
      </span>
      <span className="flex h-7 items-center gap-1 sm:h-6">
        <span className="text-xs text-[#72786d]">powered by</span>
        <span className="-mt-0.5 text-[20px] font-extrabold tracking-[-0.1em] sm:text-[17px]" style={{ lineHeight: 1 }}>
          pasture
        </span>
      </span>
    </Link>
  )
}
