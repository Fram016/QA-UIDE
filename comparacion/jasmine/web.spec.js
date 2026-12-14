// Jasmine propio: abro la página en jsdom (un DOM sin navegador), lleno, hago clic y reviso.
const { JSDOM } = require('jsdom')
const ESCENARIOS = require('../escenarios.json')
const URL_APP = process.env.URL_APP || 'http://localhost:5173/'

async function buscarEnPagina(lista, valor) {
  const dom = await JSDOM.fromURL(URL_APP, { runScripts: 'dangerously', resources: 'usable' })
  const doc = dom.window.document
  // Espero a que carguen los scripts de la página
  if (doc.readyState !== 'complete') await new Promise(listo => dom.window.addEventListener('load', listo))
  doc.getElementById('lista').value = lista
  doc.getElementById('valor').value = valor
  doc.getElementById('buscar').click()
  const texto = doc.getElementById('resultado').textContent
  dom.window.close()
  return texto
}

describe('web con Jasmine + jsdom', () => {
  for (const e of ESCENARIOS) {
    it(e.nombre, async () => expect(await buscarEnPagina(e.lista, e.valor)).toBe(e.esperado))
  }
})
