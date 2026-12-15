type MediaSlotProps = {
  className: string
  src: string
  alt: string
  imageClassName?: string
  video?: boolean
}

export const MediaSlot = ({ className, src, alt, imageClassName = '', video = false }: MediaSlotProps) => (
  <div
    className={`absolute grid place-items-center overflow-hidden border border-[rgba(255,244,232,0.2)]
      text-[rgba(40,27,55,0.76)] ${className}`}
  >
    <img className={`absolute inset-0 size-full object-cover ${imageClassName}`} src={src} alt={alt} />
    <span
      className={`pointer-events-none absolute inset-0
        bg-[linear-gradient(140deg,rgba(33,26,47,0.16),transparent_48%,rgba(33,26,47,0.2))]`}
    />
    {video && (
      <span
        className={`absolute bottom-[22px] right-6 z-[3] grid size-[38px] place-items-center rounded-full bg-[#fff4e8]
        pl-0.5 text-[11px] text-[#211a2f]`}
      >
        ▶
      </span>
    )}
  </div>
)
