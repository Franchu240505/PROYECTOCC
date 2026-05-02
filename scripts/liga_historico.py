"""Descarga histórica de posiciones de FÚTBOL desde la API de Liga Universitaria.

Recorre todas las temporadas disponibles, filtra solo las que tienen FÚTBOL y, para
los torneos permitidos (Primera, RESERVA, Sub_20), guarda la primera serie cuyo
nombre contenga 'DIVISIONAL' en `data/<Torneo>/temporada_<id>.json`.
Al finalizar genera `data/index.json` con la jerarquía completa.

Uso:
    pip install -r requirements.txt
    python scripts/liga_historico.py
"""

from __future__ import annotations

import sys
import time
from pathlib import Path
from typing import Any

from liga_common import (
    ALLOWED_TORNEOS,
    DEPORTE,
    as_list,
    deporte_matches_futbol,
    extract_name,
    first_divisional,
    http_get_json,
    make_session,
    sanitize_path_component,
    torneo_display,
    torneo_folder,
    write_json,
)

BASE_URL = "https://ligauniversitaria.org.uy/posiciones_historicas/api.php"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
INDEX_FILE = DATA_DIR / "index.json"

SLEEP_BETWEEN = 0.4
USER_AGENT = "liga-historico-scraper/1.0 (+https://github.com/)"

SERIE_VALUE = "DIV_A"

session = make_session(USER_AGENT)


def _get(params: dict[str, str]) -> Any:
    return http_get_json(session, BASE_URL, params)


def fetch_temporadas() -> list[str]:
    payload = _get({"action": "cargarTemporadas"})
    items = as_list(payload, candidate_keys=("temporadas", "data"))
    out: list[str] = []
    for it in items:
        name = extract_name(it, preferred_keys=("temporada", "id", "codigo", "anio", "año"))
        if name:
            out.append(name)
    return out


def fetch_deportes(temporada: str) -> list[Any]:
    payload = _get({"action": "cargarDeportes", "temporada": temporada})
    return as_list(payload, candidate_keys=("deportes", "data"))


def fetch_torneos(temporada: str) -> list[str]:
    payload = _get(
        {"action": "cargarTorneos", "temporada": temporada, "deporte": DEPORTE}
    )
    items = as_list(payload, candidate_keys=("torneos", "data"))
    out: list[str] = []
    for it in items:
        name = extract_name(it, preferred_keys=("torneo", "nombre"))
        if name:
            out.append(name)
    return out


def fetch_series(temporada: str, torneo: str) -> list[str]:
    payload = _get(
        {
            "action": "cargarSeries",
            "temporada": temporada,
            "deporte": DEPORTE,
            "torneo": torneo,
        }
    )
    items = as_list(payload, candidate_keys=("series", "data"))
    out: list[str] = []
    for it in items:
        name = extract_name(it, preferred_keys=("serie", "nombre"))
        if name:
            out.append(name)
    return out


def fetch_posiciones(temporada: str, torneo: str, serie: str) -> list[Any]:
    payload = _get(
        {
            "action": "cargarPosiciones",
            "temporada": temporada,
            "deporte": DEPORTE,
            "torneo": torneo,
            "serie": serie,
        }
    )
    return as_list(payload, candidate_keys=("posiciones", "data"))


def main() -> int:
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    stats = {
        "temporadas_visitadas": 0,
        "temporadas_con_futbol": 0,
        "torneos": 0,
        "series": 0,
        "errores": 0,
    }
    torneos_idx: dict[str, dict[str, Any]] = {}

    print("[1/?] Solicitando temporadas...")
    try:
        temporadas = fetch_temporadas()
    except Exception as exc:
        print(f"ERROR al obtener temporadas: {exc}", file=sys.stderr)
        return 1
    print(f"  -> {len(temporadas)} temporadas devueltas por la API")
    time.sleep(SLEEP_BETWEEN)

    for temporada in temporadas:
        stats["temporadas_visitadas"] += 1
        print(f"\n=== Temporada {temporada} ===")

        try:
            deportes = fetch_deportes(temporada)
        except Exception as exc:
            stats["errores"] += 1
            print(f"  ! error cargando deportes: {exc}")
            continue
        time.sleep(SLEEP_BETWEEN)

        if not any(deporte_matches_futbol(d) for d in deportes):
            print("  (sin FÚTBOL en esta temporada, se omite)")
            continue
        stats["temporadas_con_futbol"] += 1

        try:
            torneos = fetch_torneos(temporada)
        except Exception as exc:
            stats["errores"] += 1
            print(f"  ! error cargando torneos: {exc}")
            continue
        time.sleep(SLEEP_BETWEEN)

        for torneo in torneos:
            folder = torneo_folder(torneo)
            if folder is None:
                continue
            stats["torneos"] += 1
            print(f"  Torneo: {torneo}")

            try:
                series = fetch_series(temporada, torneo)
            except Exception as exc:
                stats["errores"] += 1
                print(f"    ! error cargando series: {exc}")
                continue
            time.sleep(SLEEP_BETWEEN)

            serie = first_divisional(series)
            if serie is None:
                print("    (sin serie DIVISIONAL en este torneo, se omite)")
                continue
            stats["series"] += 1

            try:
                posiciones = fetch_posiciones(temporada, torneo, serie)
            except Exception as exc:
                stats["errores"] += 1
                print(f"    ! error en serie {serie!r}: {exc}")
                time.sleep(SLEEP_BETWEEN)
                continue

            torneo_dir = DATA_DIR / folder
            file_stem = sanitize_path_component(f"temporada_{temporada}", for_file=True)
            file_path = torneo_dir / f"{file_stem}.json"

            doc = {
                "temporada": str(temporada),
                "deporte": DEPORTE,
                "torneo": torneo_display(torneo),
                "serie": SERIE_VALUE,
                "posiciones": posiciones,
            }
            try:
                write_json(file_path, doc)
            except OSError as exc:
                stats["errores"] += 1
                print(f"    ! error escribiendo {file_path}: {exc}")
                time.sleep(SLEEP_BETWEEN)
                continue

            rel_path = file_path.relative_to(DATA_DIR.parent).as_posix()
            entry = torneos_idx.setdefault(
                folder,
                {"torneo": torneo_display(torneo), "carpeta": folder, "temporadas": []},
            )
            entry["temporadas"].append(
                {
                    "temporada": str(temporada),
                    "serie": SERIE_VALUE,
                    "archivo": rel_path,
                }
            )
            print(f"    Serie: {serie}  ->  {len(posiciones)} posiciones  ({rel_path})")
            time.sleep(SLEEP_BETWEEN)

    def _temporada_key(t: dict[str, Any]) -> tuple[int, int | str]:
        v = t.get("temporada", "")
        try:
            return (0, -int(v))
        except (TypeError, ValueError):
            return (1, str(v))

    folder_order = list(ALLOWED_TORNEOS.values())
    torneos_ordenados = []
    for folder in folder_order:
        if folder in torneos_idx:
            entry = torneos_idx[folder]
            entry["temporadas"].sort(key=_temporada_key)
            torneos_ordenados.append(entry)

    try:
        write_json(INDEX_FILE, {"torneos": torneos_ordenados})
        print(f"\nÍndice escrito en {INDEX_FILE.relative_to(DATA_DIR.parent).as_posix()}")
    except OSError as exc:
        stats["errores"] += 1
        print(f"ERROR escribiendo index.json: {exc}", file=sys.stderr)

    print("\n--- Resumen ---")
    print(f"  Temporadas visitadas:    {stats['temporadas_visitadas']}")
    print(f"  Temporadas con FÚTBOL:   {stats['temporadas_con_futbol']}")
    print(f"  Torneos procesados:      {stats['torneos']}")
    print(f"  Series procesadas:       {stats['series']}")
    print(f"  Errores:                 {stats['errores']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
