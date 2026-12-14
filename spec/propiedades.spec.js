// Property-based testing con fast-check: en vez de casos sueltos, propiedades que valen para cualquier entrada.
const fc = require('fast-check')
const { spawnSync } = require('child_process')
const path = require('path')
const busqueda = require(process.env.BUSQUEDA_RUTA || '../src/busqueda')

// Lista ordenada de enteros (fast-check la genera y yo la ordeno)
const listaOrdenada = fc.array(fc.integer({ min: -100, max: 100 }), { minLength: 1 }).map(l => l.sort((a, b) => a - b))

describe('propiedades de la búsqueda corregida', () => {
  it('si el valor está en la lista, la posición devuelta lo tiene', () => {
    expect(() => fc.assert(fc.property(listaOrdenada, fc.nat(), (lista, i) => {
      const valor = lista[i % lista.length]
      return lista[busqueda(lista, valor)] === valor
    }))).not.toThrow()
  })

  it('si el valor no está, devuelve -1', () => {
    expect(() => fc.assert(fc.property(listaOrdenada, fc.integer(), (lista, valor) => {
      fc.pre(!lista.includes(valor))
      return busqueda(lista, valor) === -1
    }))).not.toThrow()
  })

  it('con un valor raro (undefined, NaN, texto, decimal) siempre responde y no se traba', () => {
    const raro = fc.oneof(fc.constant(undefined), fc.constant(NaN), fc.string(), fc.double())
    expect(() => fc.assert(fc.property(listaOrdenada, raro, (lista, valor) => {
      const r = busqueda(lista, valor)
      return r === -1 || typeof r === 'string' || lista[r] === valor
    }))).not.toThrow()
  })
})

describe('propiedades de la búsqueda original (AA2)', () => {
  // Ojo: si el original se traba, se trabaría Jasmine; por eso lo corro en otro proceso con timeout
  const termina = (valor) => {
    const ruta = JSON.stringify(path.join(__dirname, '../src/busquedaOriginal.js'))
    const r = spawnSync(process.execPath, ['-e', `require(${ruta})([1, 3, 5, 7, 9], ${String(valor)})`], { timeout: 2000 })
    return !r.error
  }

  it('fast-check encuentra el bucle infinito del original', () => {
    const valor = fc.oneof(fc.integer(), fc.constant(undefined), fc.constant(NaN))
    const resultado = fc.check(fc.property(valor, termina), { seed: 42, numRuns: 30 })
    expect(resultado.failed).toBe(true)
    console.log('\n  contraejemplo del original:', resultado.counterexample)
  }, 60000)
})
