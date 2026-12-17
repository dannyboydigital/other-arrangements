# Other Arrangements

A personal autumn and winter style zine by Dannyboydigital. Browse 107 new outfits from one existing wardrobe: 47 core looks, 60 further arrangements and 110 itemised pieces.

**[Open the lookbook](https://dannyboydigital.github.io/other-arrangements/)** · **[Download the PDF](https://dannyboydigital.github.io/other-arrangements/downloads/Other-Arrangements.pdf)**

## The Daily Fit

**[Open The Daily Fit](https://dannyboydigital.github.io/other-arrangements/daily-fit/)**

The Daily Fit turns the catalogue into an outfit picker for weather, occasion and mood. It keeps saved combinations and wear history in the browser, shows rotation and coverage signals, and includes a searchable garment file for all 110 pieces. Each garment links back to every complete arrangement that uses it and can be pinned as the starting point for a generated fit. The downloadable `dist/daily-fit/garment-index.json` is regenerated from the canonical lookbook catalogue during each Pages build.

The black canvas, white Polaroids and handwritten captions use Cover Flow navigation, swipe/drag, keyboard controls and a page slider. Phone landscape mode fills the viewport with a tighter Cover Flow stack and floor reflections. Flick momentum, interruptible animation and a virtual window of 15 covers keep browsing quick; Details contains pieces, notes and PDF links. Portrait and larger screens retain the expanded layout. Every look has a Pieces disclosure and optional styling Notes. Colour, inspiration and garment filters work alongside browser-local saved looks.

Christmas, after dark opens The edit, with fully buttoned chiffon and a smaller Open alternative. Sixteen owner-selected favourites are included in the core edit. There are 32 bag-free Underneath views for outerwear arrangements.

## Hosting

GitHub Pages serves `dist/`. Pushes to `main` validate the catalogue, refresh the offline cache version and publish the site automatically. The workflow requires no secrets or paid services.

For local preview, run `python3 -m http.server 8000 --directory dist` and open `http://localhost:8000/`.

For checks and a hosting build, run `node tools/check-app.cjs --final` and `node tools/prepare-pages.cjs`. These use Node built-ins and do not require dependency installation.

## Editing and exports

Application source is in `dist/app.js`, `dist/flow-model.js` and `dist/style.css`. `dist/book-data.json` is the catalogue; regenerate `dist/data.js` when editing it. Keep existing look IDs so saved looks continue working.

The full PDF and its page previews are committed so publishing works on any standard static host. To regenerate them on macOS, compile and run `tools/make-type.swift`, `tools/make-book.swift` and `tools/export-pages.swift`; run `tools/sync-pages.cjs` afterwards. These PDF and image export steps require `npm install` for Sharp. `npm run export:standalone` produces an HTML copy with embedded assets.

Handwritten type uses Nothing You Could Do under the SIL Open Font License; its licence is included in `dist/assets/fonts/`. Outfit imagery consists of generated wardrobe visualisations. Original wardrobe-reference photographs are excluded.
