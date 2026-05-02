import type { PosicionRow } from "../lib/data/types";
import { isClub } from "../lib/data/club";
import "./StandingsTable.css";

type Props = {
  rows: PosicionRow[];
  highlight?: boolean;
};

export function StandingsTable({ rows, highlight = true }: Props) {
  if (!rows || rows.length === 0) {
    return <p className="muted mono standings-empty">—</p>;
  }
  return (
    <div className="standings">
      <div className="standings__head mono">
        <span>Pos</span>
        <span>Equipo</span>
        <span>PJ</span>
        <span>PG</span>
        <span>PE</span>
        <span>PP</span>
        <span>GF</span>
        <span>GC</span>
        <span>Pts</span>
      </div>
      <ol className="standings__list">
        {rows.map((row, idx) => {
          const us = highlight && isClub(row.Institucion);
          return (
            <li key={`${row.Institucion}-${idx}`} className={`standings__row ${us ? "is-us" : ""}`}>
              <span className="standings__pos mono">{String(idx + 1).padStart(2, "0")}</span>
              <span className="standings__team">{row.Institucion}</span>
              <span className="mono">{row.PJ}</span>
              <span className="mono">{row.PG}</span>
              <span className="mono">{row.PE}</span>
              <span className="mono">{row.PP}</span>
              <span className="mono">{row.GF}</span>
              <span className="mono">{row.GC}</span>
              <span className="standings__pts mono">{row.Puntos}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
