import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { NumberDisplay } from "./NumberDisplay";
import "./StatBlock.css";

type StatBlockProps = {
  label: string;
  value: number | string;
  hint?: string;
  tone?: "default" | "cyan" | "lime" | "gold" | "danger";
  size?: "md" | "lg" | "xl";
  icon?: ReactNode;
  animate?: boolean;
};

export function StatBlock({ label, value, hint, tone = "default", size = "md", icon, animate = true }: StatBlockProps) {
  return (
    <motion.div
      className={`stat stat--${tone} stat--${size}`}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="stat__top">
        <span className="stat__label">{label}</span>
        {icon && <span className="stat__icon">{icon}</span>}
      </div>
      <span className="stat__value mono">
        {animate && (typeof value === "number" || /^\d+$/.test(String(value))) ? (
          <NumberDisplay value={typeof value === "number" ? value : Number(value)} />
        ) : (
          value
        )}
      </span>
      {hint && <span className="stat__hint">{hint}</span>}
      <span className="stat__rule" aria-hidden />
    </motion.div>
  );
}

type StatGridProps = {
  children: ReactNode;
  cols?: 2 | 3 | 4 | 5 | 6;
};

export function StatGrid({ children, cols = 4 }: StatGridProps) {
  return <div className={`stat-grid stat-grid--${cols}`}>{children}</div>;
}
