import { Check, Copy, Download, ExternalLink, FileArchive, FolderX, X } from 'lucide-react';
import { useState } from 'react';
import type { FirmwareFile } from '../types';

interface DownloadModalProps {
  file: FirmwareFile | null;
  onClose: () => void;
}

export function DownloadModal({ file, onClose }: DownloadModalProps) {
  const [copiedName, setCopiedName] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!file) return null;

  const hasDriveLink = Boolean(file.downloadUrl);

  const handleCopyFileName = async () => {
    try {
      await navigator.clipboard.writeText(file.fileName);
      setCopiedName(true);
      setTimeout(() => setCopiedName(false), 1800);
    } catch {
      setCopiedName(false);
    }
  };

  const handleCopyDriveLink = async () => {
    if (!file.downloadUrl) return;
    try {
      await navigator.clipboard.writeText(file.driveViewUrl || file.downloadUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#181b22]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/[0.08]">
          <div>
            <p
              className={`text-xs font-medium ${
                hasDriveLink
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {hasDriveLink
                ? 'Tersedia di Google Drive · Tautan Langsung'
                : 'Tautan Kosong · Belum Tersedia di Google Drive'}
            </p>
            <h2 id="download-modal-title" className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              Detail Paket {file.brand} {file.controllerId}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog unduhan"
            onClick={onClose}
            className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.08] dark:bg-[#111318]">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <FileArchive className="h-3.5 w-3.5 text-[#e81c4f]" />
                <span>Nama File Resmi Arsip</span>
              </span>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  hasDriveLink
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {hasDriveLink ? 'Drive Ready' : 'Kosong'}
              </span>
            </div>
            <p className="mt-1.5 break-all font-mono text-sm font-semibold text-slate-900 dark:text-white">
              {file.fileName}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded border border-slate-200/80 p-3 dark:border-white/[0.06]">
              <dt className="text-slate-500 dark:text-slate-400">ID Chip Controller</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900 dark:text-white">
                {file.brand} · {file.controllerId}
              </dd>
            </div>
            <div className="rounded border border-slate-200/80 p-3 dark:border-white/[0.06]">
              <dt className="text-slate-500 dark:text-slate-400">Versi &amp; Ukuran</dt>
              <dd className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {file.version} · {file.fileSize}
              </dd>
            </div>
            <div className="rounded border border-slate-200/80 p-3 dark:border-white/[0.06]">
              <dt className="text-slate-500 dark:text-slate-400">Tanggal Rilis</dt>
              <dd className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {file.releaseDate}
              </dd>
            </div>
            <div className="rounded border border-slate-200/80 p-3 dark:border-white/[0.06]">
              <dt className="text-slate-500 dark:text-slate-400">SHA-256 (Ringkas)</dt>
              <dd className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {file.sha256Short}
              </dd>
            </div>
            <div className="col-span-2 rounded border border-slate-200/80 p-3 dark:border-white/[0.06]">
              <dt className="text-slate-500 dark:text-slate-400">Dukungan Flash Memory</dt>
              <dd className="mt-1 font-medium text-slate-800 dark:text-slate-200">{file.nandSupport}</dd>
            </div>
            <div className="col-span-2 rounded border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.06] dark:bg-[#111318]/70">
              <dt className="text-slate-500 dark:text-slate-400">Catatan Teknis (Flash ID, Bad Block &amp; Mode)</dt>
              <dd className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">{file.notes}</dd>
            </div>
          </dl>

          {hasDriveLink ? (
            <div className="rounded border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-slate-700 dark:text-slate-300">
              <p className="font-medium text-emerald-700 dark:text-emerald-400">
                File tersedia di repositori Google Drive.
              </p>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {file.downloadUrl}
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-white/[0.08] dark:bg-[#111318] dark:text-slate-400">
              <FolderX className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <p className="leading-relaxed">
                Berkas arsip untuk entri ini belum ditemukan di folder Google Drive bersama, sehingga tautan unduhan
                dikosongkan tanpa menghasilkan file <code className="font-mono">.txt</code>.
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={handleCopyFileName}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-white/15 dark:bg-[#222631] dark:text-slate-100 dark:hover:bg-[#2c313f]"
          >
            {copiedName ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedName ? 'Nama File Disalin' : 'Salin Nama File'}</span>
          </button>

          {hasDriveLink ? (
            <>
              <button
                type="button"
                onClick={handleCopyDriveLink}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-white/15 dark:bg-[#222631] dark:text-slate-100 dark:hover:bg-[#2c313f]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Link Disalin' : 'Salin Link'}</span>
              </button>
              <a
                href={file.driveViewUrl || file.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-white/15 dark:bg-[#222631] dark:text-slate-100 dark:hover:bg-[#2c313f]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Buka Drive</span>
              </a>
              <a
                href={file.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#cf1442]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh dari Google Drive</span>
              </a>
            </>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-500"
            >
              <FolderX className="h-3.5 w-3.5" />
              <span>Tautan Kosong</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
