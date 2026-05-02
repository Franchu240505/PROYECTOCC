# Old Christians Club · Football Archive

Plataforma web para consultar el archivo de fútbol del club. Construida con
**React 19 + Vite + TypeScript** y rediseñada en clave de plataforma deportiva
moderna (dark base + acentos eléctricos, tipografías display + mono, motion con
**Framer Motion**), manteniendo la capa de datos estática (JSON en `data/` y
`data_fechas/`).

## Puesta en marcha

```bash
cd web
npm install
npm run dev
```

La aplicación queda disponible en <http://localhost:5173>.

## Datos

La SPA consume tres orígenes, todos servidos como assets estáticos desde `public/`:

| URL servida              | Origen real                         |
|--------------------------|-------------------------------------|
| `/data/index.json`       | `data/` (raíz del repo)             |
| `/data/<torneo>/...`     | idem                                |
| `/data_fechas/...`       | `data_fechas/`                      |
| `/web-index/*.json`      | `web/public/web-index/` (generado)  |

Los dos primeros se exponen mediante symlinks creados al inicio del proyecto:

```bash
cd web/public
ln -s ../../data data
ln -s ../../data_fechas data_fechas
```

Si el deploy de producción no soporta symlinks, copiar las carpetas con
`cp -R data web/public/data` y `cp -R data_fechas web/public/data_fechas` antes
del build.

## Índices estáticos

El buscador de jugadores y los KPIs históricos se alimentan de dos archivos
generados por un script Python que recorre `data_fechas/`:

```bash
# desde la raíz del repo
python3 scripts/build_web_index.py

# o, equivalente, desde web/
npm run build:index
```

Esto produce:

- `web/public/web-index/partidos_manifest.json` — metadatos de todos los partidos.
- `web/public/web-index/jugadores_index.json` — agregados por jugador.

Hay que correr el script cada vez que se actualizan los JSON crudos.

## Sistema de diseño

### Paleta (dark base)

| Variable                | Color    | Uso                                  |
|-------------------------|----------|--------------------------------------|
| `--surface-0/1/2/3`     | #05070d → #15203f | Fondos del shell, cards y elevadas |
| `--brand-900/700/500`   | navys → #1f5fd6 | Identidad club                  |
| `--accent-cyan`         | #3df0ff  | Indicadores activos, focus, gradiente principal |
| `--accent-lime`         | #caff33  | KPIs, victorias, performance         |
| `--gold`                | #f4c14d  | Empates, premium accents             |
| `--danger`              | #ff4d6d  | Derrotas, rojas                      |
| `--text-0/1/2/3`        | #f5f7ff → #4a5470 | Jerarquía tipográfica       |

Variables y gradientes (`--g-electric`, `--g-club`, `--g-text-electric`) viven en
[`src/styles/tokens.css`](src/styles/tokens.css). Los fondos globales con grid +
ruido se aplican vía la clase utilitaria `.app-shell`.

### Tipografía

- **Display** — `Space Grotesk` (700/800) para titulares y números grandes.
- **Body / UI** — `Inter` (300–700) para texto, navegación y formularios.
- **Mono / stats** — `JetBrains Mono` para counters, eyebrows y datos tabulares.

Cargadas desde Google Fonts en [`src/index.css`](src/index.css). Escalas con
`clamp()` definidas como `--step-*`.

### Motion

`framer-motion` se usa para:

- Page transitions (`fade + y`) envolviendo `<Routes>` en `App.tsx`.
- Indicadores animados con `layoutId` (header y tabs de Actualidad).
- Counters con `animate(0 → value)` en `NumberDisplay` cuando entran al viewport.
- Hover lifts en cards (`MatchTile`, `ScoreCard`, `MediaCard`).
- Drawer del header con `AnimatePresence`.

Presets reutilizables en [`src/components/motion.ts`](src/components/motion.ts).

### Componentes (átomos y bloques)

| Componente             | Rol                                                      |
|------------------------|----------------------------------------------------------|
| `NoiseGrid`            | Fondo grid + noise compartido                            |
| `FilterChip`           | Pill-button con estados y micro-bounce                   |
| `NumberDisplay`        | Counter animado en viewport                              |
| `BarMeter`             | Barra horizontal con gradiente neón                      |
| `RadarChart`           | Radar SVG sin librerías para perfil de jugador           |
| `ScoreCard`            | Card grande de partido (hero del MatchCenter)            |
| `MatchTile`            | Card compacto, sustituye al `PartidoCard` original       |
| `MatchTimeline`        | Timeline de eventos del modal                            |
| `StandingsTable`       | Tabla con fila OCC destacada (barra lateral lime)        |
| `HeroStage`            | Hero immersive (gradient + halos + monograma)            |
| `PlayerScoutCard`      | Cabecera de ficha estilo scouting con ring + halo + KPIs |
| `SeasonGoalsChart`     | Bar chart vertical con animación on-scroll               |

`PartidoCard` se mantiene como wrapper compatibility de `MatchTile`.

## Logo y marca

La cabecera y el hero usan un placeholder vectorial en
[`src/components/Logo.tsx`](src/components/Logo.tsx) ya adaptado al modo dark
(stroke gradiente cyan→azul + halo opcional). Para incorporar el logotipo oficial:

1. Copiar el archivo en `web/public/brand/logo-occ.svg` (o `.png`).
2. Reemplazar el componente `Logo` por un `<img />` apuntando a `/brand/logo-occ.svg`.

Cuando se incorpore fotografía oficial (planteles, partidos, hero), apoyarla en
`web/public/brand/` y usarla en los componentes `HeroStage` (prop `cover`) o
`MediaCard` (futuro slot de imagen).

## Estructura

```
web/
  public/
    brand/                 # logo y assets de marca
    data -> ../../data     # symlink al archivo JSON del club
    data_fechas -> ../../data_fechas
    web-index/             # índices generados (manifest + jugadores)
  src/
    components/            # átomos, bloques y layout (ver tabla)
    lib/data/              # tipos TS y servicios fetch tipados
    routes/                # Home, Actualidad, Historia, Jugadores, JugadorFicha
    styles/tokens.css      # paleta dark, gradientes, tipografía y escalas
    App.tsx, main.tsx, index.css
```

## Asistencias

Las asistencias todavía no se exportan en los JSON crudos; la UI las muestra
como `0` con badge `dato pendiente`. Cuando el pipeline de scraping las
incorpore, alcanza con popular el campo `asistencias` en `jugadores_index.json`
y los eventos en cada partido.

## Dependencias clave

- `react` 19 + `react-router-dom` 6 — SPA y routing.
- `vite` 6 + `typescript` 5 — build y tipado.
- `framer-motion` — animaciones, page transitions y micro-interacciones.

Sin librerías de UI ni de gráficos: el radar y las barras se construyen con SVG
propio y CSS para mantener el control total del lenguaje visual.
