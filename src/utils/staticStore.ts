import { INITIAL_SEED_DATA } from '../data/seedData';
import type {
  AppDatabase,
  AuthUser,
  ControllerBrand,
  FirmwareFile,
  FlashMemoryEntry,
  ForumReply,
  ForumThread,
  UserRole,
} from '../types';

export interface StaticAccountRecord {
  username: string;
  displayName: string;
  role: UserRole;
  salt: string;
  sha256Hex: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STATIC_DB_STORAGE_KEY = 'blacknanddev_static_db_v10';

const STATIC_ACCOUNTS: StaticAccountRecord[] = [
  {
    username: 'Amaxx',
    displayName: 'Amaxx',
    role: 'member',
    salt: 'bn_salt_amaxx_01',
    sha256Hex: 'ab55a62f2a3a153c51bce9cd7a611bae56d06cb26b24c142b3a5fa3bef8cf489',
  },
  {
    username: 'Esa',
    displayName: 'Esa',
    role: 'member',
    salt: 'bn_salt_esa_02',
    sha256Hex: '1c48d6fa1de765d9566733d611e9cdf7c89a5ede72da630ea9b5b55cc0672347',
  },
  {
    username: 'Black',
    displayName: 'Black',
    role: 'admin',
    salt: 'bn_salt_black_03',
    sha256Hex: 'be993f21688c02313122525ce2f1c7835e5c19838b9fb19ed1fc2b7064061dda',
  },
];

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function randomShortHex(bytesLen: number): string {
  const arr = new Uint8Array(bytesLen);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i += 1) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest !== 'function') {
    throw new Error('Web Crypto SHA-256 tidak tersedia pada konteks ini.');
  }
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function loginStaticAccount(
  usernameInput: string,
  passwordInput: string
): Promise<{ user: AuthUser; token: string }> {
  const cleanUser = cleanText(usernameInput, 60);
  if (!cleanUser || !passwordInput) {
    throw new Error('Username dan password wajib diisi.');
  }

  const account = STATIC_ACCOUNTS.find((acc) => acc.username.toLowerCase() === cleanUser.toLowerCase());
  if (!account) {
    throw new Error('Username atau password salah.');
  }

  const candidateHex = await sha256Hex(`${account.salt}:${passwordInput}`);
  if (!timingSafeHexEqual(candidateHex, account.sha256Hex)) {
    throw new Error('Username atau password salah.');
  }

  const user: AuthUser = {
    username: account.username,
    displayName: account.displayName,
    role: account.role,
  };
  const token = `static.${randomShortHex(16)}`;
  return { user, token };
}

export function loadStaticDatabase(storage?: StorageLike | null): AppDatabase {
  const fallback = structuredClone(INITIAL_SEED_DATA);
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(STATIC_DB_STORAGE_KEY);
    if (!raw) {
      storage.setItem(STATIC_DB_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    return {
      firmwareFiles: Array.isArray(parsed.firmwareFiles) ? parsed.firmwareFiles : fallback.firmwareFiles,
      flashMemories: Array.isArray(parsed.flashMemories) ? parsed.flashMemories : fallback.flashMemories,
      forumThreads: Array.isArray(parsed.forumThreads) ? parsed.forumThreads : fallback.forumThreads,
      repairGuides: Array.isArray(parsed.repairGuides) ? parsed.repairGuides : fallback.repairGuides,
    };
  } catch {
    return fallback;
  }
}

export function saveStaticDatabase(db: AppDatabase, storage?: StorageLike | null): void {
  if (!storage) return;
  try {
    storage.setItem(STATIC_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function addFirmwareStatic(
  db: AppDatabase,
  user: AuthUser,
  input: {
    fileName: string;
    brand: ControllerBrand;
    controllerId: string;
    category: FirmwareFile['category'];
    version: string;
    nandSupport: string;
    fileSize?: string;
    downloadUrl?: string;
    notes?: string;
  }
): { db: AppDatabase; created: FirmwareFile } {
  if (user.role !== 'admin') {
    throw new Error('Akses ditolak. Hanya Admin yang dapat menambahkan file.');
  }

  const fileName = cleanText(input.fileName, 140);
  const controllerId = cleanText(input.controllerId, 32).toUpperCase();
  const version = cleanText(input.version, 32);
  const nandSupport = cleanText(input.nandSupport, 160);
  const fileSize = cleanText(input.fileSize, 32) || '2.50 MB';
  const rawDownloadUrl = cleanText(input.downloadUrl, 300);
  const downloadUrl = /^https:\/\/drive\.google\.com\//i.test(rawDownloadUrl) ? rawDownloadUrl : '';
  const notes = cleanText(input.notes, 500) || 'Entri arsip yang ditambahkan oleh Admin.';

  if (!fileName || !controllerId || !version || !nandSupport) {
    throw new Error('Nama file, brand, ID controller, versi, dan dukungan NAND wajib diisi.');
  }

  const created: FirmwareFile = {
    id: `fw-${Date.now()}-${randomShortHex(2)}`,
    fileName,
    brand: input.brand,
    controllerId,
    category: input.category,
    version,
    nandSupport,
    fileSize,
    sha256Short: `${randomShortHex(3)}...${randomShortHex(2)}`,
    releaseDate: new Date().toISOString().slice(0, 10),
    notes,
    addedBy: user.username,
    downloadUrl,
    driveViewUrl: downloadUrl,
    status: downloadUrl ? 'Tersedia (Google Drive)' : 'Belum Tersedia di Drive',
  };

  return {
    db: { ...db, firmwareFiles: [created, ...db.firmwareFiles] },
    created,
  };
}

export function deleteFirmwareStatic(db: AppDatabase, user: AuthUser, id: string): AppDatabase {
  if (user.role !== 'admin') {
    throw new Error('Akses ditolak. Hanya Admin yang dapat menghapus file.');
  }
  return {
    ...db,
    firmwareFiles: db.firmwareFiles.filter((f) => f.id !== id),
  };
}

export function addFlashStatic(
  db: AppDatabase,
  user: AuthUser,
  input: {
    flashIdHex: string;
    vendor: string;
    partNumber: string;
    architecture: string;
    capacityPerDie?: string;
    ceCount?: string;
    compatibleControllers: string;
    recommendedTool?: string;
    notes?: string;
  }
): { db: AppDatabase; created: FlashMemoryEntry } {
  if (user.role !== 'admin') {
    throw new Error('Akses ditolak. Hanya Admin yang dapat menambah data Flash Memory.');
  }

  const flashIdHex = cleanText(input.flashIdHex, 40).toUpperCase();
  const vendor = cleanText(input.vendor, 60);
  const partNumber = cleanText(input.partNumber, 80);
  const architecture = cleanText(input.architecture, 80);
  const controllersInput = cleanText(input.compatibleControllers, 160);

  if (!flashIdHex || !vendor || !partNumber || !architecture || !controllersInput) {
    throw new Error('Flash ID Hex, vendor, part number, arsitektur, dan controller wajib diisi.');
  }

  const compatibleControllers = controllersInput
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const created: FlashMemoryEntry = {
    id: `nand-${Date.now()}-${randomShortHex(2)}`,
    flashIdHex,
    vendor,
    partNumber,
    architecture,
    capacityPerDie: cleanText(input.capacityPerDie, 40) || '512 Gb (64 GB)',
    ceCount: cleanText(input.ceCount, 30) || '2 CE',
    compatibleControllers,
    recommendedTool: cleanText(input.recommendedTool, 140) || '-',
    notes: cleanText(input.notes, 400) || 'Ditambahkan ke basis data flash memory.',
  };

  return {
    db: { ...db, flashMemories: [created, ...db.flashMemories] },
    created,
  };
}

export function createThreadStatic(
  db: AppDatabase,
  user: AuthUser,
  input: {
    title: string;
    category: ForumThread['category'];
    controllerId: string;
    body: string;
  }
): { db: AppDatabase; created: ForumThread } {
  const title = cleanText(input.title, 140);
  const controllerId = cleanText(input.controllerId, 32).toUpperCase();
  const body = cleanText(input.body, 2500);

  if (!title || !controllerId || !body) {
    throw new Error('Judul topik, ID chip controller, dan isi diskusi wajib diisi.');
  }

  const created: ForumThread = {
    id: `th-${Date.now()}-${randomShortHex(2)}`,
    title,
    category: input.category,
    controllerId,
    author: user.username,
    authorRole: user.role,
    createdAt: 'Baru saja',
    solved: false,
    pinned: false,
    views: 1,
    body,
    replies: [],
  };

  return {
    db: { ...db, forumThreads: [created, ...db.forumThreads] },
    created,
  };
}

export function addReplyStatic(
  db: AppDatabase,
  user: AuthUser,
  threadId: string,
  contentInput: string
): { db: AppDatabase; created: ForumReply } {
  const content = cleanText(contentInput, 2000);
  if (!content) {
    throw new Error('Isi balasan tidak boleh kosong.');
  }
  const exists = db.forumThreads.some((t) => t.id === threadId);
  if (!exists) {
    throw new Error('Topik diskusi tidak ditemukan.');
  }

  const created: ForumReply = {
    id: `rep-${Date.now()}-${randomShortHex(2)}`,
    author: user.username,
    authorRole: user.role,
    createdAt: 'Baru saja',
    content,
  };

  return {
    db: {
      ...db,
      forumThreads: db.forumThreads.map((t) =>
        t.id === threadId ? { ...t, replies: [...t.replies, created] } : t
      ),
    },
    created,
  };
}

export function updateThreadSolvedStatic(
  db: AppDatabase,
  user: AuthUser,
  threadId: string,
  solved: boolean
): { db: AppDatabase; updated: ForumThread } {
  const target = db.forumThreads.find((t) => t.id === threadId);
  if (!target) {
    throw new Error('Topik diskusi tidak ditemukan.');
  }
  if (user.role !== 'admin' && user.username !== target.author) {
    throw new Error('Hanya pembuat topik atau Admin yang dapat mengubah status.');
  }

  const updated: ForumThread = { ...target, solved };
  return {
    db: {
      ...db,
      forumThreads: db.forumThreads.map((t) => (t.id === threadId ? updated : t)),
    },
    updated,
  };
}

export function deleteThreadStatic(db: AppDatabase, user: AuthUser, threadId: string): AppDatabase {
  if (user.role !== 'admin') {
    throw new Error('Akses ditolak. Hanya Admin yang dapat menghapus topik.');
  }
  return {
    ...db,
    forumThreads: db.forumThreads.filter((t) => t.id !== threadId),
  };
}

export function likeGuideStatic(db: AppDatabase, guideId: string): AppDatabase {
  return {
    ...db,
    repairGuides: db.repairGuides.map((g) => (g.id === guideId ? { ...g, likes: g.likes + 1 } : g)),
  };
}
