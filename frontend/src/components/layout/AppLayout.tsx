'use client';
// ─── Vows & Venues — AppLayout ────────────────────────────────────────────────
// Authenticated app shell: burgundy sidebar + mobile bottom nav.

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Heart,
  Search,
  MessageCircle,
  Bell,
  Bookmark,
  User,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Gem,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/lib/auth';
import type { User as AuthUser } from '@/lib/types';

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface NavLink {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  primary?: boolean;
  adminOnly?: boolean;
}

/* ─── Sidebar Logo ────────────────────────────────────────────────────────── */
function SidebarLogo() {
  return (
    <div className="px-5 py-6 flex items-center gap-3 select-none">
      {/* Wax-seal */}
      <div
        className="seal w-10 h-10 flex-shrink-0"
        style={{ width: 40, height: 40 }}
        aria-hidden="true"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2 L12.5 7 L18 8 L14 12 L15 18 L10 15.5 L5 18 L6 12 L2 8 L7.5 7 Z"
            fill="rgba(255,255,255,0.92)"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="0.5"
          />
        </svg>
      </div>
      <div>
        <div
          className="font-serif text-white font-bold leading-tight"
          style={{ fontSize: 17, fontFamily: 'var(--font-playfair, "Playfair Display"), Georgia, serif' }}
        >
          Vows{' '}
          <span style={{ color: 'var(--brand-gold-light)' }}>&</span>{' '}
          Venues
        </div>
        <div
          className="text-white/50 font-semibold uppercase tracking-wider"
          style={{ fontSize: 9, letterSpacing: '0.12em' }}
        >
          Anonymous Matchmaking
        </div>
      </div>
    </div>
  );
}

/* ─── NavItem ────────────────────────────────────────────────────────────── */
function NavItem({
  href,
  label,
  icon,
  badge,
  primary,
  active,
  onClick,
}: NavLink & { active: boolean; onClick?: () => void }) {
  const baseStyle: React.CSSProperties = primary
    ? {
        background: 'linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0.10))',
        border: '1px solid rgba(255,255,255,0.25)',
      }
    : active
    ? {
        background: 'rgba(255,255,255,0.15)',
        borderLeft: '3px solid var(--brand-gold)',
      }
    : {};

  return (
    <Link
      href={href}
      onClick={onClick}
      className="group flex items-center gap-3 px-4 py-2.5 mx-3 rounded-xl transition-all duration-200"
      style={{
        fontSize: 13.5,
        fontWeight: active || primary ? 700 : 500,
        color: primary ? '#fff' : active ? '#fff' : 'rgba(255,255,255,0.65)',
        textDecoration: 'none',
        marginBottom: 2,
        ...baseStyle,
      }}
      onMouseEnter={(e) => {
        if (!active && !primary) {
          (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.10)';
          (e.currentTarget as HTMLElement).style.color = '#fff';
        }
      }}
      onMouseLeave={(e) => {
        if (!active && !primary) {
          (e.currentTarget as HTMLElement).style.background = 'transparent';
          (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.65)';
        }
      }}
      aria-current={active ? 'page' : undefined}
    >
      <span
        className="flex-shrink-0 transition-transform duration-200 group-hover:scale-110"
        style={{ opacity: active || primary ? 1 : 0.75 }}
      >
        {icon}
      </span>
      <span className="flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span
          className="text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-auto"
          style={{
            background: 'var(--color-danger)',
            minWidth: 18,
            textAlign: 'center',
            lineHeight: '1.3',
          }}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
      {primary && (
        <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-70 flex-shrink-0" />
      )}
    </Link>
  );
}

/* ─── User Avatar ────────────────────────────────────────────────────────── */
function UserAvatar({ name, photo }: { name: string; photo?: string }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
      style={{
        background: photo
          ? undefined
          : 'radial-gradient(circle at 35% 30%, var(--brand-burgundy-soft), var(--brand-burgundy))',
        border: '2px solid rgba(255,255,255,0.25)',
        color: '#fff',
        fontFamily: 'var(--font-playfair, "Playfair Display"), Georgia, serif',
        backgroundImage: photo ? `url(${photo})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {!photo && initials}
    </div>
  );
}

/* ─── Sidebar ────────────────────────────────────────────────────────────── */
function Sidebar({
  navLinks,
  adminLinks,
  pathname,
  user,
  onLogout,
  onClose,
}: {
  navLinks: NavLink[];
  adminLinks: NavLink[];
  pathname: string;
  user: AuthUser | null;
  onLogout: () => void;
  onClose?: () => void;
}) 
{
  const displayName =
    user?.profile?.first_name
      ? `${user.profile.first_name} ${user.profile.last_name || ''}`.trim()
      : user?.username || 'User';

  const primaryPhoto = user?.photos?.find((p) => p.is_primary)?.image;
  const completionPercent = user?.profile?.completion_percent ?? 0;

  return (
    <aside
      style={{
        background: 'linear-gradient(180deg, var(--brand-burgundy) 0%, var(--brand-burgundy-deep) 100%)',
        width: 'var(--sidebar-w)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflowY: 'auto',
        overflowX: 'hidden',
        overscrollBehavior: 'contain',
      }}
    >
      {/* Mobile close btn */}
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors"
          aria-label="Close menu"
          style={{ zIndex: 10 }}
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {/* Logo */}
      <SidebarLogo />

      {/* Divider */}
      <div className="mx-5 mb-3" style={{ height: 1, background: 'rgba(255,255,255,0.12)' }} />

      {/* Main nav */}
      <nav className="flex-1 px-0 py-1" aria-label="Main navigation">
        {/* Matches — primary CTA */}
        {navLinks.filter((l) => l.primary).map((link) => (
          <NavItem
            key={link.href}
            {...link}
            active={pathname.startsWith(link.href)}
            onClick={onClose}
          />
        ))}

        <div className="my-2 mx-4" style={{ height: 1, background: 'rgba(255,255,255,0.08)' }} />

        {/* Regular links */}
        {navLinks.filter((l) => !l.primary).map((link) => (
          <NavItem
            key={link.href}
            {...link}
            active={
              link.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(link.href)
            }
            onClick={onClose}
          />
        ))}

        {/* Admin section */}
        {adminLinks.length > 0 && (
          <>
            <div className="my-3 mx-4">
              <div
                className="text-white/35 font-bold uppercase tracking-widest"
                style={{ fontSize: 9, letterSpacing: '0.14em', marginBottom: 6 }}
              >
                Admin
              </div>
              <div style={{ height: 1, background: 'rgba(255,255,255,0.08)' }} />
            </div>
            {adminLinks.map((link) => (
              <NavItem
                key={link.href}
                {...link}
                active={pathname.startsWith(link.href)}
                onClick={onClose}
              />
            ))}
          </>
        )}
      </nav>

      {/* Profile completion ring */}
      {completionPercent < 100 && (
        <div
          className="mx-4 mb-3 p-3 rounded-xl"
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Gem className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--brand-gold-light)' }} />
            <span className="text-white/70 font-semibold" style={{ fontSize: 11 }}>
              Profile Strength
            </span>
            <span
              className="ml-auto font-bold"
              style={{ fontSize: 11, color: 'var(--brand-gold-light)' }}
            >
              {completionPercent}%
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.15)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${completionPercent}%`,
                background: 'linear-gradient(90deg, var(--brand-gold-deep), var(--brand-gold-light))',
              }}
            />
          </div>
        </div>
      )}

      {/* User footer */}
      <div
        className="mx-4 mb-4 p-3 rounded-xl"
        style={{
          background: 'rgba(0,0,0,0.18)',
          border: '1px solid rgba(255,255,255,0.10)',
        }}
      >
        <div className="flex items-center gap-3">
          <UserAvatar name={displayName} photo={primaryPhoto} />
          <div className="flex-1 min-w-0">
            <div
              className="text-white font-semibold truncate"
              style={{ fontSize: 13 }}
            >
              {displayName}
            </div>
            <div
              className="text-white/45 truncate"
              style={{ fontSize: 11 }}
            >
              {user?.email}
            </div>
          </div>
          <button
            onClick={onLogout}
            className="text-white/40 hover:text-white transition-colors duration-150 ml-1 flex-shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

/* ─── Mobile Bottom Nav ──────────────────────────────────────────────────── */
function MobileBottomNav({
  links,
  pathname,
}: {
  links: NavLink[];
  pathname: string;
}) {
  const visibleLinks = links.slice(0, 5); // Show max 5 on mobile
  return (
    <nav
      className="mobile-bottom-nav"
      aria-label="Mobile navigation"
      style={{ justifyContent: 'space-around' }}
    >
      {visibleLinks.map((link) => {
        const isActive =
          link.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className="mob-nav-btn"
            style={isActive ? { color: 'var(--color-primary)' } : {}}
            aria-current={isActive ? 'page' : undefined}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 24,
                height: 24,
                position: 'relative',
              }}
            >
              {link.icon}
              {link.badge !== undefined && link.badge > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -3,
                    right: -5,
                    background: 'var(--color-danger)',
                    color: '#fff',
                    fontSize: 9,
                    fontWeight: 800,
                    borderRadius: 999,
                    minWidth: 14,
                    height: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1.5px solid var(--color-background)',
                  }}
                >
                  {link.badge > 9 ? '9+' : link.badge}
                </span>
              )}
            </span>
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ─── AppLayout ──────────────────────────────────────────────────────────── */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth, isAdmin } = useAuthStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleLogout = () => {
    clearAuth();
    router.replace('/login');
  };

  /* Icon sizes */
  const sz = 16;

  const mainNavLinks: NavLink[] = [
    {
      href: '/matches',
      label: 'My Matches',
      icon: <Heart className={`w-[${sz}px] h-[${sz}px]`} size={sz} />,
      primary: true,
    },
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={sz} />,
    },
    {
      href: '/search',
      label: 'Search',
      icon: <Search size={sz} />,
    },
    {
      href: '/messages',
      label: 'Messages',
      icon: <MessageCircle size={sz} />,
    },
    {
      href: '/notifications',
      label: 'Notifications',
      icon: <Bell size={sz} />,
    },
    {
      href: '/favorites',
      label: 'Favorites',
      icon: <Bookmark size={sz} />,
    },
    {
      href: '/profile',
      label: 'My Profile',
      icon: <User size={sz} />,
    },
    {
      href: '/settings',
      label: 'Settings',
      icon: <Settings size={sz} />,
    },
  ];

  const adminNavLinks: NavLink[] = isAdmin()
    ? [
        {
          href: '/admin',
          label: 'Admin Panel',
          icon: <ShieldCheck size={sz} />,
          adminOnly: true,
        },
      ]
    : [];

  /* Display name */
  const displayName =
    user?.profile?.first_name
      ? `${user.profile.first_name} ${user.profile.last_name || ''}`.trim()
      : user?.username || 'User';

  const primaryPhoto = user?.photos?.find((p) => p.is_primary)?.image;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-background)' }}>
      {/* ─── Top header (mobile hamburger + desktop brand strip) ─── */}
      <header
        className="site-header"
        role="banner"
        style={{ zIndex: 60 }}
      >
        <div className="header-inner">
          {/* Mobile hamburger */}
          <button
            className="icon-btn md:hidden"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileSidebarOpen}
          >
            <Menu className="w-[17px] h-[17px]" />
          </button>

          {/* Logo (visible on mobile, hidden on desktop where sidebar shows it) */}
          <Link href="/dashboard" className="logo-lockup md:hidden" aria-label="Vows & Venues home">
            <div className="seal w-8 h-8" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 2 L12.5 7 L18 8 L14 12 L15 18 L10 15.5 L5 18 L6 12 L2 8 L7.5 7 Z"
                  fill="rgba(255,255,255,0.92)"
                  stroke="rgba(255,255,255,0.3)"
                  strokeWidth="0.5"
                />
              </svg>
            </div>
            <div>
              <div className="logo-wordmark">
                Vows <span style={{ color: 'var(--brand-gold-deep)' }}>&</span> Venues
              </div>
            </div>
          </Link>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Right: notifications + avatar */}
          <div className="header-actions">
            <Link href="/notifications" className="icon-btn" aria-label="Notifications" title="Notifications">
              <Bell className="w-[17px] h-[17px]" />
            </Link>
            <Link href="/profile" className="profile-chip" aria-label="View your profile">
              <div className="chip-avatar" aria-hidden="true">
                {primaryPhoto ? (
                  <img
                    src={primaryPhoto}
                    alt={displayName}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  displayName.slice(0, 2).toUpperCase()
                )}
              </div>
              <span className="hidden sm:inline max-w-[100px] truncate">
                {displayName.split(' ')[0]}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Body: sidebar + main ─── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ─── Desktop sidebar ─── */}
        <div
          className="hidden md:flex flex-col flex-shrink-0"
          style={{
            width: 'var(--sidebar-w)',
            position: 'sticky',
            top: 64,
            height: 'calc(100vh - 64px)',
          }}
        >
          <Sidebar
            navLinks={mainNavLinks}
            adminLinks={adminNavLinks}
            pathname={pathname}
            user={user}
            onLogout={handleLogout}
          />
        </div>

        {/* ─── Mobile drawer overlay ─── */}
        {mobileSidebarOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-50 md:hidden"
              style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(2px)' }}
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
            {/* Drawer */}
            <div
              className="fixed inset-y-0 left-0 z-50 md:hidden flex flex-col"
              style={{
                width: 'var(--sidebar-w)',
                animation: 'fadeInUp 200ms var(--ease-standard) forwards',
              }}
            >
              <Sidebar
                navLinks={mainNavLinks}
                adminLinks={adminNavLinks}
                pathname={pathname}
                user={user}
                onLogout={handleLogout}
                onClose={() => setMobileSidebarOpen(false)}
              />
            </div>
          </>
        )}

        {/* ─── Main content ─── */}
        <main
          id="main-content"
          className="flex-1 min-w-0 overflow-y-auto"
          style={{ padding: '28px 28px 60px', maxWidth: '100%' }}
        >
          <div style={{ maxWidth: 1024, margin: '0 auto' }}>
            {children}
          </div>
        </main>
      </div>

      {/* ─── Mobile bottom nav ─── */}
      <MobileBottomNav
        links={mainNavLinks.filter((l) => !l.primary).concat(mainNavLinks.filter((l) => l.primary))}
        pathname={pathname}
      />
    </div>
  );
}
