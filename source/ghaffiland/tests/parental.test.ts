// @vitest-environment jsdom
import {describe, expect, it, beforeEach} from 'vitest';
import {controlDefaults, inBedtime, lockReason, grant, hashPin, pinMatches, readControls, writeControls, addMinutes, minutesToday, today} from '../src/services/parental';

const at = (h: number, m = 0) => { const d = new Date(2026, 11, 10, h, m); return d; };
describe('parental controls', () => {
  beforeEach(() => localStorage.clear());
  it('handles a bedtime window across midnight', () => {
    const c = {...controlDefaults, bedtime: true, bedFrom: '20:00', bedTo: '06:00'};
    expect(inBedtime(c, at(21))).toBe(true); expect(inBedtime(c, at(3))).toBe(true);
    expect(inBedtime(c, at(6))).toBe(false); expect(inBedtime(c, at(12))).toBe(false);
    expect(inBedtime({...c, bedtime: false}, at(21))).toBe(false);
    expect(lockReason(c, 0, at(22))).toBe('bedtime');
  });
  it('locks at the daily limit and unlocks with extra time from the parent', () => {
    const c = {...controlDefaults, dailyLimit: 30};
    const noon = at(12);
    expect(lockReason(c, 29, noon)).toBeNull();
    expect(lockReason(c, 30, noon)).toBe('limit');
    const g = grant(c, 10, 31, noon);
    expect(lockReason(g, 35, noon)).toBeNull();
    expect(lockReason(g, 41, noon)).toBe('limit');
    const bed = {...controlDefaults, bedtime: true};
    expect(lockReason(grant(bed, 20, 0, at(21)), 0, at(21, 10))).toBeNull();
    expect(lockReason(grant(bed, 20, 0, at(21)), 0, at(21, 30))).toBe('bedtime');
  });
  it('stores a hashed PIN and validates settings read from storage', () => {
    const c = {...controlDefaults, pin: hashPin('1357'), dailyLimit: 45};
    writeControls(c);
    const r = readControls();
    expect(r.pin).not.toContain('1357'); expect(pinMatches(r, '1357')).toBe(true); expect(pinMatches(r, '1358')).toBe(false);
    expect(r.dailyLimit).toBe(45);
    localStorage.setItem('ghaffiland.parent.v1', JSON.stringify({dailyLimit: 7, pin: 'x', bedFrom: '25:00'}));
    const bad = readControls(); expect(bad.dailyLimit).toBe(0); expect(bad.pin).toBe(''); expect(bad.bedFrom).toBe('20:00');
  });
  it('adds up minutes per day', () => {
    addMinutes(.25); addMinutes(.25);
    expect(minutesToday()).toBe(.5);
    expect(minutesToday(today(new Date(2020, 0, 1)))).toBe(0);
  });
});
