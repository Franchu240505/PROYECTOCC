import type { PartidoSummary } from "../lib/data/types";
import { MatchTile } from "./MatchTile";

type Props = {
  partido: PartidoSummary;
  to?: string;
  onClick?: () => void;
};

/** Compatibility wrapper around the new MatchTile. */
export function PartidoCard({ partido, to, onClick }: Props) {
  return <MatchTile partido={partido} to={to} onClick={onClick} />;
}
