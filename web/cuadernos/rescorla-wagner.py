# %% [markdown]
# # Rescorla-Wagner en Python
# El modelo dice que lo que aprendes en cada ensayo es proporcional a la **sorpresa**:
#
#     ΔV = α · β · (λ − ΣV)
#
# - V: fuerza asociativa de cada estímulo (cuánto predice el resultado)
# - α: qué tan llamativo es el estímulo; β: qué tan fuerte es el resultado (aquí van juntos como tasa de aprendizaje)
# - λ: el máximo que se puede aprender (1 si hay comida, 0 si no hay)
# - ΣV: lo que predicen juntos todos los estímulos presentes
#
# Ejecuta cada celda en orden (▶) y cambia los números para ver qué pasa.

# %%
import numpy as np
import matplotlib.pyplot as plt

def rescorla_wagner(ensayos, alfa=0.3, estimulos=("A",)):
    """ensayos: lista de (estímulos presentes, λ). Devuelve un dict estímulo → V después de cada ensayo."""
    V = {e: 0.0 for e in estimulos}
    historia = {e: [] for e in estimulos}
    for presentes, lam in ensayos:
        prediccion = sum(V[e] for e in presentes)
        error = lam - prediccion          # la sorpresa
        for e in presentes:
            V[e] += alfa * error
        for e in estimulos:
            historia[e].append(V[e])
    return historia

# %% [markdown]
# ## 1. Adquisición y extinción
# 30 ensayos de tono → comida (λ = 1) y luego 30 de tono solo (λ = 0).

# %%
ensayos = [(("A",), 1.0)] * 30 + [(("A",), 0.0)] * 30
for alfa in (0.1, 0.3, 0.6):
    h = rescorla_wagner(ensayos, alfa=alfa)
    plt.plot(h["A"], label=f"α = {alfa}")
plt.axvline(30, color="gray", ls="--", lw=1)
plt.xlabel("Ensayo"); plt.ylabel("V (fuerza asociativa)")
plt.title("Adquisición y extinción"); plt.legend()
plt.show()

# %% [markdown]
# ## 2. Bloqueo de Kamin
# Fase 1: A → comida. Fase 2: A + X → comida. Como A ya predice todo, no hay sorpresa y X casi no aprende.
# El grupo control recibe la fase 2 sin la fase 1.

# %%
fase1 = [(("A",), 1.0)] * 20
fase2 = [(("A", "X"), 1.0)] * 20
bloqueo = rescorla_wagner(fase1 + fase2, alfa=0.3, estimulos=("A", "X"))
control = rescorla_wagner(fase2, alfa=0.3, estimulos=("A", "X"))
print(f"V(X) con bloqueo: {bloqueo['X'][-1]:.2f}   V(X) control: {control['X'][-1]:.2f}")

plt.plot(range(20, 40), bloqueo["X"][20:], label="X con bloqueo")
plt.plot(range(20, 40), control["X"], label="X control")
plt.xlabel("Ensayo"); plt.ylabel("V(X)"); plt.title("Bloqueo de Kamin"); plt.legend()
plt.show()

# %% [markdown]
# ## Para ti
# 1. ¿Qué pasa con el bloqueo si en la fase 1 hay solo 3 ensayos?
# 2. Simula **sobreexpectativa**: entrena A → comida y B → comida por separado, luego A + B → comida.
#    ¿Qué le pasa a V(A) y V(B)? ¿Por qué el modelo lo predice?
# 3. Agrega ruido: que λ sea 1 solo en el 70 % de los ensayos (np.random.rand() < 0.7). ¿A qué valor llega V?
