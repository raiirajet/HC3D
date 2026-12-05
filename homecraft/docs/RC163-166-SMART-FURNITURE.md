# RC163–166 – Smart Furniture Engine
- RC163: direction-aware wall face snapping (actual thickness, arbitrary angle, both sides).
- RC164: reviewed furniture profiles, mirrored front, mount heights, opening and short wall rejection. Unknown custom GLBs and unreviewed premium models remain free.
- RC165: consistent planner drag, placement and move tool, rotated preview, front arrow, green wall indicator, separate persistent toggle. No group auto-rotation. Hidden objects no longer provide magnet anchors.
- RC166: wall-first automatic furnishing and Valley auto-buy placement, regression tests and RC166 version.
- Existing save schema retained. Previously placed objects are not silently rotated. Free positioning remains permitted; full collision prevention, persistent wall attachments, direct 3D editing and expanded Valley editing belong to subsequent phases.
- Device acceptance and CI results must be verified separately.

- Adjustable wall capture radius (5–60 cm, default 25 cm), stored locally. Optional existing haptic feedback fires when dragging into a new wall snap.
