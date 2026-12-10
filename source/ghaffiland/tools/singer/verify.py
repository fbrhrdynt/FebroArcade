import json, sys, numpy as np, pyworld as pw, soundfile as sf
sys.path.insert(0, '/opt/play/workspace/tmp/singer')
from sing import nfreq, PRE
songs = {s['id']: s for s in json.load(open('/opt/play/workspace/tmp/voice-songs.json'))}
for sid in sys.argv[2:]:
    s = songs[sid]; y, sr = sf.read(f'{sys.argv[1]}/{sid}.wav'); spb = 60 / s['bpm']
    f0, t = pw.harvest(y, sr, f0_floor=100, f0_ceil=900, frame_period=10)
    errs = []; cover = []; beat = 0
    for v in s['verses']:
        for m in s['melody']:
            for n, d in m:
                if n != 'R':
                    a, b = int((PRE + (beat + d * .25) * spb) * 100), int((PRE + (beat + d * .8) * spb) * 100)
                    seg = f0[a:b]; vv = seg[seg > 0]; cover.append(len(vv) / max(1, len(seg)))
                    if len(vv): errs.append(np.median(np.abs(1200 * np.log2(vv / nfreq(n)))))
                beat += d
    print(sid, 'notes', len(cover), 'voiced-in-note %.0f%%' % (100 * np.mean(cover)), 'pitch err median %.0f cents, p90 %.0f' % (np.median(errs), np.percentile(errs, 90)), 'rms', round(float(np.sqrt(np.mean(y**2))), 3))
