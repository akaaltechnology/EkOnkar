# Cartoon word pictures

The app shows a picture for every word. Today these are Microsoft Fluent 3D emoji (MIT).
This folder makes a custom, consistent cartoon set with free, open-source tools and swaps it in.

| File | What it does |
|---|---|
| `prompts.json` | 418 prompts, one per picture, all in the same style (animals, food, places, objects, activities, people and body parts). |
| `generate_pictures.ipynb` | Google Colab notebook: FLUX.1-schnell (Apache 2.0) makes each picture, rembg (MIT) removes the background, you download `pictures.zip`. |
| `import_pictures.py` | Puts the pictures into `public/pictures/` and turns them on in the app. Any word without a new picture keeps its Fluent emoji. |

Steps
1. Open `generate_pictures.ipynb` in Google Colab (File → Upload notebook) and upload `prompts.json`.
2. Run the sample cell first and check the 6 test pictures. To change the look, edit the style sentence in
   `prompts.json` (it is the same for every picture), then regenerate.
3. Run the rest, download `pictures.zip`.
4. `python3 scripts/pictures/import_pictures.py pictures.zip`, then build and deploy.

Quality check before release: have someone look through every picture for mistakes (extra legs, wrong
object, stray text) and regenerate those with a different seed.
