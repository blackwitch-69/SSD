import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  buildTemporaryDownloadManifest,
  extractAvailableCategories,
  extractUniqueControllerIds,
  filterFirmwareFiles,
  filterFlashMemories,
  filterForumThreads,
  isControllerForBrand,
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

test('filterFirmwareFiles matches by Controller Chip ID, Brand, and Drive Availability', () => {
  const smiOnly = filterFirmwareFiles(INITIAL_SEED_DATA.firmwareFiles, {
    query: 'sm2258xt',
    brand: 'SMI',
  });
  assert.ok(smiOnly.length >= 170);
  assert.ok(smiOnly.every((f) => f.controllerId === 'SM2258XT' && f.brand === 'SMI'));

  const yeestorOnly = filterFirmwareFiles(INITIAL_SEED_DATA.firmwareFiles, {
    query: 'YS9082HP',
    brand: 'Yeestor',
  });
  assert.ok(yeestorOnly.length >= 16);
  assert.ok(yeestorOnly.some((f) => f.fileName === 'YS9082HP_MPToolV8.00.00.01.033_HPS2818B_ALL_FLASH.rar'));
  assert.ok(
    INITIAL_SEED_DATA.firmwareFiles.every(
      (f) =>
        !/usbdev\.ru|sumber arsip/i.test(f.notes) &&
        !/usbdev\.ru|sumber arsip/i.test(f.fileName) &&
        /flash id/i.test(f.notes) &&
        /bad block|sorting/i.test(f.notes)
    )
  );
  assert.ok(INITIAL_SEED_DATA.firmwareFiles.filter((f) => f.brand === 'SMI').length >= 490);
  assert.ok(INITIAL_SEED_DATA.firmwareFiles.filter((f) => f.brand === 'Yeestor').length >= 90);
  assert.ok(INITIAL_SEED_DATA.firmwareFiles.length >= 580);

  const driveFiles = filterFirmwareFiles(INITIAL_SEED_DATA.firmwareFiles, { availability: 'DRIVE' });
  const missingFiles = filterFirmwareFiles(INITIAL_SEED_DATA.firmwareFiles, { availability: 'MISSING' });
  assert.ok(driveFiles.length >= 280);
  assert.ok(missingFiles.length >= 300);
  assert.equal(driveFiles.length + missingFiles.length, INITIAL_SEED_DATA.firmwareFiles.length);
  assert.ok(
    driveFiles.every(
      (f) =>
        Boolean(f.downloadUrl?.startsWith('https://drive.google.com/uc?export=download&id=')) &&
        Boolean(f.driveViewUrl?.startsWith('https://drive.google.com/file/d/')) &&
        f.status === 'Tersedia (Google Drive)'
    )
  );
  assert.ok(
    missingFiles.every((f) => f.downloadUrl === '' && f.status === 'Belum Tersedia di Drive')
  );

  assert.equal(
    new Set(INITIAL_SEED_DATA.firmwareFiles.map((f) => f.id)).size,
    INITIAL_SEED_DATA.firmwareFiles.length
  );
  assert.equal(
    new Set(INITIAL_SEED_DATA.firmwareFiles.map((f) => f.fileName.toLowerCase())).size,
    INITIAL_SEED_DATA.firmwareFiles.length
  );
  assert.ok(INITIAL_SEED_DATA.firmwareFiles.some((f) => f.controllerId === 'SM2268XT2'));
  assert.ok(INITIAL_SEED_DATA.firmwareFiles.some((f) => f.controllerId === 'YS9205'));
});

test('filterFlashMemories matches hex Flash ID with or without spaces', () => {
  assert.ok(INITIAL_SEED_DATA.flashMemories.length >= 1000);
  assert.equal(
    new Set(INITIAL_SEED_DATA.flashMemories.map((m) => m.id)).size,
    INITIAL_SEED_DATA.flashMemories.length
  );
  assert.equal(
    new Set(INITIAL_SEED_DATA.flashMemories.map((m) => m.flashIdHex)).size,
    INITIAL_SEED_DATA.flashMemories.length
  );
  assert.ok(
    INITIAL_SEED_DATA.flashMemories.every((m) => /^([0-9A-F]{2} ){5}[0-9A-F]{2}$/.test(m.flashIdHex))
  );
  assert.ok(INITIAL_SEED_DATA.flashMemories.some((m) => m.vendor === 'YMTC'));
  assert.ok(INITIAL_SEED_DATA.flashMemories.some((m) => m.vendor === 'SpecTek'));

  const bySpacedHex = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    query: '89 A4 08',
  });
  assert.equal(bySpacedHex.length, 1);
  assert.equal(bySpacedHex[0].partNumber, '29F64B2AMCTH2 (B16A)');

  const byCompactHex = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    query: '2cc40832',
  });
  assert.ok(byCompactHex.length >= 1);
  assert.ok(byCompactHex.every((item) => item.vendor === 'Micron'));
  assert.ok(byCompactHex.some((item) => item.id === 'nand-micron-b47r'));

  const byController = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    controllerId: 'YS9085N',
  });
  assert.ok(byController.length >= 3);
  assert.ok(byController.every((item) => item.compatibleControllers.includes('YS9085N')));

  const others = filterFlashMemories(INITIAL_SEED_DATA.flashMemories, {
    vendor: 'Lainnya',
  });
  assert.ok(others.length >= 10);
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

test('extractUniqueControllerIds returns sorted unique chip IDs scoped by brand', () => {
  const ids = extractUniqueControllerIds(
    INITIAL_SEED_DATA.firmwareFiles,
    INITIAL_SEED_DATA.flashMemories
  );
  assert.ok(ids.includes('SM2258XT'));
  assert.ok(ids.includes('YS9082HP'));
  assert.equal(new Set(ids).size, ids.length);

  const yeestorIds = extractUniqueControllerIds(
    INITIAL_SEED_DATA.firmwareFiles,
    INITIAL_SEED_DATA.flashMemories,
    'Yeestor'
  );
  assert.ok(yeestorIds.includes('YS9082HP'));
  assert.ok(yeestorIds.every((id) => isControllerForBrand(id, 'Yeestor')));
  assert.ok(!yeestorIds.some((id) => id.startsWith('SM')));

  const smiIds = extractUniqueControllerIds(
    INITIAL_SEED_DATA.firmwareFiles,
    INITIAL_SEED_DATA.flashMemories,
    'SMI'
  );
  assert.ok(smiIds.includes('SM2258XT'));
  assert.ok(smiIds.every((id) => isControllerForBrand(id, 'SMI')));
  assert.ok(!smiIds.some((id) => id.startsWith('YS')));

  const yeestorCats = extractAvailableCategories(INITIAL_SEED_DATA.firmwareFiles, 'Yeestor');
  assert.ok(yeestorCats.includes('MPTool'));
  assert.ok(!yeestorCats.includes('Firmware BIN'));
});

test('buildTemporaryDownloadManifest returns empty string when Drive link is absent and includes Drive URL when present', () => {
  const driveFile = INITIAL_SEED_DATA.firmwareFiles.find((f) => Boolean(f.downloadUrl));
  const missingFile = INITIAL_SEED_DATA.firmwareFiles.find((f) => !f.downloadUrl);
  assert.ok(driveFile);
  assert.ok(missingFile);

  const manifestWithDrive = buildTemporaryDownloadManifest(driveFile);
  assert.ok(manifestWithDrive.includes(driveFile.fileName));
  assert.ok(manifestWithDrive.includes(driveFile.downloadUrl!));

  const emptyManifest = buildTemporaryDownloadManifest(missingFile);
  assert.equal(emptyManifest, '');
});
