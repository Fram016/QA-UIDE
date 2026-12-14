// ESTE ES MI CODIGO ORIGINAL de la Actividad autonoma 2 (busquedaBinariaFrancisco.js), copiado tal cual.
// Ojo: no lo corrijo aquí a propósito, lo dejo para mostrar el bucle infinito que encontró fast-check.
// López Zambrano Francisco Alfredo. Código de la Tarea 1, sin anomalías, para medir cobertura.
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

  //////////////////////////VALOR NO SEA NULO///////////////////////////////
  // Validamos que sea una lista
  if (valor === null) {
    return 'El valor no puede ser nulo'
  }
  //////////////////////////////////////////////////////////////////////////
  // Defino la variables de inicio, medio y fin
  let inicio = 0;
  let fin = lista.length - 1;
  let medio

  // Inicamos ciclo de verificacion
  while (inicio <= fin) {
    // Calculamos la posicion del medio de de la lista
    medio = Math.floor((inicio + fin) / 2)

    // Si el valor de medio es igual al del valor objetivo retornamos medio
    if (lista[medio] === valor) {
      return medio
    }

    // Si el valor es menos aumentamos a inicio y repetimos bucle
    if (lista[medio] < valor) {
      inicio = medio + 1
    }

    // Si el valor es mayor disminuimos a fin y repetimos bucle
    if (lista[medio] > valor) {
      fin = medio - 1
    }

  }
return -1
}

module.exports = busquedaBinariaFrancisco;
