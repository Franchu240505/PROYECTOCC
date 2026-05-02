import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import type { PartidoSummary } from "../lib/data/types";
import { isClub, torneoLabel } from "../lib/data/club";
import { formatFechaCorta } from "../lib/data/format";
import "./MatchTile.css";

type Props = {
  partido: PartidoSummary;
  to?: string;
  variant?: "default" | "feature";
  onClick?: () => void;
  /** Oculta fecha en cabecera (p. ej. si la fecha va en una columna aparte) */
  hideDateInHeader?: boolean;
};

function teamMonogram(name: string): string {
  const words = name.replace(/^\W+|\W+$/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "—";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0] + (words[2]?.[0] ?? "")).toUpperCase();
}

export function MatchTile({ partido, to, variant = "default", onClick, hideDateInHeader }: Props) {
  const tone = partido.resultado === "V" ? "win" : partido.resultado === "D" ? "loss" : partido.resultado === "E" ? "draw" : "neutral";

  const Inner = (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={`tile tile--${variant}`}
    >
      <div className={`tile__badge tile__badge--${tone}`}>
        <span>{partido.resultado}</span>
      </div>

      <header className="tile__head">
        <span className="tile__torneo mono">{torneoLabel(partido.torneo)}</span>
        {!hideDateInHeader && (
          <span className="tile__date mono">{formatFechaCorta(partido.fechaISO)}</span>
        )}
      </header>

      <div className="tile__teams">
        <div className={`tile__team ${isClub(partido.locatario) ? "is-us" : ""}`}>
          <span className="tile__crest" aria-hidden>{teamMonogram(partido.locatario)}</span>
          <span className="tile__name">{partido.locatario || "—"}</span>
          <span className="tile__score">{partido.GL}</span>
        </div>
        <div className={`tile__team ${isClub(partido.visitante) ? "is-us" : ""}`}>
          <span className="tile__crest" aria-hidden>{teamMonogram(partido.visitante)}</span>
          <span className="tile__name">{partido.visitante || "—"}</span>
          <span className="tile__score">{partido.GV}</span>
        </div>
      </div>

      <footer className="tile__foot">
        <span className="mono">{partido.serie || "—"}</span>
        <span className="mono">T{partido.temporada}</span>
      </footer>

      <span className="tile__glow" aria-hidden />
    </motion.div>
  );

  if (to) return <Link to={to} className="tile__link">{Inner}</Link>;
  if (onClick) return <button onClick={onClick} className="tile__link tile__link--button">{Inner}</button>;
  return <div className="tile__link tile__link--static">{Inner}</div>;
}
