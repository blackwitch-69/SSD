import { Check, Copy, Download, FileArchive, X } from 'lucide-react';
import { useState } from 'react';
import type { FirmwareFile } from '../types';
import { buildTemporaryDownloadManifest } from '../utils/searchAndFilter';

interface DownloadModalProps {
  file: FirmwareFile | null;
  onClose: () => void;
}

export function DownloadModal({ file, onClose }: DownloadModalProps) {
  const [copied, setCopied] = useState(false);

  if (!file) return null;

  const handleCopyFileName = async () => {
    try {
      await navigator.clipboard.writeText(file.fileName);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadManifest = () => {
    const text = buildTemporaryDownloadManifest(file);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file.fileName}.manifest.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
            <p className="text-xs font-medium text-[#dc1849] dark:text-[#ff4775]">
              Sistem Unduh Sementara · Daftar Nama File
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
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <FileArchive className="h-3.5 w-3.5 text-[#e81c4f]" />
              <span>Nama File Resmi Arsip</span>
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
            <div className="col-span-2 rounded border border-slate-200/80 p-3 dark:border-white/[0.06]">
              <dt className="text-slate-500 dark:text-slate-400">Dukungan Flash Memory</dt>
              <dd className="mt-1 font-medium text-slate-800 dark:text-slate-200">{file.nandSupport}</dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Catatan: Paket biner sedang dalam antrean mirror sementara—saat ini arsip mencantumkan nama file resmi
            agar teknisi dapat memverifikasi kecocokan versi dan ID chip controller. Anda dapat menyalin nama file
            atau mengunduh lembar manifest referensi (<code className="font-mono">.txt</code>).
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={handleCopyFileName}
            className="inline-flex cursor-pointer items-center gap-2 rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-white/15 dark:bg-[#222631] dark:text-slate-100 dark:hover:bg-[#2c313f]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Nama File Disalin' : 'Salin Nama File'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadManifest}
            className="inline-flex cursor-pointer items-center gap-2 rounded bg-[#e81c4f] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#cf1442]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh Manifest File (.txt)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
