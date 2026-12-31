# Codename City

Landing-page demo by MindPolar Forge for a residential project in Bhubaneswar. The building shown is invented.

- `/` lists the demos. Demo 1 is ready; Demos 2 and 3 are coming soon.
- `/demo-1` is a floor plan that rises into a home, a tower and a township as you scroll.

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm build
```

The floor plans in `src/shared/building.ts` drive both the drawing and the 3D model. Names, places and texts are in `src/shared/content.ts`.

The demo is set to stay out of search engines (`robots` in `src/app/layout.tsx`).
