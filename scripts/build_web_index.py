"""Genera los índices estáticos que consume la web (web/public/web-index/).

Produce dos archivos JSON pensados para servirse como assets estáticos:

- ``partidos_manifest.json``: lista de todos los partidos con metadatos básicos
  (torneo, temporada, serie, fecha, locatario, visitante, goles, ruta al JSON).
- ``jugadores_index.json``: lista de jugadores con totales agregados y referencias
  a los IDs de partido en los que participaron, listos para el buscador y la
  ficha individual.

Se ejecuta tras actualizar ``data_fechas/`` y antes de un ``npm run build``.
"""

from __future__ import annotations

import json
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable

ROOT = Path(__file__).resolve().parents[1]
DATA_FECHAS = ROOT / "data_fechas"
DATA = ROOT / "data"
OUT_DIR = ROOT / "web" / "public" / "web-index"

CLUB_NAME = "OLD CHRISTIANS CLUB"


def _parse_date(value: str | None) -> str | None:
    if not value:
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            return datetime.strptime(value, fmt).isoformat()
        except ValueError:
            continue
    return value


def _condition(locatario: str, visitante: str) -> str:
    loc = (locatario or "").upper()
    vis = (visitante or "").upper()
    if CLUB_NAME in loc:
        return "LOCAL"
    if CLUB_NAME in vis:
        return "VISITANTE"
    return "NEUTRAL"


def _result(condition: str, gl: int, gv: int) -> str:
    if condition == "LOCAL":
        if gl > gv: return "V"
        if gl < gv: return "D"
        return "E"
    if condition == "VISITANTE":
        if gv > gl: return "V"
        if gv < gl: return "D"
        return "E"
    return "—"


def _safe_int(value: Any) -> int:
    try:
        return int(str(value).strip())
    except (TypeError, ValueError):
        return 0


def _iter_partidos() -> Iterable[tuple[Path, dict[str, Any]]]:
    if not DATA_FECHAS.exists():
        return
    for path in sorted(DATA_FECHAS.rglob("partido_*.json")):
        try:
            with path.open("r", encoding="utf-8") as fh:
                yield path, json.load(fh)
        except (OSError, json.JSONDecodeError) as exc:  # noqa: PERF203
            print(f"[warn] no se pudo leer {path}: {exc}")


def _team_block(block: dict[str, Any]) -> dict[str, Any]:
    return {
        "titulares": [
            {
                "carne": str(p.get("carne", "")).strip(),
                "nombre": (p.get("Nombre") or "").strip(),
                "camiseta": (p.get("camiseta") or "").strip(),
                "capitan": bool((p.get("Capitan") or "").strip()),
            }
            for p in block.get("titulares", []) or []
        ],
        "suplentes": [
            {
                "carne": str(p.get("carne", "")).strip(),
                "nombre": (p.get("Nombre") or "").strip(),
                "camiseta": (p.get("camiseta") or "").strip(),
                "capitan": bool((p.get("Capitan") or "").strip()),
            }
            for p in block.get("suplentes", []) or []
        ],
        "cambios": [
            {
                "sale": {"carne": str(c.get("CarneSale", "")).strip(), "nombre": (c.get("Jug_Sale") or "").strip()},
                "entra": {"carne": str(c.get("CarneEntra", "")).strip(), "nombre": (c.get("Jug_Entra") or "").strip()},
                "minuto": _safe_int(c.get("minutos")),
            }
            for c in block.get("cambios", []) or []
        ],
        "goles": [
            {
                "carne": str(g.get("carne", "")).strip(),
                "nombre": (g.get("Nombre") or "").strip(),
                "minuto": _safe_int(g.get("minutos")),
                "enContra": str(g.get("EnContra", "0")).strip() == "1",
            }
            for g in block.get("goles", []) or []
        ],
        "amonestados": [
            {
                "carne": str(a.get("carne", "")).strip(),
                "nombre": (a.get("Nombre") or "").strip(),
                "minuto": _safe_int(a.get("minutos")),
            }
            for a in block.get("amonestados", []) or []
        ],
        "expulsados": [
            {
                "carne": str(e.get("carne", "")).strip(),
                "nombre": (e.get("Nombre") or "").strip(),
                "minuto": _safe_int(e.get("minutos")),
            }
            for e in block.get("expulsados", []) or []
        ],
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    partidos: list[dict[str, Any]] = []
    jugadores: dict[str, dict[str, Any]] = {}

    for path, raw in _iter_partidos():
        rel = path.relative_to(ROOT).as_posix()
        resumen = raw.get("resumen") or {}
        detalles = raw.get("detalles") or {}

        partido_id = str(raw.get("partido_id") or resumen.get("ID") or path.stem.replace("partido_", ""))
        torneo = (raw.get("torneo") or "").strip()
        temporada = str(raw.get("temporada") or "").strip()
        serie = (raw.get("serie") or detalles.get("Divisional") or "").strip()
        fecha_iso = _parse_date(resumen.get("Fecha_Hora") or detalles.get("Fecha_Inicio"))

        locatario = (resumen.get("Locatario") or detalles.get("Locatario") or "").strip()
        visitante = (resumen.get("Visitante") or detalles.get("Visitante") or "").strip()
        gl = _safe_int(resumen.get("GL") or detalles.get("goles_locatario"))
        gv = _safe_int(resumen.get("GV") or detalles.get("goles_visitante"))

        condicion = _condition(locatario, visitante)
        resultado = _result(condicion, gl, gv)

        partidos.append({
            "id": partido_id,
            "torneo": torneo,
            "temporada": temporada,
            "serie": serie,
            "rueda": (raw.get("fecha") or "").strip(),
            "fechaISO": fecha_iso,
            "cancha": (resumen.get("Cancha") or detalles.get("Cancha") or "").strip(),
            "locatario": locatario,
            "visitante": visitante,
            "GL": gl,
            "GV": gv,
            "condicion": condicion,
            "resultado": resultado,
            "ruta": rel,
        })

        nuestro = "locatario" if condicion == "LOCAL" else "visitante" if condicion == "VISITANTE" else None
        if not nuestro:
            continue

        block = raw.get(nuestro) or {}
        team = _team_block(block)

        def _bump(carne: str, nombre: str, role: str) -> None:
            if not carne:
                return
            entry = jugadores.setdefault(carne, {
                "carne": carne,
                "nombre": nombre,
                "partidos": 0,
                "titularidades": 0,
                "suplencias": 0,
                "minutosEstimados": 0,
                "goles": 0,
                "golesEnContra": 0,
                "amarillas": 0,
                "rojas": 0,
                "asistencias": 0,
                "ultimaTemporada": "",
                "torneos": [],
                "partidoIds": [],
            })
            if not entry["nombre"] and nombre:
                entry["nombre"] = nombre
            if temporada and (not entry["ultimaTemporada"] or int(temporada) > int(entry["ultimaTemporada"] or 0)):
                entry["ultimaTemporada"] = temporada
            if torneo and torneo not in entry["torneos"]:
                entry["torneos"].append(torneo)
            if partido_id not in entry["partidoIds"]:
                entry["partidoIds"].append(partido_id)
                entry["partidos"] += 1
            if role == "TIT":
                entry["titularidades"] += 1
            elif role == "SUP":
                entry["suplencias"] += 1

        for p in team["titulares"]:
            _bump(p["carne"], p["nombre"], "TIT")
        # Solo cuentan suplentes que efectivamente entraron al partido (vía cambios).
        ingresaron = {c["entra"]["carne"] for c in team["cambios"] if c["entra"]["carne"]}
        for p in team["suplentes"]:
            if p["carne"] in ingresaron:
                _bump(p["carne"], p["nombre"], "SUP")
        for g in team["goles"]:
            entry = jugadores.get(g["carne"])
            if entry is None and g["carne"]:
                _bump(g["carne"], g["nombre"], "TIT")
                entry = jugadores.get(g["carne"])
            if entry is None:
                continue
            if g["enContra"]:
                entry["golesEnContra"] += 1
            else:
                entry["goles"] += 1
        for a in team["amonestados"]:
            entry = jugadores.get(a["carne"])
            if entry: entry["amarillas"] += 1
        for e in team["expulsados"]:
            entry = jugadores.get(e["carne"])
            if entry: entry["rojas"] += 1

    partidos.sort(key=lambda p: p.get("fechaISO") or "", reverse=True)
    jugadores_list = sorted(jugadores.values(), key=lambda j: (-j["partidos"], j["nombre"]))

    manifest = {
        "generadoISO": datetime.now().isoformat(timespec="seconds"),
        "club": CLUB_NAME,
        "totalPartidos": len(partidos),
        "totalJugadores": len(jugadores_list),
        "partidos": partidos,
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "partidos_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (OUT_DIR / "jugadores_index.json").write_text(
        json.dumps({
            "generadoISO": manifest["generadoISO"],
            "totalJugadores": len(jugadores_list),
            "jugadores": jugadores_list,
        }, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"OK · {len(partidos)} partidos · {len(jugadores_list)} jugadores → {OUT_DIR}")


if __name__ == "__main__":
    main()
