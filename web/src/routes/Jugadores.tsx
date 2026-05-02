import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { loadJugadoresIndex } from "../lib/data/api";
import type { JugadorIndexEntry, JugadoresIndex } from "../lib/data/types";
import { normalizaNombre, tituloCaso, torneoLabel } from "../lib/data/club";
import "./Jugadores.css";

function monogram(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Jugadores() {
  const navigate = useNavigate();
  const [index, setIndex] = useState<JugadoresIndex | null>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadJugadoresIndex().then(setIndex);
    inputRef.current?.focus();
  }, []);

  const sugerencias = useMemo<JugadorIndexEntry[]>(() => {
    if (!index || !q.trim()) return [];
    const norm = normalizaNombre(q);
    const tokens = norm.split(" ").filter(Boolean);
    return index.jugadores
      .filter((j) => {
        const n = normalizaNombre(j.nombre);
        return tokens.every((t) => n.includes(t));
      })
      .sort((a, b) => b.partidos - a.partidos)
      .slice(0, 8);
  }, [index, q]);

  const goleadores = useMemo(
    () => (index?.jugadores ?? []).slice().sort((a, b) => b.goles - a.goles).slice(0, 8),
    [index],
  );

  const presentes = useMemo(
    () => (index?.jugadores ?? []).slice().sort((a, b) => b.partidos - a.partidos).slice(0, 8),
    [index],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, sugerencias.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && sugerencias[active]) {
      navigate(`/jugadores/${sugerencias[active].carne}`);
    } else if (e.key === "Escape") {
      setQ("");
    }
  };

  return (
    <>
      <h1 className="sr-only">Jugadores</h1>
      <section className="container jug-section">
        <div className="jug-search">
          <div className="jug-search__box">
            <svg className="jug-search__icon" width="22" height="22" viewBox="0 0 22 22" aria-hidden>
              <circle cx="9.5" cy="9.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M14.5 14.5 L19 19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              placeholder="Buscar…"
              value={q}
              onChange={(e) => { setQ(e.target.value); setActive(0); }}
              onKeyDown={onKeyDown}
              aria-label="Buscar jugador"
              autoComplete="off"
            />
            {q && (
              <button className="jug-search__clear" onClick={() => setQ("")} aria-label="Limpiar">×</button>
            )}
          </div>

          <AnimatePresence>
            {q && sugerencias.length > 0 && (
              <motion.ul
                className="jug-suggestions"
                role="listbox"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {sugerencias.map((j, i) => (
                  <li key={j.carne} role="option" aria-selected={i === active}>
                    <Link
                      to={`/jugadores/${j.carne}`}
                      className={`jug-sug ${i === active ? "is-active" : ""}`}
                      onMouseEnter={() => setActive(i)}
                    >
                      <span className="jug-sug__avatar" aria-hidden>{monogram(j.nombre)}</span>
                      <div className="jug-sug__info">
                        <span className="jug-sug__name">{tituloCaso(j.nombre)}</span>
                        <span className="jug-sug__meta mono">
                          {j.partidos} PJ · {j.goles} G · {j.torneos.map(torneoLabel).join(" · ")}
                        </span>
                      </div>
                      <span className="jug-sug__arrow" aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>

          {q && index && sugerencias.length === 0 && (
            <p className="jug-search__empty mono">Sin resultados para «{q}».</p>
          )}
        </div>
      </section>

      <section className="container jug-section">
        <div className="jug-leaders">
          <Leaderboard
            title="Goles"
            tone="cyan"
            items={goleadores.map((j, i) => ({ rank: i + 1, name: tituloCaso(j.nombre), value: j.goles, valueLabel: "goles", carne: j.carne, max: goleadores[0]?.goles ?? 1 }))}
          />
          <Leaderboard
            title="Presencias (PJ)"
            tone="lime"
            items={presentes.map((j, i) => ({ rank: i + 1, name: tituloCaso(j.nombre), value: j.partidos, valueLabel: "PJ", carne: j.carne, max: presentes[0]?.partidos ?? 1 }))}
          />
        </div>
      </section>

      {!index && (
        <section className="container jug-section">
          <p className="muted mono" style={{ textAlign: "center" }}>Cargando…</p>
        </section>
      )}
    </>
  );
}

type LBItem = { rank: number; name: string; value: number; valueLabel: string; carne: string; max: number };

function Leaderboard({ title, items, tone }: { title: string; items: LBItem[]; tone: "cyan" | "lime" }) {
  return (
    <div className="lb">
      <header className="lb__head">
        <span className="eyebrow mono">{title}</span>
      </header>
      <ol className="lb__list">
        {items.map((it) => {
          const pct = Math.max(8, Math.round((it.value / Math.max(1, it.max)) * 100));
          return (
            <li key={it.carne} className={`lb__row lb__row--${tone}`}>
              <Link to={`/jugadores/${it.carne}`} className="lb__link">
                <span className="lb__rank mono">{String(it.rank).padStart(2, "0")}</span>
                <span className="lb__name">{it.name}</span>
                <span className="lb__bar"><span className="lb__bar-fill" style={{ width: `${pct}%` }} /></span>
                <span className="lb__value mono">{it.value}<em className="lb__value-l"> {it.valueLabel}</em></span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
