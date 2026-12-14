// Módulo 3: la tienda junta el índice y el repositorio para devolver el producto completo.
module.exports = {
  nombre: 'tienda',
  requiere: ['repositorio', 'indice'],
  crear: ({ repositorio, indice }) => ({
    obtener(codigo) {
      const posicion = indice.posicionDe(codigo)
      // Si la búsqueda devolvió -1 o un mensaje de error, no hay producto
      if (typeof posicion !== 'number' || posicion < 0) return null
      return repositorio.listar()[posicion]
    }
  }),
  escenarios: {
    'obtiene el producto completo': (tienda) => expect(tienda.obtener(205).nombre).toBe('Mouse'),
    'un código que no existe da null': (tienda) => expect(tienda.obtener(150)).toBeNull(),
    'un código en texto da null y no se traba': (tienda) => expect(tienda.obtener('abc')).toBeNull()
  }
}
