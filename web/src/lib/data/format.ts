const MESES = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

export function formatFechaCorta(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso ?? "—";
  return `${d.getDate().toString().padStart(2, "0")} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatFechaLarga(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso ?? "—";
  const dia = d.toLocaleDateString("es-UY", { weekday: "long" });
  return `${dia.charAt(0).toUpperCase() + dia.slice(1)} ${d.getDate()} de ${d.toLocaleDateString("es-UY", { month: "long" })} ${d.getFullYear()}`;
}

export function formatHora(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit" });
}

export function temporadaLabel(t: string): string {
  return `Temp. ${t}`;
}
