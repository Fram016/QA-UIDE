// Mi reporter de Jasmine: en vez de puntitos en consola, guarda cada prueba con su estado y tiempo en un JSON.
const fs = require('fs')

class ReporteJson {
  constructor() { this.pruebas = [] }
  // Jasmine llama a esto al terminar cada it
  specDone(resultado) {
    this.pruebas.push({ nombre: resultado.fullName, estado: resultado.status, ms: resultado.duration })
  }
  // Y a esto al final de todo: escribimos el archivo que nos dijeron en REPORTE_JSON
  jasmineDone() {
    fs.writeFileSync(process.env.REPORTE_JSON, JSON.stringify(this.pruebas))
  }
}

module.exports = ReporteJson
