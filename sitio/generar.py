#!/usr/bin/env python3
"""Genera las páginas HTML de la web a partir de `sitio/paginas/*.html` (solo el contenido de cada una).

    python3 sitio/generar.py            # reescribe los .html de la raíz
    python3 sitio/generar.py --probar   # comprueba enlaces internos y anclas

Lo común está AQUÍ y en `estilo.css`, y se cambia una sola vez:
  - SITIO: entidad, correo, fecha, dirección del servicio de suscripción y menú.
  - plantilla(): cabecera, menú y pie de todas las páginas.
  - estilo.css: colores (variables al principio), fondo, marca de agua, formularios.
Cada fragmento empieza por líneas «clave: valor» (titulo, subtitulo, title, js) y una línea `---`; después, el HTML del
`<main>`. En el contenido se puede usar {{correo}}, {{web}}, {{actualizado}}.
"""
from __future__ import annotations

import re
import sys
from html import escape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PAGINAS = Path(__file__).resolve().parent / "paginas"

SITIO = {
    "entidad": "Equipo de Prevención Integral de Incendios Forestales · Pontevedra",
    "correo": "oficina.eprif@gmail.com",
    "web": "https://vrieraj.github.io/laoficina-backup",
    "actualizado": "10/12/2026",
    # Dirección de la aplicación web de Apps Script (Implementar › Gestionar implementaciones). Vacía = formularios
    # desactivados con aviso (la web puede publicarse antes de tener el servicio).
    "suscripcion": "https://script.google.com/macros/s/AKfycbzF58QUdWmULovX_R4CilJ2dNjNeHP1tCbF0RqZItQhAxvZQ9ZfJgSY_SxCPD-Xd5ITxQ/exec",
    # (archivo sin .html, texto del menú, ancla opcional)
    "menu": [("index", "La Oficina", ""), ("index", "La Oficina - backup", "#backup"), ("boletin", "Boletín semanal", ""),
             ("eprif", "Qué es el EPRIF", ""), ("privacidad", "Política de privacidad", "")],
}


def leer(ruta: Path) -> tuple[dict, str]:
    cab, _, cuerpo = ruta.read_text(encoding="utf-8").partition("\n---\n")
    meta = dict(m.groups() for m in re.finditer(r"^(\w+):\s*(.*)$", cab, re.M))
    return meta, cuerpo


def sustituir(texto: str) -> str:
    for k in ("correo", "web", "actualizado"):
        texto = texto.replace("{{" + k + "}}", SITIO[k])
    return texto


def plantilla(slug: str, meta: dict, cuerpo: str) -> str:
    menu = "".join(
        f'<a href="{"./" if f == "index" else f + ".html"}{ancla}"' + (' aria-current="page"' if f == slug and not ancla else "") + f">{escape(t)}</a>"
        for f, t, ancla in SITIO["menu"])
    scripts = "".join(f'<script src="{s.strip()}" defer></script>\n' for s in meta.get("js", "").split(",") if s.strip())
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="suscripcion" content="{escape(SITIO['suscripcion'])}">
<title>{escape(meta.get('title') or meta['titulo'])}</title>
<link rel="icon" href="img/logo_eprif_128.png" type="image/png">
<link rel="stylesheet" href="estilo.css">
{scripts}</head>
<body>
<div class="marca-agua" aria-hidden="true"></div>
<div class="hoja">
<header>
<div class="cabecera">
<img src="img/logo_eprif_128.png" alt="Logotipo EPRIF">
<div>
<p class="entidad">{escape(SITIO['entidad'])}</p>
<h1>{escape(meta['titulo'])}</h1>
<p class="subtitulo">{escape(meta.get('subtitulo', ''))}</p>
</div>
</div>
<div class="llama" aria-hidden="true"></div>
<nav>{menu}</nav>
</header>

<main class="cuerpo">
{sustituir(cuerpo).strip()}
</main>

<footer class="pie">
<span>EPRIF Pontevedra · <a href="mailto:{SITIO['correo']}">{SITIO['correo']}</a></span>
<span>Documento informativo · actualizado el {SITIO['actualizado']}</span>
</footer>
</div>
</body>
</html>
"""


def generar() -> list[str]:
    hechas = []
    for f in sorted(PAGINAS.glob("*.html")):
        meta, cuerpo = leer(f)
        (RAIZ / f.name).write_text(plantilla(f.stem, meta, cuerpo), encoding="utf-8")
        hechas.append(f.name)
    return hechas


def probar() -> int:
    """Enlaces internos (archivo y ancla) de las páginas generadas."""
    fallos = 0
    paginas = {p.name: p.read_text(encoding="utf-8") for p in RAIZ.glob("*.html")}
    for nombre, h in paginas.items():
        for href in re.findall(r'(?:href|src)="([^"]*)"', h):
            if re.match(r"(https?:|mailto:)", href) or not href:
                continue
            ruta, _, ancla = href.partition("#")
            destino = nombre if ruta == "" else ("index.html" if ruta == "./" else ruta)
            if not (RAIZ / destino).exists():
                print(f"{nombre}: falta {destino}")
                fallos += 1
            elif ancla and destino.endswith(".html") and f'id="{ancla}"' not in paginas.get(destino, ""):
                print(f"{nombre}: falta el ancla #{ancla} en {destino}")
                fallos += 1
    print("enlaces internos: " + ("todos bien" if not fallos else f"{fallos} fallo(s)"))
    return fallos


if __name__ == "__main__":
    if "--probar" in sys.argv:
        sys.exit(1 if probar() else 0)
    print("generadas:", ", ".join(generar()))
