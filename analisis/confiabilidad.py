# Confiabilidad con surpyval: Goel-Okumoto y Musa-Okumoto ya vienen hechos ahí, yo solo les paso los tiempos de falla.
# Datos: SYS1 de Musa (histórico público) y el historial de fallas por módulo (mutantes detectados por prueba).
# Uso: python analisis/confiabilidad.py  ->  reports/confiabilidad.json
import json
from pathlib import Path

import numpy as np
from surpyval.recurrent.parametric import GoelOkumoto, MusaOkumoto

RAIZ = Path(__file__).resolve().parent.parent
MODELOS = {"goel_okumoto": GoelOkumoto, "musa_okumoto": MusaOkumoto}
NO_AJUSTA = "no ajusta (sin crecimiento de confiabilidad)"
num = lambda v: float(np.ravel(v)[0])  # surpyval devuelve arreglos; con esto saco el número

# surpyval ajusta cada modelo por máxima verosimilitud; me quedo con el de menor AIC.
# Ojo: si los datos no muestran crecimiento de confiabilidad, surpyval lanza ValueError y ese modelo no ajusta.
def ajustar(tiempos, T):
    ajustes = {}
    for nombre, Modelo in MODELOS.items():
        try:
            ajustes[nombre] = Modelo.fit(tiempos, tr=T)
        except ValueError:
            pass
    return ajustes, (min(ajustes, key=lambda k: ajustes[k].aic()) if ajustes else None)

# Validación: ajusto con el primer 80 % de las fallas y predigo cuántas caen hasta el final observado
def validar(tiempos, T):
    corte = int(len(tiempos) * 0.8)
    ajustes, mejor = ajustar(tiempos[:corte], tiempos[corte - 1])
    r = {"fallasAjuste": corte, "realesHoldout": len(tiempos) - corte, "modelo": mejor or NO_AJUSTA}
    if mejor:
        r["predichasHoldout"] = round(num(ajustes[mejor].cif(T)) - num(ajustes[mejor].cif(tiempos[corte - 1])), 2)
        r["errorRelativo"] = round(abs(r["predichasHoldout"] - r["realesHoldout"]) / r["realesHoldout"], 3)
    return r

def resumen(tiempos, T, futuro):
    ajustes, mejor = ajustar(tiempos, T)
    r = {"fallasObservadas": len(tiempos), "T": float(T), "mejorModelo": mejor or NO_AJUSTA, "validacion": validar(tiempos, T),
         "modelos": {k: {"params": [round(float(p), 6) for p in a.params], "aic": round(float(a.aic()), 2)} for k, a in ajustes.items()}}
    if mejor:
        m = ajustes[mejor]
        r.update(intensidadFinal=num(m.iif(T)), fallasEsperadasProximas=round(num(m.cif(T + futuro)) - num(m.cif(T)), 2),
                 curva={"t": np.linspace(0, T + futuro, 30).round(2).tolist(), "modelo": [round(num(m.cif(t)), 2) for t in np.linspace(0, T + futuro, 30)],
                        "observadoT": [float(x) for x in tiempos]})
    return r

# ---------- 1. Datos históricos: SYS1 (tiempo acumulado en segundos) ----------
t_sys1 = np.loadtxt(RAIZ / "datos/sys1.csv", delimiter=",", comments="#", skiprows=5)[:, 2]
resultado = {"sys1": resumen(t_sys1, t_sys1[-1], futuro=10000), "modulos": {}}

# ---------- 2. Por módulo: tiempo = número de prueba en que se detectó cada mutante ----------
historial = json.loads((RAIZ / "datos/confiabilidad/modulos.json").read_text(encoding="utf-8"))
perfil = json.loads((RAIZ / "datos/confiabilidad/perfil-uso.json").read_text(encoding="utf-8"))
for modulo, d in historial["modulos"].items():
    r = resumen(np.array(d["tiemposDeteccion"], dtype=float) - 0.5, historial["totalPruebas"], futuro=20)  # -0.5: cae "durante" la prueba
    r.update({"complejidad": d["complejidad"], "mutantes": d["mutantes"], "uso": perfil[modulo]})
    r.pop("curva", None)  # la curva solo la dibujo para SYS1
    resultado["modulos"][modulo] = r
# Riesgo integrado = intensidad del modelo x uso x complejidad relativa (solo los módulos que sí ajustan)
cc_total = sum(m["complejidad"] for m in resultado["modulos"].values())
for m in resultado["modulos"].values():
    m["riesgoIntegrado"] = m["intensidadFinal"] * m["uso"] * m["complejidad"] / cc_total if "intensidadFinal" in m else None
total = sum(m["riesgoIntegrado"] or 0 for m in resultado["modulos"].values())
for m in resultado["modulos"].values():
    m["riesgoRelativo"] = round(m["riesgoIntegrado"] / total, 3) if m["riesgoIntegrado"] is not None else None

(RAIZ / "reports/confiabilidad.json").write_text(json.dumps(resultado, indent=2, ensure_ascii=False), encoding="utf-8")
for nombre, r in [("SYS1", resultado["sys1"])] + list(resultado["modulos"].items()):
    print(f"{nombre}: n={r['fallasObservadas']} mejor={r['mejorModelo']} aic={ {k: v['aic'] for k, v in r['modelos'].items()} } "
          f"proximas={r.get('fallasEsperadasProximas')} validacion={r['validacion']} riesgoRelativo={r.get('riesgoRelativo')}")
