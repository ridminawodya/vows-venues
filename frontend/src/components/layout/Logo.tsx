export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: { display: 'text-2xl', sub: 'text-xs' },
    md: { display: 'text-3xl', sub: 'text-sm' },
    lg: { display: 'text-5xl', sub: 'text-base' },
  }
  return (
    <div className="text-center select-none animate-fade-in">
      <div className={`font-display font-light tracking-wide text-[#D4AF37] ${sizes[size].display} animate-color-shift`}>
        Vows &amp; Venues
      </div>
      <div className={`font-body text-[#D4AF37] tracking-[0.25em] uppercase ${sizes[size].sub} mt-0.5`}>
        .online
      </div>
    </div>
  )
}