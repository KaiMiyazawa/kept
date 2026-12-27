# Kept

A page for a pet who has died, and a month of care for a waiting animal in their name.
Made for the Kaggle competition *PetFinder.my - AI Fur Good*. Payments, letters and the keepsake sale are simulated.

**Try it:** https://kept.miyazawakai.com

**Video (2:27):** https://youtu.be/UYXt0acSLUI

Not related to kept.pet or any other service called Kept.

## Run it

```
npm i -g wrangler
wrangler d1 execute kept --local --file worker/schema.sql
wrangler dev --port 8765          # http://127.0.0.1:8765/?lang=en|ms|zh
node test/api.mjs                 # every API rule, against the running server
```

| Folder | What is in it |
| --- | --- |
| `web/` | The page. No framework and no build step |
| `web/traits.js` | Reads character from the owner's words, in the browser |
| `worker/` | Cloudflare Worker and D1 schema: pages, photos, simulated months |
| `model/` | The labelling rubric, training sentences, and export to a small browser model |
| `analysis/` | How long a month lasts; the blind comparison and its AI judges |
| `docs/` | The writeup and the video script |

## Not in this repository

- `web/pets/`, `web/pets.json`, `data/`: photos and words from the competition data. Get them from Kaggle under its rules.
- `web/models/kept/`: the trained model. `model/export.py` makes it from the notebook's output. `brotli -q 9 -w 24 web/models/kept/onnx/model_quantized.onnx` makes the compressed copy the Worker sends.
- `web/lib/`: `transformers.min.js` and the two `ort-wasm-simd-threaded.jsep` files from `@huggingface/transformers` 3.7.1 (Apache 2.0).

## Good to know

- The owner's words are saved with their page, but they are read for character only on the owner's own device.
- Training sentences and labels were written by AI models. Tompok and Kopi are imagined, and their photos are AI-generated (Z-Image-Turbo).
- Code: MIT. Font: Literata, SIL Open Font License (`web/fonts/OFL.txt`).
