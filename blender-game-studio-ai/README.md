# Game Studio AI · Fantasy
Eigenständiges Blender-Addon für prozedurale, stilisierte Fantasy-Spielassets.
Keine Abhängigkeit von HomeCraft, Craft Studio 3D oder Firebase.

**Stand:** 0.1.0 – erste nutzbare Entwicklungsfassung. Blender 4.2+ laut Manifest; lokal tatsächlich mit 4.3.2 getestet. Ziel des Auftraggebers: Blender 5.3.0; diese Version ist hier nicht installiert, ihre Kompatibilität ist unbestätigt.

## Installation
1. ZIP nicht entpacken.
2. Blender → Edit → Preferences → Add-ons / Get Extensions → Menü oben rechts → Install from Disk.
3. `Game-Studio-AI-0.1.0.zip` auswählen, Game Studio AI aktivieren.
4. Im 3D-Viewport **N** drücken, Reiter **Game Studio** öffnen.

## Erste Schritte (ohne KI-Kosten)
1. Fantasy-Asset auswählen: Character, Creature, Sword, Shield, Chest, Crystal, Tree, Tower, Village, Dungeon, Forest.
2. Seed, UV, LOD1, Kollisionsbox und Animation optional auswählen.
3. **Offline-Plan erstellen**. Öffne ihn im Texteditor, passe Parameter an, wechsle wieder zum 3D-Viewport (Shift+F5). **Plan prüfen**.
4. **Plan anwenden**, bestätigen. Eine neue Collection wird erzeugt; bestehende Geometrie bleibt unverändert.
5. Qualitätsbericht, Export oder BLEND-Sicherung wählen.

Der Seed beeinflusst derzeit Bäume, Wald und Kristalle. Bei anderen Vorlagen ist die Geometrie deterministisch, aber unabhängig vom Seed. Charaktere sind stilisierte, aus Einzelteilen gebaute Low-Poly-Figuren, keine anatomisch detaillierten Modelle. Walk/Idle sind einfache Skelett-Keyframes; Spin dreht das ganze Asset. Walk/Idle bei nicht geriggten Objekten sind einfache Bewegungs-Demos, keine Laufanimation.

## Text-KI
Die KI übersetzt lediglich Anforderungen in das JSON-Protokoll. Das Addon führt **keinen generierten Python-Code** aus. Eine Anfrage ist nur nach bewusstem Klick und Bestätigung möglich; sie sendet den eingegebenen Prompt und die Protokollbeschreibung an den gewählten Anbieter. Keine Szenen, Dateiinhalte oder Zugangsdaten im Prompt. Keine automatische Anfrage, Wiederholung oder Zahlung. Übertragungen können beim Anbieter Kosten auslösen; API-Schlüssel und Abrechnung bleiben beim Benutzer. Das Tokenlimit ist kein monetäres Kostenlimit. Blender-Onlinezugriff muss für KI-Anfragen aktiviert sein.

| Anbieter | Umgebungsvariable | Modell |
|---|---|---|
| OpenAI | OPENAI_API_KEY | verfügbare Modell-ID |
| Claude | ANTHROPIC_API_KEY | verfügbare Modell-ID |
| Gemini | GEMINI_API_KEY | verfügbare Modell-ID ohne models/ |
| Ollama | keine | lokal installiertes Modell, 127.0.0.1:11434 |
| Custom | GAME_STUDIO_API_KEY (optional) | OpenAI-kompatible Modell-ID |

Setze die Variable in der Umgebung, aus der du Blender startest. Beispiel Linux/macOS: `export OPENAI_API_KEY=...` (echten Schlüssel nicht in Dateien oder Shell-Historie teilen). Windows PowerShell: `$env:OPENAI_API_KEY = "..." / anschließend Blender aus dieser Sitzung starten` (die Slash-Erläuterung ist kein Befehl). Modelle werden absichtlich nicht automatisch gewählt. Custom verlangt vollständige HTTPS-Chat-Completions-URL, keine URL-Zugangsdaten und keine Redirects. Ollama ist der lokale HTTP-Sonderfall. Zugangsdaten werden nicht in der BLEND-Datei gespeichert. Der Aufruf ist synchron (bis 45 Sekunden Timeout); die Vorschau wird niemals automatisch ausgeführt.

Ohne Anbieter lässt sich dasselbe JSON manuell im Blender-Textblock **Game Studio Plan** einfügen.

## Protokoll v1
```json
{
  "version": 1,
  "commands": [
    {"op":"generate","id":"citadel","preset":"tower","position":[0,0,0],"seed":12},
    {"op":"primitive","id":"bridge","shape":"cube","scale":[2,5,0.3],"position":[0,-4,0],"material":"wood"},
    {"op":"transform","id":"citadel","scale":[1.5,1.5,1.5],"rotation":[0,0,25]},
    {"op":"uv","id":"citadel"},
    {"op":"lod","id":"citadel","ratio":0.5},
    {"op":"collision","id":"citadel"}
  ]
}
```
Die IDs gelten ausschliesslich innerhalb dieses Plans. Neue Collections werden bei jedem Ausführen erzeugt. Bestehende Modelle werden nicht durch KI verändert. Zulässige Befehle: generate, primitive, transform, material, lod, collision, uv, animate. Position in Metern, Rotation in Grad, Skalierung pro Achse. Maximal 32 Befehle / 64 KiB. LOD und Collider zuletzt erstellen; nach späteren Änderungen am Asset müssen sie neu erzeugt werden. Materialwerte: iron, gold, wood, stone, moss, cloth, magic, skin. Formwerte: cube, sphere, cylinder, cone.

## Export
GLB/GLTF für Godot, Web, eigene Engines; FBX mit Achsenprofil für Unity/Unreal; OBJ und STL als Geometrieexport. LOD1/Collider optional exportierbar, standardmässig verborgen. Die Engine muss sie nach Namenssuffix erkennen bzw. manuell zuweisen. Kein automatischer Engine-Import, keine Garantie für engine-spezifische Skeleton-Retargeting-Konventionen. GLB-Reimport in Blender getestet; Unity/Unreal/Godot selbst nicht installiert. PBR-Materialien sind prozedurale Principled-Parameter, keine gebackenen Textursets. UV erzeugt Smart UV Project pro Mesh, kein Atlas. QC meldet Dreiecke, Vertices, fehlende UV/Materialien, degenerierte Flächen und LOD/Collider-Zahl; keine vollständige Manifold- oder Performance-Zertifizierung.

## Optionale Agenten-Inbox
Standardmässig aus. Kein Netzwerkserver, kein MCP-Dienst, kein Shell-Zugriff. Für vertrauenswürdige **lokale Python-Integrationen im Blender-Prozess**: aktivieren, Sitzungstoken aus der UI verwenden (nie weitergeben), dann über das Modul `game_studio_ai.agent.INBOX.submit(token, json_string)` übergeben (bei Extension-Installation entsprechend `bl_ext.<repository>.game_studio_ai.agent`). Übergabe ist tokengeprüft und validiert, erlaubt maximal einen wartenden Plan. Der Nutzer klickt **Agenten-Plan übernehmen**, prüft und bestätigt **Plan anwenden**. Deaktivieren verwirft Token/Plan. Dies ist keine Sandbox gegen andere bereits installierte Python-Addons. Ein externer Netzwerk-Agent braucht einen separat zu entwickelnden Adapter.

## Entwicklung
Siehe DEVELOPMENT.md, MASTERPLAN.md und CHANGELOG.md.
