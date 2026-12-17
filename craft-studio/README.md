# Craft Studio 3D — precision & CAD development
Standalone modeller in HC3D, only on feature/craft-studio-3d. App ID ch.craftstudio.modeler, local storage, no account. Units metres, Y up. Open directly in empty/restored 3D scene. No production deploy.

## Run
Node 22: cd craft-studio; npm install; npm test; npm run dev. Production: npm run build; npm run preview. APK only after explicit approval. No lockfile yet; generate and review one before release.

## Input
One finger orbit, two fingers pan/pinch; mouse left orbit/right pan/wheel. 3D mouse: six separately controllable camera axes in two pad modes (pitch/yaw or pan X/Y), +/− camera-local forward/back, roll left/right. Not simultaneous six-axis analog input. Press-and-hold pad arrows. Left/right handed layout, sensitivity and grid resolution persisted locally. Front/top/right switch to true orthographic projection; 3D returns perspective; Ortho/Persp toggles projection. Precision cursor remains independent of camera. Sketch on XZ/XY/YZ; loupe shows magnified rendered pixels, snapped point and live segment/cumulative length; can disable individually. Smart snap candidates: sketch points, visible mesh feature vertices, edge points/midpoints, bounding centers on plane, plane intersections and horizontal/vertical/parallel/perpendicular alignment within screen threshold; bounded to 5000 feature edges; not a full CAD constraint solver. Select visible object before CAD. Numerical local dimensions are not rotated world AABB dimensions.

## CAD
Union, subtraction A−B, intersection use three-bvh-csg 0.0.17 + three-mesh-bvh 0.8.3 in a dedicated worker with 20s computation timeout. Inputs are triangulated world-space meshes, limited to 90k vertices per operation; nonempty finite nonzero-volume output required. Original shapes replaced only after valid result; undo restores them. Experimental mesh CSG, not exact B-rep, not guaranteed watertight/manifold; open/self-intersecting/imported meshes may fail or produce unreliable output; do not use for certified engineering or print readiness. Mirror copy across X/Y/Z offset plane reverses winding; symmetry joins reflected geometry to source, one-time operation, no live parametric constraint. Rounded boxes keep base outer dimensions; nonuniform scale changes effective radius. General edge fillets not supported. CAD results flatten material to A, no texture/hierarchy retained. One local active project; export JSON before replacing it; large projects can exceed storage quota. No automatic cloud upload.

## Next
See DEVELOPMENT.md. Test on actual Android touch/stylus hardware before release.
