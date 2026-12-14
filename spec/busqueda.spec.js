// Pruebas generadas automáticamente desde los tipos de mi búsqueda binaria.
// Si me pasan BUSQUEDA_RUTA (lo usa scripts/metricas.js con los fallos sembrados), pruebo esa versión.
const busqueda = require(process.env.BUSQUEDA_RUTA || '../src/busqueda')
const { probarConTipos } = require('../src/framework')

// La regla: lista vacía da mensaje, si el valor está devuelvo su posición y si no, -1
function regla([lista, valor], r) {
  if (lista.length === 0) return r === 'Lista vacia'
  if (lista.includes(valor)) return lista[r] === valor
  return r === -1
}

describe('busqueda generada por tipos', () => {
  probarConTipos('busqueda', ['listaOrdenada', 'numero'], busqueda, regla)
})
