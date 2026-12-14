// Módulo 1 del catálogo: los productos guardados en memoria, ordenados por código.
module.exports = {
  nombre: 'repositorio',
  requiere: [],
  crear: () => {
    const productos = [
      { codigo: 101, nombre: 'Teclado' },
      { codigo: 205, nombre: 'Mouse' },
      { codigo: 310, nombre: 'Monitor' },
      { codigo: 420, nombre: 'Parlantes' }
    ]
    return { listar: () => productos }
  },
  escenarios: {
    'lista los productos ordenados por código': (repositorio) => {
      const codigos = repositorio.listar().map(p => p.codigo)
      expect(codigos).toEqual([...codigos].sort((a, b) => a - b))
    }
  }
}
