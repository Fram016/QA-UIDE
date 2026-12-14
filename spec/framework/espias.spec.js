// Pruebas de mis espías. Las escribí antes que el código (primero en rojo, luego en verde).
const { crearEspia, espiarMetodo } = require('../../src/framework')

describe('framework: espías', () => {
  it('guarda cada llamada con sus argumentos', () => {
    const espia = crearEspia()
    espia(1, 'a')
    espia(2)
    expect(espia.vecesLlamado()).toBe(2)
    expect(espia.fueLlamadoCon(1, 'a')).toBe(true)
    expect(espia.fueLlamadoCon(3)).toBe(false)
  })

  it('compara argumentos por contenido, no por referencia', () => {
    const espia = crearEspia()
    espia([1, 2], { a: 1 })
    expect(espia.fueLlamadoCon([1, 2], { a: 1 })).toBe(true)
  })

  it('devuelve un valor fijo', () => {
    const espia = crearEspia().devolver(7)
    expect(espia()).toBe(7)
    expect(espia()).toBe(7)
  })

  it('devuelve valores en secuencia y luego cae al valor fijo', () => {
    const espia = crearEspia().devolver(0).devolverEnSecuencia(1, 2)
    expect([espia(), espia(), espia()]).toEqual([1, 2, 0])
  })

  it('sin configurar usa la implementación que le paso', () => {
    const espia = crearEspia((a, b) => a + b)
    expect(espia(2, 3)).toBe(5)
  })

  it('lanza el error que le digo', () => {
    const espia = crearEspia().lanzar(new Error('falló'))
    expect(() => espia()).toThrowError('falló')
  })

  it('resuelve promesas (async)', async () => {
    const espia = crearEspia().resolver({ ok: true })
    expect(await espia()).toEqual({ ok: true })
  })

  it('rechaza promesas (async)', async () => {
    const espia = crearEspia().rechazar(new Error('sin red'))
    await expectAsync(espia()).toBeRejectedWithError('sin red')
  })

  it('espía un método real, lo deja funcionar y luego lo restaura', () => {
    const calculadora = { factor: 10, por(x) { return x * this.factor } }
    const original = calculadora.por
    const espia = espiarMetodo(calculadora, 'por')
    expect(calculadora.por(2)).toBe(20)
    expect(espia.fueLlamadoCon(2)).toBe(true)
    espia.restaurar()
    expect(calculadora.por).toBe(original)
  })
})
