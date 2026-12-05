# RC171–174 Smart Construction
RC171: exact corner/crossing/T wall capture, respects angle lock, vertex snap, explicit preview of unique T gap repairs with opening and overlap validation.
RC172: reject inverted/self-crossing room insets; preserve linked dimensions when a room changes even without room metadata.
RC173: choose target floor, recalculate steps, account for elevation, report invalid target, overlapping openings and intermediate floors; assistant refuses unsafe automatic connections.
RC174: live precision preview, axis or clear face spacing, staged validation before committing precision edits, geometric gap/overlap/sliver audit.
No schema changes. No automatic modification of older plans. Existing direct wall editing still uses the original transaction rollback; precise edits and gap repair additionally validate changed geometry. Complex wall joins, stair headroom and structural rules are not certified. Floor cutouts continue to use the existing full rectangular stair footprint approximation. CI and physical Android acceptance remain separate.
