# Resultados Partes 2 y 3 (medidos)

Corridas reales en Windows 11, Node 24.20.0, Python 3.11.9 (numpy 2.4.6, SciPy 1.17.1, scikit-learn 1.9.1, surpyval 0.32), Java 1.8.0_401, Chrome 158. Lo que depende del azar o de la máquina (tiempos) cambia un poco entre corridas.

## P2 S1 Pruebas combinatorias con ACTS

- Modelo (`datos/combinatoria/modelo-acts.txt`): tamaño (vacía, uno, pocos, muchos), orden (ascendente, desordenada), duplicados (sí, no), posición del valor (primero, medio, último, ausente menor/mayor/entre) y tipo del valor (entero, decimal, texto, indefinido, NaN, nulo). Todas las combinaciones serían 4 x 2 x 2 x 6 x 6 = 576.
- ACTS Basic 1.0 (`java -Ddoi=N -Doutput=csv -Dcheck=on -jar acts.jar`), algoritmo IPOG, cobertura verificada ("Coverage has been verified!"):
  - Fuerza 2 (pares): 36 casos, 152 pares cubiertos.
  - Fuerza 3 (tríos): 144 casos.
- Limitación: ACTS Basic ignora las restricciones ("Constraint Handling: Ignored"), así que puede salir "lista de un elemento con duplicados". En `combinatoria.js` esos casos quedan sin duplicar.
- Riesgo de cada caso = suma de probabilidad x impacto de sus valores (`datos/combinatoria/riesgo.json`, supuestos míos). Los 5 de mayor riesgo en t=2: #16, #5, #28, #34, #4 (riesgo 7.4 el primero).

`npm run combinatoria`: casos que fallan por versión.

| Versión | t=2 (36 casos) | t=3 (144 casos) |
|---|---|---|
| corregida | 0 | 0 |
| f1 while menor | 0 | 2 |
| f2 posición + 1 | 1 | 6 |
| f3 sin lista vacía | 8 | 36 |
| f4 fin corto | 0 | 2 |
| f5 sin nulo | 5 | 18 |
| f6 sin número | 13 | 54 |
| f7 dirección invertida | 0 | 2 |

- Con pares se escapan 3 de 7 fallos (f1, f4, f7). Esos solo aparecen con tres factores juntos (lista ordenada + valor entero + que esté en la punta), por eso t=3 los encuentra todos. Es la idea de Kuhn: algunos fallos necesitan interacciones de más de 2 factores.

### Aprendizaje (`analisis/aprendizaje.py`)

- Historial: 144 casos t=3 x 7 fallos = 1008 filas. Entrené con f1–f4 (576 filas, las "ejecuciones previas") y probé con f5–f7 (432 filas, 74 fallan), que el modelo nunca vio.
- Regresión logística con los factores en one-hot: exactitud 0.822, pero decir siempre "no falla" ya da 0.829. AUC = 0.294, o sea **peor que al azar** (0.5).
- APFD en los fallos nuevos (más alto = encuentra antes): orden de generación 0.922, orden por riesgo 0.730, orden aprendido 0.698. Con los 7 fallos: generación 0.914, riesgo 0.631.
- Lectura honesta: aquí el aprendizaje no sirvió. Los fallos viejos (casi todos de lógica, con valores enteros) no se parecen a los nuevos (validaciones de null y de tipo), así que el modelo aprendió lo contrario de lo que hacía falta. Además, el orden de ACTS ya es muy bueno porque los primeros casos de IPOG cubren muchas combinaciones de una vez. Mi tabla de riesgo tampoco ayudó: le di mucho peso a "lista de un elemento", y en una lista vacía la búsqueda ni llega a revisar el valor.

## P2 S2 Pipeline

El pipeline es `.github/workflows/pipeline.yml` (GitHub Actions). Corre en cada `push` y también a mano (`workflow_dispatch`), en un solo job `pruebas` sobre Ubuntu con Node 24, Python 3.11 y Java 17, y descarga ACTS. Tiene 7 etapas y cada una es un `step`: si uno falla, GitHub no corre los siguientes (eso es la compuerta de calidad). Al final sube los JSON de `reports/` como artefacto `reportes`. Localmente, `npm run pipeline` encadena los mismos comandos con `&&`. Corrida local con el venv activado: **ok** en las 7, 38 s en total.

| Etapa | Compuerta | Resultado local |
|---|---|---|
| ESLint + SonarJS | 0 errores | 0 problemas |
| Jasmine | 0 fallos | 52 specs, 0 failures |
| c8 | líneas ≥ 95 %, ramas ≥ 90 % (en `test:cobertura`) | 100 % y 98.9 % |
| StrykerJS | score ≥ 85 (`thresholds.break`) | 92.68 |
| Pact | contrato verificado | 4 specs, 0 failures |
| ACTS + aprendizaje | la versión corregida no falla ningún caso | 0 fallos en t=2 y t=3 |
| Confiabilidad (surpyval) | el script termina | termina con código 0 |

- La compuerta sí corta: `npx c8 --check-coverage --branches=99 --include=src/** --exclude=src/busquedaOriginal.js jasmine --config=spec/support/jasmine.json` pasa las 52 specs pero sale con código 1 y "ERROR: Coverage for branches (98.9%) does not meet global threshold (99%)".
- La etapa sin código (Selenium IDE) queda fuera del workflow: necesita Chrome y la página levantada, así que la corro solo local con `npm run medir` (6 de 6 escenarios).
- En GitHub Actions el job `pruebas` pasa las 7 etapas y deja el artefacto `reportes`.
- La etapa de confiabilidad usa `datos/confiabilidad/modulos.json` ya guardado. Regenerarlo (`npm run historial`) tarda unos 5 min y no lo metí al pipeline.

## P3 S1 Codeless vs código

Misma página (`webapp/`) y los mismos 6 escenarios (valor en el medio, primero, último, ausente, lista vacía, valor en texto):

- Codeless: `comparacion/codeless/busqueda.side` en formato Selenium IDE. Lo escribí en ese formato (no lo grabé con la extensión) y lo corro con el motor de selenium-side-runner 4.0.13.
- Jasmine propio: jsdom 31.2.0.
- Híbrido: selenium-webdriver 4.51.0 con Chrome headless.

Problema encontrado: el comando `selenium-side-runner` arma la llamada a Jest con `shell: true` y se rompe con espacios en la ruta ("Cannot find module 'C:\Users\...\Semestre'"). Con la ruta corta 8.3 tampoco sirve: Jest resuelve la ruta real y dice "No tests found". Por eso `scripts/correrSide.js` hace la misma llamada a Jest del runner pero sin shell. Agregué `--forceExit` porque Jest se quedaba unos 30 s esperando al terminar.

`npm run medir`: 30 vueltas intercaladas (el orden rota en cada vuelta). Las 90 corridas sin fallos sembrados pasaron.

| | Codeless (.side) | Jasmine + jsdom | WebDriver |
|---|---|---|---|
| Media (s) | 5.783 | 1.089 | 1.497 |
| Mediana (s) | 5.686 | 1.079 | 1.493 |
| Desviación (s) | 0.2949 | 0.05155 | 0.04066 |
| Varianza (s²) | 0.08695 | 0.002657 | 0.001653 |
| Shapiro–Wilk p | 1.6e-6 | 2.5e-5 | 0.292 |
| Fallos web detectados (de 4) | 4 | 4 | 4 |
| Líneas de prueba (no vacías) | 297 (JSON del .side) | 59 | 62 |
| Líneas que cambian si renombro `#resultado` | 6 | 1 | 1 |

- Normalidad: codeless y Jasmine no son normales (p < 0.05), así que usé **Kruskal–Wallis**: H = 79.13, p = 6.6e-18. Por pares (Mann–Whitney con Bonferroni) todos los p salen alrededor de 9e-11. Las tres herramientas tardan distinto.
- Varianza: Levene = 8.379, p = 0.00047. Las varianzas no son iguales; codeless es la más variable.
- Correlación (Spearman, número de corrida vs tiempo): codeless ρ = 0.244 (p = 0.194), Jasmine ρ = 0.088 (p = 0.643), WebDriver ρ = 0.237 (p = 0.208). No hay tendencia significativa, o sea no se fue haciendo más lento ni más rápido.
- Detección: las 3 encuentran los 4 fallos web (`webapp/fallos/`). Con escenarios iguales detectan lo mismo; la diferencia está en el tiempo y en el mantenimiento.
- Mantenibilidad: en el .side el localizador `id=resultado` se repite en cada prueba (6 lugares). En Jasmine y WebDriver está una sola vez dentro de `buscarEnPagina`.

### ROI a 6 meses (ESTIMACIÓN)

Supuestos en `datos/comparacion/roi.json`: 10 USD/h, 40 ejecuciones al mes, 6 min de prueba manual, 2 cambios de UI al mes, 5 min por localizador, licencias en 0. Horas de desarrollo de los 6 escenarios (**estimación mía como autor, referencial, no medida**): Selenium IDE 0.6 h (35 min), Jasmine + jsdom 0.75 h (45 min), Selenium WebDriver 1.25 h (75 min). Con eso `analisis/comparacion.py` calcula el ROI, y también el punto de equilibrio: cuántas horas de desarrollo como máximo para que el ROI no salga negativo.

| | Codeless | Jasmine | WebDriver |
|---|---|---|---|
| Horas de desarrollo (estimadas) | 0.6 | 0.75 | 1.25 |
| Ahorro 6 meses (USD) | 236.1 | 239.3 | 239.0 |
| Mantenimiento 6 meses (USD) | 60 | 10 | 10 |
| Costo total (USD) | 66 | 17.5 | 22.5 |
| ROI | 2.578 | 12.67 | 9.622 |
| Horas de equilibrio | 17.61 | 22.93 | 22.9 |

Fórmula: ROI = (ahorro − costo) / costo, con costo = horas de desarrollo x costo hora + mantenimiento + licencias. Las tres estimaciones quedan muy por debajo de sus horas de equilibrio, así que las tres salen rentables. Jasmine da el ROI más alto y codeless el más bajo, por los 60 USD de mantenimiento de sus 6 localizadores repetidos. Como las horas son estimadas, el ROI es orientativo.

## P3 S2 Modelo de confiabilidad

`analisis/confiabilidad.py` usa surpyval 0.32 (`GoelOkumoto.fit` y `MusaOkumoto.fit` de `surpyval.recurrent.parametric`), que ajusta por máxima verosimilitud y da el AIC de cada modelo. Me quedo con el de menor AIC. Si los datos no muestran crecimiento de confiabilidad, surpyval no ajusta (lanza un error) y el módulo sale como "no ajusta (sin crecimiento de confiabilidad)".

### Datos históricos: SYS1 (Musa), 136 fallas

| Modelo | Parámetros | AIC |
|---|---|---|
| Goel–Okumoto | a = 142.88, b = 3.4e-5 | 1953.61 |
| Musa–Okumoto (gana) | λ0 = 0.010901, θ = 0.023187 | 1939.60 |

- Validación: ajusté con las primeras 108 fallas y predije las que faltaban hasta el final con Musa–Okumoto. Predijo 22.96, fueron 28 (error relativo 18.0 %).
- Fallas esperadas en los próximos 10 000 s: 4.42.
- Fuente de los datos: hoja SYS1 de `example_failure_data_sets.xlsx` del repositorio SFRAT (https://github.com/LanceFiondella/SFRAT), guardada en `datos/sys1.csv`.

### Por módulo (historial propio)

Las "fallas" son los mutantes de Stryker. `npm run historial` corrió Stryker con `disableBail` sobre todo `src/` y las 56 pruebas (principal + contrato): 77.50 % de score, tardó 4 min 29 s. El "tiempo" es el número de prueba en un orden barajado con semilla 2026 (lo baraja fast-check con `fc.shuffledSubarray`), como una campaña de pruebas al azar. No uso el orden de los archivos porque así las fallas de cada módulo caerían todas juntas, justo donde están sus pruebas. Patrón de uso supuesto en `datos/confiabilidad/perfil-uso.json`. Complejidad = suma de la ciclomática (typhonjs-escomplex).

| Módulo | Mutantes | Detectados | Complejidad | Uso | AIC GO / MO | Mejor modelo | Próximas 20 pruebas | Validación real / predicho | Riesgo relativo |
|---|---|---|---|---|---|---|---|---|---|
| busqueda | 41 | 38 | 8 | 0.45 | 40.46 / 32.37 | Musa–Okumoto | 3.74 | 8 / 13.76 | 0.264 |
| framework | 102 | 90 | 42 | 0.10 | 35.57 / 5.71 | Musa–Okumoto | 7.12 | 18 / 10.92 | 0.588 |
| catalogo | 57 | 30 | 16 | 0.25 | 83.34 / 57.14 | Musa–Okumoto | 1.88 | 6 / 2.08 | 0.148 |
| servicio | 41 | 28 | 7 | 0.20 | no ajusta / no ajusta | no ajusta (sin crecimiento de confiabilidad) | - | 6 / no ajusta | - |

- Riesgo integrado = intensidad final del mejor modelo x uso x complejidad relativa, normalizado para que sume 1 entre los módulos que sí ajustan. El framework sale como el más riesgoso (0.588): es el más complejo y todavía encuentra fallas. Le siguen busqueda (0.264) y catalogo (0.148).
- Lo que funcionó: SYS1 (error 18.0 %), con 136 fallas. Todos los módulos menos servicio ajustan también el tramo del 80 %, pero ninguno predice bien: framework 10.92 cuando fueron 18 (error 39.3 %), catalogo 2.08 cuando fueron 6 (65.3 %), busqueda 13.76 cuando fueron 8 (72.0 %).
- Lo que no: los módulos tienen 90 fallas o menos y muchas caen en la misma prueba (una prueba mata hasta 21 mutantes del framework y hasta 17 de servicio a la vez). Eso rompe la idea del NHPP de una falla a la vez. En servicio surpyval no ajusta ninguno de los dos modelos, ni con todo ni con el 80 %: dice que los datos no muestran crecimiento de confiabilidad (la tasa de fallas no baja; sus fallas empiezan recién en la prueba 11). La librería lo dice sola, no tengo que marcarlo a mano.
- Ojo: el framework con Musa–Okumoto gana con un AIC muy bajo (5.71 contra 35.57). Eso dice que ajusta mejor que Goel–Okumoto a esos datos, no que prediga bien: en la validación se equivoca en 39.3 %.
- Conclusión: los modelos sirven con historiales largos tipo SYS1. Para módulos chicos haría falta un registro real de fallas con fecha, no mutantes.

## Dashboard

`npm run dashboard` y abrir http://localhost:8080/dashboard/. El panel del pipeline muestra la lista fija de etapas del workflow, la tabla de inestables sale de flakeradar y la confiabilidad del mejor modelo de surpyval. Lo comprobé cargando la página en jsdom con los JSON de `reports/`: sin errores, 3 tablas (inestables, comparación y módulos) y la lista del pipeline. También lo revisé en el navegador: 0 errores en la consola. Capturas: `docs/capturas/dashboard-completo.png` (página entera) y `docs/capturas/dashboard-arriba.png`. El gráfico de mutación lee los JSON de Stryker, que no van al repo. En una copia nueva primero hay que correr `npm run test:mutacion`.

## Limitaciones

- El .side lo escribí a mano en el formato de Selenium IDE. No lo grabé con la extensión, así que el tiempo de "desarrollo codeless" no es el de grabar.
- La tabla de riesgo, el perfil de uso y los supuestos del ROI son míos y están marcados como supuestos en sus JSON.
- Usar mutantes como fallas es una aproximación. No son fallas reales de campo.
