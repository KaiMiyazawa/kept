# Kept (prototype)

A page for a pet who has died, and a month of care for a waiting animal in their name.

- `web/` the page. Run `python3 -m http.server 8765 --bind 127.0.0.1 -d web` and open http://127.0.0.1:8765/
- `model/` trait reading: `RUBRIC.md`, training and test sentences (both AI-written), evaluation, `prune.py` and `fit_browser.py` for the browser model
- `imagegen/` prompts and script for the AI-generated photos (Z-Image-Turbo)

Not in git: `web/pets*` and `data/` (competition data), `web/models/` (rebuild with `model/prune.py`). Payments and letters are simulated.
