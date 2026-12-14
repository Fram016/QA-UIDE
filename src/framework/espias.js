// Mis espías: una función falsa que anota cómo la llamaron y devuelve lo que yo le diga.

// Creo el espía. Si le paso una implementación, la usa cuando no le configuré nada.
function crearEspia(implementacion) {
  const espia = function (...args) {
    // Anotamos la llamada con sus argumentos
    espia.llamadas.push(args)
    // Si hay valores en secuencia, sacamos el primero
    if (espia.secuencia.length > 0) return espia.secuencia.shift()
    // Si le configuré una respuesta, la usamos
    if (espia.respuesta) return espia.respuesta()
    // Si no, usamos la implementación (o undefined si no hay)
    return implementacion ? implementacion(...args) : undefined
  }
  espia.llamadas = []
  espia.secuencia = []
  espia.respuesta = null

  // Configuraciones: cada una devuelve el espía para poder encadenarlas
  espia.devolver = (valor) => { espia.respuesta = () => valor; return espia }
  espia.devolverEnSecuencia = (...valores) => { espia.secuencia = valores; return espia }
  espia.lanzar = (error) => { espia.respuesta = () => { throw error }; return espia }
  espia.resolver = (valor) => { espia.respuesta = () => Promise.resolve(valor); return espia }
  espia.rechazar = (error) => { espia.respuesta = () => Promise.reject(error); return espia }

  // Consultas para usar en los expect
  espia.vecesLlamado = () => espia.llamadas.length
  // Comparo con JSON para que [1,2] sea igual a otro [1,2] aunque no sea el mismo objeto
  espia.fueLlamadoCon = (...esperados) =>
    espia.llamadas.some(args => JSON.stringify(args) === JSON.stringify(esperados))
  return espia
}

// Cambio un método de un objeto por un espía que igual llama al original, y dejo cómo restaurarlo.
function espiarMetodo(objeto, metodo) {
  const original = objeto[metodo]
  const espia = crearEspia(original.bind(objeto))
  espia.restaurar = () => { objeto[metodo] = original }
  objeto[metodo] = espia
  return espia
}

module.exports = { crearEspia, espiarMetodo }
