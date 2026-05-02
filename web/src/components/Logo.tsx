type LogoProps = {
  size?: number;
  withWordmark?: boolean;
  className?: string;
  glow?: boolean;
};

/**
 * Marca tipográfica de Old Christians Club, en clave moderna (dark + cyan).
 * El logotipo oficial debe vivir en `public/brand/logo-occ.svg`.
 */
export function Logo({ size = 44, withWordmark = false, glow = false, className }: LogoProps) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Old Christians Club"
        role="img"
        style={glow ? { filter: "drop-shadow(0 0 14px rgba(61, 240, 255, 0.4))" } : undefined}
      >
        <defs>
          <linearGradient id="occ-stroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3df0ff" />
            <stop offset="100%" stopColor="#1f5fd6" />
          </linearGradient>
          <linearGradient id="occ-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f1830" />
            <stop offset="100%" stopColor="#05070d" />
          </linearGradient>
        </defs>

        <path
          d="M32 3 L57 11 L57 32 C57 47 46 57 32 61 C18 57 7 47 7 32 L7 11 Z"
          fill="url(#occ-fill)"
          stroke="url(#occ-stroke)"
          strokeWidth="1.6"
        />
        <path
          d="M32 3 L57 11 L57 32 C57 47 46 57 32 61 C18 57 7 47 7 32 L7 11 Z"
          fill="none"
          stroke="rgba(61, 240, 255, 0.18)"
          strokeWidth="0.6"
          transform="translate(0 0)"
        />
        <text
          x="32"
          y="26"
          textAnchor="middle"
          fontFamily="Space Grotesk, sans-serif"
          fontSize="14"
          fontWeight="700"
          fill="#f5f7ff"
          letterSpacing="2"
        >
          OCC
        </text>
        <line x1="20" y1="32" x2="44" y2="32" stroke="#3df0ff" strokeWidth="0.8" opacity="0.8" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize="6.5"
          fontWeight="500"
          letterSpacing="2.5"
          fill="#3df0ff"
        >
          1962
        </text>
      </svg>

      {withWordmark && (
        <span
          style={{
            display: "flex",
            flexDirection: "column",
            lineHeight: 1.05,
            color: "var(--text-0)",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.05rem",
              fontWeight: 700,
              letterSpacing: "-0.01em",
            }}
          >
            Old Christians
          </span>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.62rem",
              letterSpacing: "0.32em",
              textTransform: "uppercase",
              color: "var(--accent-cyan)",
              marginTop: 3,
            }}
          >
            Estadísticas
          </span>
        </span>
      )}
    </span>
  );
}
