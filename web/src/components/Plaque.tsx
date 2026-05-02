import type { ReactNode } from "react";
import { motion } from "framer-motion";
import "./Plaque.css";

type PlaqueProps = {
  eyebrow?: string;
  title?: ReactNode;
  children?: ReactNode;
  variant?: "default" | "outline" | "navy" | "ghost";
  align?: "start" | "center";
  className?: string;
};

export function Plaque({
  eyebrow,
  title,
  children,
  variant = "default",
  align = "start",
  className,
}: PlaqueProps) {
  return (
    <motion.section
      className={`plaque plaque--${variant} plaque--${align} ${className ?? ""}`.trim()}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      {title && <h2 className="plaque__title display">{title}</h2>}
      {children && <div className="plaque__body">{children}</div>}
    </motion.section>
  );
}
