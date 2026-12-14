// Historial de fallas por módulo para el modelo de confiabilidad.
// Idea: los mutantes de Stryker hacen de fallas; corro las pruebas en orden y anoto en qué prueba cae cada mutante.
// Uso: npm run historial  (corre Stryker con disableBail)  ->  datos/confiabilidad/modulos.json
const fs = require('fs')
const path = require('path')
const escomplex = require('typhonjs-escomplex')
const fc = require('fast-check')

const RAIZ = path.join(__dirname, '..')
const reporte = JSON.parse(fs.readFileSync(path.join(RAIZ, 'reports/mutacion-modulos.json'), 'utf8'))
const MODULOS = { busqueda: ['src/busqueda.js'], framework: ['src/framework/'], catalogo: ['src/catalogo/'], servicio: ['src/servicio.js', 'src/cliente.js'] }

// El "tiempo" es el número de prueba. Barajo las pruebas con semilla (como una campaña de pruebas en orden al azar);
// si las dejo en orden de archivo, cada módulo cae todo junto donde están sus pruebas y no se ve el crecimiento
const todas = Object.values(reporte.testFiles).flatMap(archivo => archivo.tests)
// Para barajar uso fast-check: le pido 1 muestra de un subarreglo mezclado del mismo largo, con semilla 2026
const pruebas = fc.sample(fc.shuffledSubarray(todas, { minLength: todas.length }), { seed: 2026, numRuns: 1 })[0]
const posicion = {}
pruebas.forEach((p, i) => { posicion[p.id] = i + 1 })

// A qué módulo pertenece un archivo
const moduloDe = (archivo) => Object.keys(MODULOS).find(m => MODULOS[m].some(r => archivo.replace(/\\/g, '/').includes(r)))

const modulos = {}
for (const m of Object.keys(MODULOS)) modulos[m] = { complejidad: 0, mutantes: 0, tiemposDeteccion: [] }
for (const [archivo, datos] of Object.entries(reporte.files)) {
  const m = moduloDe(archivo)
  // Complejidad ciclomática total del archivo (suma de sus funciones)
  modulos[m].complejidad += escomplex.analyzeModule(datos.source).methods.reduce((s, f) => s + f.cyclomatic, 0)
  for (const mutante of datos.mutants) {
    modulos[m].mutantes++
    // Lo detectó la primera prueba (en orden) que lo mata; si fue por timeout uso la primera que lo cubre
    let pruebasQueLoVen = []
    if (mutante.status === 'Killed') pruebasQueLoVen = mutante.killedBy
    if (mutante.status === 'Timeout') pruebasQueLoVen = mutante.coveredBy
    if (pruebasQueLoVen && pruebasQueLoVen.length) modulos[m].tiemposDeteccion.push(Math.min(...pruebasQueLoVen.map(id => posicion[id])))
  }
  modulos[m].tiemposDeteccion.sort((a, b) => a - b)
}

const salida = { fuente: 'Stryker con disableBail sobre src/, pruebas barajadas con semilla 2026', totalPruebas: pruebas.length, modulos }
fs.mkdirSync(path.join(RAIZ, 'datos/confiabilidad'), { recursive: true })
fs.writeFileSync(path.join(RAIZ, 'datos/confiabilidad/modulos.json'), JSON.stringify(salida, null, 2))
console.table(Object.entries(modulos).map(([m, d]) => ({ modulo: m, complejidad: d.complejidad, mutantes: d.mutantes, detectados: d.tiemposDeteccion.length })))
