import { motion } from "framer-motion";
import "./BarMeter.css";

type Props = {
  value: number;
  max: number;
  label?: string;
  trailing?: string;
  tone?: "cyan" | "lime" | "gold" | "danger";
};

export function BarMeter({ value, max, label, trailing, tone = "cyan" }: Props) {
  const pct = max <= 0 ? 0 : Math.max(2, Math.round((value / max) * 100));
  return (
    <div className={`bar bar--${tone}`}>
      {label && <div className="bar__head"><span className="bar__label">{label}</span><span className="bar__trailing">{trailing ?? value}</span></div>}
      <div className="bar__track">
        <motion.div
          className="bar__fill"
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}
