# Other Arrangements

A personal lookbook by Dannyboydigital, with two ways to explore The Edit.

**[Home](https://dannyboydigital.github.io/other-arrangements/daily-fit/)** · **[Original lookbook](https://dannyboydigital.github.io/other-arrangements/daily-fit/lookbook.html)** · **[3D dressing room](https://dannyboydigital.github.io/other-arrangements/daily-fit/studio.html)** · **[Original archive PDF](https://dannyboydigital.github.io/other-arrangements/downloads/Other-Arrangements.pdf)**

The studio has 90 pieces. 89 come from 47 Edit looks, plus a lime beanie added separately. The main rotation has 44 looks. Three with checked trousers are kept for deliberate selection. The archive PDF retains all 107 original outfits, including Further Out.

## Original lookbook

Pick weather, occasion and vibe for a Polaroid, or use **Browse the edit** for Cover Flow. **Try in 3D** carries the same look into the dressing room.

## 3D dressing room

Spin horizontally, zoom and tap garments to open individual Polaroids. In **Build a fit**, start with the current pieces or choose **Start empty**. Choose a top, add layers, trousers, shoes, a bag, headwear and glasses. Filter by garment type, then tap a selected tile or its white tick to take it off. Name and save the combination to reopen it under Rotation. Use **Suggest a look** for automatic suggestions. Favourites, wear history and custom combinations stay in this browser.

The camera angle is fixed. When the canvas has focus, left and right rotate, + and − zoom, Space toggles automatic rotation and Home resets. The renderer uses WebGL 2 with depth picking, cloth samples from original images and soft shadows. A CPU fallback draws the same shapes on a 2D canvas. Tap **View photo** on a piece to check it against the source. The 3D silhouettes and details hidden by other garments remain approximate.

`dist/daily-fit/fabrics.js` records source images and garment landmarks. The browser loads the existing Polaroids as needed. Sleeves, front panels and small embroidered details have independent UV coordinates on the meshes. Both renderers and the individual prints use the same in-memory samples.

## Browsing the edit

The black canvas, white Polaroids and handwritten captions use Cover Flow navigation, swipe/drag, keyboard controls and a page slider. Phone landscape mode fills the viewport with a tighter Cover Flow stack and floor reflections. Flick momentum, interruptible animation and a virtual window of 15 covers keep browsing quick; Details contains pieces, notes and PDF links. Portrait and larger screens retain the expanded layout. Every look has a Pieces disclosure and optional styling Notes. Colour, inspiration and garment filters work alongside browser-local saved looks.

Christmas, after dark opens The edit, with fully buttoned chiffon and a smaller Open alternative. Sixteen owner-selected favourites are included in the core edit. There are 32 bag-free Underneath views for outerwear arrangements.

## Hosting

GitHub Pages serves `dist/`. Pushes to `main` validate the catalogue, refresh the offline cache version and publish the site automatically. The workflow requires no secrets or paid services.

For local preview, run `python3 -m http.server 8000 --directory dist` and open `http://localhost:8000/`.

For checks and a hosting build, run `node tools/prepare-pages.cjs`, `node tools/check-app.cjs --final` and `node tools/check-3d.cjs`. These use Node built-ins and do not require dependency installation.

## Editing and exports

Application source is in `dist/app.js`, `dist/flow-model.js` and `dist/style.css`. `dist/book-data.json` is the catalogue; regenerate `dist/data.js` when editing it. Keep existing look IDs so saved looks continue working.

The full PDF and its page previews are committed so publishing works on any standard static host. To regenerate them on macOS, compile and run `tools/make-type.swift`, `tools/make-book.swift` and `tools/export-pages.swift`; run `tools/sync-pages.cjs` afterwards. These PDF and image export steps require `npm install` for Sharp. `npm run export:standalone` produces an HTML copy with embedded assets.

Handwritten type uses Nothing You Could Do under the SIL Open Font License; its licence is included in `dist/assets/fonts/`. Outfit imagery consists of generated wardrobe visualisations. Original wardrobe-reference photographs are excluded.
