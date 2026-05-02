import { useEffect, useRef, useState } from "react";
import { animate, useInView } from "framer-motion";

type Props = {
  value: number | string;
  duration?: number;
  decimals?: number;
  className?: string;
  suffix?: string;
  prefix?: string;
};

/**
 * Counter animado de 0 → value cuando entra al viewport.
 * Si value no es numérico, se renderiza tal cual.
 */
export function NumberDisplay({ value, duration = 1.2, decimals = 0, className, suffix, prefix }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const target = typeof value === "number" ? value : Number(value);
  const isNumeric = Number.isFinite(target);
  const [display, setDisplay] = useState(isNumeric ? "0" : String(value));

  useEffect(() => {
    if (!isNumeric || !inView) return;
    const controls = animate(0, target, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(v.toFixed(decimals)),
    });
    return () => controls.stop();
  }, [target, duration, decimals, inView, isNumeric]);

  return (
    <span ref={ref} className={`num-display ${className ?? ""}`}>
      {prefix}
      {isNumeric ? display : value}
      {suffix}
    </span>
  );
}
