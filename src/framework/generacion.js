// Generación automática de pruebas a partir de los tipos de los parámetros.
// Yo digo qué tipo tiene cada parámetro y fast-check inventa los valores.
const fc = require('fast-check')

// Cada tipo que uso lo traduzco a un generador de fast-check
const GENERADORES = {
  numero: fc.integer({ min: -50, max: 50 }),
  listaOrdenada: fc.array(fc.integer({ min: -50, max: 50 })).map(lista => lista.sort((a, b) => a - b))
}

// Un ejemplo válido de cada tipo, para armar los casos inválidos
const UN_VALIDO = { numero: 3, listaOrdenada: [1, 3, 5] }

// Valores que NO son del tipo: la función los tiene que rechazar con un mensaje
const INVALIDOS = {
  numero: [null, undefined, NaN, 'texto'],
  listaOrdenada: [null, 'texto', 5]
}

function probarConTipos(nombre, tipos, funcion, regla) {
  // 1) Una prueba con 100 casos válidos que inventa fast-check
  // eslint-disable-next-line sonarjs/assertions-in-tests -- fc.assert ya falla la prueba si la regla no se cumple
  it(`${nombre}: casos válidos generados por tipo`, () => {
    const generadores = tipos.map(tipo => GENERADORES[tipo])
    fc.assert(fc.property(...generadores, (...args) => regla(args, funcion(...args))), { seed: 2026 })
  })
  // 2) Una prueba por cada valor inválido, cambiando un parámetro a la vez
  tipos.forEach((tipo, posicion) => {
    INVALIDOS[tipo].forEach(malo => {
      it(`${nombre}: rechaza ${String(malo)} en el parámetro ${posicion + 1}`, () => {
        const args = tipos.map(t => UN_VALIDO[t])
        args[posicion] = malo
        expect(typeof funcion(...args)).toBe('string')
      })
    })
  })
}

module.exports = { probarConTipos }
