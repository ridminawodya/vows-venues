import Link from "next/link";

const links = ["Privacy", "Terms", "Contact", "Vendors"];

export default function Footer() {
  return (
    <footer
      className="flex flex-col md:flex-row items-center justify-between gap-4 px-8 md:px-16 py-8 bg-[#FFF8F5] border-t"
      style={{ borderColor: "rgba(230,126,122,0.2)" }}
    >
      <span className="font-cormorant text-xl text-[#E67E7A]">Vows &amp; Venues</span>

      <div className="flex gap-6">
        {links.map((l) => (
          <Link
            key={l}
            href="#"
            className="text-[0.7rem] transition-colors duration-200 hover:text-[#E67E7A]"
            style={{ color: "rgba(46,46,46,0.5)" }}
          >
            {l}
          </Link>
        ))}
      </div>

      <p className="text-[0.7rem]" style={{ color: "rgba(46,46,46,0.4)" }}>
        © 2026 Vows&amp;Venues.online · All rights reserved
      </p>
    </footer>
  );
}
