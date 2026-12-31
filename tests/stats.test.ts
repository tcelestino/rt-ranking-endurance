import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildMonthStats, isClosed, type MonthData, type Runner } from '../processor/stats';

const RUNNERS: Runner[] = [
  { key: 'ana', name: 'Ana', gender: 'female' },
  { key: 'bia', name: 'Bia', gender: 'female' },
  { key: 'caio', name: 'Caio', gender: 'male' },
];

const monthData = (kms: Record<string, number[]>, detailed: boolean): MonthData => ({
  month: 4,
  activities: new Map(Object.entries(kms)),
  paced: new Map(),
  detailed,
});

describe('buildMonthStats', () => {
  it('conta corridas por gênero e no total', () => {
    const stats = buildMonthStats(monthData({ ana: [5, 10], bia: [3], caio: [8, 9, 4] }, true), 2026, RUNNERS);
    assert.deepEqual([stats.femaleActivities, stats.maleActivities, stats.activities], [3, 3, 6]);
  });

  it('devolve null por gênero quando o mês guarda só o total mensal', () => {
    const stats = buildMonthStats(monthData({ ana: [20], caio: [30] }, false), 2026, RUNNERS);
    assert.deepEqual([stats.femaleActivities, stats.maleActivities, stats.activities], [null, null, null]);
  });
});

describe('isClosed', () => {
  // getCurrentMonth aceita override por CURRENT_MONTH
  delete process.env.CURRENT_MONTH;

  it('fecha o mês vigente no último dia', () => {
    assert.equal(isClosed(12, 2026, new Date(2026, 11, 31)), true);
    assert.equal(isClosed(2, 2026, new Date(2026, 1, 28)), true);
  });

  it('mantém o mês vigente aberto antes do último dia', () => {
    assert.equal(isClosed(12, 2026, new Date(2026, 11, 30)), false);
  });

  it('fecha meses e anos anteriores e não fecha meses futuros', () => {
    assert.equal(isClosed(11, 2026, new Date(2026, 11, 1)), true);
    assert.equal(isClosed(12, 2025, new Date(2026, 0, 1)), true);
    assert.equal(isClosed(12, 2026, new Date(2026, 10, 30)), false);
  });
});
