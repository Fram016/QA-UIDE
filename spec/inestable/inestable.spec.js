// Demo de prueba inestable (flaky). Va aparte para no ensuciar la suite principal.
describe('demo inestable', () => {
  it('estable: siempre pasa', () => expect(Math.max(1, 2)).toBe(2))
  // A propósito depende del azar: pasa más o menos la mitad de las veces
  it('inestable: depende de Math.random', () => expect(Math.random() < 0.5).toBe(true))
})
