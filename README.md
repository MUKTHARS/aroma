# S.A.T Aroma Sweets & Cakes, website

Page order: a scroll story in a live 3D bakehouse (wheat, flour, dough, 27 folded layers,
the wood-fired oven, the plate), the bakes on a turntable, the sweet counter (horizontal
scroll), the cake room (chocolate pour and splash, then a reel-style cake turntable),
the pick-up order form, and an ending that walks out of the shop onto the lit logo sign.

## Run

    npm install
    npm run build && npx next start -p 3100     # http://localhost:3100
    npx playwright test                         # desktop, iPhone 15, Pixel 7 + 9-screen sweep
    npm run typecheck && npm run lint

## How it is built

- `src/three/world.ts`: the scene in plain three.js, one render loop, drawn only while on screen.
- `src/three/timeline.ts`: the story as a function of scroll position `t` (camera keys, timings).
  The page overlay reads the same functions, so text and 3D never drift apart.
- `src/three/procedural.ts`: wheat, flour, dough, layers, oven, fire and particle shaders.
- `src/components/StoryStage.tsx`: maps scroll to `t`, fades text, drives the rail, starts the 3D after first paint.
- `src/three/finale.ts` + `src/components/FinaleStage.tsx`: the cake room and the shop exit, one
  renderer, loaded only when the visitor nears the cakes.
- `src/three/sweets.ts`: jalebi, gulab jamun, laddu, rasmalai, mixture and kara boondi, built in code.
  The sweet-counter stills come from the dev-only `/studio` page: run `next dev`, then
  `node tools/render-sweets.mjs http://localhost:3000`, and convert `assets-src/sweets/*.png` to
  `public/sweets/*.webp`.
- `src/lib/tier.ts`: per-device settings (512 px textures and no shadow maps on phones, DPR cap, reduced motion).
  The renderer also lowers its resolution on its own if frames run slow.

Brand: red `#FE0000` (logo) and `#E10600` (buttons, AA contrast with white text). Logo in `public/logo.webp`.

## Assets

Models and textures are CC0 from Poly Haven, compressed with gltf-transform (meshopt + WebP):
`public/models` (1k textures, 3.4 MB) and `public/models/m` (512 px, 1.5 MB, phones).
Sources are in `assets-src/` (gitignored); re-run `assets-src/fetch_ph.py` to fetch them again.

## Known gaps

- `/api/reserve` validates and returns a reference but stores nothing yet (database, slot capacity, WhatsApp/SMS).
- Safari/WebKit cannot be tested on Windows; run the suite on macOS CI before launch.
- Address, hours, prices and the head baker's quote are placeholders; replace them in `src/lib/content.ts`.
