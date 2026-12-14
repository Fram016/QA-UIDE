// Comparación codeless vs código: tiempos (30 corridas intercaladas), detección de fallos web y mantenibilidad.
// Uso: npm run medir  ->  reports/comparacion.json   (necesita Chrome instalado)
const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')
const { crearServidorWeb } = require('../webapp/servidor')

const RAIZ = path.join(__dirname, '..')
const JASMINE = path.join(RAIZ, 'node_modules/jasmine/bin/jasmine.js')
const REPETICIONES = Number(process.env.REPETICIONES || 30)

// Las 3 herramientas: cómo se corre cada una y qué archivos son "la prueba"
const HERRAMIENTAS = {
  codeless: { comando: (url) => ['scripts/correrSide.js', 'comparacion/codeless/busqueda.side', url], archivos: ['comparacion/codeless/busqueda.side'] },
  jasmine: { comando: () => [JASMINE, '--config=comparacion/jasmine/jasmine.json'], archivos: ['comparacion/jasmine/web.spec.js', 'comparacion/escenarios.json'] },
  webdriver: { comando: () => [JASMINE, '--config=comparacion/webdriver/jasmine.json'], archivos: ['comparacion/webdriver/web.spec.js', 'comparacion/escenarios.json'] }
}

// Corro una herramienta y devuelvo cuánto tardó y si pasó (código de salida 0)
function correr(nombre, url) {
  return new Promise(listo => {
    const inicio = Date.now()
    const hijo = spawn(process.execPath, HERRAMIENTAS[nombre].comando(url), { cwd: RAIZ, env: { ...process.env, URL_APP: url }, stdio: 'ignore' })
    hijo.on('close', codigo => listo({ ms: Date.now() - inicio, paso: codigo === 0 }))
  })
}

// Levanto la página (con el app.js que me digan) en un puerto libre
async function levantar(archivoApp) {
  const servidor = crearServidorWeb(archivoApp).listen(0)
  await new Promise(listo => servidor.once('listening', listo))
  return { servidor, url: `http://localhost:${servidor.address().port}/` }
}

// Mantenibilidad: líneas de prueba y cuántas líneas tocan el localizador "resultado" (lo que cambiaría si renombro ese id)
function mantenibilidad(nombre) {
  const lineas = HERRAMIENTAS[nombre].archivos.flatMap(a => fs.readFileSync(path.join(RAIZ, a), 'utf8').split('\n').filter(l => l.trim()))
  return { lineas: lineas.length, lineasConLocalizadorResultado: lineas.filter(l => l.includes('resultado')).length }
}

async function main() {
  const nombres = Object.keys(HERRAMIENTAS)
  const tiempos = { codeless: [], jasmine: [], webdriver: [] }
  const fallidas = { codeless: 0, jasmine: 0, webdriver: 0 }

  // 1. Tiempos: en cada vuelta corro las 3, rotando el orden para no favorecer a ninguna
  const { servidor, url } = await levantar()
  for (let i = 0; i < REPETICIONES; i++) {
    const orden = nombres.map((_, j) => nombres[(i + j) % nombres.length])
    for (const nombre of orden) {
      const r = await correr(nombre, url)
      tiempos[nombre].push(r.ms)
      if (!r.paso) fallidas[nombre]++
    }
    console.log(`vuelta ${i + 1}/${REPETICIONES}`, nombres.map(n => `${n}: ${tiempos[n][i]} ms`).join(' | '))
  }
  servidor.close()

  // 2. Detección: corro cada herramienta contra cada app.js con un fallo sembrado; detecta si falla
  const deteccion = {}
  for (const archivo of fs.readdirSync(path.join(RAIZ, 'webapp/fallos')).filter(f => f.endsWith('.js'))) {
    const conFallo = await levantar(path.join(RAIZ, 'webapp/fallos', archivo))
    deteccion[archivo.replace('.js', '')] = {}
    for (const nombre of nombres) deteccion[archivo.replace('.js', '')][nombre] = !(await correr(nombre, conFallo.url)).paso
    conFallo.servidor.close()
  }

  const resultado = { repeticiones: REPETICIONES, tiempos, corridasFallidasSinFallo: fallidas, deteccion, mantenibilidad: {} }
  nombres.forEach(n => { resultado.mantenibilidad[n] = mantenibilidad(n) })
  fs.writeFileSync(path.join(RAIZ, 'reports/comparacion.json'), JSON.stringify(resultado, null, 2))
  console.table(deteccion)
  console.table(resultado.mantenibilidad)
  console.log('Listo: reports/comparacion.json')
}

main()
