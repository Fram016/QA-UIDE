// Mis métricas de calidad: complejidad por prueba, pruebas inestables (con flakeradar), tiempos y cobertura vs defectos.
// Uso: npm run metricas  ->  deja todo en reports/metricas.json
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')
const escomplex = require('typhonjs-escomplex')

const RAIZ = path.join(__dirname, '..')
const JASMINE = path.join(RAIZ, 'node_modules/jasmine/bin/jasmine.js')
const C8 = path.join(RAIZ, 'node_modules/c8/bin/c8.js')
const FLAKERADAR = path.join(RAIZ, 'node_modules/flakeradar/bin/flakeradar.js')
const TMP = path.join(RAIZ, 'reports/tmp')
const N = 10 // cuántas veces flakeradar repite la suite para buscar inestables

const promedio = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length

// Corro Jasmine en otro proceso con mi reporter y devuelvo [{ nombre, estado, ms }]
function correrJasmine(args, env = {}) {
  const salida = path.join(TMP, 'corrida.json')
  fs.writeFileSync(salida, '[]') // así no leo una corrida vieja si algo falla
  spawnSync(process.execPath, [JASMINE, ...args, '--reporter=./scripts/reporteJson.js'],
    { cwd: RAIZ, env: { ...process.env, ...env, REPORTE_JSON: salida }, timeout: 120000 })
  return JSON.parse(fs.readFileSync(salida, 'utf8'))
}

//////////////////////////1. COMPLEJIDAD CICLOMATICA POR PRUEBA//////////////////////////
// Busco cada it('...') y sumo las decisiones de su función y de las funciones de adentro (+1)
function complejidadPorPrueba(archivos) {
  return archivos.flatMap(archivo => {
    const codigo = fs.readFileSync(path.join(RAIZ, archivo), 'utf8')
    const funciones = escomplex.analyzeModule(codigo).methods
    return codigo.split('\n').flatMap((linea, i) => {
      const it = linea.match(/\bit\('([^']+)'/)
      if (!it) return []
      const prueba = funciones.find(f => f.lineStart === i + 1)
      const adentro = funciones.filter(f => f.lineStart >= prueba.lineStart && f.lineEnd <= prueba.lineEnd)
      const ciclomatica = 1 + adentro.reduce((suma, f) => suma + f.cyclomatic - 1, 0)
      return [{ archivo, prueba: it[1], ciclomatica }]
    })
  })
}

//////////////////////////2. INESTABLES (flakeradar)//////////////////////////
// flakeradar corre la suite N veces, lee el JUnit XML de cada corrida y marca las que a veces pasan y a veces no
function inestables(config) {
  const r = spawnSync(process.execPath, [FLAKERADAR, 'run', '-n', String(N), '--json', '-r', 'reports/tmp/junit.xml', '--',
    'node', 'node_modules/jasmine/bin/jasmine.js', '--config=' + config, '--reporter=./scripts/reporteJunit.js'],
  { cwd: RAIZ, encoding: 'utf8', timeout: 300000 })
  const j = JSON.parse(r.stdout)
  return { pruebas: j.summary.uniqueTests, corridas: j.summary.totalRuns,
    inestables: j.flaky.map(f => ({ nombre: f.classname + ' ' + f.name, pasadas: f.passes, fallas: f.failures })) }
}

//////////////////////////4. COBERTURA VS DEFECTOS//////////////////////////
const SUBCONJUNTOS = [
  { nombre: 'AA2 conjunto 1 (un caso)', args: ['spec/legado.spec.js', '--filter=conjunto1'] },
  { nombre: 'AA2 conjunto 2', args: ['spec/legado.spec.js', '--filter=legado AA2'] },
  { nombre: 'legado AA1 + AA2', args: ['spec/legado.spec.js'] },
  { nombre: 'solo propiedades', args: ['spec/propiedades.spec.js', '--filter=corregida'] },
  { nombre: 'solo generadas por tipos', args: ['spec/busqueda.spec.js'] },
  { nombre: 'completa', args: ['spec/legado.spec.js', 'spec/propiedades.spec.js', 'spec/busqueda.spec.js', '--filter=legado|corregida|generada'] }
]
const FALLOS = fs.readdirSync(path.join(RAIZ, 'fallos')).filter(f => f.endsWith('.js'))

// Cobertura de ramas de src/busqueda.js con c8 para un subconjunto
function cobertura(args) {
  const dir = path.join(TMP, 'cobertura')
  spawnSync(process.execPath, [C8, '--reporter=json-summary', '--report-dir=' + dir, '--temp-directory=' + path.join(TMP, 'c8'),
    '--include=src/busqueda.js', process.execPath, JASMINE, ...args], { cwd: RAIZ })
  const total = JSON.parse(fs.readFileSync(path.join(dir, 'coverage-summary.json'), 'utf8')).total
  return { lineas: total.lines.pct, ramas: total.branches.pct }
}

// Un fallo cuenta como detectado si al menos una prueba falla contra esa copia
function fallosDetectados(args) {
  return FALLOS.filter(f => correrJasmine(args, { BUSQUEDA_RUTA: path.join(RAIZ, 'fallos', f) }).some(p => p.estado === 'failed'))
}

// Pearson: qué tan lineal es la relación entre x e y (de -1 a 1)
function pearson(x, y) {
  const mx = promedio(x)
  const my = promedio(y)
  const arriba = x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0)
  const abajo = Math.sqrt(x.reduce((s, xi) => s + (xi - mx) ** 2, 0) * y.reduce((s, yi) => s + (yi - my) ** 2, 0))
  return abajo === 0 ? null : arriba / abajo
}

// Spearman: Pearson pero sobre los puestos (rangos); los empates se llevan el puesto promedio
function rangos(xs) {
  const ordenados = [...xs].sort((a, b) => a - b)
  return xs.map(x => (ordenados.indexOf(x) + ordenados.lastIndexOf(x)) / 2 + 1)
}
const spearman = (x, y) => pearson(rangos(x), rangos(y))

//////////////////////////MAIN//////////////////////////
fs.mkdirSync(TMP, { recursive: true })
console.log('1/4 complejidad por prueba...')
const complejidad = complejidadPorPrueba(['spec/legado.spec.js', 'spec/propiedades.spec.js', 'spec/catalogo.spec.js', 'spec/busqueda.spec.js',
  'spec/framework/espias.spec.js', 'spec/framework/generacion.spec.js', 'spec/framework/integracion.spec.js'])
console.log(`2/4 flakeradar: suite principal y demo inestable, ${N} veces cada una...`)
const principal = inestables('spec/support/jasmine.json')
const demo = inestables('spec/support/jasmine-inestable.json')
// 3. Tiempos: con una corrida de mi reporter JSON me basta para ver cuáles son las lentas
console.log('3/4 tiempo por prueba...')
const tiempos = correrJasmine(['--config=spec/support/jasmine.json']).map(p => ({ nombre: p.nombre, ms: p.ms }))
console.log('4/4 cobertura vs fallos sembrados...')
const filas = SUBCONJUNTOS.map(s => {
  const detectados = fallosDetectados(s.args)
  return { subconjunto: s.nombre, ...cobertura(s.args), fallosDetectados: detectados.length, cuales: detectados }
})
const ramas = filas.map(f => f.ramas)
const lineas = filas.map(f => f.lineas)
const detectados = filas.map(f => f.fallosDetectados)

const reporte = {
  fecha: new Date().toISOString(),
  complejidadPorPrueba: complejidad,
  inestables: { herramienta: 'flakeradar', repeticiones: N, suitePrincipal: principal, demo },
  tiempos: tiempos.sort((a, b) => b.ms - a.ms),
  coberturaVsDefectos: {
    fallosSembrados: FALLOS.length, filas,
    pearsonRamas: pearson(ramas, detectados), spearmanRamas: spearman(ramas, detectados),
    pearsonLineas: pearson(lineas, detectados), spearmanLineas: spearman(lineas, detectados)
  }
}
fs.writeFileSync(path.join(RAIZ, 'reports/metricas.json'), JSON.stringify(reporte, null, 2))
console.log('Pruebas medidas:', principal.pruebas, '| inestables en la suite principal:', principal.inestables.length)
console.log('Demo:', demo.pruebas, 'pruebas, inestables:')
console.table(demo.inestables)
console.table(filas.map(f => ({ subconjunto: f.subconjunto, lineas: f.lineas, ramas: f.ramas, detectados: f.fallosDetectados })))
console.log('Pearson ramas:', reporte.coberturaVsDefectos.pearsonRamas, '| Spearman ramas:', reporte.coberturaVsDefectos.spearmanRamas)
console.log('Listo: reports/metricas.json')
