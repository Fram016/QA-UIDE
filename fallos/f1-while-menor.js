// FALLO SEMBRADO 1: cambié <= por < en el while, se salta el último candidato.
// López Zambrano Francisco Alfredo. Mi búsqueda binaria de la AA2, ya corregida.
// Lo que le cambié al original (busquedaOriginal.js): validamos que el valor sea un número (undefined, NaN o texto lo dejaban en bucle infinito)
// y el último if es un else, así el bucle siempre avanza aunque la lista traiga cosas raras.
function busquedaBinariaFrancisco(lista, valor) {

  //////////////////////////VALIDACIONES DEL ARREGLO//////////////////////////
  // Validamos que sea una lista
  if (!Array.isArray(lista)) {
    return 'No es una lista'
  }
  // Que no este vacia
  if (lista.length === 0) {
    return 'Lista vacia'
  }
  //////////////////////////////////////////////////////////////////////////

  //////////////////////////VALIDACIONES DEL VALOR//////////////////////////
  // Validamos que el valor no sea nulo
  if (valor === null) {
    return 'El valor no puede ser nulo'
  }
  // Esto no está en el original: validamos que sea un número de verdad (fast-check me encontró este fallo)
  if (!Number.isFinite(valor)) {
    return 'El valor debe ser un numero'
  }
  //////////////////////////////////////////////////////////////////////////

  // Defino la variables de inicio, medio y fin
  let inicio = 0
  let fin = lista.length - 1
  let medio

  // Iniciamos ciclo de verificacion
  while (inicio < fin) {
    // Calculamos la posicion del medio de la lista
    medio = Math.floor((inicio + fin) / 2)

    // Si el valor de medio es igual al del valor objetivo retornamos medio
    if (lista[medio] === valor) {
      return medio
    }

    // Si el valor es menor aumentamos a inicio y repetimos bucle
    if (lista[medio] < valor) {
      inicio = medio + 1
    } else {
      // Si no, disminuimos a fin (en el original era otro if y por eso se podía trabar)
      fin = medio - 1
    }
  }
  return -1
}

module.exports = busquedaBinariaFrancisco
