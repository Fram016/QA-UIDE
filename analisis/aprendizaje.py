# Aprender de ejecuciones previas: con el historial de los fallos viejos predigo qué casos van a fallar con fallos nuevos.
# Uso: python analisis/aprendizaje.py  (antes: npm run combinatoria)  ->  reports/aprendizaje.json
import csv
import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.preprocessing import OneHotEncoder

RAIZ = Path(__file__).resolve().parent.parent
FACTORES = ["tamano", "orden", "duplicados", "posicion", "tipoValor"]

# Leemos el historial (una fila por caso y versión) y sacamos la versión corregida, que no tiene fallos que buscar
with open(RAIZ / "reports/historial.csv", encoding="utf-8") as f:
    filas = [fila for fila in csv.DictReader(f) if fila["version"] != "corregida"]
versiones = sorted({fila["version"] for fila in filas})

# "Ejecuciones previas" = los 4 primeros fallos; los 3 últimos hacen de versiones nuevas que nunca vio (holdout)
viejas, nuevas = versiones[:4], versiones[4:]
entrenamiento = [f for f in filas if f["version"] in viejas]
prueba = [f for f in filas if f["version"] in nuevas]

# Convertimos cada factor a columnas 0/1 (one-hot) para que el modelo los entienda
codificador = OneHotEncoder(handle_unknown="ignore")
codificador.fit([[f[c] for c in FACTORES] for f in filas])
def matriz(datos):
    return codificador.transform([[f[c] for c in FACTORES] for f in datos])

# Regresión logística: da la probabilidad de que un caso falle según sus factores
modelo = LogisticRegression(max_iter=1000)
modelo.fit(matriz(entrenamiento), [int(f["fallo"]) for f in entrenamiento])

y_real = [int(f["fallo"]) for f in prueba]
probabilidad = modelo.predict_proba(matriz(prueba))[:, 1]
exactitud = accuracy_score(y_real, probabilidad >= 0.5)
auc = roc_auc_score(y_real, probabilidad)
# Ojo: si casi todo es 0, decir siempre "no falla" ya da mucha exactitud; por eso comparo con esa línea base
linea_base = 1 - np.mean(y_real)

# APFD: qué tan rápido un orden encuentra los fallos (1 = de una, cerca de 0 = al final)
casos = {}
for f in filas:
    casos.setdefault(int(f["id"]), {"fila": f, "detecta": set()})
    if f["fallo"] == "1":
        casos[int(f["id"])]["detecta"].add(f["version"])

def apfd(orden, fallos):
    n, m = len(orden), len(fallos)
    # TF = posición del primer caso que encuentra cada fallo (si ninguno lo encuentra, cuento n + 1)
    tf = [next((i + 1 for i, c in enumerate(orden) if v in casos[c]["detecta"]), n + 1) for v in fallos]
    return 1 - sum(tf) / (n * m) + 1 / (2 * n)

ids = sorted(casos)
combinatoria = json.loads((RAIZ / "reports/combinatoria.json").read_text(encoding="utf-8"))
orden_generacion = ids
orden_riesgo = combinatoria["t3"]["ordenPorRiesgo"]
prob_caso = modelo.predict_proba(matriz([casos[c]["fila"] for c in ids]))[:, 1]
orden_aprendido = [c for _, c in sorted(zip(-prob_caso, ids))]

resultado = {
    "modelo": "LogisticRegression (scikit-learn), factores en one-hot",
    "entrenamiento": {"versiones": viejas, "filas": len(entrenamiento)},
    "holdout": {"versiones": nuevas, "filas": len(prueba), "fallan": int(sum(y_real))},
    "exactitud": round(exactitud, 3), "lineaBaseSiempreNoFalla": round(linea_base, 3), "auc": round(auc, 3),
    "apfdHoldout": {
        "generacion": round(apfd(orden_generacion, nuevas), 3),
        "riesgo": round(apfd(orden_riesgo, nuevas), 3),
        "aprendido": round(apfd(orden_aprendido, nuevas), 3),
    },
    "apfdTodosLosFallos": {
        "generacion": round(apfd(orden_generacion, versiones), 3),
        "riesgo": round(apfd(orden_riesgo, versiones), 3),
    },
    "primeros10Aprendido": orden_aprendido[:10],
}
(RAIZ / "reports/aprendizaje.json").write_text(json.dumps(resultado, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"exactitud={resultado['exactitud']} (linea base {resultado['lineaBaseSiempreNoFalla']}) AUC={resultado['auc']}")
print("APFD holdout:", resultado["apfdHoldout"])
