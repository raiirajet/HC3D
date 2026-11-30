# Rowan V2 — anatomy and proportions (phase 04)
Independent character-lab change only. Art direction: adult athletic, stylized realism. The measurements are artistic targets, not anthropometric population averages.

## Bind-pose measurements in metres
- statureWithoutHair: 1.8100
- headHeight: 0.2550
- headToStature: 7.0980
- visibleNeckAtCenter: 0.0620
- shoulderJointSpan: 0.4004
- hipJointHeight: 0.9650
- kneeJointHeight: 0.5350
- ankleJointHeight: 0.1120
- upperArm: 0.3185
- forearm: 0.2629
- thigh: 0.4303
- shin: 0.4230
- wristHeight: 0.8750
- fingertipHeight: 0.6982
- hairTop: 1.8425

Geometry and bones share piecewise rest-pose transforms. Head height reduced from 30.6 cm to 25.5 cm. Collar lowered relative to chin, neck shaped and a neck joint added. Shoulder span narrowed. Elbow/wrist lowered, hand length corrected, hip/knee raised; feet narrowed and shortened. Eyes recessed and eyelids/brows/lips reshaped. Existing five animation clips retained and regenerated for the corrected rig. All geometry remains procedural and comprises overlapping surfaces, not hand-retopologized production meshes.

## Verification
Generator executed; its anatomical bounds, finite coordinates/normals, index and joint bounds, weight sums, GLB header and accessor bounds checked. No visual WebGL/Blender review, animation collision or Android performance test performed. Production-quality face textures, facial morphs and continuous retopology remain open.
