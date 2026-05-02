import "./NoiseGrid.css";

type Props = {
  variant?: "default" | "intense" | "subtle";
  className?: string;
};

export function NoiseGrid({ variant = "default", className }: Props) {
  return <div className={`noise-grid noise-grid--${variant} ${className ?? ""}`} aria-hidden />;
}
