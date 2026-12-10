import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import type { AuthUser, NavTab } from '../types';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  user: AuthUser | null;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Beranda' },
  { id: 'firmware', label: 'Firmware & Utility' },
  { id: 'flash', label: 'Database Flash' },
  { id: 'forum', label: 'Forum Diskusi' },
  { id: 'guides', label: 'Panduan Perbaikan' },
];

export function Navbar({ activeTab, onSelectTab, user, onLogout, darkMode, onToggleDarkMode }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (tab: NavTab) => {
    if (!user) return;
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm dark:border-white/[0.07] dark:bg-[#12141a]/95">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Enlarged single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e81c4f]"
        >
          BLACKNANDDEV
        </button>

        {/* Zone 2: Concise single-line nav links (unlocked after login) */}
        {user ? (
          <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-[#e81c4f] text-slate-950 dark:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <p className="hidden md:block text-xs font-medium text-slate-500 dark:text-slate-400">
            Masuk dengan akun terdaftar untuk mengakses beranda dan arsip
          </p>
        )}

        {/* Zone 3: Primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-300">
                {user.displayName} <span aria-hidden="true">·</span>{' '}
                <span className="text-[#dc1849] dark:text-[#ff4775]">
                  {user.role === 'admin' ? 'Admin' : 'Member'}
                </span>
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="cursor-pointer whitespace-nowrap shrink-0 rounded border border-slate-300 bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 dark:border-white/15 dark:bg-[#1f232c] dark:text-slate-100 dark:hover:bg-[#292e3a]"
              >
                Keluar
              </button>
              <button
                type="button"
                aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-slate-200 text-slate-700 lg:hidden dark:border-white/10 dark:text-slate-200"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#1d212a] dark:text-slate-200 dark:hover:bg-[#262b36]"
            >
              {darkMode ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-600" />
              )}
              <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          )}
        </div>
      </div>

      {user && mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-white/[0.07] dark:bg-[#161920]"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full rounded px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#e81c4f]/10 text-[#dc1849] dark:text-[#ff4775]'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
