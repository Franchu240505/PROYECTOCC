"""Utilidades compartidas para los scrapers de Liga Universitaria."""

from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import urlencode

import requests

DEPORTE = "FÚTBOL"

# Solo se procesan estos torneos. La clave es el nombre normalizado (sin acentos,
# espacios ni guiones, en mayúsculas) y el valor es el nombre de la carpeta canónica.
ALLOWED_TORNEOS: dict[str, str] = {
    "MAYORESMASCULINO": "Primera",
    "RESERVA": "RESERVA",
    "SUB20": "Sub_20",
}

# Override del campo `torneo` que se escribe dentro de los JSON de salida.
TORNEO_DISPLAY_OVERRIDE: dict[str, str] = {
    "MAYORESMASCULINO": "PRIMERA",
    "SUB20": "SUB20",
}

REQUEST_TIMEOUT = 30
DEFAULT_USER_AGENT = "liga-scraper/1.0"

INVALID_FS_CHARS = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def strip_accents(s: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c)
    )


def normalize_torneo_key(name: str) -> str:
    """Clave de comparación: ASCII, mayúsculas y sin espacios/guiones."""
    return re.sub(r"[\s\-_]+", "", strip_accents(name)).upper()


def torneo_folder(name: str) -> str | None:
    """Devuelve la carpeta canónica para un torneo permitido o None si está filtrado."""
    return ALLOWED_TORNEOS.get(normalize_torneo_key(name))


def torneo_display(name: str) -> str:
    """Nombre que se escribirá en el JSON (override si aplica)."""
    return TORNEO_DISPLAY_OVERRIDE.get(normalize_torneo_key(name), name)


def sanitize_path_component(name: str, for_file: bool = False) -> str:
    """Convierte un nombre arbitrario a un componente de ruta seguro y portátil."""
    base = strip_accents(name).strip()
    base = base.replace('"', "").replace("'", "")
    base = INVALID_FS_CHARS.sub("_", base)
    base = re.sub(r"\s+", "_", base)
    base = re.sub(r"_+", "_", base).strip("._")
    if not base:
        base = "sin_nombre"
    if for_file and len(base) > 180:
        base = base[:180].rstrip("._")
    return base


def unique_path(directory: Path, stem: str, suffix: str = ".json") -> Path:
    candidate = directory / f"{stem}{suffix}"
    i = 2
    while candidate.exists():
        candidate = directory / f"{stem}_{i}{suffix}"
        i += 1
    return candidate


def extract_name(item: Any, preferred_keys: Iterable[str] = ()) -> str | None:
    """Extrae un nombre legible desde un string o dict de la API."""
    if item is None:
        return None
    if isinstance(item, str):
        return item.strip() or None
    if isinstance(item, (int, float)):
        return str(item)
    if isinstance(item, dict):
        for key in preferred_keys:
            if key in item and item[key] not in (None, ""):
                return str(item[key]).strip()
        for key in ("nombre", "descripcion", "descripción", "label", "value"):
            if key in item and item[key] not in (None, ""):
                return str(item[key]).strip()
        for v in item.values():
            if isinstance(v, str) and v.strip():
                return v.strip()
    return None


def as_list(payload: Any, candidate_keys: Iterable[str] = ()) -> list[Any]:
    """Normaliza la respuesta a una lista. Si es un dict con 'error' devuelve []."""
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        if "error" in payload and len(payload) == 1:
            return []
        for key in candidate_keys:
            if isinstance(payload.get(key), list):
                return payload[key]
        for v in payload.values():
            if isinstance(v, list):
                return v
    return []


def deporte_matches_futbol(value: Any) -> bool:
    name = extract_name(value, preferred_keys=("deporte", "nombre"))
    if not name:
        return False
    return strip_accents(name).strip().upper() == "FUTBOL"


def first_divisional(series: list[str]) -> str | None:
    for s in series:
        if "DIVISIONAL" in strip_accents(s).upper():
            return s
    return None


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def make_session(user_agent: str = DEFAULT_USER_AGENT) -> requests.Session:
    s = requests.Session()
    s.headers.update({"User-Agent": user_agent, "Accept": "application/json, */*"})
    return s


def http_get_json(
    session: requests.Session,
    base_url: str,
    params: dict[str, str],
    timeout: int = REQUEST_TIMEOUT,
) -> Any:
    """GET con `urlencode` y parseo JSON. Lanza si HTTP != 200 o JSON inválido."""
    query = urlencode(params, encoding="utf-8")
    url = f"{base_url}?{query}"
    resp = session.get(url, timeout=timeout)
    resp.raise_for_status()
    text = resp.text.strip()
    return json.loads(text) if text else None
