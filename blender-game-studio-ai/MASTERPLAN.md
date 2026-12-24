# Masterplan – Game Studio AI
Stand 2026-12-24 · Ziel Blender 5.3.0 · Manifest-Minimum 4.2

| Block | Status | Nachweis / Grenze |
|---|---|---|
| 1 Addon/GUI | Basis implementiert | Registrierung und Operatoren in 4.3.2; visuelle Desktop-Abnahme offen |
| 2 Bibliothek | Basis implementiert | 4 Primitiven, transformieren, Material; keine generische CAD-/Sculpt-Kernel |
| 3 Text-KI | implementiert, nur Mock getestet | 5 Antwortformate und Sicherheitsfälle; echte Anbieter-/Modelltests offen |
| 4 Fantasy-Generatoren | 11 Vorlagen implementiert | Blender-Test erzeugt jede Vorlage; High-Poly, organische Details, Terrainvarianten offen |
| 5 Materialien | Basis implementiert | 8 PBR-Paletten mit Emission; Texturbaking, Bildtexturen und Atlas offen |
| 6 Rig/Animation | Basis implementiert | 7 Bones, starre Gewichte, einfache Keyframes; IK, deformierbares Skinning, Retargeting offen |
| 7 Game-ready | Basis implementiert | UV, Decimate LOD1, AABB, QC; LOD2+, Convex Hull, UV-Atlas und Manifold offen |
| 8 Export / Assetverwaltung | Basis implementiert | 5 Formate, GLB Reimport, Backup; Asset-Index, Engine-Importprüfung offen |
| 9 Agent | lokaler Inbox-Prototyp getestet | Token und manuelle Freigabe; externer MCP-/Netzadapter nicht implementiert |
| 10 Tests/Release | lokale Tests und ZIP | Blender 4.3.2; 4.2 LTS / 5.3.0 sowie CI-Resultat separat prüfen |

## Prioritäten zur Vollausbaustufe
P0: Test auf Blender 5.3.0 und manuelle UI-Abnahme; tatsächliche Provider-Tests nur mit expliziter Kostenfreigabe; Engine-Importtests.
P1: mehrstufige LODs, kollisionsgenaue Hulls, Mesh-Budget, UV-Atlas, Baking, Asset-Katalog, nichtdestruktive sichere Bearbeitung vorhandener Assets.
P2: prozedurale modulare Level, fortgeschrittene Figuren, deformierbare Rigs, IK und Animationen, Material- und Grafikstilprofile.
P3: optionaler authentifizierter externer Agentenadapter mit ausdrücklicher Freigabe je Modellierungsplan und Auditprotokoll.

Keine dieser offenen Funktionen ist als vollständig abgeschlossen zu betrachten.
