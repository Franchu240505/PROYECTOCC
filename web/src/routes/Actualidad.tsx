import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plaque } from "../components/Plaque";
import { ScoreCard } from "../components/ScoreCard";
import { MatchTile } from "../components/MatchTile";
import { StatBlock, StatGrid } from "../components/StatBlock";
import { StandingsTable } from "../components/StandingsTable";
import { PartidoModal } from "../components/PartidoModal";
import {
  loadIndex,
  loadPartidosManifest,
  loadTemporadaTabla,
} from "../lib/data/api";
import type {
  DataIndex,
  PartidosManifest,
  PartidoSummary,
  TemporadaTabla,
} from "../lib/data/types";
import "./Actualidad.css";

type TorneoKey = "PRIMERA" | "RESERVA" | "SUB20";

const TORNEO_OPTIONS: { key: TorneoKey; label: string; carpeta: string }[] = [
  { key: "PRIMERA", label: "Primera", carpeta: "Primera" },
  { key: "RESERVA", label: "Reserva", carpeta: "RESERVA" },
  { key: "SUB20", label: "Sub-20", carpeta: "Sub_20" },
];

export function Actualidad() {
  const [index, setIndex] = useState<DataIndex | null>(null);
  const [manifest, setManifest] = useState<PartidosManifest | null>(null);
  const [tabla, setTabla] = useState<TemporadaTabla | null>(null);
  const [torneoKey, setTorneoKey] = useState<TorneoKey>("PRIMERA");
  const [openPartido, setOpenPartido] = useState<PartidoSummary | null>(null);

  useEffect(() => {
    loadIndex().then(setIndex);
    loadPartidosManifest().then(setManifest);
  }, []);

  const torneoMeta = TORNEO_OPTIONS.find((t) => t.key === torneoKey)!;
  const torneoIndex = index?.torneos.find((t) => t.carpeta === torneoMeta.carpeta);
  const ultimaTemporada = torneoIndex?.temporadas[0];

  useEffect(() => {
    if (!ultimaTemporada) {
      setTabla(null);
      return;
    }
    let cancelled = false;
    loadTemporadaTabla(ultimaTemporada.archivo).then((t) => {
      if (!cancelled) setTabla(t);
    });
    return () => {
      cancelled = true;
    };
  }, [ultimaTemporada?.archivo]);

  const partidosTorneo = useMemo<PartidoSummary[]>(() => {
    if (!manifest || !ultimaTemporada) return [];
    return manifest.partidos.filter(
      (p) =>
        p.temporada === ultimaTemporada.temporada &&
        p.torneo.toUpperCase().replace(/[^A-Z0-9]/g, "") === torneoKey,
    );
  }, [manifest, ultimaTemporada, torneoKey]);

  const ahora = Date.now();
  const ordenadosDesc = useMemo(
    () =>
      [...partidosTorneo].sort((a, b) => {
        const ta = a.fechaISO ? Date.parse(a.fechaISO) : 0;
        const tb = b.fechaISO ? Date.parse(b.fechaISO) : 0;
        return tb - ta;
      }),
    [partidosTorneo],
  );
  const recientes = ordenadosDesc.filter((p) => p.fechaISO && Date.parse(p.fechaISO) <= ahora);
  const ultimo = recientes[0];
  const restoRecientes = recientes.slice(1, 5);
  const proximos = partidosTorneo
    .filter((p) => p.fechaISO && Date.parse(p.fechaISO) > ahora)
    .sort((a, b) => (a.fechaISO! < b.fechaISO! ? -1 : 1))
    .slice(0, 6);

  const balance = useMemo(() => {
    let v = 0, e = 0, d = 0, gf = 0, gc = 0;
    for (const p of partidosTorneo) {
      if (p.condicion === "NEUTRAL") continue;
      const gn = p.condicion === "LOCAL" ? p.GL : p.GV;
      const gr = p.condicion === "LOCAL" ? p.GV : p.GL;
      gf += gn; gc += gr;
      if (gn > gr) v++;
      else if (gn < gr) d++;
      else e++;
    }
    return { v, e, d, gf, gc, pj: v + e + d };
  }, [partidosTorneo]);

  return (
    <>
      <h1 className="sr-only">Actualidad</h1>
      <section className="container actualidad-tabs" role="tablist" aria-label="Torneo">
        <div className="actualidad-tabs__inner">
          {TORNEO_OPTIONS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={torneoKey === t.key}
              className={`actualidad-tab ${torneoKey === t.key ? "is-active" : ""}`}
              onClick={() => setTorneoKey(t.key)}
            >
              {torneoKey === t.key && (
                <motion.span
                  layoutId="actualidad-pill"
                  className="actualidad-tab__pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="actualidad-tab__label">{t.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="container home-section">
        <h2 className="page-kicker mono">Balance · {torneoMeta.label}</h2>
        <StatGrid cols={6}>
          <StatBlock label="Partidos" value={balance.pj} tone="cyan" size="lg" />
          <StatBlock label="Victorias" value={balance.v} tone="lime" size="lg" />
          <StatBlock label="Empates" value={balance.e} tone="gold" size="lg" />
          <StatBlock label="Derrotas" value={balance.d} tone="danger" size="lg" />
          <StatBlock label="GF" value={balance.gf} size="lg" />
          <StatBlock label="GC" value={balance.gc} size="lg" />
        </StatGrid>
        <p className="actualidad-dif mono" title="Goles a favor menos goles en contra">
          DIF {balance.gf - balance.gc >= 0 ? "+" : ""}
          {balance.gf - balance.gc}
        </p>
      </section>

      <section className="container home-section">
        <h2 className="page-kicker mono">Resultados</h2>
        {ultimo ? (
          <div className="actualidad-grid">
            <ScoreCard partido={ultimo} onOpen={() => setOpenPartido(ultimo)} />
            <div className="actualidad-rail">
              {restoRecientes.length === 0 && <p className="muted mono">—</p>}
              {restoRecientes.map((p) => (
                <MatchTile key={p.id} partido={p} onClick={() => setOpenPartido(p)} />
              ))}
            </div>
          </div>
        ) : (
          <Plaque variant="ghost" eyebrow="—">
            <p className="muted mono">Sin partidos.</p>
          </Plaque>
        )}
      </section>

      <section className="container home-section actualidad-bottom">
        <div>
          <h2 className="page-kicker mono">Posiciones</h2>
          {tabla?.posiciones?.length ? (
            <StandingsTable rows={tabla.posiciones} />
          ) : (
            <Plaque variant="ghost" eyebrow="—">
              <p className="muted mono">Sin tabla.</p>
            </Plaque>
          )}
        </div>
        <div>
          <h2 className="page-kicker mono">Próximos</h2>
          {proximos.length ? (
            <ul className="proximos">
              {proximos.map((p) => (
                <li key={p.id} className="proximos__row">
                  <span className="proximos__date mono">
                    {p.fechaISO
                      ? new Date(p.fechaISO).toLocaleDateString("es-UY", {
                          day: "2-digit",
                          month: "short",
                        })
                      : "—"}
                  </span>
                  <div className="proximos__match">
                    <span>{p.locatario}</span>
                    <span className="proximos__sep mono">vs</span>
                    <span>{p.visitante}</span>
                  </div>
                  <span className="proximos__cancha mono">{p.cancha || "—"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Plaque variant="ghost" eyebrow="—">
              <p className="muted mono">Ninguno.</p>
            </Plaque>
          )}
        </div>
      </section>

      {openPartido && <PartidoModal partido={openPartido} onClose={() => setOpenPartido(null)} />}
    </>
  );
}
