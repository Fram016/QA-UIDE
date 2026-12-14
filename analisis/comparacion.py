# Estadística de la comparación codeless vs código, más el ROI estimado a 6 meses.
# Uso: python analisis/comparacion.py  (antes: npm run medir)  ->  reports/estadistica.json
import json
from itertools import combinations
from pathlib import Path

import numpy as np
from scipy import stats

RAIZ = Path(__file__).resolve().parent.parent
datos = json.loads((RAIZ / "reports/comparacion.json").read_text(encoding="utf-8"))
roi = json.loads((RAIZ / "datos/comparacion/roi.json").read_text(encoding="utf-8"))
tiempos = {h: np.array(v) / 1000 for h, v in datos["tiempos"].items()}  # a segundos
nombres = list(tiempos)

# 1. Descriptiva y normalidad (Shapiro-Wilk: si p < 0.05 no es normal)
descriptiva = {h: {"media": t.mean(), "mediana": float(np.median(t)), "varianza": t.var(ddof=1),
                   "desviacion": t.std(ddof=1), "shapiroP": stats.shapiro(t).pvalue} for h, t in tiempos.items()}
todas_normales = all(d["shapiroP"] >= 0.05 for d in descriptiva.values())

# 2. Hipótesis H0: las 3 herramientas tardan lo mismo. ANOVA si todo es normal, si no Kruskal-Wallis
if todas_normales:
    prueba, global_ = "ANOVA de un factor", stats.f_oneway(*tiempos.values())
else:
    prueba, global_ = "Kruskal-Wallis", stats.kruskal(*tiempos.values())

# Por pares, con corrección de Bonferroni (multiplico p por el número de comparaciones)
pares = {}
for a, b in combinations(nombres, 2):
    r = stats.ttest_ind(tiempos[a], tiempos[b], equal_var=False) if todas_normales else stats.mannwhitneyu(tiempos[a], tiempos[b])
    pares[f"{a} vs {b}"] = min(1.0, r.pvalue * 3)

# 3. Varianza: Levene prueba si las varianzas son iguales
levene = stats.levene(*tiempos.values())

# 4. Correlación: ¿el tiempo cambia con el número de corrida? (Spearman, por calentamiento o caché)
correlacion = {h: stats.spearmanr(np.arange(1, len(t) + 1), t) for h, t in tiempos.items()}

# 5. ROI a 6 meses (ESTIMACIÓN con los supuestos de datos/comparacion/roi.json)
def calcular_roi(h):
    meses, costo_hora = roi["meses"], roi["costoHoraUSD"]
    minutos_auto = descriptiva[h]["media"] / 60
    # Ahorro: lo que me ahorro de probar a mano en cada ejecución
    ahorro = meses * roi["ejecucionesPorMes"] * (roi["minutosPruebaManual"] - minutos_auto) / 60 * costo_hora
    # Mantenimiento: por cada cambio de UI toco las líneas con localizadores
    localizadores = datos["mantenibilidad"][h]["lineasConLocalizadorResultado"]
    mantenimiento = meses * roi["cambiosUIporMes"] * localizadores * roi["minutosPorLocalizador"] / 60 * costo_hora
    licencias = meses * roi["licenciaMensualUSD"][h]
    # Punto de equilibrio: horas de desarrollo máximas para que el ROI no sea negativo
    equilibrio = (ahorro - mantenimiento - licencias) / costo_hora
    horas = roi["horasDesarrollo"][h]
    valor_roi = None
    if horas:
        costo = horas * costo_hora + mantenimiento + licencias
        valor_roi = (ahorro - costo) / costo
    return {"ahorroUSD": ahorro, "mantenimientoUSD": mantenimiento, "horasEquilibrio": equilibrio, "roi": valor_roi}

# 4 cifras significativas (así un p muy chico no sale como 0.0)
redondear = lambda x: None if x is None else float(f"{float(x):.4g}")
resultado = {
    "descriptivaSegundos": {h: {k: redondear(v) for k, v in d.items()} for h, d in descriptiva.items()},
    "todasNormales": todas_normales,
    "pruebaGlobal": {"nombre": prueba, "estadistico": redondear(global_.statistic), "p": redondear(global_.pvalue)},
    "paresBonferroniP": {k: redondear(v) for k, v in pares.items()},
    "levene": {"estadistico": redondear(levene.statistic), "p": redondear(levene.pvalue)},
    "spearmanCorridaVsTiempo": {h: {"rho": redondear(c.statistic), "p": redondear(c.pvalue)} for h, c in correlacion.items()},
    "deteccion": datos["deteccion"], "mantenibilidad": datos["mantenibilidad"],
    "roiEstimado": {h: {k: redondear(v) for k, v in calcular_roi(h).items()} for h in nombres},
}
(RAIZ / "reports/estadistica.json").write_text(json.dumps(resultado, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(resultado, indent=2, ensure_ascii=False))
