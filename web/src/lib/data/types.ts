export type Condicion = "LOCAL" | "VISITANTE" | "NEUTRAL";
export type Resultado = "V" | "E" | "D" | "—";

/** Entrada del manifest agregado de partidos generado por build_web_index.py */
export type PartidoSummary = {
  id: string;
  torneo: string;
  temporada: string;
  serie: string;
  rueda: string;
  fechaISO: string | null;
  cancha: string;
  locatario: string;
  visitante: string;
  GL: number;
  GV: number;
  condicion: Condicion;
  resultado: Resultado;
  ruta: string;
};

export type PartidosManifest = {
  generadoISO: string;
  club: string;
  totalPartidos: number;
  totalJugadores: number;
  partidos: PartidoSummary[];
};

export type JugadorIndexEntry = {
  carne: string;
  nombre: string;
  partidos: number;
  titularidades: number;
  suplencias: number;
  minutosEstimados: number;
  goles: number;
  golesEnContra: number;
  amarillas: number;
  rojas: number;
  asistencias: number;
  ultimaTemporada: string;
  torneos: string[];
  partidoIds: string[];
};

export type JugadoresIndex = {
  generadoISO: string;
  totalJugadores: number;
  jugadores: JugadorIndexEntry[];
};

export type IndexTemporada = {
  temporada: string;
  serie: string;
  archivo: string;
};

export type IndexTorneo = {
  torneo: string;
  carpeta: string;
  temporadas: IndexTemporada[];
};

export type DataIndex = {
  torneos: IndexTorneo[];
};

export type PosicionRow = {
  Institucion: string;
  PJ: string;
  PG: string;
  PE: string;
  PP: string;
  GF: string;
  GC: string;
  Puntos: string;
};

export type TemporadaTabla = {
  temporada: string;
  deporte: string;
  torneo: string;
  serie: string;
  posiciones: PosicionRow[];
};

export type AlineacionPlayer = {
  carne: string;
  Nombre: string;
  camiseta: string;
  Capitan: string;
};

export type CambioRaw = {
  CarneSale: string;
  Jug_Sale: string;
  CarneEntra: string;
  Jug_Entra: string;
  camiseta: string;
  minutos: string;
};

export type EventoRaw = {
  carne: string;
  Nombre: string;
  minutos: string;
  EnContra?: string;
};

export type EquipoRaw = {
  titulares: AlineacionPlayer[];
  suplentes: AlineacionPlayer[];
  cambios: CambioRaw[];
  goles: EventoRaw[];
  amonestados: EventoRaw[];
  expulsados: EventoRaw[];
};

export type PartidoRaw = {
  temporada: string;
  deporte: string;
  torneo: string;
  torneo_api?: string;
  serie: string;
  fecha: string;
  partido_id: string;
  resumen: {
    Fecha: string;
    Fecha_Hora: string;
    Cancha: string;
    Locatario: string;
    GL: string;
    Visitante: string;
    GV: string;
    ID: string;
  };
  detalles: Record<string, string | null>;
  locatario: EquipoRaw;
  visitante: EquipoRaw;
};
