import type { ReactNode } from "react";
import "./FilterChip.css";

type Props = {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  count?: number | string;
  size?: "sm" | "md";
  tone?: "default" | "cyan" | "lime";
};

export function FilterChip({ active, onClick, children, count, size = "md", tone = "default" }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`chip chip--${size} chip--${tone} ${active ? "is-active" : ""}`}
      aria-pressed={active ? "true" : "false"}
    >
      <span className="chip__dot" aria-hidden />
      <span className="chip__label">{children}</span>
      {count !== undefined && count !== "" && <span className="chip__count">{count}</span>}
    </button>
  );
}
