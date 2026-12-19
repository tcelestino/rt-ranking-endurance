import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../backoffice/src/errorHandler';
import { SaveEntry, validateSaveEntry } from '../backoffice/src/saveEntry';

const HASH = 'a'.repeat(64);

function assertRejects(entry: SaveEntry, message: string) {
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
  test(`manual com km ${JSON.stringify(km)} lança`, () => {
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
