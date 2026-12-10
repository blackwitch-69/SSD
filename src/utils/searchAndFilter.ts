import type { ControllerBrand, FirmwareFile, FlashMemoryEntry, ForumThread } from '../types';

export function normalizeChipQuery(query: string): string {
  return query.trim().toUpperCase().replace(/\s+/g, ' ');
}

export function normalizeHexBytes(value: string): string {
  return value.trim().toUpperCase().replace(/[^0-9A-F]/g, '');
}

export function isHexByteQuery(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^[0-9a-fA-F\s:-]+$/.test(trimmed) && normalizeHexBytes(trimmed).length >= 2;
}

export function filterFirmwareFiles(
  files: FirmwareFile[],
  options: {
    query?: string;
    brand?: 'ALL' | ControllerBrand;
    controllerId?: string;
    category?: string;
  }
): FirmwareFile[] {
  const q = normalizeChipQuery(options.query ?? '');
  const hexMode = isHexByteQuery(options.query ?? '');
  const qHex = hexMode ? normalizeHexBytes(options.query ?? '') : '';
  const brand = options.brand ?? 'ALL';
  const controllerId = normalizeChipQuery(options.controllerId ?? '');
  const category = options.category ?? 'ALL';

  return files.filter((file) => {
    if (brand !== 'ALL' && file.brand !== brand) {
      return false;
    }
    if (controllerId && controllerId !== 'ALL' && file.controllerId.toUpperCase() !== controllerId) {
      return false;
    }
    if (category !== 'ALL' && file.category !== category) {
      return false;
    }
    if (!q) {
      return true;
    }

    const haystack = [
      file.fileName,
      file.controllerId,
      file.brand,
      file.nandSupport,
      file.version,
      file.notes,
    ]
      .join(' ')
      .toUpperCase();

    if (haystack.includes(q)) {
      return true;
    }
    if (hexMode && qHex.length >= 4 && normalizeHexBytes(haystack).includes(qHex)) {
      return true;
    }
    return false;
  });
}

export function filterFlashMemories(
  entries: FlashMemoryEntry[],
  options: {
    query?: string;
    vendor?: string;
    controllerId?: string;
  }
): FlashMemoryEntry[] {
  const q = normalizeChipQuery(options.query ?? '');
  const hexMode = isHexByteQuery(options.query ?? '');
  const qHex = hexMode ? normalizeHexBytes(options.query ?? '') : '';
  const vendor = (options.vendor ?? 'ALL').toUpperCase();
  const controllerId = normalizeChipQuery(options.controllerId ?? '');

  return entries.filter((entry) => {
    if (vendor !== 'ALL' && !entry.vendor.toUpperCase().includes(vendor)) {
      return false;
    }
    if (
      controllerId &&
      controllerId !== 'ALL' &&
      !entry.compatibleControllers.some((c) => c.toUpperCase() === controllerId)
    ) {
      return false;
    }
    if (!q) {
      return true;
    }

    const haystack = [
      entry.flashIdHex,
      entry.vendor,
      entry.partNumber,
      entry.architecture,
      entry.recommendedTool,
      ...entry.compatibleControllers,
    ]
      .join(' ')
      .toUpperCase();

    if (haystack.includes(q)) {
      return true;
    }
    if (hexMode && qHex.length >= 2 && normalizeHexBytes(entry.flashIdHex).includes(qHex)) {
      return true;
    }
    return false;
  });
}

export function filterForumThreads(
  threads: ForumThread[],
  options: {
    query?: string;
    category?: string;
  }
): ForumThread[] {
  const q = normalizeChipQuery(options.query ?? '');
  const category = options.category ?? 'ALL';

  const filtered = threads.filter((thread) => {
    if (category !== 'ALL' && thread.category !== category) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [thread.title, thread.controllerId, thread.body, thread.author, thread.category]
      .join(' ')
      .toUpperCase();
    return haystack.includes(q);
  });

  return [...filtered].sort((a, b) => Number(b.pinned) - Number(a.pinned));
}

export function extractUniqueControllerIds(files: FirmwareFile[], flashEntries: FlashMemoryEntry[]): string[] {
  const set = new Set<string>();
  for (const file of files) {
    set.add(file.controllerId.toUpperCase());
  }
  for (const entry of flashEntries) {
    for (const ctrl of entry.compatibleControllers) {
      set.add(ctrl.toUpperCase());
    }
  }
  return Array.from(set).sort();
}

export function buildTemporaryDownloadManifest(file: FirmwareFile): string {
  return [
    '============================================================',
    'BLACKNANDDEV — DAFTAR FILE SEMENTARA (FIRMWARE & UTILITY SSD)',
    '============================================================',
    `Nama File        : ${file.fileName}`,
    `Controller       : ${file.brand} (${file.controllerId})`,
    `Kategori         : ${file.category}`,
    `Versi            : ${file.version}`,
    `Ukuran Referensi : ${file.fileSize}`,
    `SHA-256 (Ringkas): ${file.sha256Short}`,
    `Tanggal Rilis    : ${file.releaseDate}`,
    `Dukungan NAND    : ${file.nandSupport}`,
    `Status           : ${file.status}`,
    '------------------------------------------------------------',
    'Catatan Teknis:',
    file.notes,
    '------------------------------------------------------------',
    'Peringatan: Ini adalah berkas manifest sementara yang mencantumkan',
    'nama file resmi untuk arsip SMI & Yeestor sebelum paket biner penuh diunggah.',
    '============================================================',
  ].join('\n');
}
