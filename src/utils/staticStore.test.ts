import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addFirmwareStatic,
  addFlashStatic,
  addReplyStatic,
  createThreadStatic,
  deleteFirmwareStatic,
  loadStaticDatabase,
  loginStaticAccount,
  saveStaticDatabase,
  updateThreadSolvedStatic,
  type StorageLike,
} from './staticStore';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
  };
}

test('loginStaticAccount authenticates registered Member and Admin accounts and rejects invalid passwords', async () => {
  const memberRes = await loginStaticAccount('amaxx', 'member');
  assert.equal(memberRes.user.username, 'Amaxx');
  assert.equal(memberRes.user.role, 'member');
  assert.ok(memberRes.token.startsWith('static.'));

  const adminRes = await loginStaticAccount('Black', 'admin');
  assert.equal(adminRes.user.username, 'Black');
  assert.equal(adminRes.user.role, 'admin');

  await assert.rejects(() => loginStaticAccount('Black', 'wrongpass'), /salah/i);
  await assert.rejects(() => loginStaticAccount('UnknownUser', 'member'), /salah/i);
});

test('static database loads seed data and persists updates to storage', () => {
  const storage = createMemoryStorage();
  const initial = loadStaticDatabase(storage);
  assert.ok(initial.firmwareFiles.length >= 10);

  const member = { username: 'Amaxx', displayName: 'Amaxx', role: 'member' as const };
  const { db: updated, created } = createThreadStatic(initial, member, {
    title: 'SM2258XT gagal scan NAND',
    category: 'SMI Controller',
    controllerId: 'sm2258xt',
    body: 'Sudah short pin ROM namun belum muncul ID.',
  });
  saveStaticDatabase(updated, storage);

  const reloaded = loadStaticDatabase(storage);
  assert.equal(reloaded.forumThreads[0].id, created.id);
  assert.equal(reloaded.forumThreads[0].controllerId, 'SM2258XT');
});

test('role checks prevent member from admin-only mutations and enforce thread ownership', () => {
  const storage = createMemoryStorage();
  const db = loadStaticDatabase(storage);
  const member = { username: 'Esa', displayName: 'Esa', role: 'member' as const };
  const admin = { username: 'Black', displayName: 'Black', role: 'admin' as const };

  assert.throws(
    () =>
      addFirmwareStatic(db, member, {
        fileName: 'Test.rar',
        brand: 'SMI',
        controllerId: 'SM2259XT',
        category: 'MPTool',
        version: 'V1',
        nandSupport: 'B27A',
      }),
    /Hanya Admin/i
  );

  const { db: withFw, created: fw } = addFirmwareStatic(db, admin, {
    fileName: 'YS9085EN_Test.rar',
    brand: 'Yeestor',
    controllerId: 'ys9085en',
    category: 'MPTool',
    version: 'V9.03',
    nandSupport: 'B47R',
  });
  assert.equal(withFw.firmwareFiles[0].id, fw.id);

  const afterDel = deleteFirmwareStatic(withFw, admin, fw.id);
  assert.equal(afterDel.firmwareFiles.some((f) => f.id === fw.id), false);

  const { db: withFlash, created: flash } = addFlashStatic(afterDel, admin, {
    flashIdHex: '2c c4 08 32',
    vendor: 'Micron',
    partNumber: 'MT29F512',
    architecture: '176L TLC',
    compatibleControllers: 'SM2259XT2, YS9085EN',
  });
  assert.equal(withFlash.flashMemories[0].id, flash.id);

  const { db: withThread, created: thread } = createThreadStatic(withFlash, member, {
    title: 'Tes topik Esa',
    category: 'Yeestor Controller',
    controllerId: 'YS9082HP',
    body: 'Detail masalah...',
  });
  const { db: withReply, created: reply } = addReplyStatic(withThread, admin, thread.id, 'Cek VCCQ 1.8V');
  assert.equal(withReply.forumThreads[0].replies[0].id, reply.id);

  const otherMember = { username: 'Amaxx', displayName: 'Amaxx', role: 'member' as const };
  assert.throws(() => updateThreadSolvedStatic(withReply, otherMember, thread.id, true), /pembuat topik/i);

  const { updated } = updateThreadSolvedStatic(withReply, member, thread.id, true);
  assert.equal(updated.solved, true);
});
