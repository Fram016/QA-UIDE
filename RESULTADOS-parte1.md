# Resultados Parte 1 (medidos)

Todo lo de aquí sale de corridas reales en Windows 11, Node 24.20.0. Lo que depende del azar (inestables, tiempos) puede cambiar un poco entre corridas.

## Búsqueda binaria original vs corregida

- El original (`src/busquedaOriginal.js`) se traba con `undefined`, `NaN` o texto: ninguna comparación (`===`, `<`, `>`) da verdadero, entonces ni `inicio` ni `fin` se mueven.
- Corrección en `src/busqueda.js`: `if (!Number.isFinite(valor)) return 'El valor debe ser un numero'` y el último `if` del original queda como `else`, así el bucle siempre avanza.

## S1 Mini framework (test-first)

| Paso | Comando | Resultado observado |
|---|---|---|
| RED | `npx jasmine "spec/framework/*.spec.js"` con los 3 archivos del framework vacíos | 18 specs, 18 failures (`TypeError: crearEspia is not a function`, etc.). Guardado en `reports/red-framework.txt` |
| GREEN | mismo comando con la implementación | 18 specs, 0 failures |

- `generacion.js` usa fast-check: una tabla `GENERADORES` (tipo → generador de fast-check), `UN_VALIDO` e `INVALIDOS`. `probarConTipos(nombre, tipos, funcion, regla)` registra 1 `it` con 100 casos válidos (`fc.assert`, semilla 2026) y 1 `it` por cada valor inválido, cambiando un parámetro a la vez y esperando un mensaje (string).
- Tamaño: `espias.js` 43, `generacion.js` 39, `integracion.js` 43, `index.js` 6 = 131 líneas.
- `spec/framework/generacion.spec.js` cambia el `it` de Jasmine por un espía mío para ver qué pruebas registra `probarConTipos`.
- `probarConTipos` y `probarIntegracion` también se prueban usándolos: `spec/busqueda.spec.js` (8 pruebas generadas: 1 con 100 casos válidos y 7 inválidas, 3 de la lista y 4 del valor) y `spec/catalogo.spec.js` (6 escenarios + 1 prueba con espía).

## S2 Property-based (fast-check)

- `npm test`: 52 specs, 0 failures.
- Las 3 propiedades de la versión corregida pasan (100 entradas cada una, por defecto de fast-check).
- Contra el original, `fc.check(..., { seed: 42, numRuns: 30 })` corriendo cada intento en otro proceso con `timeout: 2000` dio `failed: true` con contraejemplo `[ undefined ]`. Esa prueba tarda unos 2015 ms (es el timeout).

## S2 Mutation testing (StrykerJS 10.1.1, runner jasmine)

`npm run test:mutacion`, 41 mutantes sobre `src/busqueda.js`:

| Suite | Muertos | Timeout | Sobreviven | Sin cobertura | Score total |
|---|---|---|---|---|---|
| Solo legado (AA1 + AA2, 15 casos) | 30 | 6 | 3 | 2 | 87.80 % |
| Completa (legado + propiedades + tipos + catálogo) | 32 | 6 | 3 | 0 | 92.68 % |

- Los 6 timeouts son mutantes que meten un bucle infinito (Stryker los cuenta como detectados).
- Con solo legado sobrevive `if (!Number.isFinite(valor))` → `if (false)` y quedan sin cobertura 2 mutantes de esa misma rama: mis casos de la AA1 y la AA2 nunca mandaban `undefined` ni `NaN`. Es justo el fallo que encontró fast-check.
- En la completa sobreviven 3. Uno es `return 'El valor debe ser un numero'` → `return ""`: **no es equivalente**. Las pruebas inválidas de `probarConTipos` solo revisan que la respuesta sea un texto (`typeof ... === 'string'`) y el texto vacío también lo es. Ninguna otra prueba revisa ese mensaje, así que ahí queda un hueco real.
- Los otros 2 son **equivalentes**:
  - `lista.length - 1` → `lista.length + 1`: el medio puede caer fuera del arreglo, `lista[medio]` da `undefined`, `undefined < valor` es falso y el `else` baja `fin`. El resultado es el mismo, solo da una vuelta más.
  - `lista[medio] < valor` → `<=`: el caso igual ya salió con `return medio` arriba, así que `<=` nunca se evalúa con iguales (para listas de números, que es lo que acepta la función).

## S2 Contract testing (Pact JS 17.1.4)

- `npm run test:contrato`: 4 specs, 0 failures. El consumidor genera `pacts/ClienteBusqueda-ServicioBusqueda.json` con 2 interacciones (200 con `posicion` entera y 400 con `error` de texto).
- Verificación del proveedor real: pasa.
- Demo de contrato roto: el servidor con el campo renombrado a `indice` hace fallar la verificación con `$ -> Actual map is missing the following keys: posicion`.
- Lo que no detecta: el contrato usa `MatchersV3.integer(3)`, así que si el servicio devolviera una posición equivocada pero entera, Pact no se queja. Eso lo cubren las pruebas unitarias; Pact solo cuida la forma de la respuesta.

## S3 Métricas (`npm run metricas`, 35 s)

### Complejidad ciclomática por prueba (typhonjs-escomplex)

- 38 `it` escritos a mano medidos: 36 con complejidad 1, 1 con 3 (la propiedad de valores raros, por el `||`) y 1 con 4 (la del generador que revisa que los 100 casos respeten el tipo: dos `forEach`, un `if` y un `&&`).
- Las pruebas generadas (`probarConTipos`, `probarIntegracion`) no salen aquí porque su código vive en una sola función del framework; su lógica está en la regla.

### Pruebas inestables (flakeradar 0.1.0, 10 corridas, orden aleatorio)

flakeradar corre la suite 10 veces, lee el JUnit XML que deja jasmine-reporters (`scripts/reporteJunit.js`) y marca como inestable la prueba que a veces pasa y a veces falla.

- Suite principal (dentro de `npm run metricas`): 52 pruebas, 10 corridas verdes, 0 inestables.
- Demo (`spec/inestable/`, `npm run test:flaky:demo`): 2 pruebas, 1 inestable. En `npm run metricas` `inestable: depende de Math.random` pasó 5 de 10 (es azar: en otras corridas dio 8 de 10 y 4 de 10). `estable: siempre pasa` no sale en la lista.

### Tiempo de ejecución (una corrida)

- La más lenta: la del bucle infinito del original, 2018 ms, por el timeout del proceso hijo.
- Le siguen la prueba del generador que revisa los 100 casos válidos (7 ms) y la propiedad de valores raros (6 ms). Jasmine da los tiempos en ms enteros. Basta con una corrida porque las 10 repeticiones ya las hace flakeradar.

### Cobertura vs defectos (7 fallos sembrados en `fallos/`)

| Subconjunto | Líneas % | Ramas % | Fallos detectados |
|---|---|---|---|
| AA2 conjunto 1 (un caso) | 68.51 | 25 | 1 |
| AA2 conjunto 2 | 96.29 | 93.75 | 6 |
| Legado AA1 + AA2 | 96.29 | 93.75 | 6 |
| Solo propiedades | 88.88 | 76.92 | 4 |
| Solo generadas por tipos | 100 | 100 | 6 |
| Completa | 100 | 100 | 7 |

- Pearson (ramas vs detectados) = 0.978; Spearman = 0.907. Con líneas: Pearson 0.983, Spearman 0.907.
- Lectura: más cobertura va con más fallos detectados, pero con 100 % de ramas las generadas por tipos encontraron 6 de 7. Sí ven `f1` (`while (inicio < fin)`) y `f4` (`fin = length - 2`): con la semilla 2026 fast-check arma 100 casos válidos; 18 traen la lista vacía y solo 2 (el #81 y el #84) traen el valor dentro de la lista, y es el #84 el que pilla a `f1` y `f4`. El camino de "el valor sí está" lo cubro a propósito con la propiedad "si el valor está en la lista, la posición devuelta lo tiene" de `spec/propiedades.spec.js`. Se les escapa `f5` (sin validar `null`): con `null` esa copia igual responde `'El valor debe ser un numero'`, que es un texto, y la prueba inválida solo pide un texto. Es el mismo hueco del mutante que sobrevive. La cobertura es necesaria pero no alcanza. Ojo: son solo 6 puntos, el número es orientativo.
- Las propiedades solas no ven `f3` (lista vacía), `f5` (null) ni `f6` (sin validar número): la lista generada tiene al menos 1 elemento, no genero `null`, y la propiedad de valores raros acepta `-1` como respuesta válida (solo revisa que no se trabe).
- Los casos legado no ven `f6`: nunca probaron `undefined` ni `NaN`.

## Otros comandos

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 problemas. Mientras lo armaba, sonarjs marcó 8: 3 propiedades sin `expect` (las envolví en `expect(...).not.toThrow()`), 1 `toHaveSize` preferido, 1 aserción trivial en la demo, 1 `it` del framework sin aserción (los `expect` están en los escenarios, lo dejé con un comentario de ESLint), el `it` de `fc.assert` sin `expect` (mismo comentario de ESLint: `fc.assert` ya hace fallar la prueba) y un ternario anidado en la regla de `spec/busqueda.spec.js` (lo pasé a una función con `if`). |
| `npm run test:cobertura` | Con compuerta (líneas ≥ 95 %, ramas ≥ 90 %). 52 specs, 0 failures. Total: 100 % sentencias, 98.9 % ramas, 100 % funciones, 100 % líneas. `busqueda.js` y `generacion.js` 100 % en todo. |
| `npm run test:inestable` | Pasa o falla según el azar (es la idea). |
