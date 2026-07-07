"use client";

import Link from "next/link";

function CoupleSVG() {
  return (
    <svg
      className="w-[320px] md:w-[400px] h-auto animate-float opacity-95 drop-shadow-[0_0_50px_rgba(212,175,55,0.25)]"
      viewBox="0 0 500 550"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Luxury Brand Purple & Gold Gradient */}
        <linearGradient id="logoGold" x1="100" y1="60" x2="400" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8F6F1" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9a7b3e" />
        </linearGradient>

        {/* Crisp silhouette fallback mix */}
        <linearGradient id="innerSilhouette" x1="200" y1="200" x2="300" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8F6F1" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.8" />
        </linearGradient>
      </defs>

      {/* ================= BRANDING CIRCULAR ARCH & CREST ================= */}
      {/* Outer elegant framing arc */}
      <path 
        d="M 95 280 A 165 165 0 1 1 405 280" 
        stroke="url(#logoGold)" 
        strokeWidth="2.2" 
        strokeLinecap="round" 
        fill="none" 
      />
      
      {/* Top Finial / Fleur-de-lis Motif */}
      <path 
        d="M250 65 C246 78 234 85 242 95 C246 88 248 88 250 100 C252 88 254 88 258 95 C266 85 254 78 250 65 Z" 
        fill="url(#logoGold)"
      />
      <path d="M232 90 C242 92 246 96 248 100 C240 98 234 95 232 90 Z" fill="url(#logoGold)" />
      <path d="M268 90 C258 92 254 96 252 100 C260 98 266 95 268 90 Z" fill="url(#logoGold)" />


      {/* ================= TRADITIONAL SRI LANKAN PORUWA ROOF ================= */}
      {/* Pinnacle/Spire details */}
      <path d="M250 115 L254 145 L246 145 Z" fill="url(#logoGold)" />
      <circle cx="250" cy="123" r="3" fill="url(#logoGold)" />
      <circle cx="250" cy="134" r="4.5" fill="url(#logoGold)" />

      {/* Tiered Canopy Profiles */}
      <path 
        d="M250 145 L178 215 C200 212 230 205 250 205 C270 205 300 212 322 215 Z" 
        fill="url(#logoGold)" 
      />
      {/* Sweeping valance frame */}
      <path 
        d="M168 220 Q250 204 332 220 Q348 209 358 218 Q330 198 250 198 Q170 198 142 218 Q152 209 168 220 Z" 
        fill="url(#logoGold)" 
      />
      {/* Inner detailing shade block */}
      <path d="M 175 222 Q 250 210 325 222" stroke="#1A0F2E" strokeWidth="2" fill="none" opacity="0.35"/>


      {/* ================= STRUCTURAL PILLARS ================= */}
      {/* Left Columns */}
      <rect x="175" y="222" width="10" height="130" fill="url(#logoGold)" />
      <rect x="171" y="217" width="18" height="6" rx="1" fill="url(#logoGold)" />
      <rect x="170" y="348" width="20" height="8" rx="1" fill="url(#logoGold)" />
      
      <rect x="195" y="220" width="8" height="132" fill="url(#logoGold)" opacity="0.75" />
      <rect x="192" y="215" width="14" height="6" rx="1" fill="url(#logoGold)" />
      <rect x="191" y="348" width="16" height="8" rx="1" fill="url(#logoGold)" />

      {/* Right Columns */}
      <rect x="297" y="220" width="8" height="132" fill="url(#logoGold)" opacity="0.75" />
      <rect x="294" y="215" width="14" height="6" rx="1" fill="url(#logoGold)" />
      <rect x="293" y="348" width="16" height="8" rx="1" fill="url(#logoGold)" />

      {/* Right Outer Pillar */}
      <rect x="315" y="222" width="10" height="130" fill="url(#logoGold)" />
      <rect x="311" y="217" width="18" height="6" rx="1" fill="url(#logoGold)" />
      <rect x="310" y="348" width="20" height="8" rx="1" fill="url(#logoGold)" />


      {/* ================= WEDDING COUPLE SILHOUETTES ================= */}
      <g transform="translate(0, 8)">
        {/* Kandyan Groom Profile */}
        {/* Four-cornered royal hat (Mul Enduma headwear) */}
        <path d="M221 213 C224 204 240 204 243 213 L246 221 L218 221 Z" fill="url(#innerSilhouette)" />
        <ellipse cx="232" cy="220" rx="15" ry="3.5" fill="url(#logoGold)" />
        {/* Facial profile outline */}
        <path d="M228 222 C225 226 226 233 229 236 C232 236 234 234 234 229 Z" fill="url(#innerSilhouette)" />
        {/* Broad structured ceremonial jacket and shoulders */}
        <path d="M213 247 C219 239 229 237 237 239 L243 247 L241 276 L217 276 Z" fill="url(#innerSilhouette)" />
        {/* Layered waist sash */}
        <path d="M215 276 Q229 279 243 276 L245 289 Q229 295 213 289 Z" fill="url(#innerSilhouette)" />
        {/* Full traditional skirt drape */}
        <path d="M215 289 L219 340 Q231 344 243 340 L244 289 Z" fill="url(#innerSilhouette)" />

        {/* Bride Profile (Kandyan Osariya Style) */}
        {/* Elegant low bun accented with headpiece contours */}
        <circle cx="266" cy="225" r="7.5" fill="url(#innerSilhouette)" />
        <circle cx="261" cy="221" r="2.2" fill="url(#logoGold)" />
        {/* Face profile pointing inwards */}
        <path d="M265 221 C261 224 260 228 262 233 C264 235 267 234 267 226 Z" fill="url(#innerSilhouette)" />
        {/* Slender neck & upper bodice configuration */}
        <path d="M266 233 C262 237 259 243 259 249 C259 259 267 269 265 281 Z" fill="url(#innerSilhouette)" />
        {/* Master saree pleat structure */}
        <path d="M259 249 C253 256 255 276 257 301 L277 340 C271 342 261 342 253 340 L249 292 Z" fill="url(#innerSilhouette)" />
        {/* Sweeping translucent veil / Saree Potta cascade */}
        <path 
          d="M267 225 C273 236 279 261 285 296 C289 321 293 333 295 340 C287 340 277 334 271 317 Z" 
          fill="url(#logoGold)" 
          opacity="0.45" 
        />
        
        {/* Connected center point (holding hands stance) */}
        <path d="M237 257 Q249 261 257 255" stroke="url(#logoGold)" strokeWidth="2.5" fill="none" />
      </g>


      {/* ================= TIERED BASE PEDESTAL ================= */}
      <rect x="148" y="352" width="204" height="8" rx="2" fill="url(#logoGold)" />
      <rect x="138" y="360" width="224" height="12" rx="2" fill="url(#logoGold)" />
      
      {/* Corner base scroll motifs */}
      <path d="M140 360 C132 360 130 368 138 370" stroke="url(#logoGold)" strokeWidth="2.2" fill="none" />
      <path d="M360 360 C368 360 370 368 362 370" stroke="url(#logoGold)" strokeWidth="2.2" fill="none" />


      {/* ================= BASELINE LOTUS FILIGREE FLOURISH ================= */}
      <g transform="translate(0, 4)">
        {/* Central Lotus Accent */}
        <path d="M250 385 C244 385 240 395 250 403 C260 395 256 385 250 385 Z" fill="url(#logoGold)" />
        <path d="M237 393 C243 391 245 397 250 403 C241 401 235 397 237 393 Z" fill="url(#logoGold)" />
        <path d="M263 393 C257 391 255 397 250 403 C259 401 265 397 263 393 Z" fill="url(#logoGold)" />
        
        {/* Flowing bottom vines */}
        <path d="M234 395 Q188 386 172 401 Q192 409 223 397" stroke="url(#logoGold)" strokeWidth="1.8" fill="none" />
        <path d="M266 395 Q312 386 328 401 Q308 409 277 397" stroke="url(#logoGold)" strokeWidth="1.8" fill="none" />
      </g>

      {/* Subtle organic sparks */}
      <circle cx="125" cy="190" r="1.5" fill="#D4AF37" opacity="0.5" />
      <circle cx="375" cy="190" r="1.5" fill="#D4AF37" opacity="0.5" />
    </svg>
  );
}

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-28 pb-16 px-6 md:px-16 overflow-hidden">
      {/* Decorative luxury ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#6B21A8]/20 blur-[140px] pointer-events-none animate-pulse-gold" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#D4AF37]/10 blur-[140px] pointer-events-none animate-glow-purple" />
      
      {/* Soft spinning contextual ambient frame */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none animate-rotate-slow">
        <div className="w-[650px] h-[650px] border border-dashed border-[#D4AF37] rounded-full" />
        <div className="absolute w-[850px] h-[850px] border border-[#D4AF37] rounded-full" />
      </div>

      <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        {/* Left Copy Column */}
        <div className="lg:col-span-7 flex flex-col justify-center text-center lg:text-left animate-fade-in-up">
          <p className="text-xs tracking-[0.3em] uppercase text-[#D4AF37] mb-4 font-jost font-medium animate-color-shift">
            Sri Lanka's Elite Matrimony &amp; Wedding Platform
          </p>
          <h1 className="font-cormorant font-light text-[#F8F6F1] text-4xl sm:text-5xl xl:text-6xl leading-[1.1] mb-6 hover:animate-pulse-gold">
            Where sacred <em className="italic text-[#D4AF37] animate-color-shift">vows</em> meet <br className="hidden sm:inline" />
            enchanted <em className="italic text-[#D4AF37] animate-color-shift">venues</em>.
          </h1>
          <p className="text-sm md:text-base font-light leading-relaxed max-w-xl mx-auto lg:mx-0 mb-10 text-[#F8F6F1]/60">
            Impeccably matching lineage, heritage, and values. Seamlessly orchestrate your dream celebration directly alongside vetted vendors.
          </p>
          <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
            <Link
              href="/registration/register"
              className="px-8 py-4 bg-gradient-to-r from-[#A66CFF] to-[#D4AF37] text-[#1A0F2E] text-xs font-semibold tracking-widest uppercase rounded-sm hover:shadow-[0_8px_40px_rgba(212,175,55,0.4)] hover:scale-[1.05] active:scale-[0.95] transition-all duration-300 shadow-[0_4px_30px_rgba(212,175,55,0.25)] animate-fade-in-up"
            >
              Begin Your Heritage
            </Link>
            <a
              href="#how-it-works"
              className="px-8 py-4 border border-[#D4AF37]/30 text-[#F8F6F1] text-xs font-normal tracking-widest uppercase rounded-sm transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 hover:shadow-[0_0_20px_rgba(212,175,55,0.2)]"
            >
              Explore Journey
            </a>
          </div>
        </div>

        {/* Right Art Column with Floating Animation wrapper */}
        <div className="lg:col-span-5 flex items-center justify-center animation-delay-300 animate-fade-in-up">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-tr from-[#6B21A8]/15 to-[#D4AF37]/5 rounded-full blur-3xl opacity-70 group-hover:opacity-100 transition-opacity duration-700 animate-pulse-gold" />
            <CoupleSVG />
          </div>
        </div>
      </div>
    </section>
  );
}
