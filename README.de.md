# ApexAtlas · F1-Streckenführer für Einsteiger (2026 / 2027)

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇨🇳 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="Statische JSON-Daten"></p>

Entdecke die Formel-1-Strecken anhand von Karten im offiziellen Stil und verständlichen Erklärungen zu Layout, Sektoren und wichtigen Kennzahlen. Die Website enthält die Saisons 2026 und 2027, zwischen denen im Seitenkopf gewechselt werden kann.

**Live-Websites:** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

Eine Single-Page-Frontend-Anwendung mit Vite, React 19, TypeScript und Tailwind CSS v4 sowie einer Liquid-Glass-Oberfläche. Alle Inhalte stammen aus JSON-Dateien im Repository; ein Backend ist nicht erforderlich.

## 1. Funktionen

| Seite | Route | Inhalt |
| --- | --- | --- |
| Saisonübersicht | `#/`, `#/2026/`, `#/2027/` | Streckenkarten, Filter für vier Kategorien sowie Suche nach Name, Land oder Stadt. |
| Streckendetails | `#/track/<id>` | Interaktive Kurven-Hotspots, Sektorhervorhebung, technische Daten, Belastungswerte und Erklärungen zu einzelnen Kurven. |
| Einsteigerleitfaden | `#/guide` | Saisonregeln, Lesen einer Streckenkarte, Beobachtungsschwerpunkte und Glossar. |
| Streckenvergleich | `#/compare` | Vergleich von bis zu drei Strecken nach Länge, Kurvenzahl, Volllastanteil und drei Belastungskennzahlen. |
| Datenhinweise | `#/data` | Quellen, Unterschiede der Datengrundlage und Anleitung zum Hinzufügen von Strecken. |

Jeder Kurvenmarker auf der Karte ist anklickbar. Das Seitenpanel erklärt die ausgewählte Kurve oder Kurvengruppe und den zugehörigen Sektor. Mit `←` und `→` kann zwischen Kurven gewechselt werden. Die Auswahl von Sector 1/2/3 hebt den jeweiligen Sektor mithilfe vorab erzeugter transparenter Overlays hervor und dunkelt die übrigen Bereiche ab. Alte Links ohne Jahrespräfix bleiben kompatibel.

## 2. Repository-Struktur

```
index.html              Vite-Einstieg und Hash-Routing
src/                    React-App: Seiten, Komponenten und Datenschicht
data/season.json        Index und Daten der Saison 2026
data/season-2027.json   Daten der Saison 2027
data/tracks/<id>.json   Gemeinsame Streckendaten, Sektoren, Kurven und Koordinaten
data/corners/<id>.json  Ursprungskoordinaten nummerierter Kurvenmarker
assets/maps/            Streckenkarten als WebP (1600 px) und Thumbnails (640 px)
assets/dim/             Abdunkelungs-Overlays je Strecke und Sektor
assets/favicon.*        Website-Symbole
tools/check_site.py     Prüfung vor der Veröffentlichung
tools/make_favicon.py   Erstellung des Favicons
tools/extract/          Werkzeuge zur Koordinatenextraktion und Overlay-Erstellung
scripts/copy-static.mjs Kopiert data/ und assets/ nach dist/
```

Das Build-Verzeichnis `dist/` enthält das Vite-Bundle sowie unveränderte Kopien von `data/` und `assets/`. Das Prüfsystem kontrolliert deren Vollständigkeit.

## 3. Lokale Entwicklung

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

CI führt die Prüfungen bei jedem Push und Pull Request aus. Geprüft werden referenzierte Dateien, vollständige Daten- und Asset-Kopien, absolute Root-Pfade, Verweise zwischen beiden Saisonindizes, die Übereinstimmung von Hotspot-Koordinaten und Kurvengruppen sowie Konflikte zwischen doppelten Feldern.

## 4. Deployment

- **GitHub Pages:** Ein Push nach `main` startet automatisch `check → build → deploy`. Pull Requests durchlaufen Prüfungen, lösen aber kein Deployment und keine Vorschauveröffentlichung aus.
- **Cloudflare Pages:** Dasselbe `dist/`-Ergebnis wird separat als Spiegel auf apexatlas.pages.dev bereitgestellt.

Die Website funktioniert sowohl im Domain-Stammverzeichnis als auch unter dem Repository-Unterpfad von GitHub Pages. Relative Base-Pfade und Hash-Routing verhindern 404-Fehler beim Neuladen und beim direkten Aufrufen von Links.

## 5. Strecken hinzufügen oder bearbeiten

Bearbeite `data/tracks/<id>.json`. Für eine neue Kurvengruppe wird ein Eintrag in `corner_groups` angelegt, die Kurvennummern werden in `codes` eingetragen und die Indizes in den zugehörigen `hotspots[].group`-Feldern angepasst. `codes`, `hotspots[].n` und `group` müssen übereinstimmen, sonst funktioniert die Kartenhervorhebung nicht korrekt.

Streckendateien werden von beiden Saisons gemeinsam genutzt. Jede Strecke muss im Index jeder Saison eingetragen sein, in der sie vorkommt. Für eine neue Saison wird eine Datei `data/season-<year>.json` nach dem bestehenden Schema angelegt. Extraktionswerkzeuge liegen unter `tools/extract/`. Die Sektor-Overlays der drei Neuzugänge 2027 — Sakhir, Portimão und Istanbul Park — erzeugt `tools/extract/build_dim_new_tracks.py` direkt aus den Streckenkarten.

## 6. Datengrundlage

Einzelheiten stehen auf der Seite „Datenhinweise“. Wesentliche Punkte:

- Kurvennummern und Positionen orientieren sich an Karten im offiziellen Stil. Beide Saisons umfassen 27 Strecken und 450 Hotspots; die Nummernfolge wird für jede Strecke geprüft.
- Der Kalender 2027 (24 Rennen, 10 Sprintveranstaltungen) basiert auf der offiziellen Ankündigung von Formula 1 / FIA vom 16.09.2026. Renndistanzen werden mit 290 km (Monaco: 260 km) neu berechnet; daraus ergeben sich die Rundenzahlen.
- Sakhir, Portimão und Istanbul Park sind bestehende Strecken, die neu in den Datensatz für 2027 aufgenommen wurden. Ihre vier Belastungsbewertungen sind redaktionelle Einschätzungen und keine offiziellen Daten; die Methodik wird auf der Datenseite offengelegt.
- Der Türkei-Grand-Prix steht unter dem Vorbehalt der FIA-Streckenhomologation und wird über das Feld `status` gesondert gekennzeichnet.
- Madring in Madrid wird gemäß der finalen FIA-Definition mit 22 Kurven geführt. Die Unterkurven 5A und 20A ergeben auf der Karte insgesamt 24 Hotspots.
- Die Streckenkarten sind offizielle Grafiken von Formula 1. Das Urheberrecht liegt bei Formula 1; sie werden mit Quellenangabe zu Lern- und Informationszwecken verwendet.

## 7. Änderungsverlauf und Belege

Dieses Repository führt keine separate Changelog-Datei. Änderungen, Begründungen und Prüfergebnisse werden in Commit-Nachrichten (`git log`) und Pull-Request-Beschreibungen dokumentiert.

Jeder Pull Request muss geänderte Dateien und Felder, überprüfbare Belege für jede inhaltliche Änderung, die Ergebnisse von `tools/check_site.py` sowie Diff- und Seitentests und nicht übernommene externe Prüfvorschläge samt Begründung enthalten. Bei Änderungen an `data/` muss außerdem `data_sources.updated` in der betreffenden Saisondatei auf das Änderungsdatum gesetzt werden.

---
[Zurück zum ApexAtlas-Repository](https://github.com/WRM-FW/Apex-Atlas)
