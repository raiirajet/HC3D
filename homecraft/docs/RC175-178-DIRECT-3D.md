# RC175–178 Direct 3D Editing
- RC175: tap to select; explicit furnishing mode with blue selection outline, selected level, focus and locked-object protection.
- RC176: ray/plane dragging retains grab offset, reuses RC166 magnet and RC170 collision engine; group translation, free-area camera orbit, optional snap feedback.
- RC177: horizontal rotation and vertical elevation gestures, 90-degree action, dimension inputs and proportional scale slider with preview/apply/cancel.
- RC178: actual model transforms plus floor outlines, color/reason preview, split-plan footprint preview, commit through existing project transaction (one undo step), cancellation on pointer loss, mode change and navigation.
- Architecture and stair elements keep their dedicated editors; grouped furniture may move together but is not individually resized or rotated. GLB asset size preview is an approximate scale until the actual scene rebuild. No independent data model, no schema migration. No physical device or full CI acceptance claimed.

- Dedicated browser regression script checks real raycast selection, invalid resize rejection, cancel, rotation, undo and valid/invalid pointer drag on a controlled room fixture. It runs in Android/PWA CI.
