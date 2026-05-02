import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { AlineacionPlayer, CambioRaw, EquipoRaw, EventoRaw, PartidoRaw, PartidoSummary } from "../lib/data/types";
import { loadPartido } from "../lib/data/api";
import { isClub, torneoLabel } from "../lib/data/club";
import { formatFechaCorta, formatHora } from "../lib/data/format";
import { MatchTimeline } from "./MatchTimeline";
import "./PartidoModal.css";

type Props = {
  partido: PartidoSummary;
  onClose: () => void;
};

function teamMonogram(name: string): string {
  const words = name.replace(/^\W+|\W+$/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "—";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0] + (words[2]?.[0] ?? "")).toUpperCase();
}

function isCapitan(cap: string | undefined | null): boolean {
  if (cap == null || cap === "") return false;
  const u = String(cap).toUpperCase();
  return u === "1" || u === "S" || u === "C" || u === "SI" || u === "CAP";
}

function resumenBloque(raw: PartidoRaw) {
  const d = raw.detalles;
  if (!d || typeof d !== "object") return null;
  const filas: { k: string; v: string }[] = [];
  const pick = (key: string, label: string) => {
    const val = d[key];
    if (val != null && String(val).trim() !== "") {
      filas.push({ k: label, v: String(val) });
    }
  };
  pick("Divisional", "Div.");
  pick("categoria", "Cat.");
  pick("Cancha", "Cancha");
  pick("rueda", "Fecha liga");
  if (d["walk_over"] === "1") {
    filas.push({ k: "Estado", v: "Walk over" });
  }
  if (d["observaciones"] != null && String(d["observaciones"]).trim()) {
    filas.push({ k: "Obs.", v: String(d["observaciones"]) });
  }
  if (filas.length === 0) return null;
  return filas;
}

export function PartidoModal({ partido, onClose }: Props) {
  const [raw, setRaw] = useState<PartidoRaw | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRaw(null);
    setError(null);
    loadPartido(partido.ruta)
      .then(setRaw)
      .catch((e: Error) => setError(e.message));
  }, [partido.ruta]);

  useEffect(() => {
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

  const localUs = isClub(partido.locatario);
  const teamUs = raw ? (localUs ? raw.locatario : raw.visitante) : null;
  const teamRival = raw ? (localUs ? raw.visitante : raw.locatario) : null;
  const resumenFilas = raw ? resumenBloque(raw) : null;

  return (
    <AnimatePresence>
      <motion.div
        className="mc"
        role="dialog"
        aria-modal="true"
        aria-label="Partido"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      >
        <button className="mc__overlay" onClick={onClose} aria-label="Cerrar" />
        <motion.div
          className="mc__panel"
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="mc__bar" aria-hidden />
          <header className="mc__head">
            <div className="mc__head-meta">
              <span className="eyebrow mono">
                {torneoLabel(partido.torneo)} · T{partido.temporada} · F{partido.rueda || "—"}
              </span>
            </div>
            <button className="mc__close" onClick={onClose} aria-label="Cerrar">
              <svg width="22" height="22" viewBox="0 0 22 22"><path d="M5 5 L17 17 M17 5 L5 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
          </header>

          <section className="mc__hero">
            <div className={`mc__side ${isClub(partido.locatario) ? "is-us" : ""}`}>
              <span className="mc__crest">{teamMonogram(partido.locatario)}</span>
              <span className="mc__team">{partido.locatario || "—"}</span>
              <span className="mc__role mono">Local</span>
            </div>
            <div className="mc__score">
              <span className="mc__score-num">{partido.GL}</span>
              <span className="mc__score-sep">—</span>
              <span className="mc__score-num">{partido.GV}</span>
              <span className={`mc__chip mc__chip--${partido.resultado === "V" ? "win" : partido.resultado === "D" ? "loss" : "draw"} mono`}>
                {partido.resultado}
              </span>
            </div>
            <div className={`mc__side ${isClub(partido.visitante) ? "is-us" : ""}`}>
              <span className="mc__crest">{teamMonogram(partido.visitante)}</span>
              <span className="mc__team">{partido.visitante || "—"}</span>
              <span className="mc__role mono">Visitante</span>
            </div>
          </section>

          <div className="mc__meta mono">
            <span>{formatFechaCorta(partido.fechaISO)}</span>
            <span>{partido.fechaISO ? formatHora(partido.fechaISO) : "—"}</span>
            <span>{partido.cancha || "—"}</span>
            <span className="mc__meta-serie">{partido.serie || "—"}</span>
          </div>

          {resumenFilas && resumenFilas.length > 0 && (
            <div className="mc__resumen">
              {resumenFilas.map((r) => (
                <div key={r.k} className="mc__resumen-row">
                  <span className="mc__resumen-k mono">{r.k}</span>
                  <span className="mc__resumen-v">{r.v}</span>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="mc__empty">
              <p className="mono">Error al cargar.</p>
              <p className="muted small mono">{error}</p>
            </div>
          )}

          {!raw && !error && (
            <div className="mc__loading">
              <div className="skeleton" style={{ height: 24, width: "60%" }} />
              <div className="skeleton" style={{ height: 14, width: "30%" }} />
              <div className="skeleton" style={{ height: 220, marginTop: 16 }} />
            </div>
          )}

          {raw && teamUs && teamRival && (
            <>
              <div className="mc__teams">
                <TeamColumn
                  title="OCC"
                  team={teamUs}
                  goals={localUs ? Number(partido.GL) : Number(partido.GV)}
                  accent
                />
                <TeamColumn
                  title={localUs ? partido.visitante : partido.locatario}
                  team={teamRival}
                  goals={localUs ? Number(partido.GV) : Number(partido.GL)}
                />
              </div>

              <section className="mc__events">
                <h3 className="mc__section-title">Cronología (goles, tarjetas, cambios)</h3>
                <MatchTimeline raw={raw} localUs={localUs} />
              </section>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function PlayerRow({ p }: { p: AlineacionPlayer }) {
  return (
    <li>
      <span className="tcol__num mono">{p.camiseta || "—"}</span>
      <div className="tcol__cell">
        <span className="tcol__name">
          {p.Nombre}
          {isCapitan(p.Capitan) ? <em className="tcol__cap"> · C</em> : null}
        </span>
        <span className="tcol__carne mono">#{p.carne}</span>
      </div>
    </li>
  );
}

function SancionesBlock({ ama, roj }: { ama: EventoRaw[]; roj: EventoRaw[] }) {
  if (ama.length === 0 && roj.length === 0) return null;
  return (
    <div className="tcol__sanc">
      {ama.length > 0 && (
        <div>
          <p className="tcol__sub mono">Amarillas</p>
          <ul className="tcol__mini">
            {ama.map((a, i) => (
              <li key={`a-${i}`} className="tcol__mini-li mono">
                <span>{a.minutos}&apos;</span> {a.Nombre} <span className="tcol__carne-inline">#{a.carne}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {roj.length > 0 && (
        <div>
          <p className="tcol__sub mono">Rojas</p>
          <ul className="tcol__mini">
            {roj.map((a, i) => (
              <li key={`r-${i}`} className="tcol__mini-li mono tcol__mini--roja">
                <span>{a.minutos}&apos;</span> {a.Nombre} <span className="tcol__carne-inline">#{a.carne}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function CambiosBlock({ cambios }: { cambios: CambioRaw[] }) {
  if (cambios.length === 0) return null;
  const sorted = [...cambios].sort((a, b) => Number(a.minutos) - Number(b.minutos));
  return (
    <div className="tcol__cambios">
      <p className="tcol__sub mono">Cambios</p>
      <ul className="tcol__cambios-list">
        {sorted.map((c, i) => (
          <li key={i} className="tcol__cambio-row mono">
            <span className="tcol__cambio-min">{c.minutos}&apos;</span>
            <div className="tcol__cambio-body">
              <span className="tcol__cambio-out" title="Sale">
                ↘ {c.Jug_Sale} <span className="tcol__carne-inline">#{c.CarneSale}</span>
              </span>
              <span className="tcol__cambio-in" title="Entra">
                ↗ {c.Jug_Entra} <span className="tcol__carne-inline">#{c.CarneEntra}</span> · cam. {c.camiseta}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TeamColumn({
  title,
  team,
  goals,
  accent,
}: {
  title: string;
  team: EquipoRaw;
  goals: number;
  accent?: boolean;
}) {
  const ingresaron = new Set(team.cambios.map((c) => c.CarneEntra));
  return (
    <div className={`tcol ${accent ? "is-accent" : ""}`}>
      <header className="tcol__head">
        <span className="tcol__title">{title}</span>
        <span className="tcol__goals mono">{goals} GF</span>
      </header>

      <p className="tcol__sub mono">Titulares · #camiseta · nombre · carné</p>
      <ul className="tcol__list tcol__list--rich">
        {team.titulares.map((p) => (
          <PlayerRow key={p.carne} p={p} />
        ))}
      </ul>

      <SancionesBlock ama={team.amonestados} roj={team.expulsados} />
      <CambiosBlock cambios={team.cambios} />

      <p className="tcol__sub mono">Suplente / banco</p>
      <ul className="tcol__list tcol__list--muted tcol__list--rich">
        {team.suplentes.length === 0 && <li className="muted small mono">—</li>}
        {team.suplentes.map((p) => (
          <li key={p.carne}>
            <span className="tcol__num mono">{p.camiseta || "—"}</span>
            <div className="tcol__cell">
              <span className="tcol__name">
                {p.Nombre}
                {ingresaron.has(p.carne) ? <em className="tcol__in"> · IN</em> : null}
              </span>
              <span className="tcol__carne mono">#{p.carne}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
