# Pruebas avanzadas sobre una búsqueda binaria

[![pipeline](https://github.com/Fram016/QA-UIDE/actions/workflows/pipeline.yml/badge.svg)](https://github.com/Fram016/QA-UIDE/actions/workflows/pipeline.yml)

Proyecto de la Evaluación en contacto con el docente de la asignatura Diseño de Pruebas, Control de Calidad y Mantenimiento (UIDE). Autor: Francisco Alfredo López Zambrano.

El objeto de prueba es la búsqueda binaria que desarrollé en las actividades autónomas AA1 y AA2. Sobre ella se construye un mini framework de pruebas encima de Jasmine, pruebas basadas en propiedades, de mutación y de contrato, métricas de calidad, pruebas combinatorias con ACTS, priorización con aprendizaje automático, un pipeline de GitHub Actions, una comparación entre pruebas sin código y con código, un modelo de confiabilidad y un dashboard con los resultados.

| Parte de la consigna | Qué se hizo | Dónde |
|---|---|---|
| Objeto de prueba | Búsqueda original de la AA2 y versión corregida | `src/busquedaOriginal.js`, `src/busqueda.js` |
| Parte 1, S1 | Mini framework: espías, generación de pruebas por tipos, integración | `src/framework/`, `spec/framework/`, ejemplo en `src/catalogo/` |
| Parte 1, S2 | Property-based (fast-check), mutación (StrykerJS), contrato (Pact) | `spec/propiedades.spec.js`, `stryker*.conf.json`, `spec/contrato/`, `pacts/` |
| Parte 1, S3 | Métricas: complejidad, pruebas inestables, tiempos, cobertura vs fallos sembrados | `scripts/metricas.js`, `fallos/` |
| Parte 2, S1 | Pruebas combinatorias (ACTS) con riesgo y priorización con scikit-learn | `scripts/combinatoria.js`, `datos/combinatoria/`, `analisis/aprendizaje.py` |
| Parte 2, S2 | Pipeline de 7 etapas con compuertas de calidad | `.github/workflows/pipeline.yml` |
| Parte 3, S1 | Codeless (Selenium IDE) vs Jasmine+jsdom vs Selenium WebDriver, estadística y ROI | `webapp/`, `comparacion/`, `scripts/medir.js`, `analisis/comparacion.py` |
| Parte 3, S2 | Confiabilidad con Goel–Okumoto y Musa–Okumoto (surpyval) | `analisis/confiabilidad.py`, `datos/sys1.csv`, `datos/confiabilidad/` |
| Dashboard | Gráficos con Chart.js sobre los JSON de `reports/` | `dashboard/`, `scripts/servirDashboard.js` |

Los resultados medidos están en `RESULTADOS-parte1.md` y `RESULTADOS-parte2-3.md`.

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Git | cualquiera reciente | Clonar el repositorio |
| Node.js y npm | 24 recomendado (el CI usa Node 24) | Todo lo que corre con `npm` |
| Python | 3.11 (el CI usa 3.11) | Aprendizaje, estadística y confiabilidad |
| Java | 8 o superior (probado en local con 1.8; el CI usa 17) | ACTS (`herramientas/acts.jar`) |
| Google Chrome | reciente | Solo para `npm run medir` (comparación web con Selenium) |

Si `java` no está en el PATH, se puede indicar el ejecutable con la variable `JAVA_BIN`.

## Instalación

1. Clonar el repositorio e instalar las dependencias de Node:

```bash
git clone https://github.com/Fram016/QA-UIDE.git
cd QA-UIDE
npm install
```

2. Crear el entorno virtual de Python e instalar `analisis/requirements.txt` (numpy, SciPy, scikit-learn, surpyval):

```bash
python -m venv analisis/.venv
```

Activarlo según la terminal:

```bash
# Windows, Git Bash
source analisis/.venv/Scripts/activate
# Windows, PowerShell
analisis\.venv\Scripts\Activate.ps1
# Linux / macOS
source analisis/.venv/bin/activate
```

Con el entorno activado:

```bash
pip install -r analisis/requirements.txt
```

3. Descargar ACTS Basic 1.0 (NIST). No va en el repositorio por su tamaño (unos 10 MB):

```bash
curl -sL -o herramientas/acts.jar "https://csrc.nist.gov/csrc/media/Projects/automated-combinatorial-testing-for-software/documents/acts_basic_1.0%203.jar"
```

Si `herramientas/acts.jar` no existe, `npm run combinatoria` no falla: usa los CSV que ACTS ya generó en `datos/combinatoria/`. Más detalle en `herramientas/LEEME.md`.

## Ejecución

Todos los comandos se corren desde la raíz del proyecto. Los tiempos son aproximados y salen de las corridas registradas en los archivos de resultados.

### Parte 1

| Comando | Qué hace | Tiempo | Salida |
|---|---|---|---|
| `npm test` | Suite principal con Jasmine (framework, legado, propiedades, tipos, integración) | segundos | consola |
| `npm run lint` | ESLint + eslint-plugin-sonarjs (en lugar de SonarQube) | segundos | consola |
| `npm run test:cobertura` | Cobertura con c8; falla si líneas < 95 % o ramas < 90 % | segundos | `coverage/` |
| `npm run test:mutacion` | StrykerJS dos veces: solo casos legado y suite completa | - | `reports/mutacion-legado.json`, `reports/mutacion-completa.json` y `.html` |
| `npm run test:contrato` | Pact: genera el contrato y lo verifica contra el servicio | segundos | `pacts/` |
| `npm run test:inestable` | Corre solo la demo de prueba inestable | segundos | consola |
| `npm run test:flaky` | flakeradar corre la suite principal 10 veces y lista las inestables | ~25 s | consola |
| `npm run test:flaky:demo` | Lo mismo sobre la demo inestable (debe marcar una) | - | consola |
| `npm run metricas` | Métricas de la Parte 1 | ~35 s | `reports/metricas.json` |

### Partes 2 y 3

| Comando | Qué hace | Tiempo | Salida |
|---|---|---|---|
| `npm run combinatoria` | ACTS con fuerza 2 y 3, riesgo y historial contra la versión corregida y los 7 fallos | segundos | `reports/combinatoria.json`, `reports/historial.csv` |
| `npm run medir` | Codeless vs Jasmine vs WebDriver, 30 corridas (necesita Chrome) | ~5 min | `reports/comparacion.json` |
| `npm run historial` | Stryker sobre todos los módulos e historial de fallas por módulo | ~5 min | `datos/confiabilidad/modulos.json` |
| `npm run pipeline` | Las etapas del workflow encadenadas con `&&` (se corta en la primera que falla); necesita el venv activado | ~40 s | consola y `reports/` |
| `npm run dashboard` | Sirve el dashboard | - | http://localhost:8080/dashboard/ |

Scripts de Python (con el venv activado):

| Comando | Necesita antes | Salida |
|---|---|---|
| `python analisis/aprendizaje.py` | `npm run combinatoria` | `reports/aprendizaje.json` |
| `python analisis/comparacion.py` | `npm run medir` | `reports/estadistica.json` |
| `python analisis/confiabilidad.py` | `datos/confiabilidad/modulos.json` (ya incluido; se regenera con `npm run historial`) | `reports/confiabilidad.json` |

### Orden recomendado para correr todo una vez

Primero los lentos, luego el resto, con el venv activado:

```bash
npm run historial
npm run medir
python analisis/comparacion.py
npm run test:mutacion
npm run metricas
npm run pipeline
npm run dashboard
```

`npm run pipeline` ya incluye lint, pruebas, cobertura, mutación de la suite completa, contrato, combinatoria, `aprendizaje.py` y `confiabilidad.py`.

### Dashboard

```bash
npm run dashboard
```

Abrir http://localhost:8080/dashboard/ en el navegador. Lee los JSON de `reports/`, que ya vienen en el repositorio, así que se puede ver sin correr nada antes. El puerto se cambia con la variable `PUERTO`.

## Integración continua

`.github/workflows/pipeline.yml` corre en cada push (y a mano con `workflow_dispatch`) sobre Ubuntu con Node 24, Python 3.11 y Java 17, y descarga ACTS. Tiene 7 etapas en orden: análisis estático (ESLint + SonarJS), pruebas unitarias (Jasmine), cobertura (c8, compuerta 95 % líneas y 90 % ramas), mutación (Stryker, compuerta de score 85 %), contrato (Pact), combinatoria + aprendizaje y confiabilidad. Si una etapa falla, las siguientes no corren. Al final sube los JSON de `reports/` como artefacto `reportes`. La etapa sin código (Selenium IDE) queda solo en local con `npm run medir`, porque necesita Chrome.

## Estructura del proyecto

```text
.github/workflows/   pipeline de GitHub Actions
analisis/            scripts de Python (aprendizaje, comparación, confiabilidad) y requirements.txt
comparacion/         los 6 escenarios web en Selenium IDE (.side), Jasmine+jsdom y WebDriver
dashboard/           página del dashboard y Chart.js en vendor/
datos/               entradas: modelo ACTS, riesgo, ROI, SYS1, historial por módulo
docs/capturas/       capturas del dashboard
fallos/              7 versiones de la búsqueda con fallos sembrados
herramientas/        lugar de acts.jar (ver LEEME.md)
pacts/               contrato generado por Pact
reports/             resultados en JSON y CSV que lee el dashboard
scripts/             scripts de Node (métricas, combinatoria, medición, dashboard, reportes)
spec/                pruebas Jasmine y su configuración en spec/support/
src/                 búsqueda binaria, mini framework, catálogo, cliente y servicio
webapp/              página web de prueba y sus fallos sembrados
```

## Herramientas y sustituciones

| La consigna pide | Se usa | Por qué |
|---|---|---|
| SonarQube | ESLint + eslint-plugin-sonarjs | Las mismas reglas de SonarJS sin montar un servidor |
| ACTS | ACTS Basic 1.0 (NIST) por línea de comandos | Es la versión gratuita; ignora restricciones ("Constraint Handling: Ignored") |
| TestCraft | Selenium IDE (.side) con selenium-side-runner | TestCraft fue adquirido por Perforce en 2020 y ya no se ofrece por separado |
| SMERFS / Frestimate | surpyval (Python), con Goel–Okumoto y Musa–Okumoto | SMERFS no corre en Windows de 64 bits y Frestimate es comercial |
