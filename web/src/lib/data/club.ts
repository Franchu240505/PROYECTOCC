import type { Condicion, PartidoSummary, Resultado } from "./types";

export const CLUB_NAME = "OLD CHRISTIANS CLUB";
export const CLUB_SHORT = "Old Christians";

export function isClub(name: string | undefined | null): boolean {
  if (!name) return false;
  return name.toUpperCase().includes("OLD CHRISTIANS");
}

export function condicionFor(locatario: string, visitante: string): Condicion {
  if (isClub(locatario)) return "LOCAL";
  if (isClub(visitante)) return "VISITANTE";
  return "NEUTRAL";
}

export function resultadoFor(p: Pick<PartidoSummary, "condicion" | "GL" | "GV">): Resultado {
  if (p.condicion === "LOCAL") {
    if (p.GL > p.GV) return "V";
    if (p.GL < p.GV) return "D";
    return "E";
  }
  if (p.condicion === "VISITANTE") {
    if (p.GV > p.GL) return "V";
    if (p.GV < p.GL) return "D";
    return "E";
  }
  return "—";
}

export function rivalFor(p: PartidoSummary): string {
  return p.condicion === "LOCAL" ? p.visitante : p.locatario;
}

export function golesNuestros(p: PartidoSummary): number {
  return p.condicion === "LOCAL" ? p.GL : p.GV;
}

export function golesRival(p: PartidoSummary): number {
  return p.condicion === "LOCAL" ? p.GV : p.GL;
}

export function torneoLabel(t: string): string {
  switch (t.toUpperCase()) {
    case "PRIMERA":
    case "MAYORESMASCULINO":
      return "Primera";
    case "RESERVA":
      return "Reserva";
    case "SUB20":
    case "SUB_20":
    case "SUB 20":
      return "Sub-20";
    default:
      return t.charAt(0) + t.slice(1).toLowerCase();
  }
}

const NOMBRE_CLEAN = /[\u0300-\u036f]/g;

export function normalizaNombre(s: string): string {
  return s
    .normalize("NFD")
    .replace(NOMBRE_CLEAN, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function tituloCaso(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}
