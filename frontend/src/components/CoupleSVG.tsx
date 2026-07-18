"use client";

export default function CoupleSVG() {
  return (
    <svg
      className="w-[300px] md:w-[380px] h-auto animate-float opacity-95 drop-shadow-[0_0_30px_rgba(230,126,122,0.2)]"
      viewBox="0 0 500 550"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Luxury Purple & Gold Gradients */}
        <linearGradient id="goldGlow" x1="0" y1="0" x2="500" y2="550" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8C8BE" />
          <stop offset="50%" stopColor="#E67E7A" />
          <stop offset="100%" stopColor="#C85D5D" />
        </linearGradient>
        
        <linearGradient id="silhouetteGrad" x1="200" y1="200" x2="300" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8C8BE" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#E67E7A" stopOpacity="0.75" />
        </linearGradient>
      </defs>

      {/* ================= BACKGROUND ELEMENTS ================= */}
      {/* Outer circular frame border */}
      <path 
        d="M 90 270 A 170 170 0 1 1 410 270" 
        stroke="url(#goldGlow)" 
        strokeWidth="2" 
        strokeLinecap="round" 
        fill="none" 
        opacity="0.8"
      />
      
      {/* Top Crest / Finial (Fleur-de-lis / Lotus point hybrid) */}
      <path 
        d="M250 65 C246 78 234 85 242 95 C246 88 248 88 250 100 C252 88 254 88 258 95 C266 85 254 78 250 65 Z" 
        fill="url(#goldGlow)"
      />
      <path 
        d="M232 90 C242 92 246 96 248 100 C240 98 234 95 232 90 Z" 
        fill="url(#goldGlow)"
      />
      <path 
        d="M268 90 C258 92 254 96 252 100 C260 98 266 95 268 90 Z" 
        fill="url(#goldGlow)"
      />

      {/* ================= THE TRADITIONAL ROOF (PORUWA) ================= */}
      {/* Top spire/pinnacle */}
      <path d="M250 115 L253 145 L247 145 Z" fill="url(#goldGlow)" />
      <circle cx="250" cy="125" r="3" fill="url(#goldGlow)" />
      <circle cx="250" cy="135" r="4" fill="url(#goldGlow)" />

      {/* Multi-tiered roof contours */}
      <path 
        d="M250 145 L180 215 C200 212 230 205 250 205 C270 205 300 212 320 215 Z" 
        fill="url(#goldGlow)" 
      />
      {/* Lower roof trim & swooping eaves */}
      <path 
        d="M170 220 Q250 205 330 220 Q345 210 355 218 Q330 200 250 200 Q170 200 145 218 Q155 210 170 220 Z" 
        fill="url(#goldGlow)" 
        opacity="0.9"
      />
      {/* Ornate under-roof pattern strip */}
      <path d="M 175 222 Q 250 210 325 222" stroke="#2E2E2E" strokeWidth="2" fill="none" opacity="0.2"/>

      {/* ================= PILLARS ================= */}
      {/* Left Outer Pillar */}
      <rect x="175" y="222" width="10" height="130" fill="url(#goldGlow)" opacity="0.8" />
      <rect x="172" y="218" width="16" height="6" rx="1" fill="url(#goldGlow)" />
      <rect x="171" y="348" width="18" height="8" rx="1" fill="url(#goldGlow)" />
      
      {/* Left Inner Pillar */}
      <rect x="195" y="220" width="8" height="132" fill="url(#goldGlow)" opacity="0.6" />
      <rect x="192" y="216" width="14" height="5" rx="1" fill="url(#goldGlow)" />
      <rect x="191" y="348" width="16" height="8" rx="1" fill="url(#goldGlow)" />

      {/* Right Inner Pillar */}
      <rect x="297" y="220" width="8" height="132" fill="url(#goldGlow)" opacity="0.6" />
      <rect x="294" y="216" width="14" height="5" rx="1" fill="url(#goldGlow)" />
      <rect x="293" y="348" width="16" height="8" rx="1" fill="url(#goldGlow)" />

      {/* Right Outer Pillar */}
      <rect x="315" y="222" width="10" height="130" fill="url(#goldGlow)" opacity="0.8" />
      <rect x="312" y="218" width="16" height="6" rx="1" fill="url(#goldGlow)" />
      <rect x="311" y="348" width="18" height="8" rx="1" fill="url(#goldGlow)" />

      {/* ================= THE WEDDING COUPLE ================= */}
      <g transform="translate(0, 10)">
        {/* Groom (Left Side - Traditional Kandyan Attire Silhouette) */}
        {/* Multi-cornered royal hat (Four-cornered hat profile) */}
        <path d="M222 212 C225 204 241 204 244 212 L246 220 L220 220 Z" fill="url(#silhouetteGrad)" />
        <ellipse cx="233" cy="219" rx="14" ry="3" fill="url(#goldGlow)" />
        {/* Head & Profile */}
        <path d="M228 221 C225 225 227 232 230 235 C233 235 235 233 235 228 Z" fill="url(#silhouetteGrad)" />
        {/* Broad structured shoulders & jacket (Mul Enduma silhouette) */}
        <path d="M214 246 C220 238 230 236 238 238 L244 246 L242 275 L218 275 Z" fill="url(#silhouetteGrad)" />
        {/* Traditional sash & waist frills */}
        <path d="M216 275 Q230 278 244 275 L246 288 Q230 294 214 288 Z" fill="url(#silhouetteGrad)" />
        {/* Lower skirt cloth (Tuppotiya) */}
        <path d="M216 288 L220 338 Q232 342 244 338 L245 288 Z" fill="url(#silhouetteGrad)" opacity="0.95" />

        {/* Bride (Right Side - Kandyan Osariya / Saree Style Silhouette) */}
        {/* Hair bun with traditional headpiece outline */}
        <circle cx="265" cy="224" r="7" fill="url(#silhouetteGrad)" />
        <circle cx="260" cy="220" r="2" fill="url(#goldGlow)" />
        {/* Face Profile facing left */}
        <path d="M264 220 C260 223 259 227 261 232 C263 234 266 233 266 225 Z" fill="url(#silhouetteGrad)" />
        {/* Elegant neck and torso */}
        <path d="M265 232 C261 236 258 242 258 248 C258 258 266 268 264 280 Z" fill="url(#silhouetteGrad)" />
        {/* Saree body contour */}
        <path d="M258 248 C252 255 254 275 256 300 L276 338 C270 340 260 340 252 338 L248 290 Z" fill="url(#silhouetteGrad)" />
        {/* Graceful cascading veil / Saree Potta trail */}
        <path 
          d="M266 224 C272 235 278 260 284 295 C288 320 292 332 294 338 C286 338 276 332 270 315 Z" 
          fill="url(#goldGlow)" 
          opacity="0.4" 
        />
        
        {/* Unified Moment: Holding Hands / Ring Exchange stance */}
        <path d="M238 256 Q250 260 258 254" stroke="url(#goldGlow)" strokeWidth="2.5" fill="none" />
      </g>

      {/* ================= BASE / PEDESTAL ================= */}
      {/* Tiered steps of the Poruwa structure */}
      <rect x="150" y="352" width="200" height="8" rx="2" fill="url(#goldGlow)" />
      <rect x="140" y="360" width="220" height="12" rx="2" fill="url(#goldGlow)" opacity="0.9" />
      
      {/* Decorative curlicue anchors on base sides */}
      <path d="M142 360 C134 360 132 368 140 370" stroke="url(#goldGlow)" strokeWidth="2" fill="none" />
      <path d="M358 360 C366 360 368 368 360 370" stroke="url(#goldGlow)" strokeWidth="2" fill="none" />

      {/* ================= LOWER FLOURISH / FILIGREE ================= */}
      <g transform="translate(0, 5)">
        {/* Central Lotus Motif under base */}
        <path d="M250 384 C244 384 240 394 250 402 C260 394 256 384 250 384 Z" fill="url(#goldGlow)" />
        <path d="M238 392 C244 390 246 396 250 402 C242 400 236 396 238 392 Z" fill="url(#goldGlow)" />
        <path d="M262 392 C256 390 254 396 250 402 C258 400 264 396 262 392 Z" fill="url(#goldGlow)" />
        
        {/* Symmetric Swirling Vines */}
        <path d="M235 394 Q190 385 175 400 Q195 408 225 396" stroke="url(#goldGlow)" strokeWidth="1.5" fill="none" />
        <path d="M265 394 Q310 385 325 400 Q305 408 275 396" stroke="url(#goldGlow)" strokeWidth="1.5" fill="none" />
      </g>

      {/* Ambient Sparkles */}
      <circle cx="130" cy="180" r="1.5" fill="#E67E7A" opacity="0.6" />
      <circle cx="370" cy="180" r="1.5" fill="#E67E7A" opacity="0.6" />
      <circle cx="250" cy="36"   r="2"   fill="#E67E7A" opacity="0.5" />
    </svg>
  );
}
