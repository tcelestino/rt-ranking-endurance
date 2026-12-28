import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseActivityResponse } from '../processor/kmPrompt';

describe('parseActivityResponse', () => {
  it('lê JSON em string', () => {
    assert.deepEqual(parseActivityResponse('{"km": 10.5, "pace": "5:45"}'), { km: 10.5, pace: 345 });
  });

  it('lê JSON com texto ao redor', () => {
    assert.deepEqual(parseActivityResponse('Aqui: {"km": 5.25, "pace": null}'), { km: 5.25, pace: null });
  });

  it('lê resposta já parseada como objeto (Workers AI)', () => {
    assert.deepEqual(parseActivityResponse({ km: 10.5, pace: '5:45' }), { km: 10.5, pace: 345 });
  });

  it('lê objeto sem pace', () => {
    assert.deepEqual(parseActivityResponse({ km: 5.25, pace: null }), { km: 5.25, pace: null });
  });

  it('lê número puro', () => {
    assert.deepEqual(parseActivityResponse(7.3), { km: 7.3, pace: null });
  });

  it('falha com contexto quando não há km', () => {
    assert.throws(() => parseActivityResponse('sem numero'), /Não foi possível extrair km/);
  });

  it('lê JSON inválido por aspas não escapadas no pace', () => {
    assert.deepEqual(parseActivityResponse(`{"km": 5.05, "pace": "6'12"/km"}`), { km: 5.05, pace: 372 });
  });

  it('falha em JSON inválido sem km', () => {
    assert.throws(() => parseActivityResponse(`{"km": null, "pace": "6'12"/km"}`), /Não foi possível extrair km/);
  });

  it('lê número em texto com unidade', () => {
    assert.deepEqual(parseActivityResponse('5,25 km'), { km: 5.25, pace: null });
  });

  it('não extrai km de resposta em prosa que começa com número', () => {
    assert.throws(() => parseActivityResponse('1. **Total Distance:** 5.05 km'), /Não foi possível extrair km/);
  });
});
