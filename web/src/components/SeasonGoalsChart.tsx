import { motion } from "framer-motion";
import "./SeasonGoalsChart.css";

type Bucket = { temporada: string; goles: number; partidos?: number };

type Props = {
  data: Bucket[];
  metric?: "goles" | "partidos";
  title?: string;
};

export function SeasonGoalsChart({ data, metric = "goles", title }: Props) {
  if (!data || data.length === 0) {
    return null;
  }
  const max = Math.max(...data.map((d) => (metric === "goles" ? d.goles : d.partidos ?? 0)));
  return (
    <div className="sgc">
      {title && (
        <header className="sgc__head">
          <span className="eyebrow mono">{title}</span>
        </header>
      )}
      <div className="sgc__chart">
        {data.map((d, i) => {
          const v = metric === "goles" ? d.goles : d.partidos ?? 0;
          const h = max <= 0 ? 0 : Math.max(2, (v / max) * 100);
          return (
            <div key={d.temporada} className="sgc__col">
              <span className="sgc__value mono">{v}</span>
              <div className="sgc__bar-wrap">
                <motion.div
                  className="sgc__bar"
                  initial={{ height: 0 }}
                  whileInView={{ height: `${h}%` }}
                  viewport={{ once: true, margin: "-10%" }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.05 * i }}
                />
              </div>
              <span className="sgc__label mono">T{d.temporada}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
