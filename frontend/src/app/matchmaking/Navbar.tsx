"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Home, SlidersHorizontal, Star } from "lucide-react";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/matchmaking/preferences", label: "Preferences", icon: SlidersHorizontal },
  { href: "/matchmaking/horoscope", label: "Horoscope", icon: Star },
  { href: "/matchmaking/matches", label: "Matches", icon: Heart },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="bg-white border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Image
            src="/images/applogo.png"
            alt="Vows & Venues Logo"
            width={38}
            height={38}
            className="h-[38px] w-[38px] rounded-full object-cover"
            priority
          />
          <div className="leading-tight">
            <p className="font-serif text-lg font-semibold text-[#5e1f47]">Vows &amp; Venues</p>
            <p className="text-[10px] tracking-[0.25em] uppercase text-[#cc2d71]">.ONLINE</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 text-sm pb-1 border-b-2 transition-colors ${
                  active
                    ? "text-brand-700 border-brand-700 font-medium"
                    : "text-stone-500 border-transparent hover:text-stone-800"
                }`}
              >
                <Icon size={15} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}