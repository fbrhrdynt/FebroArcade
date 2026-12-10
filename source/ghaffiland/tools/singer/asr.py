import sys, numpy as np, soundfile as sf, scipy.signal as ss
from faster_whisper import WhisperModel
m = WhisperModel('base', device='cpu', compute_type='int8', download_root='/opt/play/workspace/tmp/hf')
for path in sys.argv[2:]:
    y, sr = sf.read(path); y = ss.resample_poly(y, 16000, sr).astype(np.float32)
    segs, _ = m.transcribe(y, language=sys.argv[1], beam_size=3, vad_filter=False)
    print('##', path.split('/')[-1], ' | '.join(s.text.strip() for s in segs))
