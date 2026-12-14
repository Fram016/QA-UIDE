// Pruebas combinatorias: ACTS genera los casos (por pares y por tríos), yo les pongo riesgo, los ordeno y los corro.
// Uso: npm run combinatoria  ->  reports/combinatoria.json y reports/historial.csv
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const RAIZ = path.join(__dirname, '..')
const DATOS = path.join(RAIZ, 'datos/combinatoria')
const ACTS = path.join(RAIZ, 'herramientas/acts.jar')
// Java: el que me digan en JAVA_BIN o el del sistema
const JAVA = process.env.JAVA_BIN || 'java'

//////////////////////////1. GENERAR CON ACTS//////////////////////////
// fuerza 2 = todos los pares de valores, fuerza 3 = todos los tríos
const archivoCasos = (fuerza) => path.join(DATOS, `casos-acts-t${fuerza}.csv`)

// Si tengo el .jar de ACTS y Java, regenero los casos; si no, uso el CSV que ya generó ACTS antes
function generarConActs(fuerza) {
  if (!fs.existsSync(ACTS)) return 'CSV guardado (no encontré herramientas/acts.jar)'
  const r = spawnSync(JAVA, ['-Ddoi=' + fuerza, '-Doutput=csv', '-Dcheck=on', '-jar', ACTS, path.join(DATOS, 'modelo-acts.txt'), archivoCasos(fuerza)], { encoding: 'utf8' })
  if (r.status !== 0) return 'CSV guardado (Java no respondió)'
  return `ACTS Basic 1.0, IPOG, fuerza ${fuerza} (regenerado ahora)`
}

// Leo el CSV de ACTS: me salto los comentarios (#) y la primera fila son los nombres
function leerCasos(fuerza) {
  const filas = fs.readFileSync(archivoCasos(fuerza), 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#'))
  const factores = filas[0].split(',')
  return filas.slice(1).map((fila, i) => {
    const caso = { id: i + 1 }
    fila.split(',').forEach((valor, j) => { caso[factores[j]] = valor })
    return caso
  })
}

//////////////////////////2. RIESGO//////////////////////////
const RIESGO = JSON.parse(fs.readFileSync(path.join(DATOS, 'riesgo.json'), 'utf8'))
// Riesgo = suma de probabilidad x impacto de cada valor del caso
function riesgoDe(caso) {
  let total = 0
  for (const factor of ['tamano', 'orden', 'duplicados', 'posicion', 'tipoValor']) {
    const { probabilidad, impacto } = RIESGO[factor][caso[factor]]
    total += probabilidad * impacto
  }
  return Number(total.toFixed(2))
}

//////////////////////////3. DE FACTORES A DATOS REALES//////////////////////////
const LARGOS = { vacia: 0, uno: 1, pocos: 5, muchos: 50 }
// Lista base 10, 20, 30... así 15 queda "entre" dos valores
function entradaDe(caso) {
  const base = Array.from({ length: LARGOS[caso.tamano] }, (_, i) => (i + 1) * 10)
  const objetivos = { primero: base[0], medio: base[Math.floor(base.length / 2)], ultimo: base[base.length - 1],
    ausente_menor: 5, ausente_mayor: base.length * 10 + 5, ausente_entre: 15 }
  const numero = objetivos[caso.posicion] ?? 7 // en la lista vacía no hay primero ni último
  const valores = { entero: numero, decimal: numero + 0.5, texto: String(numero), indefinido: undefined, nan: NaN, nulo: null }
  let lista = [...base]
  // Duplico el del medio (con 0 o 1 elemento no se puede: ACTS Basic no aplica restricciones)
  if (caso.duplicados === 'true' && lista.length > 1) lista.splice(Math.floor(lista.length / 2), 0, lista[Math.floor(lista.length / 2)])
  if (caso.orden === 'desordenada') lista = lista.reverse()
  return { lista, valor: valores[caso.tipoValor] }
}

// Oráculo: qué es correcto. En lista desordenada la búsqueda binaria no promete nada, solo responder bien
function esCorrecto({ lista, valor }, resultado, desordenada) {
  if (lista.length === 0) return resultado === 'Lista vacia'
  if (valor === null) return resultado === 'El valor no puede ser nulo'
  if (!Number.isFinite(valor)) return resultado === 'El valor debe ser un numero'
  if (desordenada) return resultado === -1 || lista[resultado] === valor
  return lista.includes(valor) ? lista[resultado] === valor : resultado === -1
}

//////////////////////////4. EJECUTAR CONTRA LA CORREGIDA Y LOS FALLOS//////////////////////////
const versiones = [{ nombre: 'corregida', ruta: path.join(RAIZ, 'src/busqueda.js') }].concat(
  fs.readdirSync(path.join(RAIZ, 'fallos')).filter(f => f.endsWith('.js')).map(f => ({ nombre: f.replace('.js', ''), ruta: path.join(RAIZ, 'fallos', f) })))

// Corro todos los casos de una fuerza contra todas las versiones y anoto qué falla
function procesar(fuerza) {
  const herramienta = generarConActs(fuerza)
  const casos = leerCasos(fuerza)
  const historial = []
  for (const caso of casos) {
    caso.riesgo = riesgoDe(caso)
    caso.detecta = []
    const entrada = entradaDe(caso)
    for (const version of versiones) {
      const buscar = require(version.ruta)
      let resultado
      try { resultado = buscar(entrada.lista, entrada.valor) } catch (e) { resultado = 'excepcion: ' + e.message }
      const fallo = esCorrecto(entrada, resultado, caso.orden === 'desordenada') ? 0 : 1
      if (fallo) caso.detecta.push(version.nombre)
      historial.push([caso.id, caso.riesgo, caso.tamano, caso.orden, caso.duplicados, caso.posicion, caso.tipoValor, version.nombre, fallo])
    }
  }
  const resumen = {}
  versiones.forEach(v => { resumen[v.nombre] = casos.filter(c => c.detecta.includes(v.nombre)).length })
  const ordenPorRiesgo = [...casos].sort((a, b) => b.riesgo - a.riesgo).map(c => c.id)
  return { herramienta, totalCasos: casos.length, resumen, ordenPorRiesgo, casos, historial }
}

const t2 = procesar(2)
const t3 = procesar(3)
fs.mkdirSync(path.join(RAIZ, 'reports'), { recursive: true })
// En el JSON no guardo el historial (va aparte en el CSV)
const sinHistorial = (r) => {
  const copia = { ...r }
  delete copia.historial
  return copia
}
fs.writeFileSync(path.join(RAIZ, 'reports/combinatoria.json'), JSON.stringify({ exhaustivo: 4 * 2 * 2 * 6 * 6, t2: sinHistorial(t2), t3: sinHistorial(t3) }, null, 2))
// El historial para aprender sale de la suite de fuerza 3 (más casos)
const encabezado = 'id,riesgo,tamano,orden,duplicados,posicion,tipoValor,version,fallo'
fs.writeFileSync(path.join(RAIZ, 'reports/historial.csv'), [encabezado, ...t3.historial.map(f => f.join(','))].join('\n') + '\n')

console.log(t2.herramienta, '|', t2.totalCasos, 'casos;', t3.herramienta, '|', t3.totalCasos, 'casos; exhaustivo: 576')
console.table(versiones.map(v => ({ version: v.nombre, fallanT2: t2.resumen[v.nombre], fallanT3: t3.resumen[v.nombre] })))
// Si la versión corregida falla algún caso, algo anda mal: salgo con error para que el pipeline lo vea
process.exitCode = t2.resumen.corregida + t3.resumen.corregida === 0 ? 0 : 1
