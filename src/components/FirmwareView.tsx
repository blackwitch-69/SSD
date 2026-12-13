import { Download, FileArchive, FolderX, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { AuthUser, ControllerBrand, FirmwareFile } from '../types';
import { createFirmware, deleteFirmware } from '../utils/apiClient';

interface FirmwareViewProps {
  files: FirmwareFile[];
  allControllerIds: string[];
  availableCategories: FirmwareFile['category'][];
  brandFilter: 'ALL' | ControllerBrand;
  onBrandFilterChange: (brand: 'ALL' | ControllerBrand) => void;
  selectedController: string;
  onControllerChange: (controllerId: string) => void;
  searchQuery: string;
  user: AuthUser | null;
  authToken: string | null;
  onDownloadFile: (file: FirmwareFile) => void;
  onFileAdded: (file: FirmwareFile) => void;
  onFileDeleted: (id: string) => void;
}

export function FirmwareView({
  files,
  allControllerIds,
  availableCategories,
  brandFilter,
  onBrandFilterChange,
  selectedController,
  onControllerChange,
  searchQuery,
  user,
  authToken,
  onDownloadFile,
  onFileAdded,
  onFileDeleted,
}: FirmwareViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'DRIVE' | 'MISSING'>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [fileName, setFileName] = useState('');
  const [brand, setBrand] = useState<ControllerBrand>('SMI');
  const [controllerId, setControllerId] = useState('SM2258XT');
  const [category, setCategory] = useState<'MPTool' | 'Firmware BIN' | 'RDT / Pretest'>('MPTool');
  const [version, setVersion] = useState('');
  const [nandSupport, setNandSupport] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (categoryFilter !== 'ALL' && !availableCategories.includes(categoryFilter as FirmwareFile['category'])) {
      setCategoryFilter('ALL');
    }
  }, [availableCategories, categoryFilter]);

  const effectiveCategory =
    categoryFilter === 'ALL' || availableCategories.includes(categoryFilter as FirmwareFile['category'])
      ? categoryFilter
      : 'ALL';

  const categoryFilteredFiles = files.filter(
    (f) => effectiveCategory === 'ALL' || f.category === effectiveCategory
  );
  const driveCount = categoryFilteredFiles.filter((f) => Boolean(f.downloadUrl)).length;
  const missingCount = categoryFilteredFiles.length - driveCount;

  const displayedFiles = categoryFilteredFiles.filter((f) => {
    if (availabilityFilter === 'DRIVE') return Boolean(f.downloadUrl);
    if (availabilityFilter === 'MISSING') return !f.downloadUrl;
    return true;
  });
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
      const created = await createFirmware(authToken, user, {
        fileName,
        brand,
        controllerId,
        category,
        version,
        nandSupport,
        fileSize: fileSize || '2.50 MB',
        downloadUrl: downloadUrl.trim(),
        notes,
      });
      onFileAdded(created);
      setFileName('');
      setVersion('');
      setNandSupport('');
      setFileSize('');
      setDownloadUrl('');
      setNotes('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambahkan file.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!authToken || !user) return;
    try {
      await deleteFirmware(authToken, user, id);
      onFileDeleted(id);
    } catch {
      // keep state intact on transient error
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-white/[0.08]">
        <div>
          <p className="text-xs font-semibold text-[#dc1849] dark:text-[#ff4775]">
            Repositori Google Drive &amp; Indeks File Resmi
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Arsip Firmware &amp; Utility SSD (SMI &amp; Yeestor)
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Tautan unduhan Google Drive aktif untuk paket yang tersedia; entri yang belum ada di Drive dikosongkan
            tanpa berkas manifest teks.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#cf1442]"
          >
            {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showAddForm ? 'Tutup Form' : 'Tambah Nama File'}</span>
          </button>
        )}
      </div>

      {/* Admin Add File Panel */}
      {isAdmin && showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="mt-6 rounded border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#181b22]"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Tambah Entri File Firmware Baru (Admin)
          </h2>
          {formError && (
            <p role="alert" className="mt-3 rounded border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {formError}
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="fw-filename" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Nama File Lengkap
              </label>
              <input
                id="fw-filename"
                type="text"
                required
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="SMI_SM2259XT_MPTool_V3.01.rar"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fw-brand" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Controller Brand
              </label>
              <select
                id="fw-brand"
                value={brand}
                onChange={(e) => {
                  const nextBrand = e.target.value as ControllerBrand;
                  setBrand(nextBrand);
                  if (nextBrand === 'Yeestor' && !controllerId.toUpperCase().startsWith('YS')) {
                    setControllerId('YS9082HP');
                  } else if (nextBrand === 'SMI' && !controllerId.toUpperCase().startsWith('SM')) {
                    setControllerId('SM2258XT');
                  }
                }}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              >
                <option value="SMI">SMI (Silicon Motion)</option>
                <option value="Yeestor">Yeestor (SiliconGo)</option>
              </select>
            </div>

            <div>
              <label htmlFor="fw-chip" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                ID Chip Controller
              </label>
              <input
                id="fw-chip"
                type="text"
                required
                value={controllerId}
                onChange={(e) => setControllerId(e.target.value)}
                placeholder={brand === 'Yeestor' ? 'YS9082HP / YS9205' : 'SM2258XT / SM2259XT2'}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fw-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Kategori
              </label>
              <select
                id="fw-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as FirmwareFile['category'])}
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              >
                <option value="MPTool">MPTool</option>
                <option value="Firmware BIN">Firmware BIN</option>
                <option value="RDT / Pretest">RDT / Pretest</option>
              </select>
            </div>

            <div>
              <label htmlFor="fw-ver" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Versi / Kode Build
              </label>
              <input
                id="fw-ver"
                type="text"
                required
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="V2.03.54"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fw-size" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Ukuran File
              </label>
              <input
                id="fw-size"
                type="text"
                value={fileSize}
                onChange={(e) => setFileSize(e.target.value)}
                placeholder="2.40 MB"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fw-nand" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Dukungan NAND Flash
              </label>
              <input
                id="fw-nand"
                type="text"
                required
                value={nandSupport}
                onChange={(e) => setNandSupport(e.target.value)}
                placeholder="Micron B27A / Kioxia BiCS4"
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="fw-drive-url" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Link Google Drive (Opsional)
              </label>
              <input
                id="fw-drive-url"
                type="url"
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://drive.google.com/uc?export=download&id=..."
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#111318] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="fw-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Catatan Teknis
              </label>
              <input
                id="fw-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan Flash ID, bad block/RDT, jumper ROM mode, dll."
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
              {submitting ? 'Menyimpan...' : 'Simpan ke Arsip'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#181b22]">
            {(['ALL', 'SMI', 'Yeestor'] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => onBrandFilterChange(b)}
                className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  brandFilter === b
                    ? 'bg-[#e81c4f] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {b === 'ALL' ? 'Semua Brand' : b}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#181b22]">
            {['ALL', ...availableCategories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  effectiveCategory === cat
                    ? 'bg-slate-900 text-white dark:bg-[#2a303d]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {cat === 'ALL' ? 'Semua Jenis' : cat}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-[#181b22]">
            {(
              [
                { id: 'ALL', label: `Semua (${categoryFilteredFiles.length})` },
                { id: 'DRIVE', label: `Google Drive (${driveCount})` },
                { id: 'MISSING', label: `Kosong (${missingCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAvailabilityFilter(opt.id)}
                className={`cursor-pointer whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                  availabilityFilter === opt.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="controller-select" className="text-xs text-slate-600 dark:text-slate-400">
            ID Chip{brandFilter !== 'ALL' ? ` (${brandFilter})` : ''}:
          </label>
          <select
            id="controller-select"
            value={selectedController !== 'ALL' && allControllerIds.includes(selectedController) ? selectedController : 'ALL'}
            onChange={(e) => onControllerChange(e.target.value)}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-[#e81c4f] focus:outline-none dark:border-white/10 dark:bg-[#181b22] dark:text-white"
          >
            <option value="ALL">
              {brandFilter === 'ALL' ? 'Semua Controller' : `Semua Controller ${brandFilter}`}
            </option>
            {allControllerIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="tabular-nums">
          Menampilkan <strong className="text-slate-900 dark:text-white">{displayedFiles.length}</strong> entri file (
          <strong className="text-emerald-600 dark:text-emerald-400">{driveCount}</strong> tautan Drive aktif)
          {searchQuery ? ` untuk pencarian "${searchQuery}"` : ''}
        </span>
      </div>

      {/* File List Table */}
      {displayedFiles.length === 0 ? (
        <div className="mt-6 rounded border border-slate-200 bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#181b22]">
          <FileArchive className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Tidak ada file yang cocok
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Coba ubah filter controller atau bersihkan kata kunci pencarian ID chip.
          </p>
          <button
            type="button"
            onClick={() => {
              onBrandFilterChange('ALL');
              onControllerChange('ALL');
              setCategoryFilter('ALL');
              setAvailabilityFilter('ALL');
            }}
            className="mt-4 cursor-pointer rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf1442]"
          >
            Reset Semua Filter
          </button>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#181b22]">
          <table className="w-full min-w-[780px] lg:min-w-0 lg:table-fixed text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-white/[0.07] dark:bg-[#14171d] dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold lg:w-[37%]">Nama File &amp; Status Drive</th>
                <th className="px-3 py-3 font-semibold lg:w-[13%]">Chip Controller</th>
                <th className="px-3 py-3 font-semibold lg:w-[20%]">Dukungan NAND Flash</th>
                <th className="px-3 py-3 font-semibold lg:w-[15%]">Versi &amp; Ukuran</th>
                <th className="px-4 py-3 text-right font-semibold lg:w-[15%]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
              {displayedFiles.map((file) => {
                const hasDrive = Boolean(file.downloadUrl);
                return (
                  <tr key={file.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-all font-mono text-xs font-semibold text-slate-900 dark:text-white">
                          {file.fileName}
                        </p>
                        <span
                          className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            hasDrive
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-slate-200/80 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400'
                          }`}
                        >
                          {hasDrive ? 'Google Drive' : 'Kosong'}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {file.notes}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onControllerChange(file.controllerId)}
                        className="cursor-pointer font-mono font-semibold text-[#dc1849] hover:underline dark:text-[#ff4775]"
                      >
                        {file.controllerId}
                      </button>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {file.brand} · {file.category}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top text-slate-700 dark:text-slate-300">
                      <p className="line-clamp-2 leading-relaxed">{file.nandSupport}</p>
                    </td>
                    <td className="px-3 py-3.5 align-top font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      <div className="truncate" title={file.version}>
                        {file.version}
                      </div>
                      <div className="mt-0.5 whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400">
                        {file.fileSize} · {file.releaseDate}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        {hasDrive ? (
                          <button
                            type="button"
                            onClick={() => onDownloadFile(file)}
                            aria-label={`Unduh ${file.fileName}`}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#e81c4f] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#cf1442]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Unduh</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDownloadFile(file)}
                            aria-label={`Lihat detail ${file.fileName}`}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:bg-white/[0.08]"
                          >
                            <FolderX className="h-3.5 w-3.5" />
                            <span>Kosong</span>
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(file.id)}
                            aria-label={`Hapus ${file.fileName}`}
                            className="inline-flex cursor-pointer items-center rounded border border-slate-300 p-1.5 text-slate-500 transition-colors hover:border-red-500 hover:text-red-500 dark:border-white/10 dark:text-slate-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
