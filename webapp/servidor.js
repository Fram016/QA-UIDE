// Servidor web chiquito para la página: sirve index.html, app.js y mi busqueda.js de src/
const http = require('http')
const fs = require('fs')
const path = require('path')

// archivoApp me deja cambiar app.js por una versión con un fallo sembrado (lo usa scripts/medir.js)
function crearServidorWeb(archivoApp = path.join(__dirname, 'app.js')) {
  const archivos = {
    '/': [path.join(__dirname, 'index.html'), 'text/html'],
    '/app.js': [archivoApp, 'text/javascript'],
    '/busqueda.js': [path.join(__dirname, '../src/busqueda.js'), 'text/javascript']
  }
  return http.createServer((req, res) => {
    const archivo = archivos[req.url.split('?')[0]]
    if (!archivo) {
      res.writeHead(404)
      return res.end('No existe')
    }
    res.writeHead(200, { 'Content-Type': archivo[1] + '; charset=utf-8' })
    res.end(fs.readFileSync(archivo[0]))
  })
}

// node webapp/servidor.js  ->  http://localhost:5173
if (require.main === module) {
  crearServidorWeb().listen(5173, () => console.log('Página en http://localhost:5173'))
}

module.exports = { crearServidorWeb }
