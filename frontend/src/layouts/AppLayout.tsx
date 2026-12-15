import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  LogOut,
  Menu,
  MessageSquare,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { FloatingHelp } from '../components/FloatingHelp.tsx';
import { SiteFooter } from '../components/SiteFooter.tsx';
import { LinkButton, Button } from '../components/ui/Button.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useRealtime } from '../context/RealtimeContext.tsx';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { t } = useTranslation('common');
  const { user, logout } = useAuth();
  const { unreadMessages } = useRealtime();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const authRoutes = ['/login', '/register', '/forgot-password', '/reset-password'];
  const isAuthRoute = authRoutes.includes(location.pathname);
  const hideFooter =
    location.pathname === '/search' ||
    location.pathname.startsWith('/rides/') ||
    location.pathname.startsWith('/driver') ||
    location.pathname.startsWith('/messages') ||
    location.pathname.startsWith('/bookings') ||
    location.pathname.startsWith('/profile') ||
    location.pathname.startsWith('/admin') ||
    isAuthRoute;

  useEffect(() => {
    setMenuOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.pathname]);

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition-colors ${
      isActive
        ? 'bg-[#0e0f12] text-white shadow-[0_6px_20px_-12px_rgba(15,23,42,0.5)]'
        : 'text-[#42546f] hover:bg-white/70 hover:text-[var(--color-text)]'
    }`;

  const navLinks = (
    <>
      <NavLink to="/" end className={navLinkClass}>
        {t('nav.home')}
      </NavLink>
      <NavLink to="/search" className={navLinkClass}>
        {t('nav.discover')}
      </NavLink>
      {user ? (
        <>
          <NavLink to="/bookings" className={navLinkClass}>
            {t('nav.myBookings')}
          </NavLink>
          <NavLink to="/messages" className={navLinkClass}>
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('nav.messages')}</span>
            {unreadMessages > 0 ? (
              <span className="inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 text-[10px] font-semibold rounded-full bg-sky-500 text-white">
                {unreadMessages}
              </span>
            ) : null}
          </NavLink>
        </>
      ) : null}
      {user?.role === 'DRIVER' || user?.role === 'ADMIN' ? (
        <NavLink to="/driver" className={navLinkClass}>
          {t('nav.driverPortal')}
        </NavLink>
      ) : null}
      {user?.role === 'ADMIN' ? (
        <NavLink to="/admin" className={navLinkClass}>
          {t('nav.adminPanel')}
        </NavLink>
      ) : null}
    </>
  );

  const dropdownItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-[#0e0f12] text-white'
        : 'text-ink/80 hover:bg-slate-100 hover:text-ink'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-text)]">
      {isAuthRoute ? null : (
        <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
          <div className="mx-auto max-w-7xl">
            <div
              className={`flex items-center justify-between gap-2 rounded-full border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.82)_0%,rgba(207,228,255,0.9)_100%)] py-1.5 pl-3 pr-1.5 backdrop-blur-xl transition-shadow sm:pl-4 ${
                menuOpen
                  ? 'shadow-[0_18px_50px_-22px_rgba(22,40,77,0.35)]'
                  : 'shadow-[0_10px_35px_-22px_rgba(22,40,77,0.28)]'
              }`}
            >
              <Link to="/" className="inline-flex shrink-0 items-center gap-2 focus-visible:outline-none">
                <BrandLogo variant="transparent" size="header" />
              </Link>

              <nav className="hidden lg:flex items-center gap-0.5">
                {navLinks}
              </nav>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {user ? (
                  <div className="relative hidden sm:block" ref={profileMenuRef}>
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen((open) => !open)}
                      aria-expanded={profileMenuOpen}
                      aria-haspopup="menu"
                      className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 py-0.5 pl-0.5 pr-2.5 text-[12px] font-medium text-[var(--color-text)] transition hover:bg-white cursor-pointer"
                    >
                      <span className="relative grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-[#d9e9ff] text-[#16284d]">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.fullName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="max-w-[120px] truncate">{user.fullName}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-ink/55 transition-transform ${
                          profileMenuOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence>
                      {profileMenuOpen ? (
                        <motion.div
                          role="menu"
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-black/[0.08] bg-white p-2 shadow-[0_22px_50px_-18px_rgba(15,23,42,0.3)]"
                        >
                          <div className="px-3 py-2 border-b border-black/[0.06] mb-1.5">
                            <p className="text-xs font-semibold text-ink truncate">{user.fullName}</p>
                            <p className="text-[11px] text-ink/55 truncate">{user.email}</p>
                          </div>

                          <div className="flex flex-col gap-0.5">
                            <NavLink to="/profile" className={dropdownItemClass}>
                              <span className="inline-flex items-center gap-2.5">
                                <User className="h-4 w-4" aria-hidden="true" />
                                <span>{t('nav.profile')}</span>
                              </span>
                            </NavLink>
                          </div>

                          <div className="mt-1.5 pt-1.5 border-t border-black/[0.06]">
                            <button
                              type="button"
                              onClick={handleLogout}
                              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <LogOut className="h-4 w-4" aria-hidden="true" />
                              <span>{t('nav.logout')}</span>
                            </button>
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                ) : (
                  <>
                    <span className="hidden sm:inline-flex">
                      <LinkButton to="/login" variant="secondary" size="sm">
                        {t('nav.login')}
                      </LinkButton>
                    </span>
                    <span className="hidden sm:inline-flex">
                      <LinkButton to="/register" size="sm">
                        {t('nav.register')}
                      </LinkButton>
                    </span>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-label="Menu"
                  aria-expanded={menuOpen}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/80 bg-white/60 text-[var(--color-text)] transition hover:bg-white lg:hidden"
                >
                  {menuOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {menuOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={{ duration: 0.18 }}
                  className="mt-2 overflow-hidden rounded-[28px] border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.95)_0%,rgba(234,243,255,0.97)_100%)] p-3 shadow-[0_20px_50px_-22px_rgba(22,40,77,0.32)] backdrop-blur-xl lg:hidden"
                >
                  <nav className="grid gap-1" aria-label="Mobile navigation">
                    {navLinks}
                  </nav>

                  <div className="mt-3 border-t border-[#c9ddfb]/60 pt-3">
                    {!user ? (
                      <div className="flex items-center justify-end gap-2">
                        <LinkButton to="/login" variant="secondary" size="sm">
                          {t('nav.login')}
                        </LinkButton>
                        <LinkButton to="/register" size="sm">
                          {t('nav.register')}
                        </LinkButton>
                      </div>
                    ) : (
                      <div className="grid gap-1">
                        <NavLink to="/profile" className={navLinkClass}>
                          <User className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('nav.profile')}</span>
                        </NavLink>
                        <div className="pt-1 flex justify-end">
                          <Button variant="secondary" size="sm" onClick={handleLogout}>
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('nav.logout')}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </header>
      )}

      <main className="flex-1">{children}</main>

      {hideFooter ? null : <SiteFooter />}
      <FloatingHelp />
    </div>
  );
}
