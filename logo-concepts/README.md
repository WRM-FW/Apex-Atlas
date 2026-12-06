# ApexAtlas Logo Concepts

## 方案 A — `concept-a.svg`（未接入，待用户确认）

一条白色发夹弯赛道线收束于底部切点，弯心（apex）处压一颗品红圆点——赛道线条与 apex 点合为一个符号，深色底 `#101018`、纸白 `#f7f4f1`、品红 `#e51073`（站内 `--s1`）；笔画 8 单位、圆点半径 6 单位，16px 下仍可辨识。

注：该方案曾短暂接入站点，2026-12-06 按用户要求已撤下，`assets/favicon.*` 与页头标记已恢复原版；三个方案（A/B/C）均只存于本目录，等用户挑选确认后再接入。

## 备选 B — `concept-b.svg`

字母 A 字形：A 的尖顶即 apex（压一颗黄色 `--s2` 圆点），横画换成一条品红赛道弧线，同时点出 Apex 与 Atlas 两个首字母。

## 备选 C — `concept-c.svg`

地图图钉：品红图钉呼应 Atlas 的图鉴/地图属性，钉头内嵌一条白色直角弯赛道线，把「地点标记」与「弯角」叠成一个标记。

## 页头 brand 标记接入备忘（方案 A 若获确认时用）

方案 A 适合直接作页头标记。现有 `.brand-mark` 是靠 CSS conic-gradient 画的圆环 span，建议主代理改为引用 `favicon.svg`，并关掉原 `::after` 内孔圆盘，否则会盖住新图：

```css
.brand-mark {
  width: 26px; height: 26px; flex: none;
  border-radius: 7px;
  background: url("../assets/favicon.svg") center / contain no-repeat;
  box-shadow: 0 0 0 1px rgba(247, 244, 241, .22);
}
.brand-mark::after { display: none; }
```

HTML 侧 `<span class="brand-mark" aria-hidden="true"></span>` 保持不变即可；favicon 的深色底与页头深色背景同色系，方角由 `border-radius: 7px` 收成圆角方块，与站内 `--r-sm` 一致。
