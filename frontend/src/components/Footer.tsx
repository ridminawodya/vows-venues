import Link from "next/link";

const links = ["Privacy", "Terms", "Contact", "Vendors"];

export default function Footer() {
  return (
    <footer
      className="flex flex-col md:flex-row items-center justify-between gap-4 px-8 md:px-16 py-8 bg-[#FCFBF7] border-t"
      style={{ borderColor: "rgba(198,161,91,0.25)" }}
    >
      <span className="font-cormorant text-xl text-[#651D32]">Vows &amp; Venues</span>

      <div className="flex gap-6">
        {links.map((l) => (
          <Link
            key={l}
            href="#"
            className="text-[0.7rem] transition-colors duration-200 hover:text-[#651D32]"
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
