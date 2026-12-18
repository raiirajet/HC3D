# Development and acceptance plan
Scope: only feature/craft-studio-3d. No APK, merge or deploy without separate approval. Original HomeCraft remains untouched.
- Foundation: prior CI 50147435273 passed unit, bundle, mobile WebGL browser checks. Actual Android device acceptance outstanding.
- Precision: camera six axes individually controllable, handedness/sensitivity, true orthographic, sketch loupe and dimensions, bounded mesh feature snapping, angle alignment. Check landscape/portrait, gesture conflicts, camera roll and projection transitions, persistence, actual touch and stylus; not certified until device tested.
- Mesh CAD: worker booleans, mirror, one-time symmetry union, rounded boxes. Unit volumes/empty-result and winding checks. Remaining: watertightness, topology validation, extreme transforms, parametric feature history, arbitrary edge fillet, face/vertex editing, exact B-rep kernel (evaluate WASM), live constraints and symmetric editing.
- Next: multi-project IndexedDB, history memory budget, recovery, geometry workers, selection and hierarchy/groups; topology editing, bevel and sculpt; texture/material asset storage, rendering and lighting; GLB materials/rigging/animation and HomeCraft asset exchange; 3D-print validation; offline and device benchmarks; optional opt-in AI only.
- CI must verify current commit before marking acceptance. No invented device results.

- Added closed-shell/winding precheck (conservative), box-face and coplanar surface snapping, independent zoom and segment measurements. Browser scenarios include rounding, boolean union, mirror, touch polygon extrusion and preferences.

## Mesh and library stage
Implemented first topology editing, face extrusion/inset, convex-only bevel/rounding, subdivision, brush strokes and local symmetry. Mesh geometry validation excludes degenerate edits but does not certify self-intersection or arbitrary topology. Added nested groups, inherited locks/visibility, multi-select operations and IndexedDB library; test storage failure, migrations, multiple tabs, actual pen and Android performance before acceptance. Remaining: robust arbitrary nonconvex fillets, complete parametric history/live topology symmetry, adaptive remeshing, full hierarchy transforms and advanced material/animation pipeline. No release/merge/deploy.

- New regression scenarios: mesh extrusion/subdivision/undo, organization validation, library thumbnail and project switching. CI archives npm audit; development-only dependency findings must be reviewed separately. Multi-tab conflict and abrupt-close IndexedDB durability remain release tests.

- CI 50151482537 blocked by critical Capacitor Android advisory GHSA-rvm3-566m-v7fv. Remediation pins the 7.6.11 toolchain; validate audit and web suite, native build deferred until explicit APK approval.

- CI 50151701378: 19/19 unit tests, both browser scenarios and runtime audit passed; full audit reported Vite, Playwright and tar. Upgrade the development dependencies and capture a verified lockfile before final acceptance.

- CI 50152188999: Vite/Playwright advisories resolved; tar 7.5.24 remained vulnerable (audit range <=8.0.1). Try explicit CLI-only tar 8.0.2 override and check cap add/sync compatibility without APK compilation.

- CI 50152364251 completed successfully (full dependency audit, unit tests, production bundle, Capacitor add/sync and browser checks). Exact audited lockfile recovered from the CI output and checked for package integrity and npm registry origin. Enforce npm ci in follow-up CI.

## Studio and feature editing stage
- Lockfile-only CI 50226165762 passed; local npm ci and full npm audit reported zero known vulnerabilities on the same lockfile.
- Local 25 unit tests passed and Vite production bundle built. New browser suite covers actual texture upload/persistence, PBR presets, UV projection, editable feature timeline, template libraries, saved camera, clean render, PNG dimensions and GLB texture roundtrip. Verify current GitHub job before acceptance (local Chromium executable unavailable).
- Implemented bounded replayable mesh features but index references may change on topology edits. Exact B-rep, arbitrary nonconvex fillets, arbitrary concave polygon inset, adaptive remeshing, unrestricted topology symmetry and self-intersection/manifold certification remain open. Mesh repair removes duplicates and degenerate triangles, not holes. No physical Android or stylus acceptance.
- PBR static materials, UV projection and embedded GLB import; unsupported GLB extensions, multi-UV/independent map transforms, animation/rigging, exact high-resolution texture preservation remain open. Render is realtime raster; HDR is session-local. User assets are project-scoped, not shared globally. Test storage quota, texture performance, large scenes and mobile GPU memory.

- CI 50226953524: locked install, audit, 25 unit tests, bundle, Capacitor sync and the two existing browser suites passed. New studio browser suite timed out locating the dynamically labelled UV selector; add stable semantic IDs and rerun. Added metric inset (single convex boundary), mirrored extrusion/inset on disjoint matched faces, mesh reuse, shadow cache, image header/decode limits and GLB buffer validation. Local 26/26 unit tests and bundle passed.

- Added BVH diagnostic worker with a pair budget and timeout; skips triangles sharing welded vertices, so cannot certify complete self-intersection absence. Added compare-and-set project revision handling and explicit conflict-copy recovery. Test multi-tab recovery and abrupt closure on target hardware.

- CI 50227315200: audit, build, Capacitor sync and the two existing browser suites passed. Studio texture and library assertions and feature replay passed; saved-camera assertion ran before a camera existed. Replace prompt with a dedicated camera-name field and explicit persistence check. Added BVH and revision unit tests (28/28 local pass).
- Camera persistence root cause: a Three perspective camera does not define isOrthographicCamera as false; store an explicit boolean. Added optional bounded local conforming sculpt subdivision with closure/volume regression (29 tests locally).
- Extended edge tool beyond convex hull: guarded supporting-plane clipping preserves nonconvex surfaces and validates each single-cap closure, including tested L-shaped extrusions. Concave/re-entrant fillets and complex edge networks remain unimplemented.
- CI 50227784387 (25ea12d624c06a42f0f6371bcdef5ac7edb9b023) passed all locked install, audit (0 known vulnerabilities), 29 unit checks, production build, Capacitor sync and all three browser suites, including the textured GLB roundtrip and 1600 × 1200 PNG. Android APK job was skipped. Evidence artifact 17195518128.
- Follow-up adds tested guarded nonconvex bevel, procedural PBR texture presets and no-op-save revision handling. Verify current head before accepting.

- CI 50228183091 passed full audit, 31 tests, build, Capacitor sync, original browser workflows, new structure material/UV/feature/render assertions and GLB roundtrip. The new two-tab test failed before running because Playwright browser.newPage creates an owned single-page context. Use browser.newContext explicitly and rerun.

## Advanced CAD and production preparation
- Baseline CI 50228419466 completed successfully (31/31 unit checks, three browser suites including two-tab conflict-copy, 0 known dependency vulnerabilities, production build and Capacitor sync; APK skipped).
- Implemented ordered bounded modifier evaluation, numeric parametric profile/primitive editing, reference fingerprint checks, single planar convex hole fill, UV atlas, millimetre STL workflow, local shared assets, persistent HDR references, bounded CPU ray path tracing and native viewport quality limit. Local 39/39 unit tests passed; new browser suite pending current commit verification.
- Remaining: exact B-rep/constraint solver, arbitrary concave fillet and cap geometry, fully stable feature IDs, multi-UV seam optimization, production GPU path tracing/full HDR/material support, advanced manifold/self-intersection and wall-thickness/overhang validation, cross-device asset packaging, actual Android hardware and memory benchmarks. Shared assets intentionally device-local and referenced HDR data is not embedded in project JSON. No APK/merge/deploy.

- CI 50232378198 (1045152b78f61f6b498308fa504e4ba65df8a4fc) passed all verification steps: locked dependencies, full audit, 39 unit checks, production bundle, Capacitor add/sync, all four browser suites. Android APK job skipped. Follow-up adds HDR pixel/rotation sampling, strict flat and RLE payload preflight, per-corner/linked UV transforms and updated island recomputation. Local 41 unit tests; current CI must confirm. Full render texture channels, advanced CAD and physical Android acceptance remain open.

## Production modelling phase
- Baseline CI 50232983148 (fe34eafb0af01148e6c7800e2b2fac289532586d) green: 41 unit tests, four browser suites, 0 known dependency vulnerabilities, production build and Capacitor sync; APK skipped.
- Added numerical sketch constraints, verified concave prismatic fillets, automatic UV projection charts and packing, manifold vertex links, shell checks, sampled wall and overhang analysis, shared-library archive and lazy WebGL2 BVH path tracing with CPU fallback. Local 48/48 tests pass; production build passes. CI must validate explicit GPU path (SwiftShader is software GPU API emulation, not actual Android GPU benchmarking), CPU export, UV and archive roundtrip. Local Chromium wrapper lacks binary, so browser evidence must come from CI. Lockfile unchanged.
- Remaining: arbitrary B-rep constraints/fillets, global conformal unwrap, exact manufacturing diagnostics (including minimum thickness, cavities and supportability), full physically based BSDF/transmission/refraction and GPU fidelity/latency on real Android, automatic multi-device cloud sync. Profile constraint solver and print checks are deliberately bounded and fail closed on unsupported geometry. No APK, merge or deploy.

- CI 50234554099 passed audit, 48 unit tests, production build and Capacitor sync; browser check stopped because the additional profile test attempted to click its button before opening the object panel after touch extrusion. Fix selection/navigation and retest. Added physical scalar transmission/IOR, interpolated normals and a Snell/TIR unit test (49 tests locally). Shader tests require CI. Refraction supports single-medium interfaces; nested glass, dispersion, absorption and complete physically unbiased transport remain open.

- CI 50234956593: audit, 49 unit tests, build, Capacitor sync, mobile/constraint, mesh and studio suites passed. Advanced checks reached CPU HDR rendering and archive/PBR checks. GPU assertion read stale CPU completion status while the next async render was preparing. Reset engine/status synchronously at start and assert actual new GPU completion; run again. Limit prismatic reconstruction to 512 cap vertices before matching.
- Direct local OpenGL ES 3 shader compile exposed missing signed-integer sampler precision in the BVH helper. Declared explicit high precision for signed and unsigned sampler2D and initialized RNG. Mesa software GLSL compiler/linker now succeeds. The superseding GitHub run must still verify actual WebGL draw/readback.
