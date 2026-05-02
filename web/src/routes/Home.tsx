import { useEffect, useMemo, useState } from "react";
import { StatBlock, StatGrid } from "../components/StatBlock";
import { ScoreCard } from "../components/ScoreCard";
import { MatchTile } from "../components/MatchTile";
import { PartidoModal } from "../components/PartidoModal";
import { loadJugadoresIndex, loadPartidosManifest } from "../lib/data/api";
import type { JugadoresIndex, PartidoSummary, PartidosManifest } from "../lib/data/types";
import "./Home.css";

export function Home() {
  const [manifest, setManifest] = useState<PartidosManifest | null>(null);
  const [jugadores, setJugadores] = useState<JugadoresIndex | null>(null);
  const [openPartido, setOpenPartido] = useState<PartidoSummary | null>(null);

  useEffect(() => {
    loadPartidosManifest().then(setManifest);
    loadJugadoresIndex().then(setJugadores);
  }, []);

  const ordered = useMemo(() => {
    return [...(manifest?.partidos ?? [])].sort((a, b) => {
      const da = a.fechaISO ? Date.parse(a.fechaISO) : 0;
      const db = b.fechaISO ? Date.parse(b.fechaISO) : 0;
      return db - da;
    });
  }, [manifest]);

  const ultimoConOcc = ordered.find((p) => p.condicion !== "NEUTRAL") ?? ordered[0];
  const otros = ordered.filter((p) => p.id !== ultimoConOcc?.id).slice(0, 3);

  const totalGoles = (jugadores?.jugadores ?? []).reduce((acc, j) => acc + j.goles, 0);
  const temporadas = new Set((manifest?.partidos ?? []).map((p) => p.temporada)).size;

  return (
    <>
      <h1 className="sr-only">Resumen</h1>
      <section className="container home-section">
        <h2 className="home__h2 mono">Totales</h2>
        <StatGrid cols={4}>
          <StatBlock label="Partidos" value={manifest?.totalPartidos ?? 0} tone="cyan" size="lg" />
          <StatBlock label="Jugadores" value={jugadores?.totalJugadores ?? 0} tone="lime" size="lg" />
          <StatBlock label="Goles" value={totalGoles} tone="gold" size="lg" />
          <StatBlock label="Temporadas" value={temporadas} size="lg" />
        </StatGrid>
      </section>

      <section className="container home-section">
        <h2 className="home__h2 mono">Últimos</h2>
        {ultimoConOcc ? (
          <div className="home-mosaic">
            <div className="home-mosaic__feature">
              <ScoreCard partido={ultimoConOcc} onOpen={() => setOpenPartido(ultimoConOcc)} />
            </div>
            <div className="home-mosaic__rail">
              {otros.map((p) => (
                <MatchTile key={p.id} partido={p} onClick={() => setOpenPartido(p)} />
              ))}
            </div>
          </div>
        ) : (
          <p className="muted mono">Sin partidos.</p>
        )}
      </section>

      {openPartido && <PartidoModal partido={openPartido} onClose={() => setOpenPartido(null)} />}
    </>
  );
}
