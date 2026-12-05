# %% [markdown]
# # 10 000 lanzamientos sin bucles
# Con NumPy las operaciones se hacen sobre arreglos completos: más corto y mucho más rápido que un `for`.

# %%
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng()
lanzamientos = rng.integers(1, 7, size=10_000)
valores, conteos = np.unique(lanzamientos, return_counts=True)
print(dict(zip(valores.tolist(), (conteos / conteos.sum()).round(3).tolist())))

# %%
dos = rng.integers(1, 7, size=(10_000, 2)).sum(axis=1)
plt.hist(dos, bins=np.arange(1.5, 13.5, 1), rwidth=0.9)
plt.xlabel("Suma de dos dados"); plt.ylabel("Veces"); plt.title("¿Por qué el 7 sale más?")
plt.show()

# %% [markdown]
# ## Para ti
# 1. ¿Cuántos lanzamientos hacen falta para que la frecuencia del 6 esté a menos de 0.01 de 1/6?
# 2. Simula un dado cargado (p = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5]) con `rng.choice`.
