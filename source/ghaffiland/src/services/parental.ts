/**
 * Parental controls, stored on this device only: a parent PIN, a daily play limit, bedtime,
 * which content is shown, and a small usage diary (minutes per day, activities played).
 */
export type Controls = {
  pin: string;             // hashed 4-digit PIN; '' = not set yet
  dailyLimit: number;      // minutes per day, 0 = no limit
  bedtime: boolean; bedFrom: string; bedTo: string;  // 'HH:MM'
  hiddenWorlds: string[];
  youtube: boolean;        // the 17 online YouTube songs
  skyhop: boolean;
  kidLock: boolean;        // Android app: pin the app to the screen
  extra: {date: string; minutes: number; bedtimeUntil: number};  // today's extra time granted with the PIN
};
export type Usage = Record<string, {m: number; a: Record<string, number>}>;  // date → minutes, activity plays

export const CONTROLS_KEY = 'ghaffiland.parent.v1';
export const USAGE_KEY = 'ghaffiland.usage.v1';
export const LIMITS = [0, 15, 20, 30, 45, 60, 90, 120];
export const controlDefaults: Controls = {
  pin: '', dailyLimit: 0, bedtime: false, bedFrom: '20:00', bedTo: '06:00',
  hiddenWorlds: [], youtube: true, skyhop: true, kidLock: false, extra: {date: '', minutes: 0, bedtimeUntil: 0},
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export function readControls(): Controls {
  try {
    const s = JSON.parse(localStorage.getItem(CONTROLS_KEY) || '{}');
    const c = {...controlDefaults, extra: {...controlDefaults.extra}};
    if (typeof s.pin === 'string' && /^[0-9a-f]{8}$/.test(s.pin)) c.pin = s.pin;
    if (LIMITS.includes(s.dailyLimit)) c.dailyLimit = s.dailyLimit;
    for (const k of ['bedtime', 'youtube', 'skyhop', 'kidLock'] as const) if (typeof s[k] === 'boolean') c[k] = s[k];
    if (TIME.test(s.bedFrom)) c.bedFrom = s.bedFrom;
    if (TIME.test(s.bedTo)) c.bedTo = s.bedTo;
    if (Array.isArray(s.hiddenWorlds)) c.hiddenWorlds = s.hiddenWorlds.filter((w: unknown) => typeof w === 'string').slice(0, 20);
    if (s.extra && typeof s.extra.date === 'string' && Number.isFinite(s.extra.minutes) && Number.isFinite(s.extra.bedtimeUntil)) c.extra = {date: s.extra.date, minutes: Math.max(0, Math.min(600, s.extra.minutes)), bedtimeUntil: s.extra.bedtimeUntil};
    return c;
  } catch { return {...controlDefaults}; }
}
export function writeControls(c: Controls) { try { localStorage.setItem(CONTROLS_KEY, JSON.stringify(c)); } catch { /* storage full or blocked */ } }

/** Not security against adults; it keeps a small child out of the settings. */
export function hashPin(pin: string) {
  let h = 0x811c9dc5;
  for (const ch of 'ghaffiland:' + pin + ':pin') { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export const pinMatches = (c: Controls, pin: string) => !!c.pin && c.pin === hashPin(pin);

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function readUsage(): Usage {
  try { const u = JSON.parse(localStorage.getItem(USAGE_KEY) || '{}'); return u && typeof u === 'object' ? u : {}; } catch { return {}; }
}
function writeUsage(u: Usage) {
  // keep 31 days
  const keys = Object.keys(u).sort(); for (const k of keys.slice(0, Math.max(0, keys.length - 31))) delete u[k];
  try { localStorage.setItem(USAGE_KEY, JSON.stringify(u)); } catch { /* ignore */ }
}
export function addMinutes(min: number, date = today()) {
  const u = readUsage(); const d = u[date] ?? (u[date] = {m: 0, a: {}}); d.m = Math.round((d.m + min) * 100) / 100; writeUsage(u); return d.m;
}
export function recordActivity(id: string, date = today()) {
  const u = readUsage(); const d = u[date] ?? (u[date] = {m: 0, a: {}}); d.a[id] = (d.a[id] || 0) + 1; writeUsage(u);
}
export const minutesToday = (date = today()) => readUsage()[date]?.m ?? 0;

const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/** Is `now` inside the bedtime window (which may cross midnight)? */
export function inBedtime(c: Controls, now = new Date()) {
  if (!c.bedtime) return false;
  const n = now.getHours() * 60 + now.getMinutes(), a = mins(c.bedFrom), b = mins(c.bedTo);
  if (a === b) return false;
  return a < b ? n >= a && n < b : n >= a || n < b;
}
export type LockReason = 'limit' | 'bedtime' | null;
export function lockReason(c: Controls, used: number, now = new Date()): LockReason {
  if (inBedtime(c, now) && now.getTime() > c.extra.bedtimeUntil) return 'bedtime';
  const extra = c.extra.date === today(now) ? c.extra.minutes : 0;
  if (c.dailyLimit > 0 && used >= c.dailyLimit + extra) return 'limit';
  return null;
}
/** Grant extra play time for today (limit) or a while past bedtime. */
export function grant(c: Controls, minutes: number, used: number, now = new Date()): Controls {
  const d = today(now);
  const base = c.extra.date === d ? c.extra.minutes : 0;
  const limitExtra = c.dailyLimit > 0 ? Math.max(base, used - c.dailyLimit) + minutes : base;
  return {...c, extra: {date: d, minutes: limitExtra, bedtimeUntil: inBedtime(c, now) ? now.getTime() + minutes * 60000 : c.extra.bedtimeUntil}};
}
