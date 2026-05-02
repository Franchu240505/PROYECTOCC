import { motion } from "framer-motion";
import type { PartidoRaw } from "../lib/data/types";
import "./MatchTimeline.css";

type EventType = "GOL" | "AMA" | "ROJA" | "CAMBIO";
type TimelineItem = { side: "us" | "them"; minute: number; type: EventType; text: string };

type Props = {
  raw: PartidoRaw;
  localUs: boolean;
};

export function MatchTimeline({ raw, localUs }: Props) {
  const items: TimelineItem[] = [];
  const our = localUs ? raw.locatario : raw.visitante;
  const their = localUs ? raw.visitante : raw.locatario;

  for (const g of our.goles)
    items.push({ side: "us", minute: Number(g.minutos) || 0, type: "GOL", text: `${g.Nombre}${g.EnContra === "1" ? " · en contra" : ""}` });
  for (const g of their.goles)
    items.push({ side: "them", minute: Number(g.minutos) || 0, type: "GOL", text: `${g.Nombre}${g.EnContra === "1" ? " · en contra" : ""}` });
  for (const a of our.amonestados) items.push({ side: "us", minute: Number(a.minutos) || 0, type: "AMA", text: a.Nombre });
  for (const a of their.amonestados) items.push({ side: "them", minute: Number(a.minutos) || 0, type: "AMA", text: a.Nombre });
  for (const e of our.expulsados) items.push({ side: "us", minute: Number(e.minutos) || 0, type: "ROJA", text: e.Nombre });
  for (const e of their.expulsados) items.push({ side: "them", minute: Number(e.minutos) || 0, type: "ROJA", text: e.Nombre });
  for (const c of our.cambios) {
    items.push({
      side: "us",
      minute: Number(c.minutos) || 0,
      type: "CAMBIO",
      text: `${c.Jug_Sale} → ${c.Jug_Entra}`,
    });
  }
  for (const c of their.cambios) {
    items.push({
      side: "them",
      minute: Number(c.minutos) || 0,
      type: "CAMBIO",
      text: `${c.Jug_Sale} → ${c.Jug_Entra}`,
    });
  }

  items.sort((a, b) => a.minute - b.minute || a.type.localeCompare(b.type));

  if (items.length === 0) {
    return <p className="muted mono timeline-empty">—</p>;
  }

  return (
    <ol className="mtl">
      <span className="mtl__axis" aria-hidden />
      {items.map((it, idx) => (
        <motion.li
          key={idx}
          className={`mtl__item mtl__item--${it.side} mtl__item--${it.type.toLowerCase()}`}
          initial={{ opacity: 0, x: it.side === "us" ? -16 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="mtl__minute mono">{it.minute}'</span>
          <span className="mtl__icon" aria-hidden>
            {it.type === "GOL" && <DotGoal />}
            {it.type === "AMA" && <DotCard tone="ama" />}
            {it.type === "ROJA" && <DotCard tone="roja" />}
            {it.type === "CAMBIO" && <DotChange />}
          </span>
          <div className="mtl__content">
            <span className="mtl__type mono">{it.type}</span>
            <span className="mtl__text">{it.text}</span>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

function DotGoal() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <circle cx="11" cy="11" r="9" fill="rgba(61, 240, 255, 0.18)" stroke="#3df0ff" strokeWidth="1.5" />
      <circle cx="11" cy="11" r="3" fill="#3df0ff" />
    </svg>
  );
}
function DotCard({ tone }: { tone: "ama" | "roja" }) {
  const fill = tone === "ama" ? "#f0c14b" : "#ff4d6d";
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect x="6" y="3.5" width="10" height="15" rx="1.5" fill={fill} opacity="0.95" />
    </svg>
  );
}
function DotChange() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <path d="M5 8 L17 8 L14 5 M17 14 L5 14 L8 17" stroke="#7c87a3" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
