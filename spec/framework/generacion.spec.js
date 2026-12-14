// Pruebas de probarConTipos. Le cambio el it de Jasmine por un espía mío para ver qué pruebas registra.
const { probarConTipos, crearEspia } = require('../../src/framework')

// Corro probarConTipos con un it falso y me quedo con las pruebas que quiso registrar
function registrar(tipos, funcion, regla) {
  const itReal = global.it
  const itFalso = crearEspia()
  global.it = itFalso
  try {
    probarConTipos('f', tipos, funcion, regla)
  } finally {
    global.it = itReal // ojo: siempre devuelvo el it de verdad
  }
  return itFalso.llamadas.map(([nombre, cuerpo]) => ({ nombre, cuerpo }))
}

const tipos = ['listaOrdenada', 'numero']

describe('framework: generación por tipos', () => {
  it('registra 1 prueba de válidos y 1 por cada valor inválido (3 de lista + 4 de número)', () => {
    const nombres = registrar(tipos, () => 0, () => true).map(p => p.nombre)
    expect(nombres).toHaveSize(8)
    expect(nombres[0]).toBe('f: casos válidos generados por tipo')
    expect(nombres).toContain('f: rechaza null en el parámetro 1')
    expect(nombres).toContain('f: rechaza NaN en el parámetro 2')
  })

  it('los válidos son 100 y respetan el tipo (lista ordenada y enteros de -50 a 50)', () => {
    const funcion = crearEspia()
    registrar(tipos, funcion, () => true)[0].cuerpo()
    expect(funcion.vecesLlamado()).toBe(100)
    const enRango = (x) => Number.isInteger(x) && x >= -50 && x <= 50
    funcion.llamadas.forEach(([lista, valor]) => {
      lista.forEach((x, i) => {
        expect(enRango(x)).toBe(true)
        if (i > 0) expect(lista[i - 1] <= x).toBe(true)
      })
      expect(enRango(valor)).toBe(true)
    })
  })

  it('con la semilla 2026 siempre salen los mismos casos', () => {
    const uno = crearEspia()
    const dos = crearEspia()
    registrar(tipos, uno, () => true)[0].cuerpo()
    registrar(tipos, dos, () => true)[0].cuerpo()
    expect(uno.llamadas).toEqual(dos.llamadas)
  })

  it('la prueba de válidos falla si la regla no se cumple', () => {
    const prueba = registrar(['numero'], (x) => x, () => false)[0]
    expect(() => prueba.cuerpo()).toThrow()
  })

  it('en los inválidos cambia un solo parámetro y deja el resto con un valor válido', () => {
    const funcion = crearEspia().devolver('Error')
    const pruebas = registrar(tipos, funcion, () => true)
    pruebas.find(p => p.nombre === 'f: rechaza texto en el parámetro 1').cuerpo()
    pruebas.find(p => p.nombre === 'f: rechaza undefined en el parámetro 2').cuerpo()
    expect(funcion.llamadas).toEqual([['texto', 3], [[1, 3, 5], undefined]])
  })
})
