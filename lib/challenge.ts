export interface ChallengeSettings {
  targetKm: number;
  startDate: string;
  endDate: string;
}

export interface ChallengeState {
  version: 1;
  settings: ChallengeSettings;
  entries: Record<string, number>;
  daysOff: string[];
}

export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseDate(key: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error('Use dates in YYYY-MM-DD format.');
  const date = new Date(`${key}T12:00:00`);
  if (!Number.isFinite(date.getTime()) || dateKey(date) !== key) throw new Error('Enter a valid calendar date.');
  return date;
}

export function getDates(start: string, end: string): string[] {
  const date = parseDate(start);
  parseDate(end);
  if (start > end) throw new Error('The end date must be on or after the start date.');
  const dates: string[] = [];
  while (dateKey(date) <= end) {
    dates.push(dateKey(date));
    if (dates.length > 366) throw new Error('Keep the challenge to 366 days or fewer.');
    date.setDate(date.getDate() + 1);
  }
  return dates;
}

function validateKm(km: number): void {
  if (!Number.isFinite(km) || km < 0.01 || km > 9999.99 || Math.abs(km * 100 - Math.round(km * 100)) > 0.000001) {
    throw new Error('Enter a distance from 0.01 to 9999.99 km, with up to two decimal places.');
  }
}

export function parseKm(input: string): number {
  const cleaned = input.trim().replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) throw new Error('Enter a positive distance with up to two decimal places.');
  const km = Number(cleaned);
  validateKm(km);
  return km;
}

export function formatKm(km: number): string {
  return km.toFixed(2);
}

export function validateSettings(settings: ChallengeSettings): void {
  validateKm(settings.targetKm);
  getDates(settings.startDate, settings.endDate);
}

export function createInitialState(now = new Date()): ChallengeState {
  const year = now.getFullYear();
  return {
    version: 1,
    settings: { targetKm: 42.2, startDate: `${year}-12-01`, endDate: `${year}-12-24` },
    entries: {},
    daysOff: [],
  };
}

export function decodeState(raw: string): ChallengeState {
  const value = JSON.parse(raw);
  if (!value || value.version !== 1 || !value.settings || !value.entries || typeof value.entries !== 'object' || Array.isArray(value.entries) || !Array.isArray(value.daysOff)) {
    throw new Error('Saved challenge data could not be read. Your saved data has not been changed.');
  }
  validateSettings(value.settings);
  for (const [date, km] of Object.entries(value.entries)) {
    parseDate(date);
    if (typeof km !== 'number') throw new Error('Saved running distance is invalid.');
    validateKm(km);
  }
  for (const date of value.daysOff) {
    if (typeof date !== 'string') throw new Error('Saved rest date is invalid.');
    parseDate(date);
  }
  return {
    version: 1,
    settings: {
      targetKm: value.settings.targetKm,
      startDate: value.settings.startDate,
      endDate: value.settings.endDate,
    },
    entries: value.entries,
    daysOff: [...new Set<string>(value.daysOff)].filter(date => value.entries[date] === undefined),
  };
}

export function calculateStats(state: ChallengeState, today = dateKey()) {
  const dates = getDates(state.settings.startDate, state.settings.endDate);
  const totalCents = dates.reduce((sum, date) => sum + Math.round((state.entries[date] ?? 0) * 100), 0);
  const targetCents = Math.round(state.settings.targetKm * 100);
  const remainingCents = Math.max(0, targetCents - totalCents);
  const eligibleDates = dates.filter(date => date >= today && state.entries[date] === undefined && !state.daysOff.includes(date));
  return {
    dates,
    totalKm: totalCents / 100,
    remainingKm: remainingCents / 100,
    eligibleDates,
    dailyKm: remainingCents === 0 ? 0 : eligibleDates.length ? remainingCents / 100 / eligibleDates.length : null,
    percent: Math.min(100, totalCents / targetCents * 100),
    completed: remainingCents === 0,
    completedDays: dates.filter(date => state.entries[date] !== undefined).length,
  };
}

function requireChallengeDate(state: ChallengeState, date: string) {
  parseDate(date);
  if (date < state.settings.startDate || date > state.settings.endDate) throw new Error('This date is outside the current challenge.');
}

export function withDistance(state: ChallengeState, date: string, km: number, today = dateKey()): ChallengeState {
  requireChallengeDate(state, date);
  validateKm(km);
  if (date > today) throw new Error('You can log a run on this date or afterwards.');
  return { ...state, entries: { ...state.entries, [date]: km }, daysOff: state.daysOff.filter(day => day !== date) };
}

export function withoutDistance(state: ChallengeState, date: string): ChallengeState {
  requireChallengeDate(state, date);
  const entries = { ...state.entries };
  delete entries[date];
  return { ...state, entries };
}

export function withToggledDayOff(state: ChallengeState, date: string): ChallengeState {
  if (state.daysOff.includes(date)) {
    return { ...state, daysOff: state.daysOff.filter(day => day !== date) };
  }
  requireChallengeDate(state, date);
  if (state.entries[date] !== undefined) throw new Error('Remove the logged run before making this a rest day.');
  return { ...state, daysOff: [...state.daysOff, date] };
}
