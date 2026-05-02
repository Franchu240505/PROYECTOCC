import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Plaque } from "../components/Plaque";
import { PartidoModal } from "../components/PartidoModal";
import { PlayerScoutCard } from "../components/PlayerScoutCard";
import { RadarChart } from "../components/RadarChart";
import { SeasonGoalsChart } from "../components/SeasonGoalsChart";
import { FilterChip } from "../components/FilterChip";
import {
  loadJugadoresIndex,
  loadPartido,
  loadPartidosManifest,
} from "../lib/data/api";
import type {
  JugadorIndexEntry,
  PartidoSummary,
} from "../lib/data/types";
import { isClub, tituloCaso, torneoLabel } from "../lib/data/club";
import { formatFechaCorta } from "../lib/data/format";
import "./JugadorFicha.css";

type ParticipationRole = "TIT" | "SUP" | "—";

type ParticipationRow = {
  partido: PartidoSummary;
  rol: ParticipationRole;
  goles: number;
  golesEnContra: number;
  amarilla: boolean;
  roja: boolean;
};

const FILTERS = [
  { key: "ALL", label: "Todos" },
  { key: "TIT", label: "Titular" },
  { key: "SUP", label: "Suplente" },
  { key: "GOL", label: "Con gol" },
  { key: "AMA", label: "Amarilla" },
  { key: "ROJA", label: "Roja" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function JugadorFicha() {
  const { carne } = useParams<{ carne: string }>();
  const [params, setParams] = useSearchParams();
  const [jugador, setJugador] = useState<JugadorIndexEntry | null>(null);
  const [rows, setRows] = useState<ParticipationRow[] | null>(null);
  const [filter, setFilter] = useState<FilterKey>("ALL");

  const partidoActivoId = params.get("partido");

  useEffect(() => {
    if (!carne) return;
    let cancelled = false;
    (async () => {
      const [idx, manifest] = await Promise.all([loadJugadoresIndex(), loadPartidosManifest()]);
      if (cancelled) return;
      const j = idx.jugadores.find((x) => x.carne === carne) ?? null;
      setJugador(j);
      if (!j) { setRows([]); return; }

      const ids = new Set(j.partidoIds);
      const partidos = manifest.partidos.filter((p) => ids.has(p.id));
      const detalles = await Promise.all(partidos.map((p) => loadPartido(p.ruta).catch(() => null)));
      if (cancelled) return;

      const result: ParticipationRow[] = partidos.map((p, i) => {
        const raw = detalles[i];
        if (!raw) {
          return { partido: p, rol: "—", goles: 0, golesEnContra: 0, amarilla: false, roja: false };
        }
        const block = isClub(p.locatario) ? raw.locatario : raw.visitante;
        const esTit = block.titulares.some((t) => t.carne === carne);
        const ingresoComoSup = block.cambios.some((c) => c.CarneEntra === carne);
        const rol: ParticipationRole = esTit ? "TIT" : ingresoComoSup ? "SUP" : "—";
        const golesPlayer = block.goles.filter((g) => g.carne === carne && g.EnContra !== "1").length;
        const golesEnContra = block.goles.filter((g) => g.carne === carne && g.EnContra === "1").length;
        const amarilla = block.amonestados.some((a) => a.carne === carne);
        const roja = block.expulsados.some((e) => e.carne === carne);
        return { partido: p, rol, goles: golesPlayer, golesEnContra, amarilla, roja };
      });
      result.sort((a, b) => (a.partido.fechaISO ?? "") < (b.partido.fechaISO ?? "") ? 1 : -1);
      setRows(result);
    })();

    return () => {
      cancelled = true;
    };
  }, [carne]);

  const golesPorTemporada = useMemo(() => {
    const map = new Map<string, { goles: number; partidos: number }>();
    rows?.forEach((r) => {
      const cur = map.get(r.partido.temporada) ?? { goles: 0, partidos: 0 };
      cur.goles += r.goles;
      cur.partidos += 1;
      map.set(r.partido.temporada, cur);
    });
    return Array.from(map.entries())
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([temporada, v]) => ({ temporada, goles: v.goles, partidos: v.partidos }));
  }, [rows]);

  const counts = useMemo(() => {
    if (!rows) return { ALL: 0, TIT: 0, SUP: 0, GOL: 0, AMA: 0, ROJA: 0 } as Record<FilterKey, number>;
    const c = { ALL: rows.length, TIT: 0, SUP: 0, GOL: 0, AMA: 0, ROJA: 0 } as Record<FilterKey, number>;
    for (const r of rows) {
      if (r.rol === "TIT") c.TIT++;
      if (r.rol === "SUP") c.SUP++;
      if (r.goles > 0) c.GOL++;
      if (r.amarilla) c.AMA++;
      if (r.roja) c.ROJA++;
    }
    return c;
  }, [rows]);

  const filtradas = useMemo(() => {
    if (!rows) return [];
    return rows.filter((r) => {
      switch (filter) {
        case "TIT": return r.rol === "TIT";
        case "SUP": return r.rol === "SUP";
        case "GOL": return r.goles > 0;
        case "AMA": return r.amarilla;
        case "ROJA": return r.roja;
        default: return true;
      }
    });
  }, [rows, filter]);

  if (!carne) return null;

  if (jugador === null && rows === null) {
    return (
      <div className="container ficha">
        <FichaLoading />
      </div>
    );
  }

  if (!jugador) {
    return (
      <div className="container ficha">
        <Plaque variant="ghost" eyebrow="—">
          <h2 className="display">Sin ficha</h2>
          <p className="muted mono">Carné <code>{carne}</code> no está en el índice. · Menú → Jugadores</p>
        </Plaque>
      </div>
    );
  }

  const partidoActivo = partidoActivoId
    ? rows?.find((r) => r.partido.id === partidoActivoId)?.partido ?? null
    : null;

  const closeModal = () => {
    const next = new URLSearchParams(params);
    next.delete("partido");
    setParams(next, { replace: true });
  };

  const radarMax = {
    pj: Math.max(40, jugador.partidos),
    tit: Math.max(40, jugador.titularidades),
    goles: Math.max(8, jugador.goles),
    asist: Math.max(8, jugador.asistencias),
    ama: Math.max(8, jugador.amarillas + 4),
    disc: Math.max(8, jugador.amarillas + jugador.rojas + 4),
  };

  return (
    <div className="container ficha">
      <PlayerScoutCard
        nombre={tituloCaso(jugador.nombre)}
        carne={jugador.carne}
        ultimaTemporada={jugador.ultimaTemporada}
        torneos={jugador.torneos}
        kpis={[
          { label: "PJ", value: jugador.partidos, tone: "cyan" },
          { label: "TIT", value: jugador.titularidades },
          { label: "Goles", value: jugador.goles, tone: "lime" },
          { label: "Asist.", value: jugador.asistencias, tone: "gold" },
          { label: "Amarillas", value: jugador.amarillas },
          { label: "Rojas", value: jugador.rojas, tone: "danger" },
        ]}
        side={
          <RadarChart
            size={300}
            axes={[
              { key: "pj", label: "PJ", value: jugador.partidos, max: radarMax.pj },
              { key: "tit", label: "TIT", value: jugador.titularidades, max: radarMax.tit },
              { key: "gol", label: "GOLES", value: jugador.goles, max: radarMax.goles },
              { key: "asist", label: "ASIST.", value: jugador.asistencias, max: radarMax.asist },
              { key: "ama", label: "AMARILLAS", value: jugador.amarillas, max: radarMax.ama },
              { key: "disc", label: "DISCIPLINA", value: Math.max(0, radarMax.disc - jugador.amarillas - jugador.rojas * 2), max: radarMax.disc },
            ]}
          />
        }
        meta={
          <>
            <span className="mono">#{jugador.carne}</span>
            <span className="mono">{jugador.partidos} PJ · {jugador.minutosEstimados}&apos;</span>
            {jugador.asistencias === 0 && <span className="ficha__pending mono">Asist. —</span>}
          </>
        }
      />

      {golesPorTemporada.length > 0 && (
        <section className="ficha__chart">
          <SeasonGoalsChart data={golesPorTemporada} title="G / T" />
        </section>
      )}

      <section className="ficha__historial">
        <div className="section-head ficha__head-list">
          <h2 className="page-kicker-ficha mono">Partidos</h2>
          <p className="muted mono ficha__count">{filtradas.length}/{rows?.length ?? 0}</p>
        </div>

        <div className="ficha__chips">
          {FILTERS.map((f) => (
            <FilterChip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)} count={counts[f.key]} tone={f.key === "ROJA" ? "default" : "default"}>
              {f.label}
            </FilterChip>
          ))}
        </div>

        {!rows && <p className="muted mono">…</p>}

        {rows && filtradas.length === 0 && (
          <Plaque variant="ghost" eyebrow="—">
            <p className="muted mono">0 (filtro).</p>
          </Plaque>
        )}

        {filtradas.length > 0 && (
          <ul className="match-log">
            {filtradas.map((r, i) => (
              <motion.li
                key={r.partido.id}
                className="match-log__row"
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-5%" }}
                transition={{ duration: 0.35, delay: Math.min(0.4, i * 0.02) }}
                onClick={() => setParams({ partido: r.partido.id }, { replace: true })}
              >
                <span className="match-log__date mono">{formatFechaCorta(r.partido.fechaISO)}</span>
                <span className="match-log__torneo mono">{torneoLabel(r.partido.torneo)}<em>·T{r.partido.temporada}</em></span>
                <div className="match-log__match">
                  <span className={isClub(r.partido.locatario) ? "is-us" : ""}>{r.partido.locatario}</span>
                  <span className="match-log__sep mono">vs</span>
                  <span className={isClub(r.partido.visitante) ? "is-us" : ""}>{r.partido.visitante}</span>
                </div>
                <span className={`match-log__score mono`}>
                  <span className="match-log__num">{r.partido.GL}-{r.partido.GV}</span>
                  <em className={`match-log__r match-log__r--${r.partido.resultado.toLowerCase()}`}>{r.partido.resultado}</em>
                </span>
                <span className={`match-log__role match-log__role--${r.rol.toLowerCase()} mono`}>{r.rol}</span>
                <div className="match-log__events">
                  {r.goles > 0 && <span className="ev ev--gol">{r.goles > 1 ? `${r.goles}× ` : ""}gol</span>}
                  {r.golesEnContra > 0 && <span className="ev ev--ec">{r.golesEnContra > 1 ? `${r.golesEnContra}× ` : ""}EC</span>}
                  {r.amarilla && <span className="ev ev--ama">AMA</span>}
                  {r.roja && <span className="ev ev--roja">ROJA</span>}
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </section>

      {partidoActivo && <PartidoModal partido={partidoActivo} onClose={closeModal} />}
    </div>
  );
}

function FichaLoading() {
  return (
    <div style={{ padding: "2rem 0" }}>
      <div className="skeleton" style={{ height: 24, width: "30%", marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 56, width: "60%", marginBottom: 24 }} />
      <div className="skeleton" style={{ height: 200, marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 320 }} />
    </div>
  );
}
