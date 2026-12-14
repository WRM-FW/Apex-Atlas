# ApexAtlas · Guía de circuitos de F1 para principiantes (2026 / 2027)

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.it.md">🇮🇹 Italiano</a> · <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.zh-TW.md">🇹🇼 繁體中文</a> · <a href="README.de.md">🇩🇪 Deutsch</a> · <a href="README.es.md">🇪🇸 Español</a>
</p>

<p align="center"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Data-Static%20JSON-555" alt="Datos JSON estáticos"></p>

Explora los circuitos de Fórmula 1 mediante mapas de estilo oficial y explicaciones accesibles sobre trazados, sectores y estadísticas clave. El sitio incluye las temporadas 2026 y 2027, que se pueden cambiar desde la cabecera.

**Sitios web:** [GitHub Pages](https://wrm-fw.github.io/Apex-Atlas/) · [Cloudflare Pages](https://apexatlas.pages.dev)

Aplicación frontend de una sola página desarrollada con Vite, React 19, TypeScript y Tailwind CSS v4, con una interfaz de estilo Liquid Glass. Todo el contenido procede de archivos JSON del repositorio; no se necesita backend.

## 1. Funciones

| Página | Ruta | Contenido |
| --- | --- | --- |
| Resumen de temporada | `#/`, `#/2026/`, `#/2027/` | Tarjetas de circuitos, filtros por cuatro categorías y búsqueda por nombre, país o ciudad. |
| Detalles del circuito | `#/track/<id>` | Mapa interactivo, puntos de curva seleccionables, resaltado de sectores, especificaciones y análisis curva por curva. |
| Guía para principiantes | `#/guide` | Reglas de la temporada, cómo leer un mapa, aspectos que observar y glosario. |
| Comparación | `#/compare` | Comparación de hasta tres circuitos por longitud, número de curvas, porcentaje a fondo y tres indicadores de carga. |
| Datos | `#/data` | Fuentes, diferencias metodológicas e instrucciones para añadir circuitos. |

Todos los marcadores de curva del mapa son interactivos. El panel lateral explica la curva o el grupo seleccionado y su sector. Usa `←` y `→` para recorrer las curvas. Al seleccionar Sector 1/2/3, una superposición transparente pre-generada resalta ese sector y atenúa los demás. Los enlaces antiguos sin prefijo de año siguen funcionando.

## 2. Estructura del repositorio

```
index.html              Entrada de Vite y enrutamiento hash
src/                    Aplicación React: páginas, componentes y datos
data/season.json        Índice y datos de la temporada 2026
data/season-2027.json   Datos de la temporada 2027
data/tracks/<id>.json   Datos compartidos: especificaciones, sectores y curvas
data/corners/<id>.json  Coordenadas originales de los marcadores numerados
assets/maps/            Mapas WebP (1600 px) y miniaturas (640 px)
assets/dim/             Superposiciones de atenuación por sector
assets/favicon.*        Iconos del sitio
tools/check_site.py     Validación previa a la publicación
tools/make_favicon.py   Generación del favicon
tools/extract/          Herramientas de extracción y generación de superposiciones
scripts/copy-static.mjs Copia data/ y assets/ a dist/
```

El resultado de compilación `dist/` contiene el paquete de Vite y copias íntegras de `data/` y `assets/`. El script de validación comprueba que las copias estén completas.

## 3. Desarrollo local

```bash
npm install
npm run dev
npm run build
npm run preview
python tools/check_site.py dist
```

CI ejecuta las comprobaciones en cada push y pull request: existencia de archivos referenciados, integridad de las copias, rutas absolutas desde la raíz, referencias entre índices de temporada, coherencia entre coordenadas y grupos de curvas, y conflictos entre campos duplicados.

## 4. Despliegue

- **GitHub Pages:** al hacer push a `main`, GitHub Actions ejecuta `check → build → deploy`. Las pull requests solo ejecutan comprobaciones; no despliegan ni publican vistas previas.
- **Cloudflare Pages:** el mismo resultado `dist/` se despliega por separado en apexatlas.pages.dev como espejo.

El sitio funciona tanto en la raíz de un dominio como en la subruta de un repositorio de GitHub Pages. La base relativa y el enrutamiento hash permiten recargar y abrir enlaces directos sin errores 404.

## 5. Añadir o modificar circuitos

Edita `data/tracks/<id>.json`. Para añadir un grupo de curvas, crea una entrada en `corner_groups`, incluye los números en `codes` y actualiza los índices `hotspots[].group` correspondientes. Los valores de `codes`, `hotspots[].n` y `group` deben coincidir para que el resaltado del mapa funcione correctamente.

Los archivos de circuitos se comparten entre temporadas: registra cada circuito en el índice de todas las temporadas en las que se utilice. Para una nueva temporada, crea `data/season-<year>.json` con la estructura existente. Las herramientas de extracción están en `tools/extract/`. Las superposiciones de los tres circuitos añadidos en 2027 —Sakhir, Portimão e Istanbul Park— se generan desde los mapas mediante `tools/extract/build_dim_new_tracks.py`.

## 6. Criterios de los datos

Consulta la página «Datos» del sitio. Puntos principales:

- La numeración y posición de las curvas siguen mapas de estilo oficial. Las dos temporadas incluyen 27 circuitos y 450 puntos interactivos; se comprueba la continuidad de la numeración en cada circuito.
- El calendario de 2027 (24 pruebas y 10 eventos sprint) se basa en el anuncio oficial de Formula 1 / FIA del 16-09-2026. Las distancias se recalculan con 290 km (260 km en Mónaco) y se ajusta el número de vueltas.
- Sakhir, Portimão e Istanbul Park son circuitos existentes incorporados al conjunto de datos de 2027. Sus cuatro valoraciones de carga son evaluaciones editoriales, no datos oficiales; el método se explica en la página de datos.
- El Gran Premio de Turquía está sujeto a la homologación del circuito por la FIA y se identifica mediante el campo `status`.
- Madring, en Madrid, figura con 22 curvas según la definición final de la FIA. Los subvirajes 5A y 20A elevan el total a 24 puntos interactivos.
- Los mapas son material gráfico oficial de Formula 1 y sus derechos pertenecen a Formula 1. Se utilizan con atribución para fines educativos y de familiarización con los circuitos.

## 7. Historial y justificación de cambios

El repositorio no mantiene un archivo de cambios independiente. Las modificaciones, sus motivos y su verificación se documentan en los mensajes de commit (`git log`) y en las descripciones de las pull requests.

Cada pull request debe incluir los archivos y campos modificados, fuentes verificables para cada cambio, resultados de `tools/check_site.py` y pruebas del diff y de la página, además de las sugerencias externas no adoptadas y sus motivos. Cualquier PR que modifique `data/` también debe actualizar `data_sources.updated` en el archivo de la temporada correspondiente.

---
[Volver al repositorio ApexAtlas](https://github.com/WRM-FW/Apex-Atlas)
