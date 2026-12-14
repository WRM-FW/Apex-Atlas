# ApexAtlas · F1 赛道新手手册（2026 / 2027）

<p align="center">
  <a href="https://img.shields.io/badge/React-19-61DAFB"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"></a>
  <a href="https://img.shields.io/badge/TypeScript-5-3178C6"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://img.shields.io/badge/Vite-Build-646CFF"><img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"></a>
  <a href="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"></a>
  <a href="https://img.shields.io/badge/Data-Static%20JSON-555"><img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="Static Data"></a>
</p>

用官方风格赛道地图，带 F1 新手逐弯看懂每条赛道的布局、赛段特性与关键数据。站点内含 2026、2027 两个赛季，页头可切换。

**在线地址：**

- GitHub Pages：https://wrm-fw.github.io/Apex-Atlas/
- Cloudflare Pages：https://apexatlas.pages.dev

前端单页应用：Vite + React 19 + TypeScript + Tailwind CSS v4，界面使用一套液态玻璃组件；
内容全部来自仓库内的 JSON 数据文件，没有后端。

---

## 1. 这个站点做什么

| 页面 | 地址 | 内容 |
| --- | --- | --- |
| 赛历总览 | `#/`（或 `#/2027/`、`#/2026/`） | 当赛季全部赛道地图卡片，可按四大流派筛选、按名称/国家/城市搜索 |
| 赛道详情 | `#/track/<id>`（可带年份前缀，如 `#/2027/track/sakhir`） | 可点击弯角热点的地图、赛段高亮、规格与负荷数据、三大赛段拆解、逐组弯角解析 |
| 新手指南 | `#/guide` | 当赛季规则要点、怎么读一张赛道地图、观赛着力点、术语速查表 |
| 赛道对比 | `#/compare` | 任选 3 站并排比较长度、弯角数、全油门比例与三项负荷 |
| 数据说明 | `#/data` | 数据来源、口径差异说明、如何自己新增赛道 |

核心交互：**地图上每个弯角气泡都是一个按钮**，点击后右侧面板给出该弯（或该组弯）的解析与所属赛段；
`←` `→` 方向键可逐个弯角浏览；点击 Sector 1/2/3 会把该赛段"打亮"、其余部分压暗（预生成的透明遮罩层）。
无年份前缀的旧链接保持可用，自动落到包含该赛道的赛季。

## 2. 目录结构

```
index.html              Vite 入口外壳（hash 路由）
src/                    React 应用：页面、组件、数据层（lib/data.ts 含赛季口径合并层）
data/season.json        2026 赛季：赛历索引、新规、流派分类、图例、术语表、数据说明
data/season-2027.json   2027 赛季：同上结构，独立一份
data/tracks/<id>.json   每条赛道一个文件（双赛季共用）：规格 + 赛段 + 弯角解析 + 热点坐标
data/corners/<id>.json  地图上弯角编号圆标的原始坐标（提取产物，维护用）
assets/maps/            赛道地图 WebP（1600px）与缩略图（640px）
assets/dim/             每站每赛段的压暗遮罩层（赛段高亮用）
assets/favicon.*        站点图标（原版彩虹环，由 tools/make_favicon.py 按 CSS 规格生成）
tools/check_site.py     发布前校验：默认校验构建产物 dist/，--src 扫源码树
tools/make_favicon.py   图标生成（与页头 .brand-mark 同一规格）
tools/extract/          弯角坐标提取、数据与遮罩层生成脚本（维护用，不部署）
scripts/copy-static.mjs 构建后把 data/ 与 assets/ 拷入 dist/
```

构建产物 `dist/` = Vite 打包结果 + `data/` + `assets/` 的原样拷贝；校验脚本会核对拷贝完整性。

## 3. 本地开发

```bash
npm install
npm run dev        # 开发服务器
npm run build      # tsc 类型检查 + Vite 构建 + 拷贝数据/资源到 dist/
npm run preview    # 预览构建产物
```

发布前自检（CI 在每次 PR 与推送时自动执行同一命令，作用于构建产物）：

```bash
python tools/check_site.py dist
```

校验内容：产物内引用文件存在、`data/` 与 `assets/` 拷贝完整、无根绝对路径、
双赛季索引无悬空引用、热点坐标与弯角组一致、两源字段（赛季索引 vs 赛道文件）无冲突等。

## 4. 部署

- **GitHub Pages**：推送到 `main` 后，仓库自带的 Actions 工作流自动执行
  `check → build → deploy` 发布；Pull Request 只跑检查（含构建与数据校验），不部署、不发布预览。
- **Cloudflare Pages**：同一份 `dist/` 产物另行部署到 apexatlas.pages.dev，作为镜像。

路径适配：站点同时部署在域名根路径（Cloudflare）与 `username.github.io/repo-name/` 子路径（GitHub Pages）下，
因此构建使用相对 base、路由使用 hash 模式，刷新和直接粘贴链接都不会 404；
`tools/check_site.py` 会扫描产物中的根绝对路径并让校验失败，防止回归。

## 5. 维护：新增或修改一条赛道

直接编辑 `data/tracks/<id>.json`：赛段文字、弯角解析、规格数字都是普通字段。
新增一个弯角解析组时，在 `corner_groups` 里加一项，并把对应弯角编号写进 `codes` 数组，
同时更新相关 `hotspots[].group` 的下标（`codes`、`hotspots[].n` 与 `group` 三者必须一致，
否则地图高亮对不上）。赛道文件双赛季共用：两个赛季都用到的赛道要在两份赛季索引里各登记一条，
只属于单个赛季的只登记在该赛季并在条目上注明。新赛季另建一份 `data/season-<年份>.json`，结构与现有赛季文件相同。

换地图或加新赛道的提取流程保留在 `tools/extract/`（详见该目录 README），
2027 年三条新赛道（萨基尔、波尔蒂芒、伊斯坦布尔公园）的赛段遮罩层由
`tools/extract/build_dim_new_tracks.py` 从站点地图直接生成。

## 6. 数据口径

见站点内「数据说明」页。要点：

- 弯角编号与位置以官方风格地图为准：双赛季共 27 条赛道、450 个热点，逐站核对编号连续性。
- 2027 赛历（24 站、冲刺 10 站）来自 Formula 1 / FIA 2026-09-16 官方公告；
  正赛距离 290 km（摩纳哥 260 km），各站圈数按此重算。
- 萨基尔、波尔蒂芒、伊斯坦布尔公园为 2027 年新纳入本站数据的三条既有赛道：逐弯解析与站内其他赛道同一口径；
  三站的四项负荷评级为本站按同类赛道口径给出的编辑评级，非官方数据（评级口径已在数据说明页披露）。
- 土耳其站须通过 FIA 赛道认证（homologation）后生效，数据中以 `status` 字段单独标注。
- 马德里 Madring 以 FIA 定版口径记 22 弯；地图编号含 5A、20A 两个子弯，共 24 个热点。
- 赛道图为 Formula 1 官方美术资产，版权归 Formula 1 所有，本站仅作赛道认知与学习用途并标注来源。

## 7. 修改记录与依据

**这个仓库不另设改动日志文件。** 网站改了什么、为什么改、怎么验证，记录在两个随代码一起演进的地方：

| 位置 | 记什么 |
| :--- | :--- |
| `git log`（提交说明） | 每条改动的事实性描述：改了哪个字段、依据是什么 |
| Pull Request 描述 | 该轮的完整交代：变更清单、逐条依据、验证步骤与结果、不采纳的审核主张及原因 |

提 PR 时的硬性要求：

1. **变更清单**：改到哪个文件/字段，一句话说明改前改后。
2. **依据**：每条内容改动都要给出可核对的来源（官方规程、官方成绩、赛道官方资料或仓库内地图的几何测量）。写不出依据的，按第 4 点处理。
3. **验证**：`tools/check_site.py` 输出、逐字段 diff 结论、页面实测结果。
4. **不采纳项**：外部审核清单里不打算执行的条目，必须在 PR 正文列出并写明原因。这类"为什么不改"的记录只放在 PR 里，不要另开文件。
5. **改数据必 bump 日期**：任何改动 `data/` 的 PR，合并前把对应赛季文件的 `data_sources.updated` 改为当次日期，「数据说明」页会直接展示它。
