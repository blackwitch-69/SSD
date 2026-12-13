import { ChevronLeft, ChevronRight, Database, Plus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { AuthUser, FlashMemoryEntry } from '../types';
import { createFlashEntry } from '../utils/apiClient';
import { filterFlashMemories } from '../utils/searchAndFilter';

interface FlashDatabaseViewProps {
  entries: FlashMemoryEntry[];
  allControllerIds: string[];
  selectedController: string;
  onControllerChange: (id: string) => void;
  searchQuery: string;
  user: AuthUser | null;
  authToken: string | null;
  onJumpToFirmwareForController: (controllerId: string) => void;
  onEntryAdded: (entry: FlashMemoryEntry) => void;
}

const VENDORS = ['ALL', 'Intel', 'Micron', 'Kioxia', 'SanDisk', 'Samsung', 'SK Hynix', 'YMTC', 'SpecTek', 'Lainnya'];
const PAGE_SIZE = 50;

export function FlashDatabaseView({
  entries,
  allControllerIds,
  selectedController,
  onControllerChange,
  searchQuery,
  user,
  authToken,
  onJumpToFirmwareForController,
  onEntryAdded,
}: FlashDatabaseViewProps) {
  const [vendorFilter, setVendorFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [flashIdHex, setFlashIdHex] = useState('');
  const [vendor, setVendor] = useState('Micron');
  const [partNumber, setPartNumber] = useState('');
  const [architecture, setArchitecture] = useState('');
  const [capacityPerDie, setCapacityPerDie] = useState('512 Gb (64 GB)');
  const [ceCount, setCeCount] = useState('2 CE');
  const [compatibleControllers, setCompatibleControllers] = useState('SM2259XT, YS9082HP');
  const [recommendedTool, setRecommendedTool] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setPage(1);
  }, [vendorFilter, selectedController, searchQuery]);

  const filtered = filterFlashMemories(entries, { vendor: vendorFilter });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const visibleEntries = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const isAdmin = user?.role === 'admin';

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!authToken || !user) {
      setFormError('Sesi Admin diperlukan.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createFlashEntry(authToken, user, {
        flashIdHex,
        vendor,
        partNumber,
        architecture,
        capacityPerDie,
        ceCount,
        compatibleControllers,
        recommendedTool,
        notes,
      });
      onEntryAdded(created);
      setFlashIdHex('');
      setPartNumber('');
      setArchitecture('');
      setRecommendedTool('');
      setNotes('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data Flash Memory.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/[0.08]">
        <div>
          <p className="text-xs font-semibold text-[#dc1849] dark:text-[#ff4775]">
            Basis Data NAND Flash &amp; Kompatibilitas Controller
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Database Flash Memory
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Cocokkan 6-byte Flash ID Hex dari MPTool untuk mengetahui arsitektur NAND dan controller SMI / Yeestor yang
            kompatibel.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf1442]"
          >
            {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showAddForm ? 'Tutup Form' : 'Tambah Data Flash'}</span>
          </button>
        )}
      </div>

      {isAdmin && showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="mt-6 rounded border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#181b22]"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Tambah Rekaman Flash Memory Baru (Admin)
          </h2>
          {formError && (
            <p role="alert" className="mt-3 rounded border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {formError}
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="fl-hex" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Flash ID (Hex)
              </label>
              <input
                id="fl-hex"
                type="text"
                required
                value={flashIdHex}
                onChange={(e) => setFlashIdHex(e.target.value)}
                placeholder="2C C4 08 32 A6 00"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-vendor" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Vendor NAND
              </label>
              <input
                id="fl-vendor"
                type="text"
                required
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-part" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Part Number
              </label>
              <input
                id="fl-part"
                type="text"
                required
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                placeholder="MT29F512G08EBHAF"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-arch" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Arsitektur / Layer
              </label>
              <input
                id="fl-arch"
                type="text"
                required
                value={architecture}
                onChange={(e) => setArchitecture(e.target.value)}
                placeholder="176-Layer 3D TLC"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-cap" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Kapasitas per Die
              </label>
              <input
                id="fl-cap"
                type="text"
                value={capacityPerDie}
                onChange={(e) => setCapacityPerDie(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-ce" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Konfigurasi CE
              </label>
              <input
                id="fl-ce"
                type="text"
                value={ceCount}
                onChange={(e) => setCeCount(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-ctrl" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Controller Kompatibel (pisahkan koma)
              </label>
              <input
                id="fl-ctrl"
                type="text"
                required
                value={compatibleControllers}
                onChange={(e) => setCompatibleControllers(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fl-tool" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Nama File Utility Rekomendasi
              </label>
              <input
                id="fl-tool"
                type="text"
                value={recommendedTool}
                onChange={(e) => setRecommendedTool(e.target.value)}
                placeholder="SMI_SM2259XT_MPTool_U0318A.rar"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label htmlFor="fl-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Catatan VCCQ / RDT
              </label>
              <input
                id="fl-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded bg-[#e81c4f] px-5 py-2 text-xs font-semibold text-white hover:bg-[#cf1442] disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Data Flash'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#181b22]">
          {VENDORS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVendorFilter(v)}
              className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                vendorFilter === v
                  ? 'bg-[#e81c4f] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {v === 'ALL' ? 'Semua Vendor' : v}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="flash-chip-filter" className="text-xs text-slate-600 dark:text-slate-400">
            Filter ID Chip:
          </label>
          <select
            id="flash-chip-filter"
            value={selectedController}
            onChange={(e) => onControllerChange(e.target.value)}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#181b22] dark:text-white"
          >
            <option value="ALL">Semua Controller</option>
            {allControllerIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
        <p>
          Ditemukan <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> profil Flash Memory
          {searchQuery ? ` untuk "${searchQuery}"` : ''}
          {filtered.length > PAGE_SIZE && (
            <span>
              {' '}
              (menampilkan {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, filtered.length)})
            </span>
          )}
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Halaman sebelumnya"
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#e81c4f] hover:text-[#dc1849] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#181b22] dark:text-slate-200"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Halaman berikutnya"
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#e81c4f] hover:text-[#dc1849] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#181b22] dark:text-slate-200"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded border border-slate-200 bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#181b22]">
          <Database className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Flash ID atau Controller tidak ditemukan
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Periksa kembali 6-byte kode hex atau atur ulang filter vendor/chip controller.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#181b22]">
            <table className="w-full min-w-[820px] lg:min-w-0 lg:table-fixed text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-white/[0.07] dark:bg-[#14171d] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold lg:w-[14%]">Flash ID (Hex)</th>
                  <th className="px-4 py-3 font-semibold lg:w-[27%]">Vendor &amp; Part Number</th>
                  <th className="px-4 py-3 font-semibold lg:w-[17%]">Arsitektur &amp; Die</th>
                  <th className="px-4 py-3 font-semibold lg:w-[22%]">Controller Kompatibel</th>
                  <th className="px-4 py-3 font-semibold lg:w-[20%]">Nama File Rekomendasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                {visibleEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 align-top whitespace-nowrap font-mono text-xs font-semibold text-[#dc1849] tabular-nums dark:text-[#ff4775]">
                      {entry.flashIdHex}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-slate-900 dark:text-white">{entry.vendor}</div>
                      <div className="mt-0.5 break-all font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {entry.partNumber}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">{entry.notes}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top text-slate-700 dark:text-slate-300">
                      <div className="font-medium">{entry.architecture}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {entry.capacityPerDie} · {entry.ceCount}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap gap-1">
                        {entry.compatibleControllers.map((ctrl) => (
                          <button
                            key={ctrl}
                            type="button"
                            onClick={() => onJumpToFirmwareForController(ctrl)}
                            title={`Cari firmware untuk ${ctrl}`}
                            className="cursor-pointer rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 transition-colors hover:border-[#e81c4f] hover:text-[#dc1849] dark:border-white/10 dark:bg-[#111318] dark:text-slate-200 dark:hover:border-[#e81c4f] dark:hover:text-[#ff4775]"
                          >
                            {ctrl}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top break-all font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {entry.recommendedTool}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <span>
                Halaman <strong className="text-slate-900 dark:text-white">{safePage}</strong> dari {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#e81c4f] hover:text-[#dc1849] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#181b22] dark:text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#e81c4f] hover:text-[#dc1849] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-[#181b22] dark:text-slate-200"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
