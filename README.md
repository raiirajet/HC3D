# HomeCraft 3D 🏡🎮

**Moderne 3D-Architektur- und Lebenssimulation — Entwerfe dein Traumhaus im CAD-Planer und spiele darin wie in "Die Sims".**

HomeCraft 3D vereint zwei vollwertige Erlebniswelten in einer einheitlichen, performanten Web- und Mobile-Applikation:
1. **Studio (Hausplaner):** Präziser Grundriss- und 3D-Haus-Editor mit Wänden, Räumen, Türen, Fenstern, Möbelkatalogen, Treppen und Mehrgeschossigkeit.
2. **Valley (Lebensmodus):** Weitläufige 3D-Open-World mit Tag-/Nacht-Zyklus, dynamischem Wetter, Jahreszeiten, Nachbarschaft, fahrbaren Autos, Haustieren, Familie, Bedürfnissen, Möbelinteraktionen und Karriere.

---

## ✨ Hauptfunktionen

### 1. 📐 Studio — Architektur & Hausplanung
- **2D-Grundriss-Editor:** Intuitives Zeichnen von Wänden, Innen- und Aussenräumen, variablen Wandstärken, Türen und Fenstern.
- **Mehrgeschossigkeit & Dächer:** Stockwerke mit flexiblen Höhen, Galerien, Deckenöffnungen, Treppenverbindungen und Dachkonstruktionen.
- **3D-Echtzeit-Rendering:** Fotorealistisches Three.js-Rendering mit PBR-Materialien, weichen Kontaktschatten, Ambient Occlusion und Taglichtberechnung.
- **Import & Export:** Verlustfreier Austausch über JSON-Hauspakete, PDF-Grundrisspläne, DXF- und IFC-Architekturdaten.
- **Nahtlose Spielübernahme:** Jeder gespeicherte Hausentwurf kann mit einem Klick auf dem eigenen Grundstück im Lebensmodus platziert werden.

### 2. 🌍 Valley — Sims-ähnliche Lebenssimulation
- **Offene 3D-Welt:** Freie Erkundung zu Fuss oder im Auto, 16 erwerbbare Parzellen, zusammenhängendes Strassennetz und Nachbarschaft mit Bewohnern.
- **Wetter & Jahreszeiten:** 4 Jahreszeiten (Frühling, Sommer, Herbst, Winter) mit dynamischem Wetter (Sonnenschein, Regen, Gewitter, Schneefall) und wechselnden Lichtstimmungen.
- **Möbel-Interaktionen & Körperhaltungen:**
  - *Schlafen:* Ins Bett legen mit Schlafpose und Energie-Regeneration.
  - *Sitzen & Entspannen:* Auf Sofa, Sesseln, Stühlen oder Bänken ausruhen (Komfort-Regeneration).
  - *Kochen & Essen:* Kühlschrank für Snacks, Herd und Backofen für warme Mahlzeiten.
  - *Hygiene:* Duschen, Baden, Händewaschen am Waschbecken und Toilettennutzung.
  - *Multimedia & Hobbys:* Fernsehen auf der Couch, Bücherlesen am Regal, Arbeiten am Schreibtisch-Computer, Pflanzen giessen, Wäsche waschen.
  - *Soundeffekte:* Synthetisierte Web-Audio-Sounds für Kochen, Wasser, Fernseher, Tippen und Waschen.
- **Autonomie für Haushalt & Haustiere:**
  - Partner, Kinder, Hunde und Katzen leben als Familie im Haus.
  - Vollständige tageszeitabhängige KI-Routinen: Nachts schlafen im Schlafzimmer, morgens Küche & Frühstück, tagsüber Garten und Wohnzimmer, abends Entspannung.
  - Automatischer Privatgrundstücks-Zutritt für alle Haushaltsmitglieder.
- **Direkter Live-Kauf- & Einrichtungsmodus:**
  - Möbelstücke können direkt während des Spiels im Haus erworben, um 90° gedreht oder für 70% des Kaufpreises verkauft werden.
  - Vollständig atomare Persistenz über das Buchungsjournal (HomeCredits).
- **Stimmungen (Moodlets) & dynamische Wünsche:**
  - *Moodlet-System:* Positive und negative Stimmungs-Buffs je nach Bedürfnissen (z. B. *Ausgeruht*, *Feinschmecker*, *Frisch & Gepflegt*, *Tiefenentspannt*, *Koffeinkick*, *Tierfreund*, *Erschöpft*, *Ausgehungert*, *Schmuddelig*).
  - *3 aktive Wünsche:* Wechselnde Lebenswünsche (z. B. Kaffee geniessen, Mahlzeit kochen, Haustier streicheln, Nachbarn grüssen, neues Möbelstück kaufen) belohnen den Spieler mit HomeCredits.
- **Wirtschaft, Karriere & Mobilität:**
  - Verdiene HomeCredits (HC) über Werkstattschichten, Kurierdienste oder Gartenpflege.
  - Kaufe Autos (z. B. Valley City, Cruiser) mit Benzinverbrauch, Verschleiss, Cockpit-, Verfolger- und freier Orbit-Kamera.

---

## 🛠️ Technische Architektur

- **3D-Engine:** Three.js (0.170.0) mit prozeduralen Meshes, Shader-Animationen und Bone-Skelett-Rigs.
- **Build-Toolchain:** Vite 6, modernstes ES-Modulsystem, Web Worker für Skinning und PDF-Verarbeitung.
- **Mobile Runtime:** Capacitor 7 (Android / iOS) mit nativer App-Shell und Offline-Vollbildmodus.
- **Audio:** Web Audio API (Synthesizer & Audio-Nodes ohne externe Lizenzbeschränkungen).
- **Speicher & Offline-First:** 
  - Reine Client-Speicherung via IndexedDB.
  - Unbegrenzt viele Spielstände, Sicherungsexporte und -importe ohne Cloud- oder Registrierungszwang.
  - Vollständig DSGVO-konform und datenschutzfreundlich.

---

## 🚀 Entwicklung & Start

### Voraussetzungen
- Node.js (Version 20 oder 22 empfohlen)
- npm

### Installation & Lokaler Server
```bash
# In das HomeCraft-Verzeichnis wechseln
cd homecraft

# Abhängigkeiten installieren
npm install

# Entwicklungsserver starten (Vite)
npm run dev
```

Der Planer und Lebensmodus sind anschliessend unter `http://localhost:5173` im Browser erreichbar.

### Tests ausführen
Das Projekt verfügt über eine umfassende Test-Suite (293 Tests) für Architektur, Wirtschaftsregeln, Wegfindung, Haushaltsautonomie, Möbelinteraktionen und Moodlets:
```bash
cd homecraft
npm test
```

### Produktions-Build erstellen
```bash
cd homecraft
npm run build
```
Das generierte Produktions-Bundle befindet sich im Ordner `homecraft/dist/`.

---

## 📱 Android-App (Capacitor)

HomeCraft 3D kann direkt als native Android-APK kompiliert werden:

```bash
cd homecraft

# Produktionsbuild vorbereiten
npm run build

# Capacitor synchronisieren
npx cap sync android

# Android Studio öffnen oder via Gradle bauen
cd android
./gradlew assembleDebug
```
Die erzeugte APK liegt unter `homecraft/android/app/build/outputs/apk/debug/app-debug.apk`.

Automatische Android-Builds werden zudem via GitHub Actions in `.github/workflows/homecraft-android.yml` bereitgestellt.

---

## 📄 Lizenz & Datenschutz

- **Lokale Datenhoheit:** Alle Entwürfe, Spielstände und Journaldaten verbleiben auf dem Endgerät des Nutzers.
- **Keine Tracking-Cookies / Keine externen Analysedienste:** 100% offline spielfähig.
