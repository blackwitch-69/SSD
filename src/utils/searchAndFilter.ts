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
    availability?: 'ALL' | 'DRIVE' | 'MISSING';
  }
): FirmwareFile[] {
  const q = normalizeChipQuery(options.query ?? '');
  const hexMode = isHexByteQuery(options.query ?? '');
  const qHex = hexMode ? normalizeHexBytes(options.query ?? '') : '';
  const brand = options.brand ?? 'ALL';
  const controllerId = normalizeChipQuery(options.controllerId ?? '');
  const category = options.category ?? 'ALL';
  const availability = options.availability ?? 'ALL';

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
    if (availability === 'DRIVE' && !file.downloadUrl) {
      return false;
    }
    if (availability === 'MISSING' && Boolean(file.downloadUrl)) {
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

  const PRIMARY_VENDORS = ['INTEL', 'MICRON', 'KIOXIA', 'SANDISK', 'SAMSUNG', 'SK HYNIX', 'YMTC', 'SPECTEK'];

  return entries.filter((entry) => {
    if (vendor === 'LAINNYA') {
      const upperVendor = entry.vendor.toUpperCase();
      if (PRIMARY_VENDORS.some((pv) => upperVendor.includes(pv))) {
        return false;
      }
    } else if (vendor !== 'ALL' && !entry.vendor.toUpperCase().includes(vendor)) {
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

export function isControllerForBrand(controllerId: string, brand: 'ALL' | ControllerBrand): boolean {
  if (brand === 'ALL') return true;
  const upper = controllerId.trim().toUpperCase();
  if (brand === 'SMI') return upper.startsWith('SM');
  if (brand === 'Yeestor') return upper.startsWith('YS');
  return true;
}

export function extractUniqueControllerIds(
  files: FirmwareFile[],
  flashEntries: FlashMemoryEntry[],
  brand: 'ALL' | ControllerBrand = 'ALL'
): string[] {
  const set = new Set<string>();
  for (const file of files) {
    if (brand === 'ALL' || file.brand === brand) {
      set.add(file.controllerId.toUpperCase());
    }
  }
  for (const entry of flashEntries) {
    for (const ctrl of entry.compatibleControllers) {
      if (isControllerForBrand(ctrl, brand)) {
        set.add(ctrl.toUpperCase());
      }
    }
  }
  return Array.from(set).sort();
}

const CANONICAL_CATEGORIES: FirmwareFile['category'][] = ['MPTool', 'Firmware BIN', 'RDT / Pretest'];

export function extractAvailableCategories(
  files: FirmwareFile[],
  brand: 'ALL' | ControllerBrand = 'ALL'
): FirmwareFile['category'][] {
  const present = new Set<FirmwareFile['category']>();
  for (const file of files) {
    if (brand === 'ALL' || file.brand === brand) {
      present.add(file.category);
    }
  }
  return CANONICAL_CATEGORIES.filter((cat) => present.has(cat));
}

export function buildTemporaryDownloadManifest(file: FirmwareFile): string {
  if (!file.downloadUrl) {
    return '';
  }

  return [
    '============================================================',
    'BLACKNANDDEV — REFERENSI UNDUHAN GOOGLE DRIVE (FIRMWARE SSD)',
    '============================================================',
    `Nama File        : ${file.fileName}`,
    `Controller       : ${file.brand} (${file.controllerId})`,
    `Kategori         : ${file.category}`,
    `Versi            : ${file.version}`,
    `Ukuran Referensi : ${file.fileSize}`,
    `SHA-256 (Ringkas): ${file.sha256Short}`,
    `Tanggal Rilis    : ${file.releaseDate}`,
    `Dukungan NAND    : ${file.nandSupport}`,
    `Link Unduh Drive : ${file.downloadUrl}`,
    `Status           : ${file.status}`,
    '============================================================',
  ].join('\n');
}
