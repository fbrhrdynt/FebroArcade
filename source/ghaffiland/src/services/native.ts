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

export type AppRelease = {version: string; versionCode: number; apk: string; size: number; date: string; notes: string[]};
export async function latestRelease(): Promise<AppRelease | null> {
  try {
    const r = await fetch(serverUrl('app.json'), {cache: 'no-store'});
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.version === 'string' && typeof j.apk === 'string' ? j : null;
  } catch { return null; }
}
