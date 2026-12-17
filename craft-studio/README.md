# Craft Studio 3D — 0.1.0 foundation
Standalone modeller in HC3D, only on feature/craft-studio-3d. Separate application ID ch.craftstudio.modeler, separate local storage, no HomeCraft runtime dependencies, no cloud or account. Units metres, Y up. Start directly in an empty/restored editable scene. No release or production hosting.

## Run
Node 22: cd craft-studio; npm install; npm test; npm run dev. Production: npm run build; npm run preview. Android: npm run build; npx cap add android (once); npx cap sync android; cd android; ./gradlew assembleDebug. Android SDK/JDK required. Debug signing only. No lockfile yet; generate and review one before release.

## Input
Navigate: one finger orbit, two fingers pinch and pan, mouse left orbit/right pan, wheel zoom. Select: tap objects, then inspector or transform handles. Sketch: tap work plane or use precise crosshair and directional pad; confirm each vertex; close with Extrudieren. Switch to Navigation before changing camera if not using multi-touch. Snap is grid-based, not yet vertex/edge snapping. View buttons set orthogonal direction in perspective camera. Numerical dimensions are scale factors, not CAD bounding dimensions. Undo/redo for committed object changes. JSON project backup is lossless for supported model. Local storage is one active project; export JSON before creating a new one.

## Acceptance / roadmap
0.1 foundation: viewport, primitives, transforms, selection, local history, polygon extrude, materials, project backup, mesh exchange and offline packaging. CI and actual Android-device tests required before acceptance.
Next: 6DoF virtual navigator with remappable handedness, configurable sensitivity, stylus, true orthographic camera, edge/vertex/object snap, magnifier and dimensions; multi-project IndexedDB with migration, grouping and hierarchy, real texture persistence, material library, high-quality lighting; robust CSG and parametric CAD kernel in worker; topology editing/bevel/mirror with explicit mesh validation; sculpt with brush pressure and remeshing; character rigs and animation timelines; file import with preserved materials and hierarchy, STL print validation, HomeCraft asset exchange; accessibility and low-memory device benchmarking; optional opt-in AI with no paid backend by default. No placeholder controls for future tools.
