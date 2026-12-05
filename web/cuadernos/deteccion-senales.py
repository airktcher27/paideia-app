# %% [markdown]
# # Detección de señales en ruedas de reconocimiento
# Cada testigo siente una "familiaridad" con cada cara. Si el culpable está, su familiaridad viene de una normal
# con media d′; si no, todas vienen de una normal con media 0. El testigo señala si supera su criterio.

# %%
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(3)

def rueda(d_prima, criterio, culpable_presente, n=5000, caras=6):
    fam = rng.normal(0, 1, (n, caras))
    if culpable_presente:
        fam[:, 0] += d_prima
    mejor = fam.max(axis=1)
    elige = mejor > criterio
    acierta = elige & (fam.argmax(axis=1) == 0) if culpable_presente else np.zeros(n, bool)
    return elige.mean(), acierta.mean()

# %%
for d in (0.5, 1.0, 2.0):
    criterios = np.linspace(-1, 4, 40)
    aciertos = [rueda(d, c, True)[1] for c in criterios]
    falsas = [rueda(d, c, False)[0] / 6 for c in criterios]  # sospechoso inocente: 1 de 6 caras
    plt.plot(falsas, aciertos, label=f"d′ = {d}")
plt.plot([0, 1/6], [0, 1/6], color="gray", ls="--")
plt.xlabel("Identificaciones de inocentes"); plt.ylabel("Identificaciones del culpable")
plt.title("Curvas ROC de ruedas de reconocimiento"); plt.legend()
plt.show()

# %% [markdown]
# ## Para ti
# 1. ¿Qué hace un criterio más estricto (instrucción "el culpable puede no estar")? Muévete sobre la curva.
# 2. Busca qué dicen Wixted y Wells (2017) sobre la confianza del testigo y relaciónalo con el criterio.
