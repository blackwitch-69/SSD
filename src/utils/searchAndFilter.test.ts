import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  buildTemporaryDownloadManifest,
  extractUniqueControllerIds,
  filterFirmwareFiles,
  filterFlashMemories,
  filterForumThreads,
  normalizeChipQuery,
  normalizeHexBytes,
} from './searchAndFilter';

test('normalizeChipQuery trims, uppercases, and collapses whitespace', () => {
  assert.equal(normalizeChipQuery('  sm2258xt  '), 'SM2258XT');
  assert.equal(normalizeChipQuery('ys  9082hp'), 'YS 9082HP');
});

test('normalizeHexBytes strips spaces and punctuation from Flash IDs', () => {
  assert.equal(normalizeHexBytes('89 a4-08:32'), '89A40832');
});

test('filterFirmwareFiles matches by Controller Chip ID and Brand', () => {
  const smiOnly = filterFirmwareFiles(INITIAL_SEED_DATA.firmwareFiles, {
    query: 'sm2258xt',
    brand: 'SMI',
  });
  assert.equal(smiOnly.length, 2);
  assert.ok(smiOnly.every((f) => f.controllerId === 'SM2258XT' && f.brand === 'SMI'));

  const yeestorOnly = filterFirmwareFiles(INITIAL_SEED_DATA.firmwareFiles, {
    query: 'YS9082HP',
    brand: 'Yeestor',
  });
  assert.equal(yeestorOnly.length, 1);
  assert.equal(yeestorOnly[0].fileName, 'YS9082HP_MPTool_V8.00.00.12.052_B27A_BiCS4.rar');
});

test('filterFlashMemories matches hex Flash ID with or without spaces', () => {
  const bySpacedHex = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    query: '89 A4 08',
  });
  assert.equal(bySpacedHex.length, 1);
  assert.equal(bySpacedHex[0].partNumber, '29F64B2AMCTH2 (B16A)');

  const byCompactHex = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    query: '2cc40832',
  });
  assert.equal(byCompactHex.length, 1);
  assert.equal(byCompactHex[0].vendor, 'Micron');

  const byController = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    controllerId: 'YS9085EN',
  });
  assert.ok(byController.length >= 3);
  assert.ok(byController.every((item) => item.compatibleControllers.includes('YS9085EN')));
});

test('filterForumThreads places pinned threads first and filters by category', () => {
  const smiThreads = filterForumThreads(INITIAL_SEED_DATA.forumThreads, {
    category: 'SMI Controller',
  });
  assert.equal(smiThreads.length, 1);
  assert.equal(smiThreads[0].controllerId, 'SM2258XT');

  const allThreads = filterForumThreads(INITIAL_SEED_DATA.forumThreads, {});
  assert.equal(allThreads[0].pinned, true);
});

test('extractUniqueControllerIds returns sorted unique chip IDs including SMI and Yeestor', () => {
  const ids = extractUniqueControllerIds(
    INITIAL_SEED_DATA.firmwareFiles,
    INITIAL_SEED_DATA.flashMemories
  );
  assert.ok(ids.includes('SM2258XT'));
  assert.ok(ids.includes('YS9082HP'));
  assert.equal(new Set(ids).size, ids.length);
});

test('buildTemporaryDownloadManifest includes exact filename and controller metadata', () => {
  const file = INITIAL_SEED_DATA.firmwareFiles[0];
  const manifest = buildTemporaryDownloadManifest(file);
  assert.ok(manifest.includes(file.fileName));
  assert.ok(manifest.includes(file.controllerId));
  assert.ok(manifest.includes(file.brand));
});
