# HomeCraft 3D — Planner 1.0
Clean-room planner, independent of the legacy game. The original main branch is preserved.
German mobile-first single-floor planner. Draw walls by dragging, snap to endpoints, wall segments, grid and angles. Select/delete walls, undo/redo, pan/zoom, local autosave. Optional live Three.js preview with draggable divider and full-screen layout. The coordinate system is metres.
Development: cd homecraft; npm install; npm test; npm run dev.
Android: npm run build; npx cap add android; npx cap sync android; cd android; ./gradlew assembleDebug.
Separate application ID ch.homecraft.planner.clean. Debug signing only. No migration, game, accounts, furniture, doors, windows, roofs or multi-floor support in this initial release.
