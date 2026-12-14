// Integración automática del catálogo con mi framework: repositorio -> índice -> tienda.
const { probarIntegracion, construir, crearEspia } = require('../src/framework')
const repositorio = require('../src/catalogo/repositorio')
const indice = require('../src/catalogo/indice')
const tienda = require('../src/catalogo/tienda')

// Los paso desordenados a propósito: el framework los ordena solo
const modulos = [tienda, indice, repositorio]

describe('integración del catálogo', () => {
  // Esto crea un it por cada escenario de cada módulo
  probarIntegracion(modulos)

  it('con un repositorio falso (espía) la tienda usa lo que devuelve el doble', () => {
    const listar = crearEspia().devolver([{ codigo: 1, nombre: 'Falso' }])
    const { tienda } = construir(modulos, { repositorio: { listar } })
    expect(tienda.obtener(1).nombre).toBe('Falso')
    // Una vez lo llama el índice al crearse y otra la tienda al obtener
    expect(listar.vecesLlamado()).toBe(2)
  })
})
