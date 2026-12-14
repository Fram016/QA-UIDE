// Contract testing con Pact, lado proveedor: reproduzco el contrato contra el servicio real.
const path = require('path')
const { Verifier } = require('@pact-foundation/pact')
const { crearServidor } = require('../../src/servicio')

const contrato = path.join(__dirname, '../../pacts/ClienteBusqueda-ServicioBusqueda.json')

// Levanto el servidor en un puerto libre, verifico y lo apago
async function verificar(campo) {
  const servidor = crearServidor(campo).listen(0)
  await new Promise(listo => servidor.once('listening', listo))
  try {
    const url = 'http://localhost:' + servidor.address().port
    return await new Verifier({ provider: 'ServicioBusqueda', providerBaseUrl: url, pactUrls: [contrato], logLevel: 'error' }).verifyProvider()
  } finally {
    servidor.close()
  }
}

describe('contrato: proveedor', () => {
  it('el servicio real cumple el contrato', async () => {
    await expectAsync(verificar('posicion')).toBeResolved()
  }, 30000)

  it('demo: si renombro el campo posicion a indice, el contrato se rompe', async () => {
    await expectAsync(verificar('indice')).toBeRejected()
  }, 30000)
})
