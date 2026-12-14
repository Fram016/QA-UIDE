// Contract testing con Pact, lado consumidor: mis expectativas sobre el servicio generan el contrato (pacts/*.json).
const path = require('path')
const { PactV3, MatchersV3 } = require('@pact-foundation/pact')
const { buscarRemoto } = require('../../src/cliente')

const pact = new PactV3({
  consumer: 'ClienteBusqueda',
  provider: 'ServicioBusqueda',
  dir: path.join(__dirname, '../../pacts'),
  logLevel: 'error'
})

describe('contrato: consumidor', () => {
  it('buscar un valor que existe devuelve su posición', () => {
    pact.uponReceiving('buscar el 7 en 1,3,5,7,9')
      .withRequest({ method: 'GET', path: '/busca', query: { lista: '1,3,5,7,9', valor: '7' } })
      .willRespondWith({ status: 200, headers: { 'Content-Type': 'application/json' }, body: { posicion: MatchersV3.integer(3) } })
    // Pact levanta un servidor falso con lo que acabo de describir y probamos el cliente contra él
    return pact.executeTest(async (falso) => {
      expect(await buscarRemoto(falso.url, [1, 3, 5, 7, 9], 7)).toBe(3)
    })
  })

  it('un valor que no es número devuelve 400 con mensaje', () => {
    pact.uponReceiving('buscar un texto')
      .withRequest({ method: 'GET', path: '/busca', query: { lista: '1,3,5', valor: 'abc' } })
      .willRespondWith({ status: 400, headers: { 'Content-Type': 'application/json' }, body: { error: MatchersV3.string('El valor debe ser un numero') } })
    return pact.executeTest(async (falso) => {
      await expectAsync(buscarRemoto(falso.url, [1, 3, 5], 'abc')).toBeRejectedWithError('El valor debe ser un numero')
    })
  })
})
