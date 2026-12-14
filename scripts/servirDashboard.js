// Sirvo el dashboard y los JSON de reports/ (el navegador no deja leer archivos locales con fetch).
// Uso: npm run dashboard  ->  http://localhost:8080/dashboard/
const http = require('http')
const fs = require('fs')
const path = require('path')

const RAIZ = path.join(__dirname, '..')
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }
const PUERTO = Number(process.env.PUERTO || 8080)

http.createServer((req, res) => {
  const ruta = decodeURIComponent(req.url.split('?')[0])
  const archivo = path.join(RAIZ, ruta.endsWith('/') ? ruta + 'index.html' : ruta)
  // Solo dejo leer dashboard/ y reports/, nada más del proyecto
  const permitido = ['dashboard', 'reports'].some(c => archivo.startsWith(path.join(RAIZ, c) + path.sep))
  if (!permitido || !fs.existsSync(archivo)) {
    res.writeHead(404)
    return res.end('No existe')
  }
  res.writeHead(200, { 'Content-Type': (TIPOS[path.extname(archivo)] || 'text/plain') + '; charset=utf-8' })
  res.end(fs.readFileSync(archivo))
}).listen(PUERTO, () => console.log(`Dashboard en http://localhost:${PUERTO}/dashboard/`))
