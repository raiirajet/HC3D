# RC167–170 Collision Engine
RC167: common oriented footprint / vertical overlap, wall solid cells, room and floor/ceiling constraints, thin rug compatibility.
RC168: door passage and hinge-aware swept area (conservative 16-segment sector), sliding/garage passage, window opening volumes, advisory window/service clearances.
RC169: live color/reason previews, reject invalid direct placement and movement before saving, group movement, explicit opt-out, confirmation for conflicts in other legacy transaction editors, adjacent duplication.
RC170: shared automatic furnishing, purchase validation via furnitureFits and project audit with object-specific findings, bounded audit, regression tests, release RC170.
Legacy saved projects are not rewritten. Direct manipulation blocks errors by default; advanced bulk/configuration actions ask for explicit confirmation when they introduce new conflicts. Architectural edits and imports are audited, not forcibly rolled back. Outdoor positioning remains allowed; collision model uses bounding volumes, not detailed mesh shapes or certified access/pathfinding. No new persistent schema.
