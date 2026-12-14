// Módulo 2: el índice usa mi búsqueda binaria sobre los códigos del repositorio.
const busqueda = require('../busqueda')

module.exports = {
  nombre: 'indice',
  requiere: ['repositorio'],
  crear: ({ repositorio }) => {
    const codigos = repositorio.listar().map(p => p.codigo)
    return { posicionDe: (codigo) => busqueda(codigos, codigo) }
  },
  escenarios: {
    'encuentra la posición de un código': (indice) => expect(indice.posicionDe(310)).toBe(2),
    'devuelve -1 si el código no existe': (indice) => expect(indice.posicionDe(999)).toBe(-1)
  }
}
