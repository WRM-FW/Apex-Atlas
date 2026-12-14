# ApexAtlas · F1 서킷 초보자 가이드 (2026 / 2027)

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇨🇳 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="정적 JSON 데이터"></p>

공식 스타일의 서킷 맵과 초보자도 이해하기 쉬운 설명을 통해 F1 서킷의 레이아웃, 섹터 특성, 주요 통계를 살펴볼 수 있습니다. 2026·2027 시즌을 제공하며 페이지 상단에서 시즌을 전환할 수 있습니다.

**서비스 주소:** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

Vite, React 19, TypeScript, Tailwind CSS v4로 만든 단일 페이지 프런트엔드이며 Liquid Glass 스타일의 UI를 사용합니다. 모든 콘텐츠는 저장소의 JSON 파일에서 제공되며 백엔드는 필요하지 않습니다.

## 1. 주요 기능

| 페이지 | 경로 | 설명 |
| --- | --- | --- |
| 시즌 개요 | `#/`, `#/2026/`, `#/2027/` | 시즌별 서킷 카드, 4개 유형 필터, 이름·국가·도시 검색. |
| 서킷 상세 | `#/track/<id>` | 클릭 가능한 코너 핫스팟, 섹터 강조, 제원과 부하 지표, 코너별 해설. |
| 초보자 가이드 | `#/guide` | 시즌 규정, 서킷 맵 읽는 법, 관전 포인트, 용어집. |
| 서킷 비교 | `#/compare` | 최대 3개 서킷의 길이, 코너 수, 풀스로틀 비율 및 세 가지 부하 지표 비교. |
| 데이터 안내 | `#/data` | 데이터 출처, 산정 기준 차이, 서킷 추가 방법. |

지도에 표시된 모든 코너 마커를 클릭할 수 있습니다. 측면 패널에서 선택한 코너 또는 코너 그룹과 해당 섹터의 설명을 확인할 수 있습니다. `←`와 `→` 키로 코너를 이동하고 Sector 1/2/3을 선택하면 사전 생성된 투명 오버레이로 해당 섹터가 강조되고 나머지는 어두워집니다. 연도 접두사가 없는 기존 URL도 계속 지원합니다.

## 2. 저장소 구조

```
index.html              Vite 진입점 및 hash 라우팅
src/                    React 앱: 페이지, 컴포넌트, 데이터 계층
data/season.json        2026 시즌 인덱스 및 데이터
data/season-2027.json   2027 시즌 데이터
data/tracks/<id>.json   공통 서킷 제원, 섹터, 코너 설명, 좌표
data/corners/<id>.json  번호 마커의 원본 좌표
assets/maps/            서킷 지도 WebP(1600px) 및 썸네일(640px)
assets/dim/             섹터별 어둡게 표시하는 오버레이
assets/favicon.*        사이트 아이콘
tools/check_site.py     배포 전 검증
tools/make_favicon.py   favicon 생성
tools/extract/          좌표 추출 및 데이터·오버레이 생성 도구
scripts/copy-static.mjs data/와 assets/를 dist/로 복사
```

`dist/` 빌드 결과물은 Vite 번들과 `data/`, `assets/`의 복사본으로 구성됩니다. 검증 스크립트가 복사본의 완전성을 확인합니다.

## 3. 로컬 개발

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

CI는 모든 push와 Pull Request에서 검증을 실행합니다. 참조 파일 존재 여부, 데이터·에셋 복사 완전성, 루트 절대 경로, 두 시즌 인덱스의 참조 관계, 핫스팟 좌표와 코너 그룹의 일치 여부, 중복 필드 충돌 등을 검사합니다.

## 4. 배포

- **GitHub Pages:** `main`에 push하면 `check → build → deploy`가 자동 실행됩니다. Pull Request는 검사만 수행하며 배포하거나 미리보기를 공개하지 않습니다.
- **Cloudflare Pages:** 동일한 `dist/` 결과물을 apexatlas.pages.dev에 미러로 별도 배포합니다.

도메인 루트와 GitHub Pages의 저장소 하위 경로를 모두 지원합니다. 상대 경로 base와 hash 라우팅을 사용해 새로고침과 직접 링크에서도 404를 방지합니다.

## 5. 서킷 추가 및 수정

`data/tracks/<id>.json`을 편집합니다. 코너 그룹을 추가할 때는 `corner_groups`에 항목을 추가하고, `codes` 배열에 코너 번호를 기록한 뒤 관련 `hotspots[].group` 인덱스를 갱신해야 합니다. `codes`, `hotspots[].n`, `group` 값이 일치하지 않으면 지도 강조 기능이 잘못 작동합니다.

서킷 파일은 두 시즌에서 공유합니다. 해당 서킷을 사용하는 각 시즌 인덱스에 등록하세요. 새 시즌은 기존 구조에 맞춰 `data/season-<year>.json`으로 만듭니다. 추출 도구는 `tools/extract/`에 있습니다. 2027년 추가 서킷인 사키르, 포르티망, 이스탄불 파크의 섹터 오버레이는 `tools/extract/build_dim_new_tracks.py`로 생성합니다.

## 6. 데이터 기준

자세한 내용은 사이트의 데이터 안내 페이지를 참조하세요.

- 코너 번호와 위치는 공식 스타일 지도에 따릅니다. 두 시즌에 총 27개 서킷과 450개 핫스팟이 있으며 번호 연속성을 서킷별로 확인합니다.
- 2027 시즌 일정(24라운드, 스프린트 10회)은 2026-09-16 Formula 1 / FIA 공식 발표를 기준으로 합니다. 레이스 거리는 290km(모나코 260km)를 기준으로 다시 계산하고 랩 수를 산출합니다.
- 사키르, 포르티망, 이스탄불 파크는 기존 서킷으로, 사이트의 2027 데이터에 새로 포함되었습니다. 네 가지 부하 평가는 공식 데이터가 아닌 편집상 평가이며 산정 기준은 데이터 안내 페이지에 공개합니다.
- 튀르키예 GP는 FIA 서킷 인증(homologation)을 전제로 하며 `status` 필드에 별도 표시합니다.
- 마드리드 Madring은 FIA 최종 기준에 따라 22개 코너로 기록합니다. 5A와 20A 하위 코너를 포함하면 핫스팟은 24개입니다.
- 서킷 지도는 Formula 1의 공식 아트워크이며 저작권은 Formula 1에 있습니다. 출처를 표시하고 서킷 학습 목적으로 사용합니다.

## 7. 변경 이력과 근거

별도의 변경 로그 파일은 두지 않습니다. 변경 내용과 이유, 검증 결과는 커밋 메시지(`git log`)와 Pull Request 설명에 기록합니다.

각 Pull Request에는 변경 파일·필드와 전후 내용, 모든 변경의 검증 가능한 근거, `tools/check_site.py` 결과와 diff 및 페이지 테스트, 채택하지 않은 외부 검토 의견과 사유를 포함해야 합니다. `data/`를 수정하는 PR은 해당 시즌 파일의 `data_sources.updated`도 변경 날짜로 갱신해야 합니다.

---
[ApexAtlas 저장소로 돌아가기](https://github.com/WRM-FW/Apex-Atlas)
