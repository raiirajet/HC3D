# Entwicklung und Tests
Alle Dateien unter diesem Verzeichnis sowie der dedizierte CI-Workflow gehören zum neuen isolierten Branch feature/blender-game-studio-ai. Kein Merge/Deploy.

## Module
- commands.py: enges JSON-Schema, Typen/Grenzen, IDs und erlaubte Befehle
- providers.py: expliziter Text-API-Request, Standardbibliothek, begrenzte Antworten, keine Redirects
- agent.py: opt-in Prozess-Inbox; keine externe Server-Schnittstelle
- geometry.py / materials.py / generators.py: parametrische Teile und Fantasy-Vorlagen
- rigging.py: Armature, Vertex-Groups und Keyframes
- optimization.py: Smart-UV, Decimate-LOD-Kopien, Bounding-Box-Collider und QC
- executor.py: neue Collection, Rückabwicklung bei Fehlern, Selektion wiederherstellen
- exporting.py: format-/enginebezogener Export und Sicherungskopie
- ui.py: Blender Sidebar, Plan-Editor, manuelle Freigabe

## Testen lokal
```bash
cd blender-game-studio-ai
python3 -m unittest discover -s tests -p 'test_*.py' -v
blender --background --factory-startup --python-exit-code 1 --python tests/blender_smoke.py
python3 build.py --output /tmp/Game-Studio-AI-0.1.0.zip
blender --command extension validate /tmp/Game-Studio-AI-0.1.0.zip
```
Tests setzen keine API-Schlüssel voraus und kontaktierten keine Anbieter. Blender-Smoke erzeugt alle 11 Presets, testet Rig, Animation, UV/LOD/Collider, fünf Exportformate, Backup, GLB-Reimport, registrierte UI-Operatoren und verweigerte ungeprüfte Ausführung. Es nutzt nur eine temporäre Factory-Startup-Szene. Target 5.3.0 muss mit derselben Suite auf der Zielinstallation geprüft werden.

## Sicherheitsmodell
Untrusted text -> JSON validation -> manual confirmation tied to plan SHA256 -> hardcoded operations. No eval/exec, no network/file operations in plan protocol. The Python add-on itself is trusted code, not a security sandbox. Network only in explicit text request; fixed provider URLs, custom HTTPS, token bounds and no redirects. Export and backup use user-chosen paths. Existing exact destination and common sidecars are refused. No model-generated file paths. No requests in background. No paid AI service activated.

## Release process
Run unit tests and Blender smoke, package with build.py, validate extension archive, install from disk in a clean Blender profile; note tested Blender version and any open limitations. CI only verifies and stores ZIP artifact (no publishing).
