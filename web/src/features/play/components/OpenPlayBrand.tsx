import { Link } from 'react-router-dom'

export function OpenPlayBrand() {
  return (
    <Link
      to="/play"
      className="inline-flex items-center gap-2 text-[#41624b] no-underline"
    >
      <span className="flex h-6 items-center gap-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em]">
          Open Play
        </span>
        <span aria-hidden="true" className="text-[10px] text-[#a2a69b]">
          |
        </span>
      </span>
      <span className="flex h-6 items-center gap-1">
        <span className="text-[9px] text-[#72786d]">powered by</span>
        <span
          className="-mt-0.5 text-[17px] font-extrabold tracking-[-0.1em]"
          style={{ lineHeight: 1 }}
        >
          pasture
        </span>
      </span>
    </Link>
  )
}
