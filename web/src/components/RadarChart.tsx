import { motion } from "framer-motion";
import "./RadarChart.css";

export type RadarAxis = { key: string; label: string; value: number; max: number };

type Props = {
  axes: RadarAxis[];
  size?: number;
};

/** Radar SVG simple sin librerías. Valores se normalizan a [0..1]. */
export function RadarChart({ axes, size = 320 }: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 36;
  const n = axes.length;

  const points = axes.map((axis, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const norm = axis.max > 0 ? Math.min(axis.value / axis.max, 1) : 0;
    return {
      x: cx + Math.cos(angle) * r * norm,
      y: cy + Math.sin(angle) * r * norm,
      lx: cx + Math.cos(angle) * (r + 22),
      ly: cy + Math.sin(angle) * (r + 22),
      ax: cx + Math.cos(angle) * r,
      ay: cy + Math.sin(angle) * r,
      axis,
    };
  });

  const polygon = points.map((p) => `${p.x},${p.y}`).join(" ");
  const grid = [0.25, 0.5, 0.75, 1].map((g) =>
    axes
      .map((_, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        return `${cx + Math.cos(a) * r * g},${cy + Math.sin(a) * r * g}`;
      })
      .join(" "),
  );

  return (
    <div className="radar" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(61, 240, 255, 0.55)" />
            <stop offset="100%" stopColor="rgba(31, 95, 214, 0.45)" />
          </linearGradient>
        </defs>
        {grid.map((g, i) => (
          <polygon key={i} points={g} fill="none" stroke="rgba(255, 255, 255, 0.06)" strokeWidth={1} />
        ))}
        {points.map((p, i) => (
          <line key={i} x1={cx} y1={cy} x2={p.ax} y2={p.ay} stroke="rgba(255, 255, 255, 0.05)" strokeWidth={1} />
        ))}
        <motion.polygon
          points={polygon}
          fill="url(#radar-fill)"
          stroke="#3df0ff"
          strokeWidth={1.5}
          initial={{ opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        />
        {points.map((p, i) => (
          <motion.circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={3.5}
            fill="#3df0ff"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 + i * 0.05 }}
          />
        ))}
        {points.map((p, i) => (
          <text
            key={i}
            x={p.lx}
            y={p.ly}
            textAnchor={p.lx > cx + 1 ? "start" : p.lx < cx - 1 ? "end" : "middle"}
            dominantBaseline={p.ly > cy + 1 ? "hanging" : p.ly < cy - 1 ? "auto" : "middle"}
            className="radar__label"
          >
            {p.axis.label}
            <tspan x={p.lx} dy="14" className="radar__value">{p.axis.value}</tspan>
          </text>
        ))}
      </svg>
    </div>
  );
}
