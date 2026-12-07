# 弯角坐标提取与数据生成流程

这些脚本把「赛道地图 PNG」变成站点用的 JSON 与图片资产。它们只在维护时使用，不会被部署。
所有脚本都**只读**原始地图，输出写到 `_work/` 或站点目录，不会覆盖素材。

## 依赖

```bash
pip install pillow numpy scipy
```

## 输入约定

原始地图放在一个目录里（脚本里的 `SRC` / `MAPS` 常量），文件名形如
`01_Australia_Melbourne.png`。地图需满足：

* 弯角编号是画面中**最小的独立文字块**（1–3 个字符，如 `9`、`14`、`20A`）；
* 赛道中线按赛段着色（本项目的两套配色见 `detect_v3.py` 的 `SECTOR_COLORS`）；
* 背景透明。

## 步骤

| 顺序 | 脚本 | 作用 | 输出 |
| --- | --- | --- | --- |
| 1 | `detect_v3.py` | 识别数字气泡：按亮度分离墨迹 → 连通域 → 按尺寸/分辨率归一化筛选 → 聚类成编号 | `_work/out/<地图名>.json`（候选点 + 最近赛段色） |
| 2 | `sheet2.py` | 为每个候选点生成带**十字准星**的放大核对图 | `_work/out/sheets2/*_sheet2.png` |
| 3 | 人工 | 读准星下的数字，把 `候选序号 → 弯角编号` 写进 `labels.json`（非弯角填 `null`） | `labels.json` |
| 4 | `validate_labels.py` | 校验每站编号构成连续 `1..N`，并提示跨度过大的相邻弯角（通常是长直道，正常） | 控制台 |
| 5 | `build_geometry.py` | 像素坐标换算成**百分比坐标**；同时导出 1600px 与 640px WebP 地图 | `data/corners/*.json`、`assets/maps/*.webp` |
| 6 | `build_data.py` | 把 `content_*.py` 的文字与几何合并成站点数据，并检查文字里引用的弯角是否都存在 | `data/tracks/*.json`、`data/season.json` |
| 7 | `build_dim.py` | 按赛段颜色生成压暗遮罩（赛段高亮用），先做去噪再膨胀到路面宽度 | `assets/dim/<id>_<S#>.webp` |

`overlay2.py` 是排错工具：把候选序号画回地图上，用来确认漏检/误检的位置。

## 两套地图风格

`detect_v3.py` 里的 `STYLE_B` 元组列出「深色气泡 + 白色数字」的文件前缀，其余按
「白色气泡 + 深色数字」处理。新地图若属于另一套风格，把这个前缀加进去即可；
若出现第三套配色，需要扩写 `SECTOR_COLORS`。

## 站点内容在哪里

`content_a.py` … `content_d.py` 按赛站分组存放中文文案（简介、赛段、弯角解析、调校要点），
`content_season.py` 存放赛季概览、新规、流派分类、图例、术语表与数据说明。
改完执行 `python build_data.py <站点目录>` 重新生成 JSON。

## 赛季索引的维护方式（审计 D-19 定版：手工维护，不写生成器）

赛季索引（`data/season.json`、`data/season-2027.json`）为手工维护，生成脚本只覆盖
单季结构，新赛季索引按下列口径手工建立/更新：

* **字段归属（D-07）**：索引条目独占赛季字段——`round / dates / sprint / laps /
  kind / status / length_km / corners_total` 与展示名（`name_zh` 等）；条目**不再**
  存放 `throttle_pct / downforce / braking / tyre_wear`（四项评级只存赛道文件
  `metrics`，前端只从赛道文件读取）。赛道文件只存与赛季无关的规格、解析与热点，
  不得回填赛季字段。
* **kind 口径（D-01）**：只写赛道形态（如「专用赛道」），冲刺身份只由 `sprint`
  布尔字段 + 页面固定冲刺 chip 表达，kind 不再带「（冲刺赛站）」后缀。
* **status 白名单**：`confirmed / cancelled / subject-to-homologation / relocated`
  （或不写）。新增取值先改 `tools/check_site.py` 的白名单再用。
* **评级词表（D-02）**：`metrics` 标签与 1–5 档位一一对应（下压力 最低/低/中等/
  高/极高；制动 极轻/轻/中等/重度/极重；轮胎磨损 极低/低/中等/高/极高），
  校验器会逐项核对，禁止自创标签。
* **提交前清单**：① `npm run build` 通过；② `python tools/check_site.py dist`
  与 `python tools/check_site.py . --src` 均退出码 0；③ 若动了数据内容，
  同步 bump `src/lib/data.ts` 的 `DATA_VERSION` 与两季 `data_sources.updated`；
  ④ 流派 `archetypes[].tracks` 与条目 `archetype` 双向对齐（校验器 R-08 会查）。
