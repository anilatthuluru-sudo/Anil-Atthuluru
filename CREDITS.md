# Asset & License Credits — ANIL ATTHULURU RETAIL PARK

All 3D architectural geometry, interior fixture kits, signage textures, and material maps in this release are **100% procedurally generated in code** (zero copyrighted brand logos, zero traced CAD drawings, and zero third-party store photographs).

## Procedural 3D & Texture Modules (Original — MIT)

| Asset / Module | Description | License |
| --- | --- | --- |
| `src/three/buildRetailParkScene.ts` | Exterior facade, vaulted skylight atrium, 3 headline screens, contact kiosk, directory totem, 8 original brand-inspired low-poly store interiors, KFC 5-layer slab waterproofing cutaway, Experience Wing pavilions, First-Floor Academy & Community Zone, and Behind-the-Walls X-Ray trade routes. | Original (MIT) |
| `src/three/retailParkTextures.ts` | Procedural HTML5 Canvas textures for terrazzo floor albedo/bump, limestone ashlar cladding, radial contact shadow disc, mall facade signboard, atrium screens, typographic store fascias (`Inspired by [Brand] store design`), and exhibition boards. | Original (MIT) |
| `three/addons/environments/RoomEnvironment.js` | Procedural studio PMREM environment reflections bundled with Three.js. | MIT (Three.js) |

## Fonts & Icons

| Asset | Source | License |
| --- | --- | --- |
| `Cormorant Garamond` | Google Fonts | SIL Open Font License (OFL 1.1) |
| `Plus Jakarta Sans` | Google Fonts | SIL Open Font License (OFL 1.1) |
| `IBM Plex Mono` | Google Fonts | SIL Open Font License (OFL 1.1) |
| `lucide-react` | Lucide Icons | ISC License |

## Brand Inspiration & IP Notice

- Every Ground Floor project store uses original low-poly geometry, mood-inspired palettes, and plain typographic signage carrying the caption **"Inspired by [Brand] store design"**.
- No official brand trademarks, copyrighted photographs, or client CAD files are embedded.
- Personal site photo and drawing JSON slots in `src/data/retailParkData.json` default to `"approved_for_public_use": false` and are programmatically hidden unless explicitly approved.

## Optional Future Blender / glTF + Draco Asset Registry

When adding optional CC0/CC-BY glTF/GLB props later (e.g., from Poly Haven, Kenney, or Sketchfab CC), record each file below before deployment:

| File Path | Author / Source | License (CC0 / CC-BY) | Notes |
| --- | --- | --- | --- |
| _None loaded yet (100% procedural core keeps bundle < 1 MB)_ | — | — | Ready for `GLTFLoader` + `DRACOLoader` expansion |
