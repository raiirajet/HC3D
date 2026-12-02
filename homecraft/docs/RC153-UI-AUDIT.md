# RC153 – Premium UI foundation (partial redesign)

Baseline: main RC151 fcd88708631be63d6122949d0603bdb3b5967e0e; successful PR #13 head 4b276c6a69bb906403ffcfb52fc91b948db8403f, retaining photo materials, original Quaternius GLBs, six examples and independent slab surfaces. PR #11 RC152 is red and not incorporated. No storage schema, ownership rules, asset files or 3D simulation replaced.

Implemented: central dark/light tokens, responsive home navigation linked to real actions, existing example cards on home, project plan thumbnail and metadata, material category/favorite filter, existing game HUD restyling, modal keyboard handling, reduced motion and 48px target improvements. Project thumbnails are actual 2D plan geometry, not rendered 3D. System sans fallback used; no Inter font dependency added. Contrast test verifies selected token combinations, not every legacy state. Existing native and WebGL smoke tests remain enabled.

Pending before release: full component/legacy color audit, three-state sheets, side inspector, actual model thumbnail cache, material recents and live application UI, complete camera/HUD redesign, contextual action and icon audit, native device tests (insets/back/keyboard/orientation, upgrade signing), accessibility audit with screen reader and large fonts, measured device FPS and before/after visual inspection. CI screenshots are after-only; compare to archived baseline artifacts. Do not merge until full review and green CI; debug APK is not store-signed.

RC153 follow-up: scope existing gallery regression to its modal while verifying six inline cards; Android back invokes the existing close button for planner dialogs (focus restoration). Dark semantic error base #EF535E retained; lighter text variant is intentional. Existing native GameDisplay insets are reused, not rewritten.

## Second pass
- Context menus now have compact/half/full heights with labelled controls on touch widths; desktop opens a right-side modal inspector. Existing action handlers preserved.
- Room floor material dialog previews selected texture, rotation and approximate scale before apply; separate ceiling settings unchanged. Last applied floor materials are tracked in a bounded, non-project preference list.
- Real 3D thumbnail captured only from an already open rendered view, memory-only, maximum 16 entries; fallback remains actual SVG plan. No new renderer, no unencrypted persistent project previews; vault lock/enable clears cache. Only current-session 3D previews, not every project or actual furniture preview.
- Game HUD has persisted joystick size/opacity, optional needs/diagnostics, interactive minimap zoom, existing dashboard actions with vector icons. No changes to gameplay. Five retries for official CC0 downloads; checksum and size gates remain.
- New unit tests for recent material bounds, sheet states and HUD preference bounds. Full device validation and 3D preview/interaction acceptance still pending.

Third pass: placement preview shares the existing candidate construction and magnet adjustment; marks free room positions, potential conflicts, or unverified free placement. Advisory only, not a new placement restriction. Very complex plans and outdoor placement are deliberately unverified. Existing browser smoke now exercises sheet height, HUD preferences, minimap toggle and actual 3D thumbnail. Added screenshots are after-only. No physical device or performance certification claimed.
