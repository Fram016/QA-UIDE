// Pruebas del armado de módulos para integración.
const { ordenarModulos, construir } = require('../../src/framework')

const a = { nombre: 'a', requiere: [], crear: () => ({ valor: 1 }) }
const b = { nombre: 'b', requiere: ['a'], crear: ({ a }) => ({ valor: a.valor + 1 }) }
const c = { nombre: 'c', requiere: ['a', 'b'], crear: ({ a, b }) => ({ valor: a.valor + b.valor }) }

describe('framework: integración', () => {
  it('ordena los módulos según sus dependencias aunque vengan desordenados', () => {
    expect(ordenarModulos([c, b, a]).map(m => m.nombre)).toEqual(['a', 'b', 'c'])
  })

  it('construye cada módulo pasándole solo lo que requiere', () => {
    const instancias = construir([c, a, b])
    expect(instancias.c.valor).toBe(3)
  })

  it('me deja reemplazar un módulo por un doble (por ejemplo un espía)', () => {
    const instancias = construir([a, b], { a: { valor: 10 } })
    expect(instancias.b.valor).toBe(11)
  })

  it('avisa si falta una dependencia o hay un ciclo', () => {
    const x = { nombre: 'x', requiere: ['y'], crear: () => ({}) }
    const y = { nombre: 'y', requiere: ['x'], crear: () => ({}) }
    expect(() => ordenarModulos([b])).toThrowError('No puedo construir: b')
    expect(() => ordenarModulos([x, y])).toThrowError('No puedo construir: x, y')
  })
})
