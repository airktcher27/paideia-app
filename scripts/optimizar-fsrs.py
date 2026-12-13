#!/usr/bin/env python3
"""Calcula pesos de FSRS a la medida de tu memoria a partir del historial que descarga Paideia.

Desde Paideia 0.9 no hace falta: Ajustes → Repaso → «Ajustar a mi memoria» hace lo mismo dentro de la app.
Este script queda para comparar con el optimizador oficial (py-fsrs 6, FSRS-6, 21 pesos).

Uso:
  1. En Paideia: Ajustes → Repaso → «Retención por área y pesos propios» → Descargar historial de repasos.
  2. pip install "fsrs[optimizer]"        (una sola vez; trae PyTorch, pesa bastante)
  3. python scripts/optimizar-fsrs.py paideia-repasos-AAAA-MM-DD.csv
  4. Copia la línea de números que imprime y pégala en «Pesos propios» en los mismos Ajustes.

Con menos de unos 400 repasos el resultado no es confiable: el script lo avisa y no imprime pesos.
El CSV tiene las columnas card_id, review_time (milisegundos), review_rating (1 a 4),
review_state (0 nueva, 1 aprendiendo, 2 repaso, 3 reaprendiendo) y review_duration (milisegundos).
"""
import csv
import sys
from datetime import datetime, timezone

MINIMO = 400


def leer(ruta):
    with open(ruta, newline="", encoding="utf-8") as f:
        return [
            {
                "card": fila["card_id"],
                "t": int(float(fila["review_time"])),
                "nota": int(fila["review_rating"]),
                "ms": int(float(fila.get("review_duration") or 0)),
            }
            for fila in csv.DictReader(f)
            if fila.get("review_rating") in {"1", "2", "3", "4"}
        ]


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    filas = sorted(leer(sys.argv[1]), key=lambda x: (x["card"], x["t"]))
    print(f"{len(filas)} repasos de {len({x['card'] for x in filas})} tarjetas.")
    if len(filas) < MINIMO:
        print(f"Todavía son pocos (hacen falta unos {MINIMO}). Sigue con los pesos de fábrica.")
        sys.exit(0)
    try:
        from fsrs import Optimizer, Rating, ReviewLog
    except ImportError:
        print('Falta la librería: pip install "fsrs[optimizer]"')
        sys.exit(1)
    registros = [
        ReviewLog(
            card_id=abs(hash(x["card"])) % (2**53),
            rating=Rating(x["nota"]),
            review_datetime=datetime.fromtimestamp(x["t"] / 1000, tz=timezone.utc),
            review_duration=x["ms"] or None,
        )
        for x in filas
    ]
    try:
        # Sin «fsrs[optimizer]», py-fsrs trae un Optimizer de mentira que falla al crearlo (no al importarlo).
        optimizador = Optimizer(registros)
    except ImportError:
        print('Falta la librería: pip install "fsrs[optimizer]"')
        sys.exit(1)
    pesos = optimizador.compute_optimal_parameters()
    print("\nPesos propios (pégalos en Paideia):\n")
    print(", ".join(f"{w:.4f}" for w in pesos))
    try:
        retencion = optimizador.compute_optimal_retention(pesos)
        print(f"\nRetención sugerida para tu ritmo: {round(retencion * 100)} %")
    except Exception:
        pass


if __name__ == "__main__":
    main()
