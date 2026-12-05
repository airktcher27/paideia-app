# %% [markdown]
# # Tiempos de reacción por condición
# Datos simulados con la forma típica (sesgados a la derecha). Cuando tengas una base pública, cámbiala en la celda 1:
# `datos = pd.read_csv("https://…/archivo.csv")` (en la app nativa o con un enlace que permita descargar).

# %%
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
n = 200
datos = pd.DataFrame({
    "participante": np.repeat(np.arange(1, 21), n // 10),
    "condicion": np.tile(["congruente", "incongruente"], n),
})
base = np.where(datos["condicion"] == "congruente", 520, 590)
datos["tr"] = rng.lognormal(np.log(base), 0.25).round()

print(datos.head())

# %%
resumen = datos.groupby("condicion")["tr"].agg(["count", "mean", "median", "std"]).round(1)
print(resumen)

# %%
for cond, grupo in datos.groupby("condicion"):
    plt.hist(grupo["tr"], bins=30, alpha=0.6, label=cond)
plt.xlabel("Tiempo de reacción (ms)"); plt.ylabel("Ensayos"); plt.legend()
plt.title("Distribución por condición")
plt.show()

# %% [markdown]
# ## Para ti
# 1. ¿Por qué la media y la mediana no coinciden? ¿Cuál reportarías?
# 2. Calcula el efecto por participante (incongruente − congruente) y grafícalo.
