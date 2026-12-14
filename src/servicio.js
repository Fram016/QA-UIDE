// Proveedor HTTP chiquito: expone mi búsqueda en GET /busca?lista=1,3,5&valor=3
const http = require('http')
const busqueda = require('./busqueda')

// campo: nombre del campo de la respuesta. Lo dejo cambiar solo para demostrar que romper el contrato se detecta.
function crearServidor(campo = 'posicion') {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname !== '/busca') {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ error: 'Ruta no existe' }))
    }
    // Convertimos el texto de la URL a lista de números y a número
    const lista = url.searchParams.get('lista').split(',').map(Number)
    const valor = Number(url.searchParams.get('valor'))
    const resultado = busqueda(lista, valor)
    // Si la búsqueda devolvió un mensaje, es un error del cliente (400)
    if (typeof resultado === 'string') {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ error: resultado }))
    }
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ [campo]: resultado }))
  })
}

// Si lo corro directo (node src/servicio.js) levanto el servidor en el 3000
if (require.main === module) crearServidor().listen(3000, () => console.log('Escuchando en http://localhost:3000'))

module.exports = { crearServidor }
