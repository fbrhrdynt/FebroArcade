"""Ghaffi child voice worker: reads JSON lines {lang,text,out} on stdin, writes {ok} lines. Holds models while alive."""
import sys, json, re, subprocess, io, warnings
warnings.filterwarnings('ignore')
import numpy as np, pyworld as pw, soundfile as sf, onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
M = '/opt/play/services/ghaffi-voice/models/'
NAMES = {'id': 'id_ID-news_tts-medium', 'en': 'en_US-kristin-medium'}
voices = {}
def voice(lang):
    if lang not in voices:
        voices[lang] = PiperVoice.load(M + NAMES[lang] + '.onnx')
    return voices[lang]
def childify(audio, sr, up=1.45, expr=1.35, warp=1.08):
    f0, t = pw.dio(audio, sr, f0_floor=70, f0_ceil=500, frame_period=5); f0 = pw.stonemask(audio, f0, t, sr)
    sp = pw.cheaptrick(audio, f0, t, sr); ap = pw.d4c(audio, f0, t, sr)
    v = f0 > 0; lf = np.log(np.where(v, f0, 1)); m = lf[v].mean() if v.any() else 0
    nf = np.where(v, np.exp(m + expr * (lf - m)) * up, 0)
    bins = sp.shape[1]; fx = np.arange(bins) / warp
    sp2 = np.array([np.interp(fx, np.arange(bins), r) for r in sp])
    y = pw.synthesize(nf, np.maximum(sp2, 1e-12), ap, sr, 5)
    return y / (np.abs(y).max() + 1e-9) * .9
cfg = SynthesisConfig(length_scale=1.08, noise_scale=.6, noise_w_scale=.7)
for line in sys.stdin:
    try:
        job = json.loads(line); v = voice(job['lang'])
        audio = np.concatenate([c.audio_float_array for c in v.synthesize(job['text'], syn_config=cfg)]).astype(np.float64)
        y = childify(audio, v.config.sample_rate)
        y = np.concatenate([np.zeros(int(.05 * v.config.sample_rate)), y, np.zeros(int(.12 * v.config.sample_rate))])
        buf = io.BytesIO(); sf.write(buf, y, v.config.sample_rate, format='WAV')
        tmp = job['out'] + '.tmp'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'wav', '-i', 'pipe:0', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', '-f', 'mp3', tmp], input=buf.getvalue(), check=True)
        import os; os.replace(tmp, job['out'])
        print(json.dumps({'ok': True}), flush=True)
    except Exception as e:
        print(json.dumps({'ok': False, 'error': str(e)[:200]}), flush=True)
