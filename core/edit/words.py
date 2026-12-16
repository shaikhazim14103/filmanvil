"""Every spoken word of a clip with its time: python core/edit/words.py sound.wav out.json [--lang en] [--model small]
Uses faster-whisper on this computer (nothing is uploaded). out.json = {"lang", "words": [[text, start, end], …]}. Words Whisper invents over
silence are dropped: the sound under a word must reach 4% of the clip's loud passages."""
import argparse, json, os, sys
import numpy as np, soundfile as sf, soxr
ap = argparse.ArgumentParser(); ap.add_argument('wav'); ap.add_argument('out'); ap.add_argument('--lang'); ap.add_argument('--model', default='small'); ap.add_argument('--offline', action='store_true'); a = ap.parse_args()
from faster_whisper import WhisperModel
try: m = WhisperModel(a.model, device='cpu', compute_type='int8', local_files_only=a.offline)
except Exception as e: print(f'NO MODEL {type(e).__name__}', file=sys.stderr); sys.exit(3)
y, sr = sf.read(a.wav, always_2d=True); y = y.mean(1); y = soxr.resample(y, sr, 16000).astype(np.float32)
segs, info = m.transcribe(y, language=a.lang, beam_size=5, word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
level = lambda s, e: float(np.sqrt(np.mean(y[int(max(0, s) * 16000):max(int(e * 16000), int(max(0, s) * 16000) + 160)] ** 2 + 1e-12)))
fr = y[:len(y) // 800 * 800].reshape(-1, 800); loud = np.percentile(np.sqrt((fr ** 2).mean(1)), 95) if len(fr) else 1
words = [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words if w.word.strip() and level(w.start, w.end) > .04 * loud]
json.dump({'lang': info.language, 'words': words}, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False); print(f'{len(words)} words, language {info.language}')
