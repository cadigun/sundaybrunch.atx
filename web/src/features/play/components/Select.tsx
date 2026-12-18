import type { SelectHTMLAttributes } from 'react'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { textSize?: 'sm' | 'xs' }

export function Select({ className = '', children, textSize = 'sm', ...props }: SelectProps) {
  return (
    <span className="relative block">
      <select
        {...props}
        className={`h-10 w-full appearance-none rounded-[3px] border border-[#d5d8ce] bg-white py-0 pl-3 pr-10
          ${textSize === 'xs' ? 'text-xs' : 'text-sm'} text-[#20251f] outline-none focus:border-[#41624b]
          disabled:bg-[#f4f4ee] ${className}`}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#62685e]"
      >
        <path
          d="m5 7.5 5 5 5-5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
    </span>
  )
}
