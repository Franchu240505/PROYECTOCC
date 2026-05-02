import type {
  DataIndex,
  JugadoresIndex,
  PartidoRaw,
  PartidoSummary,
  PartidosManifest,
  TemporadaTabla,
} from "./types";

const cache = new Map<string, Promise<unknown>>();

function url(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const trimmed = path.replace(/^\/+/, "");
  return `${base.replace(/\/$/, "")}/${trimmed}`;
}

async function fetchJson<T>(path: string): Promise<T> {
  const u = url(path);
  if (!cache.has(u)) {
    cache.set(
      u,
      fetch(u, { headers: { Accept: "application/json" } }).then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} – ${u}`);
        return (await res.json()) as T;
      }),
    );
  }
  return cache.get(u) as Promise<T>;
}

export function loadIndex(): Promise<DataIndex> {
  return fetchJson<DataIndex>("data/index.json");
}

export function loadTemporadaTabla(archivo: string): Promise<TemporadaTabla> {
  return fetchJson<TemporadaTabla>(archivo);
}

export function loadPartido(ruta: string): Promise<PartidoRaw> {
  return fetchJson<PartidoRaw>(ruta);
}

let manifestPromise: Promise<PartidosManifest> | null = null;
export function loadPartidosManifest(): Promise<PartidosManifest> {
  if (!manifestPromise) {
    manifestPromise = fetchJson<PartidosManifest>("web-index/partidos_manifest.json").catch(
      () =>
        ({
          generadoISO: new Date().toISOString(),
          club: "OLD CHRISTIANS CLUB",
          totalPartidos: 0,
          totalJugadores: 0,
          partidos: [] as PartidoSummary[],
        }) satisfies PartidosManifest,
    );
  }
  return manifestPromise;
}

let jugadoresPromise: Promise<JugadoresIndex> | null = null;
export function loadJugadoresIndex(): Promise<JugadoresIndex> {
  if (!jugadoresPromise) {
    jugadoresPromise = fetchJson<JugadoresIndex>("web-index/jugadores_index.json").catch(
      () =>
        ({
          generadoISO: new Date().toISOString(),
          totalJugadores: 0,
          jugadores: [],
        }) satisfies JugadoresIndex,
    );
  }
  return jugadoresPromise;
}
