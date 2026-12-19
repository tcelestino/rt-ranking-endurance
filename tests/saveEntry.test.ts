import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../backoffice/src/errorHandler';
import {
  assertNoDuplicateImages,
  imageEntries,
  isManualEntry,
  RawSaveEntry,
  SaveEntry,
  validateSaveEntry,
} from '../backoffice/src/saveEntry';

const HASH = 'a'.repeat(64);

function assertRejects(entry: RawSaveEntry, message: string) {
  assert.throws(
    () => validateSaveEntry(entry, 'Eli'),
    (err) => err instanceof HttpError && err.status === 400 && err.message.includes(message),
  );
}

test('imagem válida não lança', () => {
  validateSaveEntry({ name: 'Eli', km: 5.3, pace: 345, hash: HASH, filename: 'a.png' }, 'Eli');
});

test('manual válida não lança', () => {
  validateSaveEntry({ name: 'Eli', km: 5.3, pace: null, manual: true }, 'Eli');
});

test('manual válida sem pace não lança', () => {
  validateSaveEntry({ name: 'Eli', km: 5.3, manual: true }, 'Eli');
});

for (const km of [0, -1, NaN, '5']) {
  test(`km não numérico ou não positivo (${JSON.stringify(km)}) lança`, () => {
    assertRejects({ name: 'Eli', km: km as number, manual: true }, 'Km inválido para Eli');
  });
}

for (const pace of [60, 1300]) {
  test(`manual com pace ${pace} lança`, () => {
    assertRejects({ name: 'Eli', km: 5, pace, manual: true }, 'Pace inválido para Eli');
  });
}

test('sem manual e sem hash lança', () => {
  assertRejects({ name: 'Eli', km: 5 }, 'Hash inválido para Eli');
});

test('manual false com hash curto lança', () => {
  assertRejects({ name: 'Eli', km: 5, hash: 'abc', manual: false }, 'Hash inválido para Eli');
});

test('manual string "true" sem hash lança', () => {
  assertRejects({ name: 'Eli', km: 5, manual: 'true' as unknown as boolean }, 'Hash inválido para Eli');
});

test('manual 1 sem hash lança', () => {
  assertRejects({ name: 'Eli', km: 5, manual: 1 as unknown as boolean }, 'Hash inválido para Eli');
});

test('manual com hash lança', () => {
  assertRejects({ name: 'Eli', km: 5, manual: true, hash: HASH }, 'não aceita hash nem filename');
});

test('manual com filename lança', () => {
  assertRejects({ name: 'Eli', km: 5, manual: true, filename: 'a.png' }, 'não aceita hash nem filename');
});

test('isManualEntry só é verdadeiro para manual === true', () => {
  assert.equal(isManualEntry({ name: 'Eli', km: 5, manual: true }), true);
  assert.equal(isManualEntry({ name: 'Eli', km: 5, hash: HASH, filename: 'a.png' }), false);
});

const imageA: SaveEntry = { name: 'Eli', km: 5, hash: 'a'.repeat(64), filename: 'a.png' };
const imageB: SaveEntry = { name: 'Eli', km: 6, hash: 'b'.repeat(64), filename: 'b.png' };
const manual: SaveEntry = { name: 'Eli', km: 5, manual: true };
const never = () => false;

function assertConflict(items: SaveEntry[], isCached: (hash: string) => boolean, message: string) {
  assert.throws(
    () =>
      assertNoDuplicateImages(
        items.map((entry) => ({ entry, label: 'Eli' })),
        isCached,
      ),
    (err) => err instanceof HttpError && err.status === 409 && err.message.includes(message),
  );
}

test('duas corridas manuais iguais não conflitam', () => {
  assertNoDuplicateImages(
    [manual, manual].map((entry) => ({ entry, label: 'Eli' })),
    never,
  );
});

test('lote misto de imagens distintas e manuais não conflita', () => {
  assertNoDuplicateImages(
    [imageA, manual, imageB, manual].map((entry) => ({ entry, label: 'Eli' })),
    never,
  );
});

test('imagem repetida no lote dá 409', () => {
  assertConflict([imageA, manual, imageA], never, 'Imagem a.png (Eli) já foi processada');
});

test('imagem já no cache dá 409', () => {
  assertConflict([imageA], (hash) => hash === imageA.hash, 'Imagem a.png (Eli) já foi processada');
});

test('manual nunca é consultada no cache', () => {
  const asked: string[] = [];
  assertNoDuplicateImages([{ entry: manual, label: 'Eli' }], (hash) => {
    asked.push(hash);
    return true;
  });
  assert.deepEqual(asked, []);
});

test('imageEntries descarta as manuais e mantém as imagens', () => {
  assert.deepEqual(imageEntries([imageA, manual, imageB]), [imageA, imageB]);
});
