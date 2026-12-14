// FALLO WEB SEMBRADO: la lista queda como textos (olvidé el map(Number)).
// Página chiquita que usa mi búsqueda binaria (busqueda.js deja la función en module.exports)
const buscar = module.exports

document.getElementById('buscar').addEventListener('click', () => {
  const textoLista = document.getElementById('lista').value.trim()
  const textoValor = document.getElementById('valor').value.trim()
  // Si no escribieron nada la lista va vacía; si no, separo por comas y convierto a números
  const lista = textoLista === '' ? [] : textoLista.split(',')
  // Valor vacío = null; si no, lo paso a número (un texto queda NaN y la búsqueda lo rechaza)
  const valor = textoValor === '' ? null : Number(textoValor)
  const resultado = buscar(lista, valor)

  // Armo el mensaje según lo que devolvió la búsqueda
  let mensaje
  if (typeof resultado === 'string') {
    mensaje = resultado
  } else if (resultado === -1) {
    mensaje = 'No encontrado'
  } else {
    mensaje = 'Posición: ' + resultado
  }
  document.getElementById('resultado').textContent = mensaje
})
