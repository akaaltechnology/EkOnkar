#!/usr/bin/env python3
"""Rebuild public/emoji from Microsoft Fluent Emoji (MIT licence).

Finds every emoji used in the app's source, downloads the matching Fluent 3D picture,
saves it as a 128px WebP in public/emoji/<codepoints>.webp and rewrites the list in
utils/fluentEmoji.ts. Needs: git, Python 3 with Pillow and the `regex` module
(pip install pillow regex). Run from the repository root:  python3 scripts/build-emoji.py
"""
import io, json, os, re, subprocess, tempfile, urllib.parse, urllib.request
import concurrent.futures as cf
import regex
from PIL import Image

ROOTS = ["data", "components", "utils", "App.tsx", "puzzles.ts"]
OUT = "public/emoji"
RAW = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/"

def used_emoji():
    found = set()
    for root in ROOTS:
        paths = [root] if os.path.isfile(root) else [os.path.join(d, f) for d, _, fs in os.walk(root) for f in fs]
        for p in paths:
            if p.endswith((".ts", ".tsx")):
                found.update(m.group(0) for m in regex.finditer(r"\p{Emoji_Presentation}[\p{Emoji_Modifier}️‍\p{Emoji}]*|\p{Emoji}️", open(p, encoding="utf8").read()))
    return found

def key(e):
    return "-".join(f"{ord(c):x}" for c in e if ord(c) != 0xFE0F)

def main():
    tmp = tempfile.mkdtemp()
    repo = os.path.join(tmp, "fluent")
    subprocess.run(["git", "clone", "-q", "--filter=blob:none", "--no-checkout", "--depth", "1",
                    "https://github.com/microsoft/fluentui-emoji.git", repo], check=True)
    subprocess.run(["git", "-C", repo, "sparse-checkout", "set", "--no-cone", "/assets/*/metadata.json"], check=True)
    subprocess.run(["git", "-C", repo, "checkout", "-q", "HEAD"], check=True)
    files = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "--name-only", "HEAD", "assets"],
                           check=True, capture_output=True, text=True).stdout.split("\n")
    by_folder = {}
    for f in files:
        if f.endswith(".png") and "/3D/" in f:
            by_folder.setdefault(f.split("/")[1], []).append(f)
    glyph_to_png = {}
    for folder in os.listdir(os.path.join(repo, "assets")):
        meta = json.load(open(os.path.join(repo, "assets", folder, "metadata.json"), encoding="utf8"))
        pngs = by_folder.get(folder, [])
        png = next((p for p in pngs if "/Default/" not in p), None) or next((p for p in pngs if "/Default/3D/" in p), None)
        if meta.get("glyph") and png:
            glyph_to_png[meta["glyph"].replace("️", "")] = png
    os.makedirs(OUT, exist_ok=True)
    todo = {e: glyph_to_png[e.replace("️", "")] for e in used_emoji() if e.replace("️", "") in glyph_to_png}

    def fetch(item):
        e, png = item
        data = urllib.request.urlopen(RAW + urllib.parse.quote(png), timeout=30).read()
        im = Image.open(io.BytesIO(data)).convert("RGBA").resize((128, 128), Image.LANCZOS)
        im.save(os.path.join(OUT, key(e) + ".webp"), "WEBP", quality=82, method=6)

    with cf.ThreadPoolExecutor(16) as ex:
        list(ex.map(fetch, todo.items()))
    names = sorted(f[:-5] for f in os.listdir(OUT) if f.endswith(".webp"))
    ts = open("utils/fluentEmoji.ts", encoding="utf8").read()
    ts = re.sub(r"new Set<string>\(\[.*?\]\)", "new Set<string>(" + json.dumps(names) + ")", ts, flags=re.S)
    open("utils/fluentEmoji.ts", "w", encoding="utf8").write(ts)
    print(f"{len(names)} emoji pictures in {OUT}")

if __name__ == "__main__":
    main()
