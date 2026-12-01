import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, calculateStats, withDistance, withoutDistance,
  withToggledDayOff, parseKm, getDates, validateSettings, decodeState,
} from '../lib/challenge.ts';

const initial = () => createInitialState(new Date('2026-11-30T12:00:00'));

test('default Advent has exactly 24 days and all are eligible before December', () => {
  const result = calculateStats(initial(), '2026-11-30');
  assert.equal(result.dates.length, 24);
  assert.equal(result.remainingKm, 42.2);
  assert.equal(result.eligibleDates.length, 24);
  assert.equal(result.dailyKm, 42.2 / 24);
});

test('10 km with ten days left recommends 3.22 km', () => {
  const state = withDistance(initial(), '2026-12-01', 10, '2026-12-15');
  const result = calculateStats(state, '2026-12-15');
  assert.equal(result.eligibleDates.length, 10);
  assert.equal(result.dailyKm, 3.22);
});

test('rest day excludes once, removal restores, and completed days never double count', () => {
  let state = withToggledDayOff(initial(), '2026-12-03');
  assert.equal(calculateStats(state, '2026-12-01').eligibleDates.length, 23);
  state = withDistance(state, '2026-12-03', 2, '2026-12-03');
  assert.equal(state.daysOff.length, 0);
  assert.equal(calculateStats(state, '2026-12-01').eligibleDates.length, 23);
  assert.throws(() => withToggledDayOff(state, '2026-12-03'));
  state = withoutDistance(state, '2026-12-03');
  state = withToggledDayOff(state, '2026-12-03');
  state = withToggledDayOff(state, '2026-12-03');
  assert.equal(calculateStats(state, '2026-12-01').eligibleDates.length, 24);
});

test('retrospective edits replace rather than add, and delete recalculates', () => {
  let state = withDistance(initial(), '2026-12-01', 5, '2026-12-10');
  state = withDistance(state, '2026-12-01', 7.25, '2026-12-10');
  assert.equal(calculateStats(state, '2026-12-10').totalKm, 7.25);
  assert.equal(calculateStats(state, '2026-12-10').eligibleDates.length, 15);
  state = withoutDistance(state, '2026-12-01');
  assert.equal(calculateStats(state, '2026-12-10').totalKm, 0);
});

test('early completion clamps remaining and percentage', () => {
  const result = calculateStats(withDistance(initial(), '2026-12-01', 43, '2026-12-01'), '2026-12-01');
  assert.equal(result.completed, true);
  assert.equal(result.remainingKm, 0);
  assert.equal(result.dailyKm, 0);
  assert.equal(result.percent, 100);
});

test('expired or entirely rested challenge has no infinite/negative recommendation', () => {
  assert.equal(calculateStats(initial(), '2026-12-25').dailyKm, null);
  let state = initial();
  for (const date of getDates(state.settings.startDate, state.settings.endDate)) state = withToggledDayOff(state, date);
  assert.equal(calculateStats(state, '2026-12-01').dailyKm, null);
});

test('integer hundredths prevent floating point accumulation errors', () => {
  let state = withDistance(initial(), '2026-12-01', 0.1, '2026-12-02');
  state = withDistance(state, '2026-12-02', 0.2, '2026-12-02');
  assert.equal(calculateStats(state, '2026-12-02').totalKm, 0.3);
  assert.equal(calculateStats(state, '2026-12-02').remainingKm, 41.9);
});

test('input and date validations reject impossible or excessive values', () => {
  for (const input of ['-1', '0', 'NaN', '1.234', 'Infinity', '', '10000']) assert.throws(() => parseKm(input));
  assert.equal(parseKm(' 3,22 '), 3.22);
  assert.throws(() => getDates('2026-02-30', '2026-03-01'));
  assert.throws(() => getDates('2026-12-24', '2026-12-01'));
  assert.throws(() => getDates('2026-01-01', '2027-12-01'));
  assert.throws(() => validateSettings({ ...initial().settings, targetKm: 0 }));
});

test('changing date range excludes but preserves earlier entries', () => {
  let state = withDistance(initial(), '2026-12-01', 5, '2026-12-02');
  state = { ...state, settings: { ...state.settings, startDate: '2026-12-02' } };
  assert.equal(calculateStats(state, '2026-12-02').totalKm, 0);
  assert.equal(state.entries['2026-12-01'], 5);
});

test('storage roundtrip preserves data and rejects corrupted data', () => {
  const state = withDistance(initial(), '2026-12-01', 3.22, '2026-12-01');
  assert.deepEqual(decodeState(JSON.stringify(state)), state);
  assert.throws(() => decodeState('invalid'));
  assert.throws(() => decodeState(JSON.stringify({ ...state, version: 2 })));
});

test('rest dates outside a changed challenge remain removable', () => {
  let state = withToggledDayOff(initial(), '2026-12-01');
  state = { ...state, settings: { ...state.settings, startDate: '2026-12-02' } };
  assert.equal(withToggledDayOff(state, '2026-12-01').daysOff.length, 0);
});
