# ApexAtlas · Guida introduttiva ai circuiti di F1 (2026 / 2027)

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇨🇳 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="Dati statici JSON"></p>

Esplora i circuiti di Formula 1 con mappe in stile ufficiale e spiegazioni adatte ai principianti su tracciati, settori e statistiche principali. Il sito include le stagioni 2026 e 2027, selezionabili dall'intestazione.

**Sito online:** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

Applicazione frontend a pagina singola realizzata con Vite, React 19, TypeScript e Tailwind CSS v4, con un'interfaccia in stile liquid glass. Tutti i contenuti provengono dai file JSON del repository; non è necessario alcun backend.

## 1. Funzionalità

| Pagina | Percorso | Contenuto |
| --- | --- | --- |
| Panoramica stagione | `#/`, `#/2026/`, `#/2027/` | Schede dei circuiti, filtri per quattro categorie e ricerca per nome, paese o città. |
| Dettaglio circuito | `#/track/<id>` | Mappa interattiva, punti cliccabili per le curve, evidenziazione dei settori, specifiche e analisi curva per curva. |
| Guida per principianti | `#/guide` | Regole della stagione, lettura delle mappe, aspetti da osservare e glossario. |
| Confronto | `#/compare` | Confronto tra un massimo di tre circuiti per lunghezza, numero di curve, percentuale a pieno gas e tre indicatori di carico. |
| Dati | `#/data` | Fonti, differenze metodologiche e istruzioni per aggiungere circuiti. |

Ogni indicatore di curva sulla mappa è cliccabile. Il pannello laterale illustra la curva o il gruppo selezionato e il relativo settore. Usa `←` e `→` per scorrere le curve. Selezionando un settore, questo viene evidenziato mentre gli altri vengono attenuati tramite overlay trasparenti pre-generati. I vecchi URL senza prefisso dell'anno restano compatibili.

## 2. Struttura del repository

```
index.html              Shell Vite e routing hash
src/                    App React: pagine, componenti e livello dati
data/season.json        Indice e dati della stagione 2026
data/season-2027.json   Dati della stagione 2027
data/tracks/<id>.json   Specifiche, settori, curve e coordinate hotspot
data/corners/<id>.json  Coordinate sorgente dei marcatori numerati
assets/maps/            Mappe WebP (1600 px) e miniature (640 px)
assets/dim/             Overlay di attenuazione per settore
assets/favicon.*        Icone del sito
tools/check_site.py     Controlli prima della pubblicazione
tools/make_favicon.py   Generazione del favicon
tools/extract/          Strumenti di estrazione e generazione overlay
scripts/copy-static.mjs Copia data/ e assets/ in dist/
```

La cartella `dist/` contiene il bundle Vite e le copie integrali di `data/` e `assets/`. Lo script di verifica controlla che le copie siano complete.

## 3. Sviluppo locale

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

La CI esegue i controlli a ogni push e pull request: esistenza dei file referenziati, completezza delle copie, percorsi assoluti dalla radice, riferimenti tra gli indici stagionali, coerenza tra coordinate hotspot e gruppi di curve e conflitti tra campi duplicati.

## 4. Distribuzione

- **GitHub Pages:** un push su `main` avvia automaticamente `check → build → deploy`. Le pull request eseguono i controlli, ma non pubblicano il sito.
- **Cloudflare Pages:** lo stesso output `dist/` viene distribuito separatamente su apexatlas.pages.dev come mirror.

Il sito supporta sia la radice di un dominio sia il sottopercorso di GitHub Pages. La base relativa e il routing hash consentono aggiornamenti della pagina e collegamenti diretti senza errori 404.

## 5. Aggiungere o modificare un circuito

Modifica `data/tracks/<id>.json`. Per aggiungere un gruppo di curve, inserisci una voce in `corner_groups`, elenca i numeri in `codes` e aggiorna gli indici `hotspots[].group`. I valori di `codes`, `hotspots[].n` e `group` devono corrispondere.

I file dei circuiti sono condivisi tra le stagioni: registra ogni circuito nell'indice di ciascuna stagione in cui compare. Per una nuova stagione crea `data/season-<anno>.json` con la struttura esistente. Gli strumenti sono in `tools/extract/`. Gli overlay per le tre aggiunte 2027 — Sakhir, Portimão e Istanbul Park — sono generati da `tools/extract/build_dim_new_tracks.py`.

## 6. Metodologia dei dati

Consulta la pagina «Dati» del sito. Punti principali:

- Numerazione e posizione delle curve seguono mappe in stile ufficiale: 27 circuiti e 450 hotspot complessivi nelle due stagioni, con verifica della continuità dei numeri.
- Il calendario 2027 (24 gare, 10 eventi sprint) si basa sull'annuncio Formula 1 / FIA del 16 settembre 2026. Le distanze sono ricalcolate su 290 km (260 km a Monaco), con il numero di giri adeguato.
- Sakhir, Portimão e Istanbul Park sono circuiti esistenti aggiunti ai dati 2027. Le quattro valutazioni di carico sono stime editoriali, non dati ufficiali; il metodo è dichiarato nella pagina Dati.
- Il Gran Premio di Turchia è subordinato all'omologazione FIA ed è contrassegnato dal campo `status`.
- Madring a Madrid è conteggiato con 22 curve secondo la definizione finale FIA; le sottocurve 5A e 20A portano a 24 hotspot.
- Le mappe sono opere grafiche ufficiali di Formula 1; i diritti appartengono a Formula 1. Sono utilizzate a fini didattici con attribuzione della fonte.

## 7. Cronologia e motivazioni

Il repository non mantiene un changelog separato. Le modifiche e le relative motivazioni sono documentate nei messaggi di commit (`git log`) e nelle descrizioni delle pull request.

Ogni pull request deve indicare file e campi modificati, fonti verificabili per ogni cambiamento, risultati di `tools/check_site.py`, verifica del diff e test della pagina, nonché le proposte di revisione non accolte e le relative motivazioni. Ogni modifica a `data/` deve aggiornare anche `data_sources.updated` nel file della stagione interessata.

---
[Torna al repository ApexAtlas](https://github.com/WRM-FW/Apex-Atlas)
