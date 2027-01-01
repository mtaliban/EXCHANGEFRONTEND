'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import { useAuth } from '@/lib/auth';
import { useI18n, useT } from '@/lib/i18n';
import { useUnreadStore } from '@/lib/unreadStore';
import { useLive } from '@/lib/liveSocket';
import { getInitial } from '@/lib/initials';
import { ConfirmHost } from '@/components/confirm';
import {
  BarChart3, Bell, BookOpen, CheckCircle2, Crown, Database, GitMerge, GraduationCap,
  Heart, LogOut, MapPin, Megaphone as MegaphoneIcon, ClipboardList,
  Phone, Settings, Target, User, Users, Wallet, Zap,
} from 'lucide-react';

// Bottom nav icons matching design spec exactly (SVG paths from design files)
function NavIcDashibodi({ size = 20, strokeWidth = 1.7 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1"/>
      <rect x="13.5" y="3.5" width="7" height="7" rx="1"/>
      <rect x="3.5" y="13.5" width="7" height="7" rx="1"/>
      <rect x="13.5" y="13.5" width="7" height="7" rx="1"/>
    </svg>
  );
}
function NavIcChangia({ size = 20, strokeWidth = 1.7 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="6" width="19" height="12" rx="2"/>
      <circle cx="12" cy="12" r="2.5"/>
      <path d="M6 9.5v5M18 9.5v5"/>
    </svg>
  );
}
function NavIcMaoni({ size = 20, strokeWidth = 1.7 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 9a2 2 0 0 1-2 2H6l-3 3V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2z"/>
      <path d="M18 9h1a2 2 0 0 1 2 2v10l-3-3h-6a2 2 0 0 1-2-2v-1"/>
    </svg>
  );
}
function NavIcWasifu({ size = 20, strokeWidth = 1.7 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="3.8"/>
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>
    </svg>
  );
}

const APP_LINKS_USER = (t: (k: string, f?: string) => string) => [
  { href: '/dashboard', label: t('nav.dashboard'), icon: NavIcDashibodi },
  { href: '/changia', label: t('nav.donate'), icon: NavIcChangia },
  { href: '/maoni', label: t('nav.feedback'), icon: NavIcMaoni },
  { href: '/wasifu', label: t('nav.profile'), icon: NavIcWasifu },
];

const USER_SIDEBAR_LINKS = [
  { href: '/wasifu#utambulisho', label: 'Utambulisho', icon: User },
  { href: '/wasifu#idara', label: 'Idara', icon: ClipboardList },
  { href: '/wasifu#kada', label: 'Kada', icon: BookOpen },
  { href: '/wasifu#elimu', label: 'Elimu', icon: GraduationCap },
  { href: '/wasifu#ngazi', label: 'Ngazi ya Mshahara', icon: BarChart3 },
  { href: '/wasifu#kituo', label: 'Kituo cha Sasa', icon: MapPin },
  { href: '/wasifu#lengo', label: 'Unakotaka Kwenda', icon: Target },
];

const APP_LINKS_ADMIN = (t: (k: string, f?: string) => string) => [
  { href: '/admin', label: t('nav.admin'), icon: BarChart3 },
  { href: '/admin/users', label: t('nav.users'), icon: Users },
  { href: '/admin/matches', label: t('nav.matches', 'Waliopata Wenzao'), icon: GitMerge },
  { href: '/admin/real-matches', label: t('nav.real_matches', 'Match za Kweli'), icon: Heart },
  { href: '/waliopata', label: 'Waliopata', icon: CheckCircle2 },
  { href: '/admin/data', label: t('nav.data'), icon: Database },
  { href: '/admin/announcements', label: t('nav.announcements'), icon: MegaphoneIcon },
  { href: '/admin/payments', label: t('nav.payments'), icon: Wallet },
  { href: '/admin/contacts', label: t('nav.contacts', 'Waliopigiana'), icon: Phone },
  { href: '/admin/feedback', label: t('nav.feedback'), icon: ClipboardList },
  { href: '/admin/settings', label: t('nav.settings', 'Mipangilio'), icon: Settings },
  { href: '/wasifu', label: t('nav.profile'), icon: User },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const t = useT();
  const routeCounts = useUnreadStore((s) => s.counts);
  const clearRoute = useUnreadStore((s) => s.clear);

  const isAdmin = (user as any)?.is_admin;
  const links = isAdmin ? APP_LINKS_ADMIN(t) : APP_LINKS_USER(t);
  const initial = getInitial(user?.full_name);

  useEffect(() => {
    if (pathname && routeCounts[pathname] > 0) clearRoute(pathname);
  }, [pathname, routeCounts, clearRoute]);

  useEffect(() => {
    useUnreadStore.getState().refresh();
    const interval = setInterval(() => useUnreadStore.getState().refresh(), 30_000);
    return () => clearInterval(interval);
  }, []);

  const [logoutConfirm, setLogoutConfirm] = useState(false);

  function doLogout() {
    logout();
    router.replace('/login');
  }

  return (
    <div className="min-h-screen" style={{ background: '#f5f6f8' }}>

      {/* ═══ DESKTOP HEADER: Banner + Nav (hidden on mobile) ═══ */}
      <div className="hidden md:block sticky top-0 z-40">
        {/* Banner */}
        <div style={{ height: 82, background: '#fff', borderBottom: '1px solid #e2e8f0', position: 'relative', overflow: 'hidden' }}>
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, maxWidth: 1300, margin: '0 auto' }}>
            <Image src="/logo.png" alt="Logo" width={62} height={62}
              style={{ borderRadius: '50%', border: '1px solid #e2e8f0', objectFit: 'contain', background: '#fff', flexShrink: 0 }} />
            <span style={{ fontFamily: "'Brush Script MT','Segoe Script',cursive", fontStyle: 'italic', color: '#0d4a8b', fontSize: 26, whiteSpace: 'nowrap' }}>
              Kubadilishana Portal
            </span>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 14, textAlign: 'center', color: '#0d4a8b', fontWeight: 800, fontSize: 14, lineHeight: 1.35, letterSpacing: '.3px', pointerEvents: 'none' }}>
            KUBADILISHANA PORTAL<br />MFUMO WA KUBADILISHANA VITUO VYA KAZI<br />KWA WATUMISHI WA UMMA
          </div>
        </div>

        {/* Nav bar — centered links + avatar */}
        <div style={{ background: '#fff', height: 52, display: 'flex', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,.08)', position: 'relative', paddingLeft: 230 }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-around', paddingLeft: 20, paddingRight: 60 }}>
            {links.slice(0, isAdmin ? links.length : 4).map((l) => {
              const active = pathname === l.href || (l.href !== '/admin' && pathname?.startsWith(l.href));
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 7, padding: '7px 14px', borderRadius: 4,
                    color: active ? '#fff' : '#0d4a8b', background: active ? '#0d4a8b' : 'transparent',
                    fontSize: 13, fontWeight: 500, letterSpacing: '.2px', textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <l.icon size={15} strokeWidth={2} style={{ flexShrink: 0 }} />
                  {l.label}
                </Link>
              );
            })}
          </div>
          {/* Avatar */}
          <div style={{ position: 'absolute', right: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <WsStatus />
            <LangToggle />
            <div
              style={{ width: 38, height: 38, borderRadius: '50%', background: '#fff', border: '2px solid #0d4a8b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0d4a8b', fontWeight: 700, fontSize: 13, flexShrink: 0 }}
              title={user?.full_name}
            >
              {initial}
            </div>
          </div>
        </div>
      </div>

      {/* ═══ MOBILE TOP BAR (md:hidden) ═══ */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-[#e2e8f0] shadow-sm"
        style={{ WebkitTransform: 'translate3d(0,0,0)', transform: 'translate3d(0,0,0)' }}>
        <div className="flex items-center gap-2.5 px-4 h-[53px]">
          <MobileTopBar links={links} user={user} onLogout={() => setLogoutConfirm(true)} />
        </div>
      </div>

      {/* ═══ MAIN CONTENT AREA ═══ */}
      <div style={{ display: 'flex', maxWidth: 1300, margin: '0 auto' }}>

        {/* ═══ DESKTOP LEFT SIDEBAR ═══ */}
        <aside className="hidden md:block flex-none" style={{ width: 230, minHeight: 'calc(100vh - 134px)', background: '#fff', borderRight: '1px solid #e2e8f0', paddingBottom: 24 }}>
          {/* Avatar area */}
          <div style={{ height: 190, background: '#e2e5ea', border: '1px solid #c8cdd4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, fontWeight: 700, color: '#0d4a8b', margin: '12px 12px 0' }}>
            {initial}
          </div>
          {/* User name + cadre */}
          <div style={{ padding: '10px 16px 0', fontWeight: 600, color: '#1a202c', fontSize: 14 }}>
            {user?.full_name}
          </div>
          {!isAdmin && (
            <div style={{ padding: '2px 16px 0', fontSize: 12, color: '#718096' }}>
              {(user as any)?.cadre_display || ''}
            </div>
          )}

          {/* Profile nav links */}
          <nav style={{ padding: '12px 8px 0' }}>
            {(isAdmin ? links : USER_SIDEBAR_LINKS).map((l) => {
              const active = isAdmin
                ? (pathname === l.href || (l.href !== '/admin' && pathname?.startsWith(l.href)))
                : pathname?.startsWith('/wasifu');
              const badge = routeCounts[l.href] || 0;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 4,
                    color: active ? '#0d4a8b' : '#2d3748', fontWeight: active ? 500 : 400, fontSize: 14,
                    textDecoration: 'none', background: active ? '#e6e9ee' : 'transparent',
                  }}
                >
                  <l.icon size={18} strokeWidth={1.7} style={{ flexShrink: 0, color: active ? '#0d4a8b' : '#4a5568' }} />
                  <span style={{ flex: 1 }}>{l.label}</span>
                  {badge > 0 && (
                    <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#c53030', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Separator + Toka */}
          <div style={{ borderTop: '1px solid #e2e8f0', margin: '8px 8px 0' }} />
          <button
            onClick={() => setLogoutConfirm(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', color: '#c53030', fontSize: 14, background: 'none', border: 'none', cursor: 'pointer', width: '100%', fontFamily: 'inherit' }}
          >
            <LogOut size={18} strokeWidth={1.7} style={{ flexShrink: 0 }} />
            {t('nav.logout')}
          </button>
        </aside>

        {/* ═══ MAIN CONTENT ═══ */}
        <main className="flex-1 min-w-0 pt-[59px] md:pt-0 pb-20 md:pb-0 page-enter">
          {children}
        </main>
      </div>

      {/* ═══ MOBILE BOTTOM NAV ═══ */}
      <MobileBottomNav pathname={pathname} isAdmin={isAdmin} />
      <ConfirmHost />

      {/* Logout confirmation modal */}
      {logoutConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(26,32,44,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 6, padding: '28px 24px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,.25)', width: '86%', maxWidth: 320 }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', border: '3px solid #fbd38d', background: '#fffaf0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: '#dd6b20', fontWeight: 800, fontSize: 36 }}>!</div>
            <div style={{ fontSize: 19, fontWeight: 700, color: '#1a202c', marginBottom: 8 }}>Unataka kutoka?</div>
            <div style={{ fontSize: 14, color: '#4a5568', marginBottom: 20, lineHeight: 1.5 }}>Utahitaji kuingia tena kwa namba yako ya simu.</div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setLogoutConfirm(false)} style={{ height: 38, padding: '0 20px', border: '1.5px solid #0d4a8b', borderRadius: 4, background: '#fff', color: '#0d4a8b', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Ghairi</button>
              <button onClick={doLogout} style={{ height: 38, padding: '0 20px', border: '1.5px solid #c53030', borderRadius: 4, background: '#c53030', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Toka</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Page titles for mobile top bar */
const TITLES: Record<string, string> = {
  '/dashboard': 'Dashibodi',
  '/waliopata': 'Waliopata Mwenzi',
  '/changia': 'Changia',
  '/maoni': 'Maoni na Malalamiko',
  '/wasifu': 'Wasifu',
  '/wasifu/hariri': 'Hariri Wasifu',
};

function MobileTopBar({ links, user, onLogout }: {
  links: { href: string; label: string; icon: any }[];
  user: any;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState<null | 'menu' | 'account'>(null);
  const pathname = usePathname();
  const t = useT();
  const initial = getInitial(user?.full_name);
  const routeCounts = useUnreadStore((s) => s.counts);

  const close = () => setOpen(null);
  const toggle = (o: 'menu' | 'account') => setOpen((x) => (x === o ? null : o));

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  const title =
    TITLES[pathname ?? ''] ??
    links.find((l) => l.href === pathname)?.label ?? '';

  return (
    <>
      <button
        onClick={() => toggle('menu')}
        aria-label="Menyu"
        aria-expanded={open === 'menu'}
        style={{ width: 36, height: 36, borderRadius: 4, border: '1px solid #d9dde3', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2d3748" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {open === 'menu' ? (
            <><path d="M18 6 6 18" /><path d="M6 6l12 12" /></>
          ) : (
            <><path d="M3 6h18M3 12h18M3 18h18" /></>
          )}
        </svg>
      </button>

      <span className="text-[15px] font-bold text-[#1a202c] truncate min-w-0 ml-2">{title}</span>
      <div className="flex-1" />

      <LangToggle />

      <button
        onClick={() => toggle('account')}
        aria-label="Akaunti"
        aria-expanded={open === 'account'}
        style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', border: '2px solid #0d4a8b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0d4a8b', fontWeight: 700, fontSize: 13, flexShrink: 0 }}
      >
        {initial}
      </button>

      {/* Mobile slide-out menu */}
      <nav
        aria-hidden={open !== 'menu'}
        style={{
          position: 'fixed', left: 0, top: 59, zIndex: 100, width: 270, maxWidth: '86vw',
          background: '#fff', border: '1px solid #e2e8f0', borderLeft: 0, borderRadius: '0 0 14px 0',
          padding: 6, boxShadow: '0 16px 40px rgba(17,24,39,.16)',
          transition: 'opacity .26s, transform .26s',
          opacity: open === 'menu' ? 1 : 0,
          transform: open === 'menu' ? 'none' : 'translateY(-10px)',
          pointerEvents: open === 'menu' ? 'auto' : 'none',
          visibility: open === 'menu' ? 'visible' : 'hidden',
        }}
      >
        {links.map((l) => {
          const active = pathname === l.href || (l.href !== '/admin' && pathname?.startsWith(l.href));
          const badge = routeCounts[l.href] || 0;
          return (
            <Link
              key={l.href}
              href={l.href}
              onClick={close}
              tabIndex={open === 'menu' ? 0 : -1}
              style={{ display: 'flex', alignItems: 'center', gap: 12, height: 46, padding: '0 10px', borderRadius: 9, fontSize: 14, fontWeight: active ? 600 : 500, color: active ? '#0d4a8b' : '#2d3748', textDecoration: 'none' }}
            >
              <span style={{ width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: active ? '#0d4a8b' : '#f1f3f6', color: active ? '#fff' : '#4a5568', flexShrink: 0 }}>
                <l.icon size={18} strokeWidth={2} />
              </span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.label}</span>
              {badge > 0 && (
                <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#c53030', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Account menu */}
      <div
        aria-hidden={open !== 'account'}
        style={{
          position: 'fixed', right: 12, top: 59, zIndex: 100, width: 250,
          background: '#fff', border: '1px solid #e2e8f0', borderRadius: '0 0 8px 8px',
          overflow: 'hidden', boxShadow: '0 16px 40px rgba(17,24,39,.16)',
          transition: 'opacity .26s, transform .26s',
          opacity: open === 'account' ? 1 : 0,
          transform: open === 'account' ? 'none' : 'translateY(-10px)',
          pointerEvents: open === 'account' ? 'auto' : 'none',
          visibility: open === 'account' ? 'visible' : 'hidden',
        }}
      >
        {/* User info header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid #edf0f3' }}>
          <span style={{ width: 38, height: 38, borderRadius: '50%', border: '2px solid #0d4a8b', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0d4a8b', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
            {initial}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#1a202c', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.full_name}</div>
            <div style={{ fontSize: 12, color: '#718096', marginTop: 1 }}>{(user as any)?.phone_primary || ''}</div>
          </div>
        </div>
        <Link href="/wasifu" onClick={close} tabIndex={open === 'account' ? 0 : -1}
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid #edf0f3', fontSize: 14, color: '#2d3748', textDecoration: 'none' }}>
          <User size={16} strokeWidth={1.7} style={{ flexShrink: 0 }} />
          Wasifu wangu
        </Link>
        <button onClick={() => { close(); onLogout(); }} tabIndex={open === 'account' ? 0 : -1}
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', fontSize: 14, color: '#c53030', background: 'none', border: 'none', cursor: 'pointer', width: '100%', fontFamily: 'inherit' }}>
          <LogOut size={16} strokeWidth={1.7} style={{ flexShrink: 0 }} />
          Toka
        </button>
      </div>

      {/* Overlay */}
      <div onClick={close}
        style={{
          position: 'fixed', inset: 0, top: 59, zIndex: 99, background: 'rgba(17,24,39,.28)',
          transition: 'opacity .2s',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
        }}
      />
    </>
  );
}

function MobileBottomNav({ pathname, isAdmin }: { pathname: string | null; isAdmin?: boolean }) {
  const t = useT();
  const routeCounts = useUnreadStore((s) => s.counts);
  const clearRoute = useUnreadStore((s) => s.clear);

  useEffect(() => {
    if (pathname && routeCounts[pathname] > 0) clearRoute(pathname);
  }, [pathname, routeCounts, clearRoute]);

  const mobileLinks = isAdmin
    ? [
        { href: '/admin', label: t('nav.admin'), icon: BarChart3 },
        { href: '/admin/users', label: t('nav.users'), icon: Users },
        { href: '/admin/matches', label: t('nav.matches', 'Waliopata Wenzao'), icon: GitMerge },
        { href: '/admin/payments', label: t('nav.payments'), icon: Wallet },
        { href: '/admin/feedback', label: t('nav.feedback_short', 'Maoni'), icon: ClipboardList },
      ]
    : [
        { href: '/dashboard', label: t('nav.dashboard'), icon: NavIcDashibodi },
        { href: '/changia', label: t('nav.donate'), icon: NavIcChangia },
        { href: '/maoni', label: t('nav.feedback_short', 'Maoni'), icon: NavIcMaoni },
        { href: '/wasifu', label: t('nav.profile'), icon: NavIcWasifu },
      ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#e2e8f0] shadow-[0_-2px_10px_rgba(0,0,0,0.05)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)', WebkitTransform: 'translate3d(0,0,0)', transform: 'translate3d(0,0,0)' }}
      aria-label="Mobile navigation"
    >
      <div className="flex items-stretch justify-around">
        {mobileLinks.map((l) => {
          const active = pathname === l.href || (l.href !== '/admin' && pathname?.startsWith(l.href));
          return (
            <Link
              key={l.href}
              href={l.href}
              className={clsx(
                'flex-1 flex flex-col items-center justify-center gap-0 pt-1 pb-2.5 min-h-[52px] transition-all duration-200 active:scale-95',
                active ? 'text-[#0d4a8b]' : 'text-[#718096]'
              )}
              style={{
                borderTop: active ? '2px solid #0d4a8b' : '2px solid transparent',
                marginTop: -1,
              }}
            >
              <div className="relative">
                <l.icon size={20} strokeWidth={active ? 2.1 : 1.7} />
                {(routeCounts[l.href] || 0) > 0 && (
                  <span className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-[#c53030] text-white text-[8px] font-bold flex items-center justify-center">
                    {routeCounts[l.href] > 9 ? '9+' : routeCounts[l.href]}
                  </span>
                )}
              </div>
              <span className="text-[9px] leading-tight text-center truncate w-full max-w-full px-0.5 mt-0.5" style={{ fontWeight: active ? 800 : 500 }}>{l.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function WsStatus() {
  const connected = useLive((s) => s.connected);
  return (
    <span
      className={clsx(
        'flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded-full border transition',
        connected ? 'bg-green-100 border-green-300 text-green-700' : 'bg-gray-100 border-gray-200 text-gray-500'
      )}
      title={connected ? 'WebSocket LIVE' : 'WebSocket haijaunganishwa'}
    >
      <span className={clsx('w-1.5 h-1.5 rounded-full', connected ? 'bg-green-500 animate-pulse' : 'bg-current')} />
      {connected ? 'LIVE' : 'OFF'}
    </span>
  );
}

function LangToggle() {
  const currentLang = useI18n((s) => s.lang);
  const setLang = useI18n((s) => s.setLang);
  return (
    <div className="flex items-center rounded border border-[#cbd5e0] overflow-hidden flex-shrink-0">
      <button
        onClick={() => setLang('sw')}
        aria-pressed={currentLang === 'sw'}
        style={{ width: 32, height: 28, border: 0, background: currentLang === 'sw' ? '#0d4a8b' : '#fff', color: currentLang === 'sw' ? '#fff' : '#0d4a8b', fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
      >SW</button>
      <button
        onClick={() => setLang('en')}
        aria-pressed={currentLang === 'en'}
        style={{ width: 32, height: 28, border: 0, background: currentLang === 'en' ? '#0d4a8b' : '#fff', color: currentLang === 'en' ? '#fff' : '#0d4a8b', fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
      >EN</button>
    </div>
  );
}
