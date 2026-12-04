#!/usr/bin/env python3
"""Import generated cartoon pictures into the app.

Usage (from the repository root):
    python3 scripts/pictures/import_pictures.py pictures.zip      # or a folder of <key>.png files

Each picture is resized to 256 px, saved as WebP in public/pictures/<key>.webp and listed in
utils/fluentEmoji.ts, so the <Emoji> component shows the illustration instead of the Fluent emoji.
"""
import io, json, os, re, sys, zipfile
from PIL import Image

OUT = "public/pictures"

def sources(arg):
    if arg.endswith(".zip"):
        with zipfile.ZipFile(arg) as z:
            for n in z.namelist():
                if n.lower().endswith(".png"):
                    yield os.path.basename(n)[:-4], Image.open(io.BytesIO(z.read(n)))
    else:
        for n in os.listdir(arg):
            if n.lower().endswith(".png"):
                yield n[:-4], Image.open(os.path.join(arg, n))

def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    os.makedirs(OUT, exist_ok=True)
    count = 0
    for key, im in sources(sys.argv[1]):
        if not re.fullmatch(r"[0-9a-f]+(-[0-9a-f]+)*", key):
            continue
        im = im.convert("RGBA")
        im.thumbnail((256, 256), Image.LANCZOS)
        im.save(os.path.join(OUT, key + ".webp"), "WEBP", quality=84, method=6)
        count += 1
    names = sorted(f[:-5] for f in os.listdir(OUT) if f.endswith(".webp"))
    ts = open("utils/fluentEmoji.ts", encoding="utf8").read()
    ts = re.sub(r"const ILLUSTRATED = new Set<string>\(\[.*?\]\)", "const ILLUSTRATED = new Set<string>(" + json.dumps(names) + ")", ts, flags=re.S)
    open("utils/fluentEmoji.ts", "w", encoding="utf8").write(ts)
    print(f"Imported {count} pictures; {len(names)} illustrations now active.")

if __name__ == "__main__":
    main()
