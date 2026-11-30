# HC3D Character Lab 01 — Rowan
An isolated original stylized full-body character. Fortnite is an art-direction benchmark, not a claim of production parity or a copied asset.

- rowan.glb: self-contained skinned glTF 2.0, metres, +Y up.
- build-rowan.mjs: deterministic geometry and animation generator; no external assets.
- model.json: generated geometry/rig statistics.
- index.html: separate interactive local preview, using the repository's Three.js dependency.

## Preview
From homecraft: npm ci, then npm run dev (or npx vite --host 0.0.0.0). Open /character-lab/ in the Vite server. Orbit, zoom, inspect face/hands and select an animation. Not integrated into the live game, PWA or APK. The GLB can also be opened independently in a glTF viewer or Blender.

## Rebuild
From homecraft: node character-lab/build-rowan.mjs

## Phase 04 — anatomy V2
See [anatomy report](ANATOMY-V2.md) and model.json for measured rest-pose proportions. The original V1 remains available in commit 7fec098.

## Quality status
38 joints including articulated fingers; five authored animation clips. Geometric sculpting, material colors and roughness, no painted PBR texture maps, facial morphs, motion capture, or seamless production retopology. Separate overlapping surfaces may show seams during poses. Jump is an in-place pose loop, not a physical root-motion jump. Structural checks ran; visual/WebGL and Android quality acceptance remain outstanding. No edits outside character-lab.

## V3 — selectable in-game Explorer
Select **Rowan – Urban Explorer (festes Outfit)** in the existing character profile and save. Same bundled GLB is loaded in the live scene and preview. Original avatars/NPCs remain unchanged unless this style is explicitly selected. Fixed outfit, no profile recolors yet. Camo, denim, striped shirt, knit cap, hood, backpack, headphones and pins are procedural approximations with vertex colors, not photorealistic textures. The Jump, Sit and Sleep clips are basic poses and need visual acceptance.

## V4 — surface detail and expression
Adds tapered temple/nape locks, sculpted palms, fingernails, denim patches and seams, UV coordinates with duplicated and smoothed seams, embedded procedural canvas/denim/knit/skin normal and roughness maps (8 PNGs), and sparse Blink/Smile/JawOpen morph targets. All skins use 8-bit normalized weights with exact integer sum 255. Preview exposes expression controls. Live avatar blinks and can smile or drive jaw movement from motion flags; this is not phoneme lip synchronization. No painted albedo or photo textures; visible cloth colors remain procedural. Node tests stub image decoding, browser review still required.

## V5 — anatomical contours and facial landmarks
The opt-in Rowan avatar and Character Lab now select rowan-v5.glb. Original V4 rowan.glb remains bundled and is attempted if V5 loading or rig validation fails. V5 refines the chin, cheeks, neck and shoulder contour and aligns facial morph deformation with transformed eye/mouth landmarks. Rebuild using `node character-lab/build-rowan-v5.mjs`; stats are in model-v5.json. A structural verification of the generated binary passed 604 grouped checks, including all joint indices, triangle indices, finite positions and normalized skin weight sums across 42,081 vertices. Browser rendering, Node/Three.js integration suite execution and Android acceptance are not yet verified. No claims of Fortnite production parity or seamless skin topology. V4 generator remains unchanged.

## RC83 / V6–V10
The new V6 model is generated locally by `npm run character:build`; the dev, test and production build scripts run it automatically. V6 adds refined proportions and surface detail (12 maps), updated idle and gait clips, and the new runtime selects V6, then V5, then V4. V5 and V4 GLBs remain in Git. See [V6–V10](V6-V10.md) for scope and limitations. The Android CI verifies that the actual APK contains byte-identical copies of all three GLBs. Browser tests select Rowan and assert the loaded origin in preview and live world. Visual acceptance remains separate.
