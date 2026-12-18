import { Link } from 'react-router-dom'

export function OpenPlayBrand() {
  return (
    <Link
      to="/play"
      className="inline-flex items-center gap-2 text-[#41624b] no-underline"
    >
      <span className="flex h-7 items-center gap-2 sm:h-6">
        <span className="font-mono text-[12px] font-medium uppercase tracking-[0.14em] sm:text-[10px]">
          Open Play
        </span>
        <span aria-hidden="true" className="text-[12px] text-[#a2a69b] sm:text-[10px]">
          |
        </span>
      </span>
      <span className="flex h-7 items-center gap-1 sm:h-6">
        <span className="text-[10px] text-[#72786d] sm:text-[9px]">powered by</span>
        <span
          className="-mt-0.5 text-[20px] font-extrabold tracking-[-0.1em] sm:text-[17px]"
          style={{ lineHeight: 1 }}
        >
          pasture
        </span>
      </span>
    </Link>
  )
}
