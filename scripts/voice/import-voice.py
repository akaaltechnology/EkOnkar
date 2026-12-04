#!/usr/bin/env python3
"""Import recordings from the voice studio into the app.

Usage:  python3 scripts/voice/import-voice.py voice-recordings-123-words.zip

For each clip it trims the silence at the start and end, evens out the volume,
saves a small MP3 in public/voice/<lang>/, and adds it to public/voice/manifest.json.
Needs ffmpeg. Re-running with a newer zip replaces clips for the same words.
"""
import json, subprocess, sys, tempfile, zipfile, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "voice"
FILTER = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,"
    "loudnorm=I=-16:TP=-1.5:LRA=11,"
    "apad=pad_dur=0.05"
)

def main(zpath: str) -> None:
    manifest_path = OUT / "manifest.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    done = failed = 0
    with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(zpath) as z:
        meta = json.loads(z.read("words.json"))
        lang = meta.get("lang", "pa")
        (OUT / lang).mkdir(parents=True, exist_ok=True)
        table = manifest.setdefault(lang, {})
        for clip in meta["clips"]:
            word = unicodedata.normalize("NFC", clip["word"]).strip()
            src = Path(tmp) / Path(clip["file"]).name
            src.write_bytes(z.read(clip["file"]))
            name = Path(clip["file"]).stem + ".mp3"
            dest = OUT / lang / name
            r = subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", FILTER,
                 "-ac", "1", "-ar", "44100", "-b:a", "64k", str(dest)],
                capture_output=True, text=True)
            if r.returncode != 0 or not dest.exists() or dest.stat().st_size < 1500:
                print(f"  skipped {word}: {r.stderr.strip()[:120] or 'too short'}")
                failed += 1
                continue
            table[word] = f"{lang}/{name}"
            done += 1
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    print(f"Imported {done} clips ({failed} skipped). Total for {lang}: {len(table)}.")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
