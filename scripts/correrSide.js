// Corre un archivo .side de Selenium IDE con el motor de selenium-side-runner.
// Por qué existe: el comando selenium-side-runner arma la llamada a Jest con shell: true y se rompe
// con espacios en la ruta ("Semestre 6"). Aquí hago la misma llamada pero sin shell (args en arreglo).
// Uso: node scripts/correrSide.js comparacion/codeless/busqueda.side [urlBase]
const path = require('path')
const crypto = require('crypto')
const { spawnSync } = require('child_process')

const RAIZ = path.join(__dirname, '..')
const RUNNER = path.join(RAIZ, 'node_modules/selenium-side-runner')
const archivoSide = path.resolve(process.argv[2])
const urlBase = process.argv[3] || process.env.URL_APP || 'http://localhost:5173'

// La misma configuración que arma el bin de side-runner, con Chrome sin ventana
const configuracion = {
  baseUrl: urlBase,
  capabilities: { browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } },
  filter: '.*',
  maxWorkers: 1,
  projects: [archivoSide],
  proxyOptions: {},
  retries: 0,
  runId: crypto.randomBytes(16).toString('hex'),
  path: path.join(RAIZ, 'node_modules') + path.sep,
  server: '',
  jestTimeout: 60000,
  timeout: 15000
}

const r = spawnSync(process.execPath, [
  path.join(RAIZ, 'node_modules/jest/bin/jest.js'),
  '--config=' + path.join(RUNNER, 'runner.jest.config.js'),
  '--forceExit', '--runTestsByPath', path.join(RUNNER, 'dist/main.test.js')
], { stdio: 'inherit', env: { ...process.env, SE_CONFIGURATION: JSON.stringify(configuracion) } })
process.exitCode = r.status
