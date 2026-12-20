# Changelog
## 0.1.0 — development foundation
- Separate mobile-first 3D modelling workspace and application ID.
- Primitive meshes, sketch extrusion, transforms, precision input, material controls, local autosave and undo/redo.
- JSON backup, mesh interchange and independent PWA/Android build preparation.
- Advanced CAD, sculpting, animation, texture asset storage and AI remain future work; no production deployment.

- Virtual 3D mouse with orbit, pan, zoom, focus and hold-repeat; local geometry size fields in metres.

## Precision and CAD development (version unchanged)
- Six independently controlled camera axes, handedness, configurable sensitivity, orthographic projection.
- Sketch magnifier, live dimensions and bounded geometric snap/alignment candidates.
- Worker-based mesh CSG, mirror copy and one-time symmetry union, parametric rounded box radius.
- Added numerical geometry and camera tests, mobile browser interaction checks; no APK build.

- CAD input shell/winding validation, face/plane snap, explicit optical zoom, committed segment dimensions, touch and CAD browser regression coverage.

## Mesh and library development
- Welded topology, connected face edits, convex edge chamfer/fillet, pressure-aware brush strokes, subdivision, local symmetry.
- Groups and nested hierarchy, multi-selection operations, extrusion parameter editing, bounded undo memory.
- Local IndexedDB project library, previews and rolling backups, project switching and restore.

- Added startup revision reconciliation, group outlines and lock checks, independent mesh/library browser smoke, dependency audit report and runtime severity gate.

- CI audit found GHSA-rvm3-566m-v7fv in Capacitor Android; pin Android/core/CLI to 7.6.11 for remediation and rerun audit. No APK created.

- Runtime audit passed after Capacitor update; update Vite 6.4.6 and Playwright 1.66.0, resolve compatible transitive fixes and gate full dependency audit.

- Pin patched tar 8.0.2 for Capacitor CLI; verify Android scaffolding and sync only, without building an APK.

## Studio and feature editing (development)
- Commit audited npm lockfile; strict npm ci and full high/critical audit gate.
- Bounded editable mesh feature history, four additional sculpt brushes and duplicate/degenerate/winding diagnostics.
- PBR presets, local image maps, UV projection and transforms; project-scoped material and object template libraries.
- Real-time environment lighting, shadows, local HDR, saved cameras and clean 1600 × 1200 PNG render.
- Static GLB PBR/UV/normal roundtrip with embedded-resource, hierarchy and size validation. Unsupported advanced features remain limited.
- Added regression tests for material, texture, feature replay and render/export/import workflows. No APK, merge or deploy.
- Metric convex inset, triangle region option, mirrored disjoint face operations; incremental mesh rebuild, cached shadow maps and image/GLB predecode checks.
- Bounded triangle intersection diagnostics in a worker; transactional revision checks and save-as-copy recovery for conflicting tabs.
- Optional conforming local mesh refinement at sculpt stroke start; normalized persisted camera projection flag.
- Safe supporting-plane bevel/rounded caps on eligible edges of nonconvex bodies without replacing the whole body by a convex hull.
- Four local procedural PBR structure-material presets (albedo, normal and roughness maps), avoiding third-party asset licensing; unchanged project saves no longer advance the database revision.

## Advanced CAD, UV, rendering and fabrication (development)
- Ordered non-destructive modifiers, editable primitive segments and extrusion profiles, guarded feature reference replay, simple planar hole closure.
- Interactive UV island/triangle selection, transforms, atlas packing and persisted UVs.
- Print report and checked millimetre/Z-up binary STL export.
- Device-wide material/object/HDR library with bounded storage; persisted environment references and synthetic HDR presets.
- Cancellable progressive BVH CPU path tracing, PNG preview export, mobile viewport performance budget and four browser suites.

- Linked and per-corner UV editing, manual UV seams, bounded HDR payload validation and HDR-pixel sampling with rotation in path tracing.

- Persistent numerical 2D sketch constraints with conflict rollback; tangent-arc chamfers/fillets on supported concave prismatic edges.
- Automatic connected-chart UV unwrap, uniform density packing and overlap protection.
- Print shell and vertex-link checks, approximate sampled thickness and overhang diagnostics.
- WebGL2 BVH GPU path tracing, lazy renderer, CPU fallback; all six existing PBR texture channels and alpha in both engines.
- Portable atomic shared library archive import and export, preserving HDR reference IDs.

- Scalar dielectric transmission and IOR material controls, simple Snell/Fresnel refraction in both tracers, interpolated shading normals, GLB scalar transmission/IOR retention.

## Precision modelling, rendering and print tools (version unchanged)
- Bounded ordered multi-body CSG, result edge-conformity validation, optional preserved originals and simultaneous convex multi-edge fillets.
- World-axis cross-sections, temporary clipping/contour view, volume-checked solid split and exact coordinate/surface point/body measurements.
- Rotatable common-density UV atlas optimization with gutter/overlap validation; build-plate support pillar sampling and separate STL/mesh output.
- Higher-resolution GPU tracing, cancellable tiles, configurable samples/bounces, edge-aware GPU/CPU denoising, additional directional lighting and clearcoat material/GLB scalars.
- Searchable sorted local asset library, lower metadata memory pressure, targeted geometry and render budget regression tests. No dependency version, APK, merge or deploy changes.

## Polyhedral topology, collisions and physical refinements (version unchanged)
- Reconstruct planar B-rep face/wire adjacency for closed mesh snapshots; keep holes, no analytic surface claim.
- Simultaneous explicitly selected concave full-height prism fillets; stable reference-relative compensated closed volume calculation.
- Bounded multi-body mesh contact and containment diagnostics, cross-body support rejection, conservative unknown states.
- Four UV packing strategies, exact single-interface dielectric Fresnel on CPU/GPU, chroma/alpha-aware CPU denoise and native backing-buffer pixel budget.
- New unit and browser regressions, including explicit Full HD GPU PNG validation in CI. No APK, merge or deploy.

### Zeichenphase – freie Skizzen und Innenkonturen
- Gemeinsame Zeichenwerkzeuge für Finger, Stylus und Maus, geglättete Freihandpfade, Linien, Rechtecke, Kreise, Dreipunktbögen und Splines; Bearbeitung der letzten Kurvenkontrollpunkte und numerische Punktbearbeitung.
- Separates Skizzen-Undo/Redo, Konturschluss, validierte Innenringe, lokale Oberflächenebenen, Fangpunkte und Masse; Integration in bestehende Extrusion, Profilbearbeitung, JSON und Modellhistorie.
- Neue Geometrie-, Validierungs- und Browserregressionen; APK-Job bleibt durch erfolgreiche Verifikation und expliziten Build-Auftrag geschützt.

### Persistente CAD-Zeichenphase
- Projektgebundene, wiederöffnbare Skizzenbibliothek mit Kurvendefinitionen, rationalen B-Splines, Gewichten und Knoten; unabhängige Undo/Redo-Integration und optionaler Profil-Snapshot bei Körpererstellung.
- Geometrische Bedingungen direkt im Entwurf, Koinzidenz und Mittelpunkt, Druckdaten für Freihand, raycast-basierter Oberflächenstrich.
- Validierte Revolution (voll/teilweise), Sweep und Loft mit Live-Vorschau und Mesh-Integration. Regressionen für Viertelkreis-NURBS, Volumen, Innenringe, Persistenz, Druck und Oberflächenpfade.

### Assoziative parametrische CAD-Phase
- Gespeicherte Quellskizzen mit regenerierbaren Körpern, atomare Transaktionen und Abhängigkeits-/Sperrprüfung; editierbare Operationsparameter und explizites Lösen der Verbindung.
- Mehrere analytische Kurven pro Kontur, adaptive NURBS-Abtastung, rationale Tensorproduktflächen mit adaptivem konformem Gitter.
- Mehrprofil-Loft (bis acht), geglättete und verdrehte Sweeps, Endskalierung und polyedrische B-Rep-Validierung. Bestehende Projektformate bleiben lesbar.


## Visual identity (version unchanged)
- Original isometric C CAD mark: shared in the workspace header, browser favicon, PWA icons (192/512 px and maskable), Apple touch icon, Android legacy/adaptive launcher and native launch theme. SVG masters in public/icon.svg and branding/; raster assets committed. Android branding applied after Capacitor sync by scripts/android-brand.mjs; no changes to HomeCraft or main. Debug APK explicitly approved 2026-12-19. Physical-device appearance remains to be tested.


## Combined drawing workspace (version unchanged)
- Start with “Zeichnen 2D + 3D”; a true planar editor uses the same draft, curve definitions, history, constraints and parametric extrusion as 3D-Skizze. Portrait stacks both viewports, landscape places them side by side; select 2D, 3D or both and adjust the split. Pan, zoom and fit the planar view without changing the 3D camera. Tap polygon vertices or drag a rectangle/circle; use the existing tool menu for freehand, arc, spline, NURBS and control-point editing. Use Kontur schliessen, Loch + and depth, then Körper erstellen. The preview is transient geometry from the actual extrusion kernel; invalid or open profiles do not produce a solid. Existing body face selection establishes a planar frame; conforming nonplanar strokes remain in the 3D viewport. Grid and mesh feature snaps, pressure samples, loupe and length labels are available; existing advanced CAD tools remain. Preview uses mesh extrusion, not an exact B-Rep kernel. Hardware stylus, touch and GPU acceptance remain physical-device checks. APK approved after successful CI; no merge or deployment.
