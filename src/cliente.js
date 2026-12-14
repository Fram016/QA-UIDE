// Consumidor: el cliente que llama al servicio de búsqueda por HTTP.
async function buscarRemoto(urlBase, lista, valor) {
  const url = `${urlBase}/busca?lista=${lista.join(',')}&valor=${valor}`
  const respuesta = await fetch(url)
  const cuerpo = await respuesta.json()
  // Si el servicio respondió error, lo lanzamos con su mensaje
  if (!respuesta.ok) throw new Error(cuerpo.error)
  return cuerpo.posicion
}

module.exports = { buscarRemoto }
