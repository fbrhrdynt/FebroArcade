"""Speech-to-singing: Piper TTS line -> syllables -> WORLD resynthesis on the melody (pitch + timing), child timbre."""
import json, sys, re, numpy as np, pyworld as pw, soundfile as sf
sys.path.insert(0, '/opt/play/workspace/tmp/singer')
from common import Voice, syllables
FP = 5.0  # WORLD frame period ms
PRE = 0.3  # seconds of lead-in before beat 0 in the vocal file
SAY = {  # how the TTS should pronounce sounds it would otherwise spell out
    'sst': 'syut', 'shh': 'shush', 'E-I-E-I-O': 'ee eye ee eye oh', 'I-ya i-ya o': 'i ya i ya o', 'oek': 'owek',
}
def say(line):
    t = line
    for k, v in SAY.items(): t = re.sub(rf'\b{re.escape(k)}\b', v, t)
    return t.replace('-', ' ')
def nfreq(n):
    m = re.match(r'^([A-G])(#|b)?(\d)$', n); semi = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[m[1]] + (1 if m[2] == '#' else -1 if m[2] == 'b' else 0)
    return 440 * 2 ** ((semi + (int(m[3]) + 1) * 12 - 69) / 12)

def align(notes, S):
    """notes: [(freq, start, dur)] (rests removed). Return S groups of notes."""
    notes = [list(n) for n in notes]
    while len(notes) < S:  # more syllables: split the longest note
        i = max(range(len(notes)), key=lambda k: notes[k][2]); f, s, d = notes[i]
        notes[i:i+1] = [[f, s, d / 2], [f, s + d / 2, d / 2]]
    groups = [[n] for n in notes]
    while len(groups) > S:  # fewer syllables: hold a syllable over the next note (prefer same pitch, then short notes)
        best = min(range(len(groups) - 1), key=lambda k: (groups[k][-1][0] != groups[k+1][0][0], groups[k+1][0][2]))
        groups[best] += groups.pop(best + 1)
    return groups

def sing_line(voice, text, notes, spb, warp=1.05):
    audio, segs = voice.run(say(text), length=1.0, noise=.45, noise_w=.5)
    sr = voice.sr
    syl = syllables(segs)
    notes = [(nfreq(n), s * spb, d * spb) for n, s, d in notes]
    # drop a trailing pickup note after a rest if there are too many notes
    groups = align(notes, len(syl)) if syl else []
    f0, t = pw.harvest(audio, sr, f0_floor=80, f0_ceil=600, frame_period=FP)
    sp = pw.cheaptrick(audio, f0, t, sr); ap = pw.d4c(audio, f0, t, sr)
    nfr = len(f0)
    total = notes[-1][1] + notes[-1][2] + PRE + .4
    out_n = int(total * 1000 / FP) + 1
    src = np.full(out_n, -1.0); tf0 = np.zeros(out_n); voiced_force = np.zeros(out_n, bool)
    def place(a0, a1, b0, b1, pitch_fn, force):
        # map source seconds [a0,a1] onto output seconds [b0,b1]
        i0, i1 = int((b0 + PRE) * 1000 / FP), int((b1 + PRE) * 1000 / FP)
        if i1 <= i0: return
        for i in range(max(0, i0), min(out_n, i1)):
            u = (i - i0) / (i1 - i0); src[i] = (a0 + u * (a1 - a0)) * 1000 / FP
            tf0[i] = pitch_fn((i * FP / 1000) - PRE); voiced_force[i] = force
    for k, (s, g) in enumerate(zip(syl, groups)):
        T0, T1 = g[0][1], g[-1][1] + g[-1][2]
        on, ns, ne, end = s['on'] / sr, s['ns'] / sr, s['ne'] / sr, s['end'] / sr
        nxt_on = (syl[k+1]['ns'] - syl[k+1]['on']) / sr if k + 1 < len(syl) else 0
        o = min(ns - on, .11); c_nat = end - ne
        gap_next = min(nxt_on, .11) if k + 1 < len(syl) and abs(groups[k+1][0][1] - T1) < 1e-6 else 0
        c = min(c_nat, .12, (T1 - T0) * .3)
        pitch = lambda tt, g=g: next((f for f, ss, dd in g if tt < ss + dd), g[-1][0]) if tt >= g[0][1] else g[0][0]
        if o > 0: place(ns - o, ns, T0 - o, T0, pitch, False)
        v_end = T1 - c - gap_next
        place(ns, ne, T0, max(T0 + .03, v_end), pitch, True)
        if c > 0: place(ne, ne + c, v_end, v_end + c, pitch, False)
    # build output parameters
    idx = np.clip(np.round(src).astype(int), 0, nfr - 1); live = src >= 0
    sf0 = np.where(live, f0[idx], 0)
    voiced = live & ((sf0 > 0) | voiced_force)
    # smooth pitch (portamento) + vibrato on long notes
    lf = np.log(np.where(tf0 > 0, tf0, 1)); sm = lf.copy()
    for i in range(1, out_n): sm[i] = sm[i-1] + (lf[i] - sm[i-1]) * (.35 if voiced[i-1] else 1)
    tt = np.arange(out_n) * FP / 1000
    vib = np.zeros(out_n); run = 0
    for i in range(out_n):
        run = run + 1 if voiced[i] else 0
        if run * FP > 250: vib[i] = .018 * min(1, (run * FP - 250) / 200) * np.sin(2 * np.pi * 5.5 * tt[i])
    of0 = np.where(voiced, np.exp(sm + vib), 0)
    osp = np.where(live[:, None], sp[idx], 1e-12); oap = np.where(live[:, None], ap[idx], 1.0)
    oap = np.where(voiced_force[:, None], np.minimum(oap, .4), oap)
    # child timbre: shift the spectral envelope up
    bins = osp.shape[1]; fx = np.arange(bins) / warp
    osp = np.array([np.interp(fx, np.arange(bins), r) for r in osp]); osp = np.maximum(osp, 1e-12)
    y = pw.synthesize(of0.astype(np.float64), np.ascontiguousarray(osp), np.ascontiguousarray(oap), sr, FP)
    # gate silent frames
    gate = np.repeat(live.astype(float), int(sr * FP / 1000))[:len(y)]
    gate = np.convolve(np.pad(gate, (0, max(0, len(y) - len(gate)))), np.ones(64) / 64, 'same')
    return y * gate[:len(y)], sr

def song_vocal(song, voice):
    spb = 60 / song['bpm']; beat = 0; track = None; sr = voice.sr
    for v in song['verses']:
        for li, line in enumerate(v['lines']):
            mel = song['melody'][li]; b = 0; notes = []
            for n, d in mel:
                if n != 'R': notes.append((n, b, d))
                b += d
            y, sr = sing_line(voice, line, notes, spb)
            if track is None: track = np.zeros(int((song_len(song) * spb + PRE + 2) * sr))
            at = int(beat * spb * sr)
            track[at:at + len(y)] += y[:len(track) - at]
            beat += b
    return track / (np.abs(track).max() + 1e-9) * .89, sr
def song_len(song): return sum(sum(d for _, d in m) for m in song['melody']) * len(song['verses'])

if __name__ == '__main__':
    songs = {s['id']: s for s in json.load(open('/opt/play/workspace/tmp/voice-songs.json'))}
    voices = {}
    for sid in sys.argv[2:]:
        s = songs[sid]; name = 'id_ID-news_tts-medium' if s['lang'] == 'id' else 'en_US-kristin-medium'
        vo = voices.get(name) or voices.setdefault(name, Voice(name))
        y, sr = song_vocal(s, vo); sf.write(f'{sys.argv[1]}/{sid}.wav', y, sr); print(sid, round(len(y) / sr, 1), 's')
