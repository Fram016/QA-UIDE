// Análisis estático: reglas recomendadas de ESLint + las de SonarJS (lo que haría SonarQube sin servidor).
const js = require('@eslint/js')
const sonarjs = require('eslint-plugin-sonarjs')

// Globales de Node y de Jasmine para que no las marque como no definidas
const globales = {}
const nombres = ['require', 'module', 'process', '__dirname', 'console', 'fetch', 'URL',
  'describe', 'it', 'expect', 'expectAsync', 'beforeAll', 'afterAll', 'beforeEach', 'afterEach', 'jasmine']
nombres.forEach(n => { globales[n] = 'readonly' })

// En el navegador (página y dashboard) hay otras globales
const navegador = { document: 'readonly', fetch: 'readonly', module: 'readonly', Chart: 'readonly' }

module.exports = [
  { ignores: ['node_modules/**', 'coverage/**', 'reports/**', '.stryker-tmp/**', 'pacts/**', 'fallos/**', 'src/busquedaOriginal.js',
    'dashboard/vendor/**', 'herramientas/**', 'analisis/.venv/**'] },
  js.configs.recommended,
  sonarjs.configs.recommended,
  { files: ['**/*.js', '**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: globales } },
  { files: ['webapp/app.js', 'webapp/fallos/*.js', 'dashboard/app.js'], languageOptions: { sourceType: 'script', globals: navegador } }
]
