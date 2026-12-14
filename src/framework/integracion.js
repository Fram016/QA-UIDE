// Pruebas de integración automáticas: cada módulo dice qué necesita y cómo se crea.
// Forma de un módulo: { nombre, requiere: ['otro'], crear: (deps) => instancia, escenarios: { 'titulo': (instancia, todos) => {...} } }

// Ordeno los módulos para crear primero los que no dependen de nadie
function ordenarModulos(modulos) {
  const ordenados = []
  let pendientes = [...modulos]
  while (pendientes.length > 0) {
    // Listos son los que ya tienen todas sus dependencias construidas
    const listos = pendientes.filter(m => m.requiere.every(r => ordenados.some(o => o.nombre === r)))
    // Si ninguno está listo, falta una dependencia o hay un ciclo
    if (listos.length === 0) throw new Error('No puedo construir: ' + pendientes.map(m => m.nombre).join(', '))
    ordenados.push(...listos)
    pendientes = pendientes.filter(m => !listos.includes(m))
  }
  return ordenados
}

// Creo todas las instancias en orden; si me pasan un reemplazo (un doble), uso ese
function construir(modulos, reemplazos = {}) {
  const instancias = {}
  for (const modulo of ordenarModulos(modulos)) {
    const deps = {}
    modulo.requiere.forEach(r => { deps[r] = instancias[r] })
    instancias[modulo.nombre] = reemplazos[modulo.nombre] || modulo.crear(deps)
  }
  return instancias
}

// Un it por escenario; cada it arma todo de cero para que no se contaminen entre sí
function probarIntegracion(modulos, reemplazos) {
  for (const modulo of ordenarModulos(modulos)) {
    for (const [titulo, escenario] of Object.entries(modulo.escenarios || {})) {
      // eslint-disable-next-line sonarjs/assertions-in-tests -- los expect están dentro de cada escenario
      it(`${modulo.nombre}: ${titulo}`, () => {
        const instancias = construir(modulos, reemplazos)
        return escenario(instancias[modulo.nombre], instancias)
      })
    }
  }
}

module.exports = { ordenarModulos, construir, probarIntegracion }
