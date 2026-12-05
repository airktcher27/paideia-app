# %% [markdown]
# # Recuperar α por máxima verosimilitud
# Si conocemos la tasa de aprendizaje con la que se generaron unos datos, ¿podemos recuperarla desde las respuestas?
# Simulamos a una persona que, en cada ensayo, predice si viene la recompensa (respuesta sí/no) según su V.

# %%
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(7)

def simular(alfa, n=120, p_recompensa=0.75, temperatura=6.0):
    V = 0.0
    recompensas, respuestas = [], []
    for _ in range(n):
        p_si = 1 / (1 + np.exp(-temperatura * (V - 0.5)))  # más V → más probable decir "sí"
        respuestas.append(rng.random() < p_si)
        r = float(rng.random() < p_recompensa)
        recompensas.append(r)
        V += alfa * (r - V)
    return np.array(recompensas), np.array(respuestas)

def log_verosimilitud(alfa, recompensas, respuestas, temperatura=6.0):
    V, ll = 0.0, 0.0
    for r, s in zip(recompensas, respuestas):
        p_si = 1 / (1 + np.exp(-temperatura * (V - 0.5)))
        ll += np.log(p_si if s else 1 - p_si)
        V += alfa * (r - V)
    return ll

# %%
alfa_real = 0.25
recompensas, respuestas = simular(alfa_real)
alfas = np.linspace(0.01, 0.99, 99)
lls = [log_verosimilitud(a, recompensas, respuestas) for a in alfas]
mejor = alfas[int(np.argmax(lls))]
print(f"α real: {alfa_real}   α estimada: {mejor:.2f}")

plt.plot(alfas, lls)
plt.axvline(alfa_real, color="gray", ls="--", label="real")
plt.axvline(mejor, color="C1", label="estimada")
plt.xlabel("α"); plt.ylabel("log-verosimilitud"); plt.legend(); plt.title("Búsqueda en rejilla")
plt.show()

# %% [markdown]
# ## Recuperación de parámetros
# Repite con muchas α reales. Si el modelo se puede identificar, los puntos caen cerca de la diagonal.

# %%
reales = rng.uniform(0.05, 0.9, 30)
estimadas = []
for a in reales:
    rec, resp = simular(a)
    estimadas.append(alfas[int(np.argmax([log_verosimilitud(x, rec, resp) for x in alfas]))])
plt.scatter(reales, estimadas)
plt.plot([0, 1], [0, 1], color="gray", ls="--")
plt.xlabel("α real"); plt.ylabel("α estimada"); plt.title("¿Se recupera α?")
plt.show()
print("Correlación:", round(float(np.corrcoef(reales, estimadas)[0, 1]), 2))

# %% [markdown]
# ## Para ti
# 1. Baja n a 40 ensayos. ¿Qué le pasa a la recuperación? (Esto es lo que dice Wilson y Collins, 2019, regla 5.)
# 2. ¿Y si la temperatura es 1? ¿Por qué las respuestas casi aleatorias no dejan ver α?
