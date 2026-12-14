// Selenium WebDriver (híbrido: código + navegador real): Chrome sin ventana manejado desde Jasmine.
const { Builder, By } = require('selenium-webdriver')
const chrome = require('selenium-webdriver/chrome')
const ESCENARIOS = require('../escenarios.json')
const URL_APP = process.env.URL_APP || 'http://localhost:5173/'

let navegador

async function buscarEnPagina(lista, valor) {
  await navegador.get(URL_APP)
  await navegador.findElement(By.id('lista')).sendKeys(lista)
  await navegador.findElement(By.id('valor')).sendKeys(valor)
  await navegador.findElement(By.id('buscar')).click()
  return navegador.findElement(By.id('resultado')).getText()
}

describe('web con Selenium WebDriver', () => {
  // Abro Chrome una sola vez para todos los escenarios (headless = sin ventana)
  beforeAll(async () => {
    const opciones = new chrome.Options().addArguments('--headless=new')
    navegador = await new Builder().forBrowser('chrome').setChromeOptions(opciones).build()
  }, 60000)
  afterAll(async () => { if (navegador) await navegador.quit() })

  for (const e of ESCENARIOS) {
    it(e.nombre, async () => expect(await buscarEnPagina(e.lista, e.valor)).toBe(e.esperado), 20000)
  }
})
