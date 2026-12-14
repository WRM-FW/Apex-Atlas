# ApexAtlas · F1 賽道新手指南（2026 / 2027）

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇹🇼 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="靜態 JSON 資料"></p>

透過官方風格的賽道地圖，以及適合新手閱讀的說明，了解各條 F1 賽道的布局、賽段特性與重要數據。網站收錄 2026、2027 兩個賽季，可在頁面頂部切換。

**線上網站：** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

本專案是使用 Vite、React 19、TypeScript 與 Tailwind CSS v4 建置的單頁前端應用，介面採用 Liquid Glass 風格。所有內容均來自儲存庫內的 JSON 檔案，不需要後端服務。

## 1. 功能介紹

| 頁面 | 路徑 | 內容 |
| --- | --- | --- |
| 賽季總覽 | `#/`、`#/2026/`、`#/2027/` | 當季賽道卡片、四種分類篩選，以及依名稱／國家／城市搜尋。 |
| 賽道詳情 | `#/track/<id>` | 可點擊的彎角熱點、賽段高亮、規格與負荷數據，以及逐彎解析。 |
| 新手指南 | `#/guide` | 賽季規則、賽道地圖閱讀方式、觀賽重點與術語表。 |
| 賽道比較 | `#/compare` | 最多比較三條賽道的長度、彎角數、全油門比例與三項負荷指標。 |
| 資料說明 | `#/data` | 資料來源、統計口徑差異及新增賽道的方法。 |

地圖上的每個彎角標記都可以點擊，側邊面板會顯示該彎角（或彎角組）及其所屬賽段的解析。可使用 `←`、`→` 逐一瀏覽彎角。點選 Sector 1/2/3 後，系統會利用預先產生的透明遮罩高亮該賽段，並調暗其他區域。不帶年份前綴的舊連結仍然有效。

## 2. 儲存庫結構

```
index.html              Vite 入口外殼（hash 路由）
src/                    React 應用：頁面、元件與資料層
data/season.json        2026 賽季索引與資料
data/season-2027.json   2027 賽季資料
data/tracks/<id>.json   共用賽道規格、賽段、彎角解析及熱點座標
data/corners/<id>.json  彎角編號標記的原始座標
assets/maps/            賽道地圖 WebP（1600px）及縮圖（640px）
assets/dim/             各賽道、各賽段的調暗遮罩
assets/favicon.*        網站圖示
tools/check_site.py     發佈前檢查
tools/make_favicon.py   favicon 產生工具
tools/extract/          彎角座標擷取、資料與遮罩產生工具
scripts/copy-static.mjs 將 data/ 與 assets/ 複製到 dist/
```

`dist/` 建置產物由 Vite bundle，以及原樣複製的 `data/`、`assets/` 組成。檢查腳本會確認複製內容完整。

## 3. 本機開發

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

CI 會在每次 push 與 Pull Request 時執行檢查，包括引用檔案是否存在、資料與資源是否完整複製、是否出現根目錄絕對路徑、兩個賽季索引的引用是否完整、熱點座標與彎角組是否一致，以及重複欄位是否衝突。

## 4. 部署

- **GitHub Pages：** 推送至 `main` 後，GitHub Actions 會自動執行 `check → build → deploy`。Pull Request 只執行檢查，不會部署或發佈預覽。
- **Cloudflare Pages：** 同一份 `dist/` 產物會另外部署至 apexatlas.pages.dev，作為鏡像站。

網站同時支援網域根目錄（Cloudflare）與 GitHub Pages 的儲存庫子路徑。建置時使用相對 base，路由採用 hash 模式，確保重新整理與直接開啟連結不會出現 404。

## 5. 新增或修改賽道

直接編輯 `data/tracks/<id>.json`。新增彎角組時，需在 `corner_groups` 新增項目、將彎角編號寫入 `codes`，並更新相關 `hotspots[].group` 索引。`codes`、`hotspots[].n` 與 `group` 必須一致，否則地圖高亮會對應錯誤。

賽道檔案由兩個賽季共用；某條賽道出現在哪個賽季，就必須登記在該賽季索引中。新增賽季時，依照現有結構建立 `data/season-<year>.json`。擷取工具位於 `tools/extract/`。2027 年新增的薩基爾、波爾蒂芒與伊斯坦堡公園，其賽段遮罩由 `tools/extract/build_dim_new_tracks.py` 直接從網站地圖產生。

## 6. 資料口徑

詳情請參閱網站內的「資料說明」頁面。重點如下：

- 彎角編號與位置以官方風格地圖為準；兩個賽季合計 27 條賽道、450 個熱點，並逐站檢查編號連續性。
- 2027 賽曆（24 站、10 場衝刺賽）依據 Formula 1 / FIA 於 2026-09-16 發佈的官方公告。正賽距離以 290 km（摩納哥 260 km）重新計算，再據此計算圈數。
- 薩基爾、波爾蒂芒、伊斯坦堡公園是既有賽道，新增收錄於本站 2027 年資料。三站的四項負荷評級屬於本站編輯評估，並非官方數據；評級方法已在資料說明頁披露。
- 土耳其站仍須通過 FIA 賽道認證（homologation），並以 `status` 欄位獨立標示。
- 馬德里 Madring 依 FIA 最終定案口徑記為 22 個彎角；地圖另含 5A、20A 兩個子彎，因此共有 24 個熱點。
- 賽道圖為 Formula 1 官方美術資產，版權歸 Formula 1 所有。本網站標示來源，僅用於賽道認識與學習。

## 7. 修改紀錄與依據

本儲存庫不另外建立變更日誌檔案。每次修改的內容、原因與驗證方式，會記錄在 commit 訊息（`git log`）及 Pull Request 說明中。

每個 Pull Request 必須列出修改的檔案與欄位、每項修改可核對的來源、`tools/check_site.py` 的輸出與 diff／頁面測試結果，以及未採納的外部審查意見和原因。任何修改 `data/` 的 PR，也必須將相關賽季檔案中的 `data_sources.updated` 更新為當次日期。

---
[返回 ApexAtlas 儲存庫](https://github.com/WRM-FW/Apex-Atlas)
