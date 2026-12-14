# ApexAtlas · Guide F1 des circuits pour débutants (2026 / 2027)

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇨🇳 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="JSON statique"></p>

Découvrez les circuits de Formule 1 grâce à des cartes au style officiel et à des explications accessibles sur leur tracé, leurs secteurs et leurs statistiques. Le site couvre les saisons 2026 et 2027, sélectionnables depuis l'en-tête.

**Sites en ligne :** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

Application monopage développée avec Vite, React 19, TypeScript et Tailwind CSS v4, avec une interface de type « verre liquide ». Toutes les données proviennent des fichiers JSON du dépôt ; aucun backend n'est nécessaire.

## 1. Fonctionnalités

| Page | Route | Contenu |
| --- | --- | --- |
| Vue d'ensemble | `#/`, `#/2026/`, `#/2027/` | Circuits de la saison, filtres par quatre catégories et recherche par nom, pays ou ville. |
| Détail d'un circuit | `#/track/<id>` | Carte interactive, points cliquables pour les virages, surbrillance des secteurs, caractéristiques et explications virage par virage. |
| Guide du débutant | `#/guide` | Règles de la saison, lecture d'une carte, éléments à observer et glossaire. |
| Comparaison | `#/compare` | Comparaison de trois circuits au maximum : longueur, virages, part à pleine charge et trois indicateurs de sollicitation. |
| Données | `#/data` | Sources, différences méthodologiques et ajout de circuits. |

Chaque repère de virage est cliquable. Le panneau latéral explique le virage ou le groupe sélectionné et son secteur. Les flèches `←` et `→` permettent de parcourir les virages. La sélection d'un secteur met celui-ci en évidence et atténue les autres grâce à des masques transparents pré-générés. Les anciennes URL sans préfixe d'année restent compatibles.

## 2. Structure du dépôt

```
index.html              Entrée Vite et routage hash
src/                    Application React : pages, composants et données
data/season.json        Index et données de la saison 2026
data/season-2027.json   Données de la saison 2027
data/tracks/<id>.json   Caractéristiques, secteurs, virages et coordonnées
data/corners/<id>.json  Coordonnées sources des repères numérotés
assets/maps/            Cartes WebP (1600 px) et miniatures (640 px)
assets/dim/             Masques d'atténuation par secteur
assets/favicon.*        Icônes du site
tools/check_site.py     Vérification avant publication
tools/make_favicon.py   Génération du favicon
tools/extract/          Outils d'extraction et de génération des masques
scripts/copy-static.mjs Copie data/ et assets/ dans dist/
```

Le dossier `dist/` contient le bundle Vite ainsi que les copies de `data/` et `assets/`. Le script de validation vérifie leur intégrité.

## 3. Développement local

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

La CI exécute les contrôles à chaque push et pull request. Ils vérifient les fichiers référencés, les copies de données et ressources, les chemins absolus à la racine, les références entre saisons, la cohérence des coordonnées et groupes de virages, ainsi que les conflits entre index de saison et fichiers de circuits.

## 4. Déploiement

- **GitHub Pages :** un push sur `main` lance automatiquement `check → build → deploy`. Les pull requests sont vérifiées, mais ne déclenchent aucun déploiement.
- **Cloudflare Pages :** le même dossier `dist/` est déployé séparément sur apexatlas.pages.dev comme miroir.

Le site fonctionne à la racine d'un domaine et sous le chemin d'un dépôt GitHub Pages. La base relative et le routage hash permettent le rechargement et l'ouverture directe des liens.

## 5. Ajouter ou modifier un circuit

Modifiez `data/tracks/<id>.json`. Pour ajouter un groupe de virages, ajoutez une entrée à `corner_groups`, renseignez les numéros dans `codes` et mettez à jour les indices `hotspots[].group`. Les valeurs de `codes`, `hotspots[].n` et `group` doivent correspondre.

Les fichiers de circuits sont partagés entre les saisons : inscrivez chaque circuit dans l'index de chaque saison concernée. Pour une nouvelle saison, créez `data/season-<année>.json` selon la structure existante. Les outils d'extraction se trouvent dans `tools/extract/`. Les masques des trois ajouts 2027 — Sakhir, Portimão et Istanbul Park — sont générés par `tools/extract/build_dim_new_tracks.py`.

## 6. Méthodologie des données

Consultez la page « Données » du site. À retenir :

- La numérotation et la position des virages suivent les cartes de style officiel : 27 circuits et 450 repères sur les deux saisons, avec vérification de la continuité des numéros.
- Le calendrier 2027 (24 manches, 10 courses sprint) s'appuie sur l'annonce Formula 1 / FIA du 16 septembre 2026. Les distances sont recalculées sur une base de 290 km (260 km à Monaco), puis les nombres de tours sont ajustés.
- Sakhir, Portimão et Istanbul Park sont trois circuits existants ajoutés aux données 2027. Leurs évaluations de charge sont éditoriales et non officielles ; leur méthode est expliquée sur la page Données.
- Le Grand Prix de Turquie reste soumis à l'homologation FIA ; son état est indiqué par le champ `status`.
- Madring à Madrid est compté avec 22 virages selon la définition finale de la FIA ; les sous-virages 5A et 20A portent le total à 24 repères.
- Les cartes sont des créations officielles de Formula 1, dont les droits restent sa propriété. Elles sont utilisées à des fins pédagogiques avec attribution.

## 7. Historique et justification des changements

Aucun fichier de journal séparé n'est maintenu. Les modifications et leurs justifications figurent dans les messages de commit (`git log`) et les descriptions des pull requests.

Chaque pull request doit préciser : les fichiers et champs modifiés ; les sources vérifiables pour chaque changement ; les résultats de `tools/check_site.py`, le diff et les tests de la page ; les propositions d'audit non retenues et leurs raisons. Toute modification de `data/` doit également mettre à jour `data_sources.updated` dans le fichier de saison concerné.

---
[Retour au dépôt ApexAtlas](https://github.com/WRM-FW/Apex-Atlas)
