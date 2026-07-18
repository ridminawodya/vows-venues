import Image from 'next/image'

export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: { display: 'text-xl', sub: 'text-[10px]', badge: 'h-10 w-10' },
    md: { display: 'text-2xl', sub: 'text-xs', badge: 'h-11 w-11' },
    lg: { display: 'text-4xl', sub: 'text-sm', badge: 'h-14 w-14' },
  }
  return (
    <div className="flex items-center gap-3 select-none">
      <Image
        src="/images/applogo.png"
        alt="Vows and Venues"
        width={40}
        height={40}
        className={`${sizes[size].badge} rounded-full object-cover shadow-[0_12px_30px_rgba(230,56,136,0.22)]`}
        priority
      />
      <div className="leading-none">
        <div className={`font-serif font-semibold tracking-wide text-[#5e1f47] ${sizes[size].display}`}>
          Vows &amp; Venues
        </div>
        <div className={`font-sans text-[#aa4d8f] tracking-[0.22em] uppercase ${sizes[size].sub} mt-1`}>
          .online
        </div>
      </div>
    </div>
  )
}