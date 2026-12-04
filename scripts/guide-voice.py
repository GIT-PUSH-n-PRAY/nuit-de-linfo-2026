"""Nova's voice: one mp3 per stop of the guided tour and language, plus the subtitle timings.

Reads src/features/guide/script.json and writes
  public/audio/guide/<fr|en>/<stop>.mp3   (mono, 48 kbit/s)
  src/features/guide/cues.json            (duration and timed subtitle lines of every clip)

Each sentence is spoken on its own and the clips are joined with a short pause, so every subtitle
line starts and ends exactly with its sentence (a long sentence is shown in two parts, split at a
comma or a colon, timed by its length).

Voice: Kokoro 82M (Apache 2.0), run locally with kokoro-onnx. Setup, once:
  python -m venv .venv-voice && .venv-voice/bin/pip install kokoro-onnx soundfile
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Needs ffmpeg on PATH. Usage:
  .venv-voice/bin/python scripts/guide-voice.py [--models DIR] [--robot] [stop ...]
"""

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "src/features/guide/script.json"
CUES = ROOT / "src/features/guide/cues.json"
OUT = ROOT / "public/audio/guide"

VOICES = {"fr": ("ff_siwis", "fr-fr", 1.0), "en": ("af_heart", "en-us", 1.0)}
PAUSE = 0.32  # seconds between two sentences
LEAD = 0.12  # silence before the first word
LINE = 84  # a subtitle line longer than this is shown in two parts
# a light metallic shimmer: Nova is a robot, but must stay easy to understand
ROBOT = "flanger=delay=1.5:depth=1:regen=-20:width=50:speed=0.6,chorus=0.7:0.8:20:0.25:0.4:2,highpass=f=120"


def sentences(text: str) -> list[str]:
    return [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]


def parts(sentence: str) -> list[str]:
    """One subtitle line, or two halves split at the punctuation nearest the middle."""
    if len(sentence) <= LINE:
        return [sentence]
    cuts = [m.end() for m in re.finditer(r"[,:;] ", sentence)]
    if not cuts:
        return [sentence]
    cut = min(cuts, key=lambda c: abs(c - len(sentence) / 2))
    return [sentence[:cut].strip(), sentence[cut:].strip()]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", default=".", help="folder with kokoro-v1.0.onnx and voices-v1.0.bin")
    ap.add_argument("--robot", action="store_true", help="add the metallic robot effect")
    ap.add_argument("only", nargs="*", help="only these stops")
    a = ap.parse_args()

    models = Path(a.models)
    kokoro = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
    script = json.loads(SCRIPT.read_text("utf-8"))
    cues = json.loads(CUES.read_text("utf-8")) if CUES.exists() else {}

    for lang, (voice, code, speed) in VOICES.items():
        (OUT / lang).mkdir(parents=True, exist_ok=True)
        table = cues.setdefault(lang, {})
        for stop, entry in script.items():
            if a.only and stop not in a.only:
                continue
            shown = sentences(entry[lang])
            spoken = sentences(entry.get("say" + lang.capitalize(), entry[lang]))
            if len(shown) != len(spoken):
                sys.exit(f"{stop}/{lang}: the spoken text must have as many sentences as the shown one")
            rate = 24000
            audio = [np.zeros(int(LEAD * rate), dtype=np.float32)]
            t = LEAD
            lines = []
            for text, say in zip(shown, spoken):
                samples, rate = kokoro.create(say, voice=voice, speed=speed, lang=code)
                d = len(samples) / rate
                bits = parts(text)
                total = sum(len(b) for b in bits)
                start = t
                for b in bits:
                    end = start + d * len(b) / total
                    lines.append([round(start, 2), round(end, 2), b])
                    start = end
                audio.append(samples.astype(np.float32))
                audio.append(np.zeros(int(PAUSE * rate), dtype=np.float32))
                t += d + PAUSE
            with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
                sf.write(wav.name, np.concatenate(audio), rate)
                filters = ["-af", ROBOT] if a.robot else []
                subprocess.run(
                    ["ffmpeg", "-loglevel", "error", "-y", "-i", wav.name, *filters, "-ac", "1", "-b:a", "48k", str(OUT / lang / f"{stop}.mp3")],
                    check=True,
                )
            table[stop] = {"d": round(t, 2), "c": lines}
            print(f"{lang} {stop}: {t:.1f} s, {len(lines)} lines")

    CUES.write_text(json.dumps(cues, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"Done: {CUES.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
