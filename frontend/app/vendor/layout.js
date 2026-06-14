import Link from "next/link";

const navItems = [
  { href: "/vendor", label: "Overview", emoji: "🏠" },
  { href: "/vendor/packages", label: "Packages", emoji: "📦" },
  { href: "/vendor/availability", label: "Availability", emoji: "📅" },
  { href: "/vendor/portfolio", label: "Portfolio", emoji: "🖼️" },
];

export default function VendorLayout({ children }) {
  return (
    <div className="min-h-screen flex" style={{ background: "#fdfaf6" }}>
      {/* ── SIDEBAR ── */}
      <aside
        className="w-64 min-h-screen flex flex-col py-8 px-4 fixed left-0 top-0 bottom-0"
        style={{
          background: "white",
          borderRight: "1px solid rgba(223, 82, 52, 0.1)",
          boxShadow: "4px 0 24px rgba(0,0,0,0.04)",
        }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2 px-3 mb-10">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold text-white"
            style={{ background: "linear-gradient(135deg, #df5234, #c43d22)" }}
          >
            V
          </div>
          <div>
            <div className="font-serif font-bold text-sm" style={{ color: "#2d1f1a" }}>
              Vendor Panel
            </div>
            <div className="text-xs" style={{ color: "#a07060" }}>
              Vows &amp; Vines
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-item flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all"
              style={{ color: "#6b4c3b" }}
            >
              <span className="text-lg">{item.emoji}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all hover:bg-red-50"
          style={{ color: "#e11d48" }}
        >
          <span className="text-lg">🚪</span>
          Logout
        </Link>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main className="flex-1 ml-64 min-h-screen p-8 md:p-10">
        {children}
      </main>
    </div>
  );
}
