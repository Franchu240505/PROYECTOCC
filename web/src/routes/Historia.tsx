import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Plaque } from "../components/Plaque";
import { StatBlock, StatGrid } from "../components/StatBlock";
import { MatchTile } from "../components/MatchTile";
import { PartidoModal } from "../components/PartidoModal";
import { FilterChip } from "../components/FilterChip";
import { loadJugadoresIndex, loadPartidosManifest } from "../lib/data/api";
import type {
  JugadorIndexEntry,
  JugadoresIndex,
  PartidoSummary,
  PartidosManifest,
} from "../lib/data/types";
import { normalizaNombre, torneoLabel } from "../lib/data/club";
import { formatFechaCorta } from "../lib/data/format";
import "./Historia.css";

const COND_OPTIONS = [
  { v: "TODAS", l: "Todas" },
  { v: "LOCAL", l: "Local" },
  { v: "VISITANTE", l: "Visitante" },
] as const;

const RESULT_OPTIONS = [
  { v: "TODOS", l: "Todos" },
  { v: "V", l: "Victorias" },
  { v: "E", l: "Empates" },
  { v: "D", l: "Derrotas" },
] as const;

export function Historia() {
  const [manifest, setManifest] = useState<PartidosManifest | null>(null);
  const [jugadores, setJugadores] = useState<JugadoresIndex | null>(null);
  const [params, setParams] = useSearchParams();

  const [torneo, setTorneo] = useState("TODOS");
  const [temporada, setTemporada] = useState("TODAS");
  const [cond, setCond] = useState<(typeof COND_OPTIONS)[number]["v"]>("TODAS");
  const [result, setResult] = useState<(typeof RESULT_OPTIONS)[number]["v"]>("TODOS");
  const [jugadorCarne, setJugadorCarne] = useState("");
  const [jugadorPickerOpen, setJugadorPickerOpen] = useState(false);

  const partidoActivoId = params.get("partido") || null;

  useEffect(() => {
    loadPartidosManifest().then(setManifest);
    loadJugadoresIndex().then(setJugadores);
  }, []);

  const partidos = manifest?.partidos ?? [];

  const torneos = useMemo(() => Array.from(new Set(partidos.map((p) => p.torneo))).sort(), [partidos]);
  const temporadas = useMemo(
    () => Array.from(new Set(partidos.map((p) => p.temporada))).sort((a, b) => Number(b) - Number(a)),
    [partidos],
  );

  const partidosDelJugador = useMemo(() => {
    if (!jugadorCarne || !jugadores) return null;
    const j = jugadores.jugadores.find((x) => x.carne === jugadorCarne);
    return new Set(j?.partidoIds ?? []);
  }, [jugadorCarne, jugadores]);

  const jugadorActivo = useMemo<JugadorIndexEntry | null>(() => {
    if (!jugadorCarne || !jugadores) return null;
    return jugadores.jugadores.find((x) => x.carne === jugadorCarne) ?? null;
  }, [jugadorCarne, jugadores]);

  const filtrados = useMemo<PartidoSummary[]>(() => {
    const arr = partidos.filter((p) => {
      if (torneo !== "TODOS" && p.torneo !== torneo) return false;
      if (temporada !== "TODAS" && p.temporada !== temporada) return false;
      if (cond !== "TODAS" && p.condicion !== cond) return false;
      if (result !== "TODOS" && p.resultado !== result) return false;
      if (partidosDelJugador && !partidosDelJugador.has(p.id)) return false;
      return true;
    });
    return arr.sort((a, b) => {
      const ta = a.fechaISO ? Date.parse(a.fechaISO) : 0;
      const tb = b.fechaISO ? Date.parse(b.fechaISO) : 0;
      return tb - ta;
    });
  }, [partidos, torneo, temporada, cond, result, partidosDelJugador]);

  const kpis = useMemo(() => {
    let v = 0, e = 0, d = 0, gf = 0, gc = 0;
    for (const p of filtrados) {
      if (p.condicion === "NEUTRAL") continue;
      const gn = p.condicion === "LOCAL" ? p.GL : p.GV;
      const gr = p.condicion === "LOCAL" ? p.GV : p.GL;
      gf += gn; gc += gr;
      if (gn > gr) v++;
      else if (gn < gr) d++;
      else e++;
    }
    return { pj: v + e + d, v, e, d, gf, gc };
  }, [filtrados]);

  const groupedBySeason = useMemo(() => {
    const groups = new Map<string, PartidoSummary[]>();
    for (const p of filtrados) {
      const key = p.temporada;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }
    const byDate = (a: PartidoSummary, b: PartidoSummary) => {
      const ta = a.fechaISO ? Date.parse(a.fechaISO) : 0;
      const tb = b.fechaISO ? Date.parse(b.fechaISO) : 0;
      return tb - ta;
    };
    return Array.from(groups.entries())
      .map(([temp, list]) => [temp, [...list].sort(byDate)] as const)
      .sort((a, b) => Number(b[0]) - Number(a[0]));
  }, [filtrados]);

  const reset = () => {
    setTorneo("TODOS");
    setTemporada("TODAS");
    setCond("TODAS");
    setResult("TODOS");
    setJugadorCarne("");
  };

  const partidoActivo = partidoActivoId
    ? partidos.find((p) => p.id === partidoActivoId) ?? null
    : null;

  const openPartido = (p: PartidoSummary) => {
    const next = new URLSearchParams(params);
    next.set("partido", p.id);
    setParams(next, { replace: false });
  };

  const closeModal = () => {
    const next = new URLSearchParams(params);
    next.delete("partido");
    setParams(next, { replace: true });
  };

  return (
    <>
      <h1 className="sr-only">Partidos</h1>
      <section className="container historia-section">
        <StatGrid cols={6}>
          <StatBlock label="Partidos" value={kpis.pj} tone="cyan" />
          <StatBlock label="Victorias" value={kpis.v} tone="lime" />
          <StatBlock label="Empates" value={kpis.e} tone="gold" />
          <StatBlock label="Derrotas" value={kpis.d} tone="danger" />
          <StatBlock label="GF" value={kpis.gf} />
          <StatBlock label="GC" value={kpis.gc} />
        </StatGrid>
      </section>

      <section className="container historia-section">
        <div className="historia-toolbar">
          <FilterGroup label="Torneo">
            <FilterChip active={torneo === "TODOS"} onClick={() => setTorneo("TODOS")}>Todos</FilterChip>
            {torneos.map((t) => (
              <FilterChip key={t} active={torneo === t} onClick={() => setTorneo(t)}>{torneoLabel(t)}</FilterChip>
            ))}
          </FilterGroup>

          <FilterGroup label="Temporada">
            <FilterChip active={temporada === "TODAS"} onClick={() => setTemporada("TODAS")}>Todas</FilterChip>
            {temporadas.slice(0, 8).map((t) => (
              <FilterChip key={t} active={temporada === t} onClick={() => setTemporada(t)}>T{t}</FilterChip>
            ))}
          </FilterGroup>

          <FilterGroup label="Condición">
            {COND_OPTIONS.map((o) => (
              <FilterChip key={o.v} active={cond === o.v} onClick={() => setCond(o.v)}>{o.l}</FilterChip>
            ))}
          </FilterGroup>

          <FilterGroup label="Resultado">
            {RESULT_OPTIONS.map((o) => (
              <FilterChip key={o.v} active={result === o.v} onClick={() => setResult(o.v)} tone="lime">{o.l}</FilterChip>
            ))}
          </FilterGroup>

          <FilterGroup label="Jugador">
            <button
              type="button"
              className="historia-jugador"
              onClick={() => setJugadorPickerOpen(true)}
            >
              <span className="historia-jugador__icon" aria-hidden>
                <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M9.3 9.3 L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
              </span>
              {jugadorActivo ? jugadorActivo.nombre : "Jugador"}
              {jugadorActivo && (
                <span
                  role="button"
                  tabIndex={0}
                  className="historia-jugador__clear"
                  onClick={(e) => {
                    e.stopPropagation();
                    setJugadorCarne("");
                  }}
                  aria-label="Limpiar jugador"
                >
                  ×
                </span>
              )}
            </button>
          </FilterGroup>

          <button className="btn btn--ghost historia-toolbar__reset" onClick={reset}>Limpiar filtros</button>
        </div>
      </section>

      <section className="container historia-section">
        <div className="section-head historia-list-head">
          <h2 className="page-kicker-hist mono">
            {filtrados.length} partido{filtrados.length === 1 ? "" : "s"} · fecha ↓
          </h2>
        </div>

        {groupedBySeason.length > 0 ? (
          <div className="historia-archive">
            {groupedBySeason.map(([temp, list]) => (
              <div key={temp} className="historia-archive__season">
                <div className="historia-archive__season-head">
                  <span className="historia-archive__season-num display">T{temp}</span>
                  <span className="historia-archive__season-meta mono">{list.length} partido{list.length === 1 ? "" : "s"}</span>
                </div>
                <div className="historia-archive__list">
                  {list.map((p) => (
                    <div key={p.id} className="hist-row">
                      <div className="hist-row__date" aria-label="Fecha del partido">
                        <time className="mono" dateTime={p.fechaISO || undefined}>
                          {p.fechaISO ? formatFechaCorta(p.fechaISO) : "—"}
                        </time>
                        {p.fechaISO && (
                          <span className="hist-row__t muted-2 mono">
                            {new Date(p.fechaISO).toLocaleDateString("es-UY", { weekday: "short" })}
                          </span>
                        )}
                      </div>
                      <div className="hist-row__tile">
                        <MatchTile partido={p} onClick={() => openPartido(p)} hideDateInHeader />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Plaque variant="ghost" eyebrow="—">
            <p className="muted mono">0 partidos (filtros).</p>
          </Plaque>
        )}
      </section>

      <AnimatePresence>
        {jugadorPickerOpen && jugadores && (
          <JugadorPicker
            jugadores={jugadores.jugadores}
            onClose={() => setJugadorPickerOpen(false)}
            onPick={(j) => {
              setJugadorCarne(j.carne);
              setJugadorPickerOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {partidoActivo && (
        <PartidoModal partido={partidoActivo} onClose={closeModal} />
      )}
    </>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="filter-group">
      <span className="filter-group__label mono">{label}</span>
      <div className="filter-group__row">{children}</div>
    </div>
  );
}

function JugadorPicker({
  jugadores,
  onClose,
  onPick,
}: {
  jugadores: JugadorIndexEntry[];
  onClose: () => void;
  onPick: (j: JugadorIndexEntry) => void;
}) {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const filtered = useMemo(() => {
    if (!q.trim()) return jugadores.slice().sort((a, b) => b.partidos - a.partidos).slice(0, 60);
    const norm = normalizaNombre(q);
    return jugadores
      .filter((j) => normalizaNombre(j.nombre).includes(norm))
      .sort((a, b) => b.partidos - a.partidos)
      .slice(0, 60);
  }, [q, jugadores]);

  return (
    <motion.div
      className="picker"
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <button className="picker__overlay" onClick={onClose} aria-label="Cerrar" />
      <motion.div
        className="picker__panel"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <header className="picker__head">
          <span className="eyebrow mono">Jugador</span>
          <button className="picker__close" onClick={onClose} aria-label="Cerrar">
            <svg width="20" height="20" viewBox="0 0 22 22"><path d="M5 5 L17 17 M17 5 L5 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
        </header>
        <input
          ref={inputRef}
          className="picker__input"
          placeholder="Nombre…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ul className="picker__list">
          {filtered.length === 0 && <li className="muted">Sin resultados.</li>}
          {filtered.map((j) => (
            <li key={j.carne}>
              <button className="picker__item" onClick={() => onPick(j)}>
                <span className="picker__item-name">{j.nombre}</span>
                <span className="picker__item-meta mono">{j.partidos} PJ · {j.goles} G</span>
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </motion.div>
  );
}
