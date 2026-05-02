import { motion } from "framer-motion";
import type { PartidoSummary } from "../lib/data/types";
import { isClub, torneoLabel } from "../lib/data/club";
import { formatFechaLarga, formatHora } from "../lib/data/format";
import "./ScoreCard.css";

type Props = {
  partido: PartidoSummary;
  onOpen?: () => void;
};

function teamMonogram(name: string): string {
  const words = name.replace(/^\W+|\W+$/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "—";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0] + (words[2]?.[0] ?? "")).toUpperCase();
}

export function ScoreCard({ partido, onOpen }: Props) {
  const tone = partido.resultado === "V" ? "win" : partido.resultado === "D" ? "loss" : "draw";

  return (
    <motion.button
      onClick={onOpen}
      className={`score-card score-card--${tone}`}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      type="button"
    >
      <span className="score-card__noise" aria-hidden />
      <span className="score-card__halo" aria-hidden />

      <div className="score-card__header">
        <span className="eyebrow">
          {torneoLabel(partido.torneo)} · Temporada {partido.temporada}
        </span>
        <span className={`score-card__result score-card__result--${tone}`}>{partido.resultado}</span>
      </div>

      <div className="score-card__body">
        <div className={`score-card__side ${isClub(partido.locatario) ? "is-us" : ""}`}>
          <span className="score-card__crest">{teamMonogram(partido.locatario)}</span>
          <span className="score-card__team">{partido.locatario || "—"}</span>
          <span className="score-card__role mono">{isClub(partido.locatario) ? "Local" : "Rival"}</span>
        </div>

        <div className="score-card__score">
          <span className="score-card__num">{partido.GL}</span>
          <span className="score-card__sep">—</span>
          <span className="score-card__num">{partido.GV}</span>
        </div>

        <div className={`score-card__side ${isClub(partido.visitante) ? "is-us" : ""}`}>
          <span className="score-card__crest">{teamMonogram(partido.visitante)}</span>
          <span className="score-card__team">{partido.visitante || "—"}</span>
          <span className="score-card__role mono">{isClub(partido.visitante) ? "Visitante" : "Rival"}</span>
        </div>
      </div>

      <div className="score-card__footer mono">
        <span>{formatFechaLarga(partido.fechaISO)}</span>
        <span>{formatHora(partido.fechaISO)} · {partido.cancha || "—"}</span>
      </div>
    </motion.button>
  );
}
