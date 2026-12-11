import {Capacitor, registerPlugin} from '@capacitor/core';

/** Android app (Capacitor) helpers. On the web every call is a no-op. */
export const isNative = Capacitor.isNativePlatform();
export const WEB_BASE = 'https://play.febro.id/GhaffiLand/';
/** Server URLs: relative on the web, absolute inside the app (its files are local). */
export const serverUrl = (path: string) => (isNative ? WEB_BASE : './') + path;

type KidLockPlugin = {
  setLocked(o: {locked: boolean}): Promise<{locked: boolean}>;
  status(): Promise<{locked: boolean; version: string; versionCode: number}>;
};
export const KidLock = registerPlugin<KidLockPlugin>('KidLock');

export async function setKidLock(on: boolean) {
  if (!isNative) return false;
  try { return (await KidLock.setLocked({locked: on})).locked; } catch { return false; }
}
export async function appInfo() {
  if (!isNative) return null;
  try { return await KidLock.status(); } catch { return null; }
}

/** Fetches a clip once and keeps it in the app's cache, so Ghaffi's voice works offline later. */
export async function cachedClip(url: string) {
  const c = await caches.open('ghaffiland-voice-v1');
  let r = await c.match(url);
  if (!r) {
    r = await fetch(url);
    if (!r.ok) throw new Error('voice ' + r.status);
    await c.put(url, r.clone());
  }
  return URL.createObjectURL(await r.blob());
}

export type WebBundle = {version: string; zip: string; sha256: string; size: number; minNative: number};
export type AppRelease = {version: string; versionCode: number; apk: string; size: number; sha256?: string; date: string; notes: string[]; web?: WebBundle};

type UpdaterPlugin = {
  info(): Promise<{bundle: string}>;
  apply(o: {url: string; sha256: string; version: string}): Promise<{version: string}>;
  reset(): Promise<void>;
  installApk(o: {url: string; sha256: string}): Promise<{started?: boolean; needsPermission?: boolean}>;
  addListener(e: 'progress', f: (p: {percent: number}) => void): Promise<{remove: () => Promise<void>}>;
};
export const Updater = registerPlugin<UpdaterPlugin>('Updater');

/** Compare dotted versions: 1 when a is newer, -1 when older, 0 when equal. */
export function compareVersions(a: string, b: string) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}
export type UpdatePlan = {kind: 'none'} | {kind: 'web'; bundle: WebBundle} | {kind: 'apk'; rel: AppRelease};
/**
 * What this app needs to be current: nothing, a small in-app web update (no reinstall), or — only when the Android
 * part itself changed — a new APK.
 */
export function planUpdate(rel: AppRelease, webVersion: string, versionCode: number): UpdatePlan {
  if (rel.web && compareVersions(rel.web.version, webVersion) > 0 && versionCode >= rel.web.minNative) return {kind: 'web', bundle: rel.web};
  if (rel.versionCode > versionCode && (!rel.web || versionCode < rel.web.minNative)) return {kind: 'apk', rel};
  return {kind: 'none'};
}
export async function latestRelease(): Promise<AppRelease | null> {
  try {
    const r = await fetch(serverUrl('app.json'), {cache: 'no-store'});
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.version === 'string' && typeof j.apk === 'string' ? j : null;
  } catch { return null; }
}
