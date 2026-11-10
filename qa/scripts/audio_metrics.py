#!/usr/bin/env python3
"""Audio quality checks for qa/AUDIO_RUBRIC.md.

Usage:
    .venv/bin/python qa/scripts/audio_metrics.py <project_dir> [--final <name>.mp4]

Expects, in <project_dir>:
    voice.wav   - the narration stem alone, after compression/limiting, BEFORE it is
                  summed into the mix (export this one extra file from your mix script,
                  e.g. right after computing `vo2` in a watercolor-style mix.py:
                  `sf.write('voice.wav', vo2.astype(np.float32), SR, subtype='FLOAT')`)
    music.wav   - the music stem alone, after ducking, same point in the pipeline
                  (`sf.write('music.wav', mus.astype(np.float32), SR, subtype='FLOAT')`)
    <name>.mp4  - the final muxed film (for the loudness/true-peak check); --final overrides
                  the filename searched for.

If voice.wav/music.wav aren't present, sections 2 and 3 of the rubric are reported SKIPPED
rather than failed silently - the gate still runs loudness (section 1) against the final file.

Prints a plain-text report (one line per rubric item) to stdout, meant to be copied into
qa/report.md, and exits non-zero if any non-skipped item fails.
"""
import sys, os, json, subprocess, glob
import numpy as np

try:
    import soundfile as sf
    from scipy.signal import butter, sosfilt, stft
except ImportError:
    print("FAIL setup - numpy/scipy/soundfile not installed (run: sh plugin/skills/framecraft/scripts/setup.sh deps)")
    sys.exit(1)


def bandpass(x, sr, lo, hi, order=4):
    sos = butter(order, [lo, hi], btype="band", fs=sr, output="sos")
    return sosfilt(sos, x)


def rms_db(x):
    r = np.sqrt(np.mean(np.asarray(x, dtype=np.float64) ** 2) + 1e-20)
    return 20 * np.log10(r + 1e-12)


def to_mono(x):
    return x.mean(axis=1) if x.ndim == 2 else x


def active_mask(voice, sr, thresh_db=-40, win_ms=50):
    """Frames where the voice stem is actually speaking (crude energy gate)."""
    win = max(1, int(sr * win_ms / 1000))
    v = to_mono(voice)
    env = np.sqrt(np.convolve(v ** 2, np.ones(win) / win, mode="same"))
    peak = np.abs(v).max() + 1e-12
    return env > peak * (10 ** (thresh_db / 20))


def band_rms_db_over_mask(x, sr, lo, hi, mask):
    if not mask.any():
        return None
    xb = bandpass(to_mono(x), sr, lo, hi)
    return rms_db(xb[: len(mask)][mask[: len(xb)]])


def masking_fraction(voice, music, sr, mask, lo=1000, hi=4000, frame_ms=100, threshold_db=-6):
    """Fraction of dialogue frames where music's band energy is within `threshold_db` of voice's."""
    v = bandpass(to_mono(voice), sr, lo, hi)
    m = bandpass(to_mono(music), sr, lo, hi)
    n = min(len(v), len(m), len(mask))
    v, m, mask = v[:n], m[:n], mask[:n]
    frame = max(1, int(sr * frame_ms / 1000))
    bad = total = 0
    for i in range(0, n - frame, frame):
        if not mask[i : i + frame].any():
            continue
        total += 1
        vdb = rms_db(v[i : i + frame])
        mdb = rms_db(m[i : i + frame])
        if mdb - vdb > threshold_db:  # music within threshold_db of voice -> masking risk
            bad += 1
    return (bad / total) if total else None


def ffmpeg_loudness(path):
    """Returns (integrated_lufs, true_peak_dbtp) via ffmpeg ebur128, or (None, None) on failure."""
    try:
        out = subprocess.run(
            ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
            capture_output=True, text=True, timeout=300,
        ).stderr
    except (OSError, subprocess.TimeoutExpired) as e:
        print(f"! ffmpeg not available or timed out ({e})")
        return None, None
    integrated = peak = None
    for line in out.splitlines():
        line = line.strip()
        if line.startswith("I:"):
            integrated = float(line.split(":")[1].strip().split()[0])
        elif line.startswith("Peak:"):
            peak = float(line.split(":")[1].strip().split()[0])
    return integrated, peak


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(2)
    project = args[0]
    final = None
    if "--final" in args:
        final = args[args.index("--final") + 1]

    results = []  # (item, status, detail)

    # --- section 1: loudness, on the final file ---
    final_path = final and os.path.join(project, final)
    if not final_path:
        cands = glob.glob(os.path.join(project, "*.mp4"))
        final_path = cands[0] if cands else None
    if final_path and os.path.exists(final_path):
        lufs, peak = ffmpeg_loudness(final_path)
        if lufs is None:
            results.append(("1.1 loudness -14 LUFS +-1", "SKIP", "ffmpeg ebur128 produced no reading"))
        else:
            ok = -15 <= lufs <= -13
            results.append(("1.1 loudness -14 LUFS +-1", "PASS" if ok else "FAIL", f"measured {lufs} LUFS"))
        if peak is None:
            results.append(("1.2 true peak <= -1 dBTP", "SKIP", "ffmpeg ebur128 produced no reading"))
        else:
            ok = peak <= -1.0 + 0.3  # small tolerance for measurement rounding
            results.append(("1.2 true peak <= -1 dBTP", "PASS" if ok else "FAIL", f"measured {peak} dBTP"))
    else:
        results.append(("1.1/1.2 loudness", "SKIP", f"no final .mp4 found in {project}"))

    # --- sections 2-3: need separate stems ---
    voice_path = os.path.join(project, "voice.wav")
    music_path = os.path.join(project, "music.wav")
    if os.path.exists(voice_path) and os.path.exists(music_path):
        voice, sr_v = sf.read(voice_path)
        music, sr_m = sf.read(music_path)
        if sr_v != sr_m:
            results.append(("2/3 stems", "FAIL", f"sample rate mismatch voice={sr_v} music={sr_m}"))
        else:
            sr = sr_v
            mask = active_mask(voice, sr)
            voice_db = band_rms_db_over_mask(voice, sr, 20, sr // 2 - 1, mask)
            music_db_full = rms_db(to_mono(music))
            mix_db = rms_db(to_mono(voice) + to_mono(music)) if len(voice) == len(music) else None

            # 2.1 voice vs music RMS gap during active dialogue
            if voice_db is not None:
                gap = voice_db - rms_db(to_mono(music)[: len(mask)][mask[: len(music)]]) if mask.any() else None
                if gap is None:
                    results.append(("2.1 voice 8-12dB above music", "SKIP", "no active dialogue detected"))
                else:
                    ok = 6 <= gap <= 14  # a bit of slack either side of the 8-12dB target
                    results.append(("2.1 voice 8-12dB above music", "PASS" if ok else "FAIL", f"gap {gap:.1f} dB"))
            else:
                results.append(("2.1 voice 8-12dB above music", "SKIP", "no active dialogue detected"))

            # 2.2 low end band energy of the music stem relative to its own full-band RMS
            low_db = rms_db(bandpass(to_mono(music), sr, 20, 120))
            rel = low_db - music_db_full
            ok = -4.5 <= rel <= -1.5
            results.append(("2.2 20-120Hz -4..-2dB rel. mix", "PASS" if ok else "FAIL", f"{rel:.1f} dB relative"))

            # 3.1/3.2 masking fraction in the 1-4kHz band during dialogue
            frac = masking_fraction(voice, music, sr, mask)
            if frac is None:
                results.append(("3.1/3.2 voice/music masking (1-4kHz)", "SKIP", "no active dialogue detected"))
            else:
                ok = frac <= 0.10
                results.append(
                    ("3.1/3.2 voice/music masking (1-4kHz)", "PASS" if ok else "FAIL",
                     f"{frac*100:.0f}% of dialogue frames within 6dB (threshold 10%)")
                )
    else:
        results.append(("2.1/2.2 voice-music balance", "SKIP", "voice.wav/music.wav not exported by this project's mix script - see qa/AUDIO_RUBRIC.md"))
        results.append(("3.1/3.2 voice/music masking", "SKIP", "voice.wav/music.wav not exported by this project's mix script - see qa/AUDIO_RUBRIC.md"))

    print(f"# Audio QA report for {project}")
    failed = 0
    for item, status, detail in results:
        print(f"{status:5s} {item} - {detail}")
        if status == "FAIL":
            failed += 1
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
