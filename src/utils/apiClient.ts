import type {
  AppDatabase,
  AuthUser,
  ControllerBrand,
  FirmwareFile,
  FlashMemoryEntry,
  ForumReply,
  ForumThread,
} from '../types';
import {
  addFirmwareStatic,
  addFlashStatic,
  addReplyStatic,
  createThreadStatic,
  deleteFirmwareStatic,
  deleteThreadStatic,
  likeGuideStatic,
  loadStaticDatabase,
  loginStaticAccount,
  saveStaticDatabase,
  updateThreadSolvedStatic,
} from './staticStore';

let forceStaticMode = false;

function shouldUseStaticImmediately(): boolean {
  if (forceStaticMode) return true;
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  if (host.endsWith('.github.io') || import.meta.env.VITE_STATIC_MODE === 'true') {
    forceStaticMode = true;
    return true;
  }
  return false;
}

function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  if (shouldUseStaticImmediately()) {
    return loginStaticAccount(username, password);
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    });

    const data = await parseJsonSafe<{ token?: string; user?: AuthUser; error?: string }>(res);
    if (!data && (res.status === 404 || res.status === 405 || !res.ok)) {
      forceStaticMode = true;
      return loginStaticAccount(username, password);
    }

    if (!res.ok || !data?.token || !data?.user) {
      throw new Error(data?.error || 'Gagal masuk. Periksa kembali kredensial Anda.');
    }

    return { user: data.user, token: data.token };
  } catch (err) {
    if (err instanceof TypeError) {
      forceStaticMode = true;
      return loginStaticAccount(username, password);
    }
    throw err;
  }
}

export async function fetchDatabase(token: string): Promise<AppDatabase> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    return loadStaticDatabase(getBrowserStorage());
  }

  try {
    const res = await fetch('/api/data', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseJsonSafe<AppDatabase>(res);
    if (res.ok && data && Array.isArray(data.firmwareFiles)) {
      return data;
    }
    if (!data && (res.status === 404 || res.status === 405)) {
      forceStaticMode = true;
    }
  } catch {
    forceStaticMode = true;
  }
  return loadStaticDatabase(getBrowserStorage());
}

export async function createFirmware(
  token: string,
  user: AuthUser,
  payload: {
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
): Promise<FirmwareFile> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = addFirmwareStatic(current, user, payload);
    saveStaticDatabase(db, storage);
    return created;
  }

  const res = await fetch('/api/firmware', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<FirmwareFile & { error?: string }>(res);
  if (!data && (res.status === 404 || res.status === 405)) {
    forceStaticMode = true;
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = addFirmwareStatic(current, user, payload);
    saveStaticDatabase(db, storage);
    return created;
  }
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Gagal menambahkan file.');
  }
  return data;
}

export async function deleteFirmware(token: string, user: AuthUser, id: string): Promise<void> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const next = deleteFirmwareStatic(loadStaticDatabase(storage), user, id);
    saveStaticDatabase(next, storage);
    return;
  }

  const res = await fetch(`/api/firmware/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404 || res.status === 405) {
    const data = await parseJsonSafe<{ error?: string }>(res);
    if (!data) {
      forceStaticMode = true;
      const storage = getBrowserStorage();
      const next = deleteFirmwareStatic(loadStaticDatabase(storage), user, id);
      saveStaticDatabase(next, storage);
      return;
    }
  }
  if (!res.ok) {
    throw new Error('Gagal menghapus file.');
  }
}

export async function createFlashEntry(
  token: string,
  user: AuthUser,
  payload: {
    flashIdHex: string;
    vendor: string;
    partNumber: string;
    architecture: string;
    capacityPerDie: string;
    ceCount: string;
    compatibleControllers: string;
    recommendedTool: string;
    notes: string;
  }
): Promise<FlashMemoryEntry> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = addFlashStatic(current, user, payload);
    saveStaticDatabase(db, storage);
    return created;
  }

  const res = await fetch('/api/flash-db', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<FlashMemoryEntry & { error?: string }>(res);
  if (!data && (res.status === 404 || res.status === 405)) {
    forceStaticMode = true;
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = addFlashStatic(current, user, payload);
    saveStaticDatabase(db, storage);
    return created;
  }
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Gagal menyimpan data Flash Memory.');
  }
  return data;
}

export async function createThread(
  token: string,
  user: AuthUser,
  payload: {
    title: string;
    category: ForumThread['category'];
    controllerId: string;
    body: string;
  }
): Promise<ForumThread> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = createThreadStatic(current, user, payload);
    saveStaticDatabase(db, storage);
    return created;
  }

  const res = await fetch('/api/forum/threads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<ForumThread & { error?: string }>(res);
  if (!data && (res.status === 404 || res.status === 405)) {
    forceStaticMode = true;
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = createThreadStatic(current, user, payload);
    saveStaticDatabase(db, storage);
    return created;
  }
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Gagal membuat topik baru.');
  }
  return data;
}

export async function createReply(
  token: string,
  user: AuthUser,
  threadId: string,
  content: string
): Promise<ForumReply> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = addReplyStatic(current, user, threadId, content);
    saveStaticDatabase(db, storage);
    return created;
  }

  const res = await fetch(`/api/forum/threads/${threadId}/replies`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ content }),
  });
  const data = await parseJsonSafe<ForumReply & { error?: string }>(res);
  if (!data && (res.status === 404 || res.status === 405)) {
    forceStaticMode = true;
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, created } = addReplyStatic(current, user, threadId, content);
    saveStaticDatabase(db, storage);
    return created;
  }
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Gagal mengirim balasan.');
  }
  return data;
}

export async function toggleThreadSolved(
  token: string,
  user: AuthUser,
  threadId: string,
  solved: boolean
): Promise<ForumThread> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, updated } = updateThreadSolvedStatic(current, user, threadId, solved);
    saveStaticDatabase(db, storage);
    return updated;
  }

  const res = await fetch(`/api/forum/threads/${threadId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ solved }),
  });
  const data = await parseJsonSafe<ForumThread & { error?: string }>(res);
  if (!data && (res.status === 404 || res.status === 405)) {
    forceStaticMode = true;
    const storage = getBrowserStorage();
    const current = loadStaticDatabase(storage);
    const { db, updated } = updateThreadSolvedStatic(current, user, threadId, solved);
    saveStaticDatabase(db, storage);
    return updated;
  }
  if (!res.ok || !data) {
    throw new Error(data?.error || 'Gagal mengubah status topik.');
  }
  return data;
}

export async function deleteThread(token: string, user: AuthUser, threadId: string): Promise<void> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const next = deleteThreadStatic(loadStaticDatabase(storage), user, threadId);
    saveStaticDatabase(next, storage);
    return;
  }

  const res = await fetch(`/api/forum/threads/${threadId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404 || res.status === 405) {
    const data = await parseJsonSafe<{ error?: string }>(res);
    if (!data) {
      forceStaticMode = true;
      const storage = getBrowserStorage();
      const next = deleteThreadStatic(loadStaticDatabase(storage), user, threadId);
      saveStaticDatabase(next, storage);
      return;
    }
  }
  if (!res.ok) {
    throw new Error('Gagal menghapus topik.');
  }
}

export async function likeGuide(token: string, guideId: string): Promise<void> {
  if (shouldUseStaticImmediately() || token.startsWith('static.')) {
    const storage = getBrowserStorage();
    const next = likeGuideStatic(loadStaticDatabase(storage), guideId);
    saveStaticDatabase(next, storage);
    return;
  }

  try {
    const res = await fetch(`/api/guides/${guideId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 404 || res.status === 405) {
      const data = await parseJsonSafe<{ error?: string }>(res);
      if (!data) {
        forceStaticMode = true;
        const storage = getBrowserStorage();
        const next = likeGuideStatic(loadStaticDatabase(storage), guideId);
        saveStaticDatabase(next, storage);
      }
    }
  } catch {
    forceStaticMode = true;
    const storage = getBrowserStorage();
    const next = likeGuideStatic(loadStaticDatabase(storage), guideId);
    saveStaticDatabase(next, storage);
  }
}
