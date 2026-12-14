// Mis casos de la AA1 (Jasmine) y la AA2 (conjuntos 1 y 2), tal cual, corriendo contra la versión corregida.
const busquedaBinariaFrancisco = require(process.env.BUSQUEDA_RUTA || '../src/busqueda')

describe('legado AA1', () => {
  const lista = [1, 3, 5, 7, 9]
  it('CP-01 valor en el medio', () => expect(busquedaBinariaFrancisco(lista, 5)).toBe(2))
  it('CP-02 valor ausente devuelve -1', () => expect(busquedaBinariaFrancisco(lista, 4)).toBe(-1))
  it('CP-03 valor ultimo', () => expect(busquedaBinariaFrancisco(lista, 9)).toBe(4))
  it('CP-04 valor que no es lista', () => expect(busquedaBinariaFrancisco(8, 9)).toBe('No es una lista'))
  it('CP-05 no hay nada en el arreglo', () => expect(busquedaBinariaFrancisco([], 9)).toBe('Lista vacia'))
  it('CP-06 envia {}', () => expect(busquedaBinariaFrancisco({}, 9)).toBe('No es una lista'))
  it('CP-07 envia texto', () => expect(busquedaBinariaFrancisco('Texto de ejemplo', 9)).toBe('No es una lista'))
  it('CP-08 envia null', () => expect(busquedaBinariaFrancisco(lista, null)).toBe('El valor no puede ser nulo'))
})

describe('legado AA2', () => {
  const lista = [1, 3, 5, 7, 9]
  // Conjunto 1 era solo este caso
  it('conjunto1 CP-01 valor en el medio', () => expect(busquedaBinariaFrancisco(lista, 5)).toBe(2))
  // Conjunto 2
  it('conjunto2 CP-02 valor ausente', () => expect(busquedaBinariaFrancisco(lista, 4)).toBe(-1))
  it('conjunto2 CP-03 primer elemento, rama menor', () => expect(busquedaBinariaFrancisco(lista, 1)).toBe(0))
  it('conjunto2 CP-04 último elemento, rama mayor', () => expect(busquedaBinariaFrancisco(lista, 9)).toBe(4))
  it('conjunto2 CP-05 lista vacía', () => expect(busquedaBinariaFrancisco([], 9)).toBe('Lista vacia'))
  it('conjunto2 CP-06 no es lista', () => expect(busquedaBinariaFrancisco('texto', 9)).toBe('No es una lista'))
  it('conjunto2 CP-07 valor nulo', () => expect(busquedaBinariaFrancisco(lista, null)).toBe('El valor no puede ser nulo'))
})
