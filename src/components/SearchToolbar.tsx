import { Moon, Search, Sun, X } from 'lucide-react';
import type { ControllerBrand } from '../types';

interface SearchToolbarProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: () => void;
  brandFilter: 'ALL' | ControllerBrand;
  onBrandFilterChange: (brand: 'ALL' | ControllerBrand) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  quickChips: string[];
  onQuickChipSelect: (chipId: string) => void;
}

export function SearchToolbar({
  query,
  onQueryChange,
  onSubmitSearch,
  brandFilter,
  onBrandFilterChange,
  darkMode,
  onToggleDarkMode,
  quickChips,
  onQuickChipSelect,
}: SearchToolbarProps) {
  return (
    <section
      aria-label="Pencarian ID Chip Controller dan Pengaturan Tampilan"
      className="border-b border-slate-200 bg-slate-50/90 dark:border-white/[0.07] dark:bg-[#161920]"
    >
      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Chip ID / Flash ID search form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitSearch();
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="chip-search-input" className="sr-only">
              Cari ID Chip Controller atau Flash ID
            </label>
            <input
              id="chip-search-input"
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Cari ID Chip Controller (SM2258XT, YS9082HP) atau Flash ID (89 A4 08)..."
              className="w-full rounded border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {query && (
              <button
                type="button"
                aria-label="Hapus kata kunci pencarian"
                onClick={() => onQueryChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="cursor-pointer whitespace-nowrap shrink-0 rounded bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-[#252a35] dark:hover:bg-[#313847]"
          >
            Cari Chip
          </button>
        </form>

        {/* Quick Chip IDs + Brand Segmented Control + Dark Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>Chip Cepat:</span>
            {quickChips.slice(0, 4).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onQuickChipSelect(chip)}
                className="cursor-pointer whitespace-nowrap rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-[#e81c4f] hover:text-[#dc1849] dark:border-white/10 dark:bg-[#1d212a] dark:text-slate-300 dark:hover:border-[#e81c4f] dark:hover:text-white"
              >
                {chip}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter merek controller"
            className="flex items-center rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#111318]"
          >
            {(['ALL', 'SMI', 'Yeestor'] as const).map((brand) => {
              const active = brandFilter === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => onBrandFilterChange(brand)}
                  className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#e81c4f] text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {brand === 'ALL' ? 'Semua' : brand}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#1d212a] dark:text-slate-200 dark:hover:bg-[#262b36]"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-slate-600" />}
            <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
