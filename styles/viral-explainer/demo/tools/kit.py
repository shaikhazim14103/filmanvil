"""Timeline helpers for this film (run by build.sh; you can run them by hand too).
  python tools/kit.py lines    timeline.json "vo" -> lines.json (input of the TTS and the speech check)
  python tools/kit.py cues     timeline.json + voices/dur.json -> cues.json (same rule as the page: max(1.8 s, speech + 0.6 s))
  python tools/kit.py get KEY  print one value (fps, voice.engine, voice.asr, ...); prints nothing if missing
  python tools/kit.py check    sanity check: lines that overlap, events past the end, titles too short to read"""
import json, os, re, sys
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *p: os.path.join(P, *p)
tl = json.load(open(J('timeline.json'), encoding='utf-8'))
V = tl.get('voice', {})
cmd = sys.argv[1] if len(sys.argv) > 1 else ''


def speech_len(dur, v):
    if v['id'] in dur: return dur[v['id']]
    t = v['text']; n = len(re.findall(r'[　-鿿가-힯]', t))
    return n / 4.5 if n else len(t.split()) / 2.6


def load_dur():
    try: return json.load(open(J('voices', 'dur.json'), encoding='utf-8'))
    except (OSError, ValueError): return {}


if cmd == 'lines':
    out = []
    for v in tl.get('vo', []):
        ln = {'id': v['id'], 'text': v['text']}
        for k in ('voice', 'speed', 'lang', 'rate', 'pitch'):
            if k in v or k in V: ln[k] = v.get(k, V.get(k))
        for k in ('say', 'asr'):
            if k in v: ln[k] = v[k]
        out.append(ln)
    json.dump(out, open(J('lines.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(out), 'voice lines -> lines.json')
elif cmd == 'cues':
    dur = load_dur()
    cues = [{'t0': v['t'], 't1': round(v['t'] + max(1.8, speech_len(dur, v) + 0.6), 3), 'text': v.get('sub', v['text'])} for v in tl.get('vo', [])]
    json.dump(cues, open(J('cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(cues), 'cues -> cues.json')
elif cmd == 'get':
    x = tl
    for k in sys.argv[2].split('.'):
        x = x.get(k) if isinstance(x, dict) else None
    if x is not None: print(x)
elif cmd == 'check':
    dur, D, bad = load_dur(), tl['dur'], 0
    vo = sorted(tl.get('vo', []), key=lambda v: v['t'])
    for a, b in zip(vo, vo[1:]):
        end = a['t'] + speech_len(dur, a)
        if end > b['t'] - 0.25: print(f"overlap: {a['id']} ends {end:.2f} s, {b['id']} starts {b['t']:.2f} s"); bad += 1
    if vo and vo[-1]['t'] + speech_len(dur, vo[-1]) > D - 0.5: print(f"last line ends after dur - 0.5 s ({D} s)"); bad += 1
    for e in tl.get('sfx', []):
        if not 0 <= e['t'] < D: print(f"sfx at {e['t']} s is outside 0..{D} s"); bad += 1
    for x in tl.get('titles', []):
        need = max(1.5, len(x['text'].split()) / 2.5 + 1.0)
        if x['t1'] - x['t0'] < need: print(f"title '{x['id']}' is on {x['t1'] - x['t0']:.1f} s, needs about {need:.1f} s to read"); bad += 1
    print('timeline ok' if not bad else f'{bad} problem(s)'); sys.exit(1 if bad else 0)
else:
    print(__doc__); sys.exit(2)
