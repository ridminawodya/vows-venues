import Link from "next/link";

const links = ["Privacy", "Terms", "Contact", "Vendors"];

export default function Footer() {
  return (
    <footer
      className="flex flex-col md:flex-row items-center justify-between gap-4 px-8 md:px-16 py-8 bg-[#1A0F2E] border-t"
      style={{ borderColor: "rgba(212,175,55,0.15)" }}
    >
      <span className="font-cormorant text-xl text-[#D4AF37]">Vows &amp; Venues</span>

      <div className="flex gap-6">
        {links.map((l) => (
          <Link
            key={l}
            href="#"
            className="text-[0.7rem] transition-colors duration-200 hover:text-[#D4AF37]"
            style={{ color: "rgba(253,248,240,0.4)" }}
          >
            {l}
          </Link>
        ))}
      </div>

      <p className="text-[0.7rem]" style={{ color: "rgba(253,248,240,0.3)" }}>
        © 2026 Vows&amp;Venues.online · All rights reserved
      </p>
    </footer>
  );
}
