# ApexAtlas · F1サーキット入門ガイド（2026 / 2027）

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇨🇳 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="Static JSON"></p>

公式風のサーキットマップを使い、F1各サーキットのレイアウト、セクターの特徴、主要データを初心者向けに解説します。2026年と2027年のシーズンを収録し、ページ上部から切り替えられます。

**公開サイト：** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

Vite、React 19、TypeScript、Tailwind CSS v4で構築したSPAです。液体ガラス風のUIを採用し、コンテンツはすべてリポジトリ内のJSONファイルから読み込みます。バックエンドは不要です。

## 1. 主な機能

| ページ | ルート | 内容 |
| --- | --- | --- |
| シーズン一覧 | `#/`、`#/2026/`、`#/2027/` | サーキットカード、4分類による絞り込み、名称・国・都市での検索。 |
| サーキット詳細 | `#/track/<id>` | コーナーのクリック可能なホットスポット、セクター強調、諸元・負荷指標、コーナーごとの解説。 |
| 初心者ガイド | `#/guide` | シーズン規則、マップの読み方、観戦ポイント、用語集。 |
| 比較 | `#/compare` | 最大3サーキットの距離、コーナー数、全開率、3種類の負荷指標を比較。 |
| データ説明 | `#/data` | データソース、算出基準の違い、サーキット追加方法。 |

マップ上のコーナーマーカーはすべてクリックできます。サイドパネルに選択したコーナー（またはグループ）と所属セクターの解説が表示されます。`←` と `→` でコーナーを移動できます。Sector 1/2/3を選ぶと、事前生成された透明オーバーレイで該当セクターを強調し、ほかを暗く表示します。年のプレフィックスがない旧URLも引き続き利用できます。

## 2. リポジトリ構成

```
index.html              Viteエントリーとhashルーティング
src/                    Reactアプリ：ページ、コンポーネント、データ層
data/season.json        2026シーズンのインデックスとデータ
data/season-2027.json   2027シーズンのデータ
data/tracks/<id>.json   共通の諸元、セクター、コーナー解説、座標
data/corners/<id>.json  番号マーカーの元座標
assets/maps/            サーキット地図WebP（1600px）とサムネイル（640px）
assets/dim/             セクター別の暗転オーバーレイ
assets/favicon.*        サイトアイコン
tools/check_site.py     公開前検証
tools/make_favicon.py   favicon生成
tools/extract/          座標抽出、データ・オーバーレイ生成ツール
scripts/copy-static.mjs data/とassets/をdist/へコピー
```

ビルド成果物`dist/`はViteのバンドルと`data/`、`assets/`のコピーで構成されます。検証スクリプトはコピーの完全性を確認します。

## 3. ローカル開発

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

CIはpushとPull Requestごとに検証を実行します。参照ファイルの存在、データ・アセットのコピー、ルート絶対パス、両シーズンの参照整合性、ホットスポット座標とコーナーグループの整合性、重複フィールドの競合などを確認します。

## 4. デプロイ

- **GitHub Pages：** `main`へのpushで`check → build → deploy`を実行します。Pull Requestでは検証のみを行い、デプロイやプレビュー公開は行いません。
- **Cloudflare Pages：** 同じ`dist/`をapexatlas.pages.devへミラーとして別途デプロイします。

ドメイン直下とGitHub Pagesのリポジトリ配下の両方に対応しています。相対baseとhashルーティングにより、再読み込みや直接リンクでも404を防ぎます。

## 5. サーキットの追加・編集

`data/tracks/<id>.json`を編集します。コーナーグループを追加する場合は`corner_groups`に項目を追加し、`codes`に番号を記載し、関連する`hotspots[].group`のインデックスを更新します。`codes`、`hotspots[].n`、`group`の対応が一致していないとマップの強調表示が正しく動作しません。

サーキットファイルは両シーズンで共有されます。使用する各シーズンのインデックスに登録してください。新シーズンは既存構造に合わせて`data/season-<year>.json`を作成します。抽出ツールは`tools/extract/`にあります。2027年追加のサヒール、ポルティマオ、イスタンブール・パークのセクターオーバーレイは`tools/extract/build_dim_new_tracks.py`で生成します。

## 6. データ基準

詳細はサイト内の「データ説明」を参照してください。

- コーナー番号と位置は公式風マップに準拠。両シーズン合計27サーキット、450ホットスポットを収録し、番号の連続性を各サーキットで確認しています。
- 2027年カレンダー（24戦、スプリント10戦）は2026年9月16日のFormula 1 / FIA公式発表に基づきます。レース距離は290 km（モナコは260 km）を基準に再計算し、周回数を算出しています。
- サヒール、ポルティマオ、イスタンブール・パークは既存サーキットで、2027年データに新たに収録しました。4項目の負荷評価はサイト独自の編集評価であり、公式データではありません。評価基準はデータ説明ページに明記しています。
- トルコGPはFIAのサーキット認証（homologation）が条件であり、`status`フィールドで個別に表示します。
- マドリードのMadringはFIA最終仕様に従い22コーナーと記録。5A、20Aのサブコーナーを含め、ホットスポットは24個です。
- サーキットマップはFormula 1の公式アートワークで、著作権はFormula 1に帰属します。出典を明記し、学習・理解目的で使用しています。

## 7. 変更履歴と根拠

独立した変更ログファイルは設けていません。変更内容と根拠、検証結果は`git log`のコミットメッセージとPull Requestの説明に記録します。

Pull Requestには、変更ファイル・フィールドと変更前後、各変更を裏付ける確認可能な資料、`tools/check_site.py`の結果・diff確認・画面テスト、採用しなかったレビュー指摘と理由を記載してください。`data/`を変更するPRでは、対象シーズンファイルの`data_sources.updated`も変更日へ更新してください。

---
[ApexAtlasリポジトリに戻る](https://github.com/WRM-FW/Apex-Atlas)
