import json, numpy as np, onnxruntime as ort, warnings
warnings.filterwarnings('ignore')
from piper_tts import PiperVoice
V = '/opt/play/workspace/tmp/voices/'
VOWELS = set('aeiouəɛɪʊɔæɑɒʌɜɐøyɨʉɯɵœɤ')
SKIP = set('ˈˌ')
class Voice:
    def __init__(self, name):
        self.v = PiperVoice.load(V + name + '.onnx')
        self.s = ort.InferenceSession(V + name + '.dur.onnx', providers=['CPUExecutionProvider'])
        self.inv = {i[0]: p for p, i in self.v.config.phoneme_id_map.items()}
        self.sr = self.v.config.sample_rate
    def run(self, text, length=1.0, noise=.5, noise_w=.6):
        phs = [p for sent in self.v.phonemize(text) for p in sent + [' ']][:-1]
        ids = self.v.phonemes_to_ids(phs)
        a, w = self.s.run(None, {'input': np.array([ids], dtype=np.int64), 'input_lengths': np.array([len(ids)], dtype=np.int64), 'scales': np.array([noise, length, noise_w], dtype=np.float32)})
        audio = a.flatten().astype(np.float64)
        # phoneme list with sample spans; pad '_' after a phoneme belongs to it
        segs = []; t = 0
        for i, d in zip(ids, w.flatten()):
            p = self.inv[i]; n = int(d) * 256
            if p == '_' and segs: segs[-1][2] += n
            else: segs.append([p, t, t + n])
            t += n
        # fix ends to be contiguous
        for k in range(1, len(segs)): segs[k][1] = segs[k-1][2]
        return audio[:t] if len(audio) >= t else np.pad(audio, (0, t - len(audio))), segs
def syllables(segs):
    """Group phonemes into syllables: [onset_start, nucleus_start, nucleus_end, coda_end, word_end?]."""
    nuc = []; k = 0; ph = [s for s in segs]
    i = 0
    while i < len(ph):
        if ph[i][0] in VOWELS:
            j = i
            while j + 1 < len(ph) and (ph[j+1][0] in VOWELS or ph[j+1][0] == 'ː'): j += 1
            nuc.append([i, j]); i = j + 1
        else: i += 1
    out = []
    for n, (i, j) in enumerate(nuc):
        # onset: consonants back to previous nucleus; give previous syllable a coda if >1 consonant within a word
        prev_end = nuc[n-1][1] + 1 if n else 0
        cons = [k for k in range(prev_end, i) if ph[k][0] not in SKIP and ph[k][0] not in '^$']
        if n and ' ' not in [ph[k][0] for k in range(prev_end, i)] and len(cons) > 1:
            onset_k = cons[-1]
        else:
            # word boundary: onset is everything after the space
            sp = [k for k in range(prev_end, i) if ph[k][0] == ' ']
            onset_k = (sp[-1] + 1) if sp else (cons[0] if cons else i)
        out.append({'on': ph[onset_k][1] if onset_k < i else ph[i][1], 'ns': ph[i][1], 'ne': ph[j][2]})
    for n, s in enumerate(out):
        s['end'] = out[n+1]['on'] if n + 1 < len(out) else ph[-1][2]
        # trim trailing silence '$' / '^'
    if out and ph[-1][0] == '$': out[-1]['end'] = ph[-1][1]
    if out and ph[0][0] == '^': out[0]['on'] = max(out[0]['on'], ph[0][2])
    return out
