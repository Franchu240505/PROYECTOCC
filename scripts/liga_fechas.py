"""Descarga partidos de OLD CHRISTIANS CLUB desde la API de detallefechas.

Recorre todas las temporadas (FÚTBOL), los torneos permitidos
(Primera/RESERVA/Sub_20), todas las series y todas las fechas. Para cada partido
en el que OCC sea local o visitante guarda un JSON por partido en
`data_fechas/<Torneo>/temporada_<t>/partido_<id>.json` con todos los detalles
(titulares, cambios, goles, amonestados, expulsados de ambos equipos).

Soporta reanudación: si el archivo del partido ya existe, no se vuelve a bajar
salvo que se pase `--force`.

Uso:
    python scripts/liga_fechas.py [--force]
    python scripts/liga_fechas.py --ultimas 5
    python scripts/liga_fechas.py --desde 90 --hasta 109
"""

from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path
from typing import Any

import requests

from liga_common import (
    ALLOWED_TORNEOS,
    DEPORTE,
    as_list,
    deporte_matches_futbol,
    extract_name,
    http_get_json,
    make_session,
    sanitize_path_component,
    strip_accents,
    torneo_display,
    torneo_folder,
    write_json,
)

BASE_FECHAS = "https://ligauniversitaria.org.uy/detallefechas/api.php"
DATA_FECHAS_DIR = Path(__file__).resolve().parent.parent / "data_fechas"
INDEX_FILE = DATA_FECHAS_DIR / "index.json"
PROGRESS_FILE = DATA_FECHAS_DIR / "progress.txt"

USER_AGENT = "liga-fechas-scraper/1.0"
SLEEP_BETWEEN = 0.15
RETRY_BACKOFF = 1.0

EQUIPO_OBJETIVO_DISPLAY = "OLD CHRISTIANS CLUB"
EQUIPO_OBJETIVO_EXACT = "OLDCHRISTIANSCLUB"

DETAIL_ENDPOINTS_LOC = [
    ("titulares",   "Titulares Locatario"),
    ("cambios",     "CambiosLocatario"),
    ("goles",       "GolesLocatario"),
    ("amonestados", "Amonestados Locatario"),
    ("expulsados",  "Expulsados Locatario"),
]

DETAIL_ENDPOINTS_VIS = [
    ("titulares",   "Titulares Visitante"),
    ("cambios",     "CambiosVisitante"),
    ("goles",       "GolesVisitante"),
    ("amonestados", "Amonestados Visitante"),
    ("expulsados",  "Expulsados Visitante"),
]

session = make_session(USER_AGENT)


def normalize_team(name: str | None) -> str:
    if not name:
        return ""
    return re.sub(r"[\s\-_.]+", "", strip_accents(name)).upper()


def is_occ(name: str | None) -> bool:
    """True solo si el nombre es exactamente 'OLD CHRISTIANS CLUB' (sin espacios/acentos)."""
    return normalize_team(name) == EQUIPO_OBJETIVO_EXACT


def pick_field(obj: dict[str, Any], *keys: str) -> Any:
    for k in keys:
        if k in obj and obj[k] not in (None, ""):
            return obj[k]
    return None


def http_get(params: dict[str, str], retries: int = 1) -> Any:
    """GET con un reintento simple ante errores transitorios."""
    last_exc: Exception | None = None
    for attempt in range(retries + 1):
        try:
            return http_get_json(session, BASE_FECHAS, params)
        except (requests.RequestException, json.JSONDecodeError) as exc:
            last_exc = exc
            if attempt < retries:
                time.sleep(RETRY_BACKOFF)
            else:
                raise
    if last_exc:
        raise last_exc
    return None


def fetch_temporadas() -> list[str]:
    payload = http_get({"action": "cargarTemporadas"})
    items = as_list(payload, candidate_keys=("temporadas", "data"))
    out: list[str] = []
    for it in items:
        name = extract_name(it, preferred_keys=("temporada", "id", "codigo", "anio", "año"))
        if name:
            out.append(name)
    return out


def fetch_deportes(temporada: str) -> list[Any]:
    payload = http_get({"action": "cargarDeportes", "temporada": temporada})
    return as_list(payload, candidate_keys=("deportes", "data"))


def fetch_torneos(temporada: str) -> list[str]:
    payload = http_get(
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
    payload = http_get(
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


def fetch_fechas(temporada: str, torneo: str, serie: str) -> list[str]:
    payload = http_get(
        {
            "action": "cargarFechas",
            "temporada": temporada,
            "deporte": DEPORTE,
            "torneo": torneo,
            "serie": serie,
        }
    )
    items = as_list(payload, candidate_keys=("fechas", "data"))
    out: list[str] = []
    for it in items:
        name = extract_name(it, preferred_keys=("fecha", "nombre", "id"))
        if name:
            out.append(name)
    return out


def fetch_partidos(
    temporada: str, torneo: str, serie: str, fecha: str
) -> list[dict[str, Any]]:
    payload = http_get(
        {
            "action": "cargarPartidos",
            "temporada": temporada,
            "deporte": DEPORTE,
            "torneo": torneo,
            "serie": serie,
            "fecha": fecha,
        }
    )
    items = as_list(payload, candidate_keys=("partidos", "data"))
    return [it for it in items if isinstance(it, dict)]


def fetch_detalles_partido(partido_id: str) -> Any:
    payload = http_get({"action": "cargarDetallesPartido", "id": partido_id})
    items = as_list(payload, candidate_keys=("detalles", "data"))
    if items:
        return items[0] if isinstance(items[0], dict) else items
    if isinstance(payload, dict) and "error" not in payload:
        return payload
    return {}


def fetch_team_block(partido_id: str, endpoints: list[tuple[str, str]]) -> dict[str, list[Any]]:
    block: dict[str, list[Any]] = {}
    for key, action in endpoints:
        try:
            payload = http_get({"action": action, "id": partido_id})
            block[key] = as_list(payload)
            time.sleep(SLEEP_BETWEEN)
        except Exception as exc:
            block[key] = []
            print(f"      ! error en {action} id={partido_id}: {exc}")
    return block


def load_progress() -> set[str]:
    if not PROGRESS_FILE.exists():
        return set()
    try:
        return set(
            line.strip() for line in PROGRESS_FILE.read_text(encoding="utf-8").splitlines()
            if line.strip()
        )
    except OSError:
        return set()


def save_progress(progress: set[str]) -> None:
    PROGRESS_FILE.parent.mkdir(parents=True, exist_ok=True)
    PROGRESS_FILE.write_text("\n".join(sorted(progress)) + "\n", encoding="utf-8")


def progress_key(temporada: str, torneo_folder_name: str, serie: str, fecha: str) -> str:
    return f"{temporada}|{torneo_folder_name}|{serie}|{fecha}"


def _parse_ultimas(argv: list[str]) -> int | None:
    for i, a in enumerate(argv):
        if a == "--ultimas" and i + 1 < len(argv):
            try:
                return int(argv[i + 1])
            except ValueError:
                return None
        if a.startswith("--ultimas="):
            try:
                return int(a.split("=", 1)[1])
            except ValueError:
                return None
    return None


def _parse_int_flag(argv: list[str], flag: str) -> int | None:
    """Parsea ``--flag N`` o ``--flag=N``."""
    for i, a in enumerate(argv):
        if a == flag and i + 1 < len(argv):
            try:
                return int(argv[i + 1])
            except ValueError:
                return None
        if a.startswith(f"{flag}="):
            try:
                return int(a.split("=", 1)[1])
            except ValueError:
                return None
    return None


def filter_temporadas_por_rango(
    temporadas: list[str], desde: int | None, hasta: int | None
) -> list[str]:
    """Mantiene solo ids numéricos con desde <= id <= hasta (inclusive). Orden: más reciente primero."""
    if desde is None and hasta is None:
        return temporadas
    out: list[str] = []
    for t in temporadas:
        try:
            n = int(str(t).strip())
        except ValueError:
            continue
        if desde is not None and n < desde:
            continue
        if hasta is not None and n > hasta:
            continue
        out.append(t)
    out.sort(key=lambda x: int(str(x)), reverse=True)
    return out


def main(argv: list[str]) -> int:
    # Línea a línea: útil con ``tee`` o redirecciones
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(line_buffering=True)
        except OSError:
            pass

    force = "--force" in argv
    ultimas = _parse_ultimas(argv)
    desde = _parse_int_flag(argv, "--desde")
    hasta = _parse_int_flag(argv, "--hasta")
    filtro_rango = desde is not None or hasta is not None
    DATA_FECHAS_DIR.mkdir(parents=True, exist_ok=True)

    stats = {
        "partidos_listados": 0,
        "partidos_occ": 0,
        "partidos_descargados": 0,
        "partidos_existentes": 0,
        "errores": 0,
    }
    torneos_idx: dict[str, dict[str, Any]] = {}
    progress = load_progress()

    print("[1] Solicitando temporadas...")
    try:
        temporadas = fetch_temporadas()
    except Exception as exc:
        print(f"ERROR al obtener temporadas: {exc}", file=sys.stderr)
        return 1
    print(f"  -> {len(temporadas)} temporadas devueltas por la API")
    if filtro_rango:
        antes = len(temporadas)
        temporadas = filter_temporadas_por_rango(temporadas, desde, hasta)
        print(
            f"  -> filtro temporada id desde={desde!s} hasta={hasta!s}: "
            f"{len(temporadas)} de {antes} listadas por la API"
        )
        if temporadas:
            preview = temporadas if len(temporadas) <= 15 else temporadas[:15] + ["..."]
            print(f"  -> a procesar (orden reciente \u2192 antigua): {preview}")
    elif ultimas is not None and ultimas > 0:
        temporadas = temporadas[:ultimas]
        print(f"  -> limitando a las {len(temporadas)} m\u00e1s recientes: {temporadas}")
    time.sleep(SLEEP_BETWEEN)

    for temporada in temporadas:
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
            print(f"  Torneo: {torneo}")

            try:
                series = fetch_series(temporada, torneo)
            except Exception as exc:
                stats["errores"] += 1
                print(f"    ! error cargando series: {exc}")
                continue
            time.sleep(SLEEP_BETWEEN)

            for serie in series:
                try:
                    fechas = fetch_fechas(temporada, torneo, serie)
                except Exception as exc:
                    stats["errores"] += 1
                    print(f"    ! error cargando fechas (serie {serie!r}): {exc}")
                    continue
                time.sleep(SLEEP_BETWEEN)
                if not fechas:
                    continue

                for fecha in fechas:
                    pkey = progress_key(temporada, folder, serie, fecha)
                    if not force and pkey in progress:
                        continue

                    try:
                        partidos = fetch_partidos(temporada, torneo, serie, fecha)
                    except Exception as exc:
                        stats["errores"] += 1
                        print(
                            f"    ! error cargando partidos (serie {serie!r}, fecha {fecha}): {exc}"
                        )
                        continue
                    time.sleep(SLEEP_BETWEEN)
                    stats["partidos_listados"] += len(partidos)

                    for partido in partidos:
                        local = pick_field(partido, "Locatario", "local", "Local")
                        visitante = pick_field(partido, "Visitante", "visitante")
                        partido_id = pick_field(partido, "ID", "id", "Id")
                        if not partido_id:
                            continue
                        partido_id = str(partido_id)

                        if not (is_occ(local) or is_occ(visitante)):
                            continue
                        stats["partidos_occ"] += 1

                        serie_folder = sanitize_path_component(serie, for_file=True)
                        torneo_dir = (
                            DATA_FECHAS_DIR
                            / folder
                            / f"temporada_{sanitize_path_component(str(temporada))}"
                            / serie_folder
                        )
                        file_path = torneo_dir / f"partido_{sanitize_path_component(partido_id, for_file=True)}.json"
                        rel_path = file_path.relative_to(DATA_FECHAS_DIR.parent).as_posix()

                        def _register() -> None:
                            entry = torneos_idx.setdefault(
                                folder,
                                {
                                    "torneo": torneo_display(torneo),
                                    "carpeta": folder,
                                    "temporadas": {},
                                },
                            )
                            temp_map: dict[str, dict[str, list[Any]]] = entry["temporadas"].setdefault(
                                str(temporada), {}
                            )
                            series_list = temp_map.setdefault(serie, [])
                            series_list.append(
                                {
                                    "partido_id": partido_id,
                                    "fecha": str(fecha),
                                    "local": str(local) if local else "",
                                    "visitante": str(visitante) if visitante else "",
                                    "archivo": rel_path,
                                }
                            )

                        if file_path.exists() and not force:
                            stats["partidos_existentes"] += 1
                            _register()
                            continue

                        try:
                            detalles = fetch_detalles_partido(partido_id)
                        except Exception as exc:
                            stats["errores"] += 1
                            print(f"    ! error cargarDetallesPartido id={partido_id}: {exc}")
                            time.sleep(SLEEP_BETWEEN)
                            continue
                        time.sleep(SLEEP_BETWEEN)

                        loc_block = fetch_team_block(partido_id, DETAIL_ENDPOINTS_LOC)
                        vis_block = fetch_team_block(partido_id, DETAIL_ENDPOINTS_VIS)

                        doc: dict[str, Any] = {
                            "temporada": str(temporada),
                            "deporte": DEPORTE,
                            "torneo": torneo_display(torneo),
                            "torneo_api": torneo,
                            "serie": serie,
                            "fecha": str(fecha),
                            "partido_id": partido_id,
                            "resumen": partido,
                            "detalles": detalles,
                            "locatario": loc_block,
                            "visitante": vis_block,
                        }
                        try:
                            write_json(file_path, doc)
                            stats["partidos_descargados"] += 1
                            print(
                                f"    Partido {partido_id}: {local} vs {visitante}  ->  {rel_path}"
                            )
                        except OSError as exc:
                            stats["errores"] += 1
                            print(f"    ! error escribiendo {file_path}: {exc}")
                            continue

                        _register()

                    progress.add(pkey)
                    save_progress(progress)

    def _temporada_sort_key(t: str) -> tuple[int, int | str]:
        try:
            return (0, -int(t))
        except (TypeError, ValueError):
            return (1, t)

    def _fecha_sort_key(p: dict[str, Any]) -> tuple[int, int | str]:
        v = p.get("fecha", "")
        try:
            return (0, int(v))
        except (TypeError, ValueError):
            return (1, str(v))

    folder_order = list(ALLOWED_TORNEOS.values())
    torneos_ordenados: list[dict[str, Any]] = []
    for folder in folder_order:
        if folder not in torneos_idx:
            continue
        entry = torneos_idx[folder]
        temporadas_map: dict[str, dict[str, list[dict[str, Any]]]] = entry["temporadas"]
        temporadas_list: list[dict[str, Any]] = []
        for temp_id in sorted(temporadas_map.keys(), key=_temporada_sort_key):
            series_map = temporadas_map[temp_id]
            series_list: list[dict[str, Any]] = []
            for serie_name in sorted(series_map.keys()):
                partidos_sorted = sorted(series_map[serie_name], key=_fecha_sort_key)
                series_list.append(
                    {
                        "serie": serie_name,
                        "carpeta": sanitize_path_component(serie_name, for_file=True),
                        "partidos": partidos_sorted,
                    }
                )
            temporadas_list.append({"temporada": temp_id, "series": series_list})
        torneos_ordenados.append(
            {
                "torneo": entry["torneo"],
                "carpeta": entry["carpeta"],
                "temporadas": temporadas_list,
            }
        )

    try:
        write_json(
            INDEX_FILE,
            {"equipo": EQUIPO_OBJETIVO_DISPLAY, "torneos": torneos_ordenados},
        )
        print(f"\nÍndice escrito en {INDEX_FILE.relative_to(DATA_FECHAS_DIR.parent).as_posix()}")
    except OSError as exc:
        stats["errores"] += 1
        print(f"ERROR escribiendo index.json: {exc}", file=sys.stderr)

    print("\n--- Resumen ---")
    print(f"  Partidos listados:        {stats['partidos_listados']}")
    print(f"  Partidos OCC encontrados: {stats['partidos_occ']}")
    print(f"  Partidos descargados:     {stats['partidos_descargados']}")
    print(f"  Partidos ya existentes:   {stats['partidos_existentes']}")
    print(f"  Errores:                  {stats['errores']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
