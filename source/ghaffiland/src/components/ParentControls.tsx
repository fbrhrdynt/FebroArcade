import {useEffect, useMemo, useState} from 'react';
import {type Controls, LIMITS, hashPin, pinMatches, readUsage, today, grant, minutesToday, type LockReason} from '../services/parental';
import {isNative, latestRelease, appInfo, setKidLock, serverUrl, Updater, planUpdate, type AppRelease, type UpdatePlan, type WebBundle} from '../services/native';
import {WEB_VERSION} from '../version';
import {worlds, activities} from '../data/curriculum';
import {Ghaffi} from './Ghaffi';

/* ---------- PIN pad ---------- */
export function PinPad({title, hint, onDone, error}: {title: string; hint?: string; onDone: (pin: string) => void; error?: string}) {
  const [pin, setPin] = useState('');
  useEffect(() => { if (pin.length === 4) { const p = pin; const t = window.setTimeout(() => { onDone(p); setPin(''); }, 140); return () => window.clearTimeout(t); } }, [pin]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) setPin(p => (p + e.key).slice(0, 4)); else if (e.key === 'Backspace') setPin(p => p.slice(0, -1)); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, []);
  return <div className="pin">
    <strong className="pin-title">{title}</strong>{hint && <p className="pin-hint">{hint}</p>}
    <div className="pin-dots" aria-label={`${pin.length} dari 4 angka`}>{[0, 1, 2, 3].map(i => <i key={i} className={i < pin.length ? 'on' : ''}/>)}</div>
    <p className="pin-error" role="alert">{error}</p>
    <div className="pin-keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => k === '' ? <span key={i}/> :
      <button key={i} type="button" aria-label={k === '⌫' ? 'Hapus' : k} onClick={() => setPin(p => k === '⌫' ? p.slice(0, -1) : (p + k).slice(0, 4))}>{k}</button>)}</div>
  </div>;
}

/** Grown-up check used before creating or resetting the PIN: a random multiplication, typed in. */
function useChallenge() {
  return useMemo(() => { const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4); return {a, b, answer: a * b}; }, []);
}
function GrownUpCheck({onPass}: {onPass: () => void}) {
  const ch = useChallenge(); const [v, setV] = useState(''); const [err, setErr] = useState('');
  return <form className="pin grown" onSubmit={e => { e.preventDefault(); if (Number(v) === ch.answer) onPass(); else { setErr('Belum tepat. Coba lagi, ya.'); setV(''); } }}>
    <strong className="pin-title">Ketik hasil {ch.a} × {ch.b}</strong>
    <p className="pin-hint">Supaya hanya orang dewasa yang bisa membuat atau mengganti PIN.</p>
    <input inputMode="numeric" pattern="[0-9]*" maxLength={3} value={v} onChange={e => setV(e.target.value.replace(/\D/g, ''))} aria-label="Jawaban" autoFocus/>
    <p className="pin-error" role="alert">{err}</p>
    <button className="primary" type="submit" disabled={!v}>Lanjut</button>
  </form>;
}

/* ---------- gate in front of the parent room ---------- */
export function ParentGate({controls, onControls, onOpen, onCancel}: {controls: Controls; onControls: (c: Controls) => void; onOpen: () => void; onCancel: () => void}) {
  const [step, setStep] = useState<'check' | 'enter' | 'new' | 'confirm'>(controls.pin ? 'enter' : 'check');
  const [first, setFirst] = useState(''); const [err, setErr] = useState(''); const [tries, setTries] = useState(0);
  return <section className="center-page gate gate-pin">
    <span className="eyebrow">KHUSUS ORANG TUA</span>
    <h1 data-heading tabIndex={-1}>{controls.pin ? 'Masukkan PIN' : 'Buat PIN orang tua'}</h1>
    {step === 'check' && <GrownUpCheck onPass={() => setStep('new')}/>}
    {step === 'enter' && <PinPad title="PIN 4 angka" error={err} onDone={p => { if (pinMatches(controls, p)) onOpen(); else { setTries(t => t + 1); setErr(tries >= 2 ? 'PIN salah. Lupa PIN? Ketuk “Lupa PIN” di bawah.' : 'PIN salah, coba lagi.'); } }}/>}
    {step === 'new' && <PinPad title="Pilih PIN baru (4 angka)" hint="Jangan pakai tanggal lahir anak." error={err} onDone={p => { setFirst(p); setErr(''); setStep('confirm'); }}/>}
    {step === 'confirm' && <PinPad title="Ulangi PIN" error={err} onDone={p => { if (p === first) { onControls({...controls, pin: hashPin(p)}); onOpen(); } else { setErr('PIN tidak sama. Ulangi dari awal.'); setStep('new'); } }}/>}
    <div className="controls">
      {step === 'enter' && <button onClick={() => { setErr(''); setStep('check'); }}>Lupa PIN</button>}
      <button onClick={onCancel}>Kembali bermain</button>
    </div>
  </section>;
}

/* ---------- lock screen (daily limit, bedtime) ---------- */
export function LockScreen({reason, nickname, controls, onControls}: {reason: Exclude<LockReason, null>; nickname: string; controls: Controls; onControls: (c: Controls) => void}) {
  const [asking, setAsking] = useState(false); const [ok, setOk] = useState(false); const [err, setErr] = useState('');
  const bed = reason === 'bedtime';
  return <div className="lock-screen" role="dialog" aria-modal="true" aria-label={bed ? 'Waktunya tidur' : 'Waktu main habis'} data-reason={reason}>
    <div className="lock-card">
      <div className="lock-ghaffi"><Ghaffi interactive={false} size="100%" mood="idle"/></div>
      <h1>{bed ? `Waktunya tidur, ${nickname}!` : `Waktu main hari ini sudah selesai, ${nickname}!`}</h1>
      <p>{bed ? 'GhaffiLand juga tidur dulu. Sampai besok pagi, ya! 🌙' : 'Hebat sudah belajar hari ini. Ayo istirahat, minum air, dan main di luar layar. Besok kita main lagi!'}</p>
      {!asking && <button className="lock-parent" onClick={() => setAsking(true)}>Orang tua</button>}
      {asking && !ok && <PinPad title="PIN orang tua" error={err} onDone={p => { if (pinMatches(controls, p)) { setOk(true); setErr(''); } else setErr('PIN salah.'); }}/>}
      {ok && <div className="lock-grant"><strong>Tambah waktu</strong><div>{[10, 20, 30].map(m => <button key={m} onClick={() => onControls(grant(controls, m, minutesToday()))}>+{m} menit</button>)}</div><button onClick={() => { setAsking(false); setOk(false); }}>Tetap kunci</button></div>}
    </div>
  </div>;
}

/* ---------- parent room cards ---------- */
const fmt = (m: number) => m < 1 ? '< 1 menit' : m < 60 ? `${Math.round(m)} menit` : `${Math.floor(m / 60)} jam ${Math.round(m % 60)} menit`;

export function ControlsCard({controls, onControls}: {controls: Controls; onControls: (c: Controls) => void}) {
  const set = <K extends keyof Controls>(k: K, v: Controls[K]) => onControls({...controls, [k]: v});
  const [changing, setChanging] = useState<'' | 'old' | 'new' | 'confirm'>(''); const [first, setFirst] = useState(''); const [msg, setMsg] = useState('');
  const toggleWorld = (id: string, on: boolean) => set('hiddenWorlds', on ? controls.hiddenWorlds.filter(w => w !== id) : [...controls.hiddenWorlds, id]);
  return <section className="settings-card wide parent-controls">
    <h2>Kontrol orang tua</h2>
    <div className="pc-grid">
      <div>
        <h3>Waktu main</h3>
        <label>Batas main per hari<select value={controls.dailyLimit} onChange={e => set('dailyLimit', Number(e.target.value))}>{LIMITS.map(m => <option key={m} value={m}>{m === 0 ? 'Tanpa batas' : fmt(m)}</option>)}</select></label>
        <p className="note">Setelah batas tercapai, GhaffiLand terkunci sampai besok. Orang tua bisa menambah waktu dengan PIN.</p>
        <label className="toggle"><span>Jam tidur (aplikasi terkunci)</span><input type="checkbox" checked={controls.bedtime} onChange={e => set('bedtime', e.target.checked)}/></label>
        {controls.bedtime && <div className="pc-times"><label>Mulai<input type="time" value={controls.bedFrom} onChange={e => e.target.value && set('bedFrom', e.target.value)}/></label><label>Sampai<input type="time" value={controls.bedTo} onChange={e => e.target.value && set('bedTo', e.target.value)}/></label></div>}
      </div>
      <div>
        <h3>Konten yang tampil</h3>
        {worlds.map(w => <label className="toggle" key={w.id}><span>{w.name}</span><input type="checkbox" checked={!controls.hiddenWorlds.includes(w.id)} onChange={e => toggleWorld(w.id, e.target.checked)}/></label>)}
        <label className="toggle"><span>Game Skyhop</span><input type="checkbox" checked={controls.skyhop} onChange={e => set('skyhop', e.target.checked)}/></label>
        <label className="toggle"><span>Lagu video YouTube (perlu internet)</span><input type="checkbox" checked={controls.youtube} onChange={e => set('youtube', e.target.checked)}/></label>
      </div>
      <div>
        <h3>Keamanan</h3>
        {isNative && <><label className="toggle"><span>Kunci layar anak (tidak bisa keluar dari GhaffiLand)</span><input type="checkbox" checked={controls.kidLock} onChange={async e => { const on = e.target.checked; const ok = await setKidLock(on); set('kidLock', on && ok); setMsg(on ? (ok ? 'Layar terkunci di GhaffiLand. Untuk keluar, matikan di sini.' : 'Belum bisa mengunci. Izinkan “Sematkan aplikasi” di pengaturan tablet.') : 'Kunci layar dimatikan.'); }}/></label>
          <p className="note">Memakai fitur “Sematkan layar” Android. Tablet akan meminta konfirmasi pertama kali.</p></>}
        {!changing && <button onClick={() => { setMsg(''); setChanging('old'); }}>Ganti PIN</button>}
        {changing === 'old' && <PinPad title="PIN lama" onDone={p => { if (pinMatches(controls, p)) setChanging('new'); else setMsg('PIN lama salah.'); }} error={msg}/>}
        {changing === 'new' && <PinPad title="PIN baru" onDone={p => { setFirst(p); setChanging('confirm'); }}/>}
        {changing === 'confirm' && <PinPad title="Ulangi PIN baru" onDone={p => { if (p === first) { set('pin', hashPin(p)); setMsg('PIN berhasil diganti.'); } else setMsg('PIN tidak sama.'); setChanging(''); }}/>}
        {changing && <button onClick={() => setChanging('')}>Batal</button>}
        {msg && !changing && <p role="status" className="note">{msg}</p>}
      </div>
    </div>
  </section>;
}

export function UsageCard({controls}: {controls: Controls}) {
  const u = readUsage(); const now = new Date();
  const days = Array.from({length: 7}, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (6 - i)); const k = today(d); return {k, label: d.toLocaleDateString('id-ID', {weekday: 'short'}), m: u[k]?.m ?? 0}; });
  const max = Math.max(controls.dailyLimit || 0, ...days.map(d => d.m), 10);
  const t = u[today()]; const top = Object.entries(t?.a ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const week = days.reduce((n, d) => n + d.m, 0);
  return <section className="settings-card wide usage-card">
    <h2>Laporan main</h2>
    <div className="usage-stats"><span><b>{fmt(t?.m ?? 0)}</b>hari ini{controls.dailyLimit ? ` dari ${fmt(controls.dailyLimit)}` : ''}</span><span><b>{fmt(week)}</b>7 hari terakhir</span><span><b>{fmt(week / 7)}</b>rata-rata per hari</span></div>
    <div className="usage-bars" role="img" aria-label="Menit bermain 7 hari terakhir">{days.map(d => <div key={d.k} className={d.k === today() ? 'now' : ''}><i style={{height: `${Math.max(3, d.m / max * 100)}%`}} title={fmt(d.m)}/><span>{d.label}</span></div>)}
      {controls.dailyLimit > 0 && <hr style={{bottom: `${controls.dailyLimit / max * 100}%`}} aria-hidden="true"/>}</div>
    <h3>Dimainkan hari ini</h3>
    {top.length ? <ol className="usage-top">{top.map(([id, n]) => <li key={id}><span>{activities.find(a => a.id === id)?.name ?? id}</span><b>{n}×</b></li>)}</ol> : <p className="note">Belum ada permainan hari ini.</p>}
  </section>;
}

export function AppCard() {
  const [rel, setRel] = useState<AppRelease | null | undefined>(undefined);
  const [info, setInfo] = useState<{version: string; versionCode: number} | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<'' | 'web' | 'apk'>('');
  const [pct, setPct] = useState(-1);
  const [msg, setMsg] = useState('');
  const check = async () => { setChecking(true); setMsg(''); const [r, i] = await Promise.all([latestRelease(), appInfo()]); setRel(r); setInfo(i); setChecking(false); if (!r) setMsg('Belum bisa cek update. Pastikan tablet tersambung internet.'); };
  useEffect(() => { check(); }, []);
  useEffect(() => { if (!isNative) return; const h = Updater.addListener('progress', p => setPct(p.percent)); return () => { h.then(x => x.remove()); }; }, []);
  const plan: UpdatePlan = isNative && rel && info ? planUpdate(rel, WEB_VERSION, info.versionCode) : {kind: 'none'};
  const mb = (n: number) => `${Math.max(1, Math.round(n / 1048576))} MB`;
  async function updateWeb(b: WebBundle) {
    setBusy('web'); setPct(0); setMsg('Mengunduh update…');
    try { await Updater.apply({url: serverUrl(b.zip), sha256: b.sha256, version: b.version}); setMsg('Update terpasang. GhaffiLand dimuat ulang…'); }
    catch { setBusy(''); setPct(-1); setMsg('Update gagal. Coba lagi saat internet lancar.'); }
  }
  async function updateApk(r: AppRelease) {
    if (!r.sha256) return;
    setBusy('apk'); setPct(0); setMsg('Mengunduh aplikasi baru…');
    try {
      const res = await Updater.installApk({url: serverUrl(r.apk), sha256: r.sha256});
      setMsg(res.needsPermission ? 'Izinkan “Instal aplikasi dari sumber ini” untuk GhaffiLand, lalu ketuk tombol ini lagi.' : 'Ikuti layar pemasangan Android. Progres dan PIN tetap tersimpan.');
    } catch { setMsg('Unduhan gagal. Coba lagi.'); }
    setBusy(''); setPct(-1);
  }
  return <section className="settings-card wide app-card">
    <h2>{isNative ? 'Update GhaffiLand' : 'Aplikasi Android GhaffiLand'}</h2>
    {isNative ? <>
      <p>Versi terpasang: <b>v{WEB_VERSION}</b> <small className="note">(aplikasi v{info?.version ?? '…'})</small></p>
      {plan.kind === 'none' && rel && <p className="update-ok">✓ GhaffiLand sudah versi terbaru.</p>}
      {plan.kind === 'web' && <div className="update-box"><strong>Update tersedia: v{plan.bundle.version}</strong><span>Ukuran {mb(plan.bundle.size)} · tidak perlu pasang ulang aplikasi.</span>
        <button className="primary" disabled={!!busy} onClick={() => updateWeb(plan.bundle)}>{busy === 'web' ? `Mengunduh… ${pct >= 0 ? pct + '%' : ''}` : '⬇ Update sekarang'}</button></div>}
      {plan.kind === 'apk' && <div className="update-box"><strong>Versi aplikasi baru: v{plan.rel.version}</strong><span>Bagian Android ikut berubah, jadi Android akan meminta konfirmasi pasang ({mb(plan.rel.size)}).</span>
        <button className="primary" disabled={!!busy} onClick={() => updateApk(plan.rel)}>{busy === 'apk' ? `Mengunduh… ${pct >= 0 ? pct + '%' : ''}` : '⬇ Download & pasang'}</button></div>}
      {busy && pct >= 0 && <span className="update-bar" aria-hidden="true"><i style={{width: `${pct}%`}}/></span>}
      <div className="controls"><button disabled={checking || !!busy} onClick={check}>{checking ? 'Mengecek…' : '↻ Cek update'}</button></div>
    </> : <p>Pasang GhaffiLand langsung di tablet anak. Semua permainan, lagu, dan suara ada di dalam aplikasi dan bisa dimainkan tanpa internet. Setelah terpasang, update berikutnya cukup lewat tombol “Cek update” di menu Orang Tua tanpa pasang ulang.</p>}
    {msg && <p role="status" className="note">{msg}</p>}
    {!isNative && rel === undefined && <p className="note">Mencari versi terbaru…</p>}
    {!isNative && rel && <a className="button primary app-download" href={serverUrl(rel.apk)} download>⬇ Download APK v{rel.version} ({mb(rel.size)})</a>}
    {!isNative && rel && <ol className="app-steps">
      <li>Buka halaman ini di tablet anak, lalu ketuk <b>Download APK</b>.</li>
      <li>Buka file <b>GhaffiLand</b> yang sudah terunduh. Jika diminta, izinkan <b>“Instal aplikasi tidak dikenal”</b> untuk browser.</li>
      <li>Ketuk <b>Instal</b>, lalu buka GhaffiLand. Buat PIN di menu Orang Tua dan nyalakan <b>Kunci layar anak</b>.</li>
    </ol>}
    {rel && rel.notes?.length > 0 && <details><summary>Yang baru di v{rel.web?.version ?? rel.version}</summary><ul>{rel.notes.map(n => <li key={n}>{n}</li>)}</ul></details>}
  </section>;
}
