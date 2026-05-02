import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { torneoLabel } from "../lib/data/club";
import { NumberDisplay } from "./NumberDisplay";
import "./PlayerScoutCard.css";

type Stat = { label: string; value: number; tone?: "default" | "cyan" | "lime" | "gold" | "danger" };

type Props = {
  nombre: string;
  carne: string;
  ultimaTemporada?: string;
  torneos?: string[];
  kpis: Stat[];
  side?: ReactNode;
  meta?: ReactNode;
};

function monogram(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PlayerScoutCard({ nombre, carne, ultimaTemporada, torneos, kpis, side, meta }: Props) {
  return (
    <motion.section
      className="scout"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className="scout__halo" aria-hidden />
      <div className="scout__head">
        <div className="scout__avatar" aria-hidden>
          <span className="scout__avatar-ring" />
          <span className="scout__avatar-text">{monogram(nombre)}</span>
        </div>
        <div className="scout__id">
          <span className="eyebrow mono">Jugador</span>
          <h1 className="scout__name display">{nombre}</h1>
          <div className="scout__sub mono">
            <span>Carné #{carne}</span>
            {ultimaTemporada && <span>· Última: T{ultimaTemporada}</span>}
          </div>
          {!!torneos?.length && (
            <div className="scout__chips">
              {torneos.map((t) => (
                <span key={t} className="scout__chip mono">{torneoLabel(t)}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="scout__body">
        <div className="scout__kpis">
          {kpis.map((k) => (
            <div key={k.label} className={`scout__kpi scout__kpi--${k.tone ?? "default"}`}>
              <span className="scout__kpi-value">
                <NumberDisplay value={k.value} />
              </span>
              <span className="scout__kpi-label mono">{k.label}</span>
            </div>
          ))}
        </div>
        {side && <div className="scout__side">{side}</div>}
      </div>

      {meta && <div className="scout__meta">{meta}</div>}
    </motion.section>
  );
}
