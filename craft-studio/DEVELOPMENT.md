# Development and acceptance plan
Scope: only feature/craft-studio-3d. No APK, merge or deploy without separate approval. Original HomeCraft remains untouched.
- Foundation: prior CI 50147435273 passed unit, bundle, mobile WebGL browser checks. Actual Android device acceptance outstanding.
- Precision: camera six axes individually controllable, handedness/sensitivity, true orthographic, sketch loupe and dimensions, bounded mesh feature snapping, angle alignment. Check landscape/portrait, gesture conflicts, camera roll and projection transitions, persistence, actual touch and stylus; not certified until device tested.
- Mesh CAD: worker booleans, mirror, one-time symmetry union, rounded boxes. Unit volumes/empty-result and winding checks. Remaining: watertightness, topology validation, extreme transforms, parametric feature history, arbitrary edge fillet, face/vertex editing, exact B-rep kernel (evaluate WASM), live constraints and symmetric editing.
- Next: multi-project IndexedDB, history memory budget, recovery, geometry workers, selection and hierarchy/groups; topology editing, bevel and sculpt; texture/material asset storage, rendering and lighting; GLB materials/rigging/animation and HomeCraft asset exchange; 3D-print validation; offline and device benchmarks; optional opt-in AI only.
- CI must verify current commit before marking acceptance. No invented device results.

- Added closed-shell/winding precheck (conservative), box-face and coplanar surface snapping, independent zoom and segment measurements. Browser scenarios include rounding, boolean union, mirror, touch polygon extrusion and preferences.
