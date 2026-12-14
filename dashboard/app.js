// Dashboard: leo los JSON de reports/ y dibujo cada métrica con Chart.js.

// Leo un JSON; si no existe todavía devuelvo null (por ejemplo si no corrí ese script)
async function leer(nombre) {
  const r = await fetch('../reports/' + nombre)
  return r.ok ? r.json() : null
}

// Atajo para crear un gráfico
function grafico(id, tipo, etiquetas, series, opciones = {}) {
  new Chart(document.getElementById(id), { type: tipo, data: { labels: etiquetas, datasets: series }, options: opciones })
}

// Atajo para armar una tabla HTML con encabezado
function tabla(id, encabezado, filas) {
  const th = encabezado.map(e => `<th>${e}</th>`).join('')
  const tr = filas.map(f => '<tr>' + f.map(c => `<td>${c}</td>`).join('') + '</tr>').join('')
  document.getElementById(id).innerHTML = `<table><tr>${th}</tr>${tr}</table>`
}

// Score de mutación = (muertos + timeout) / total, contado desde el JSON de Stryker
function score(reporte) {
  const mutantes = Object.values(reporte.files).flatMap(f => f.mutants)
  const detectados = mutantes.filter(m => m.status === 'Killed' || m.status === 'Timeout').length
  return Number((100 * detectados / mutantes.length).toFixed(2))
}

async function main() {
  const [metricas, legado, completa, combinatoria, aprendizaje, estadistica, confiabilidad] = await Promise.all(
    ['metricas.json', 'mutacion-legado.json', 'mutacion-completa.json', 'combinatoria.json',
      'aprendizaje.json', 'estadistica.json', 'confiabilidad.json'].map(leer))

  // Mutación: los reportes de Stryker no van al repo (tienen rutas locales), así que puede que no estén
  if (legado && completa) {
    grafico('mutacion', 'bar', ['Solo legado (AA1 + AA2)', 'Suite completa'], [{ label: 'Score %', data: [score(legado), score(completa)], backgroundColor: ['#c47f2c', '#2c7fb8'] }],
      { scales: { y: { min: 0, max: 100 } } })
  } else {
    document.getElementById('mutacionNota').textContent = 'Corre npm run test:mutacion para ver este gráfico (resultados también en RESULTADOS-parte1.md).'
  }

  if (metricas) {
    const filas = metricas.coberturaVsDefectos.filas
    grafico('cobertura', 'scatter', null, [{ label: 'Subconjuntos de pruebas', data: filas.map(f => ({ x: f.ramas, y: f.fallosDetectados })), backgroundColor: '#2c7fb8', pointRadius: 6 }],
      { scales: { x: { title: { display: true, text: 'Cobertura de ramas %' } }, y: { title: { display: true, text: 'Fallos detectados (de 7)' }, min: 0, max: 8 } },
        plugins: { title: { display: true, text: `Pearson = ${metricas.coberturaVsDefectos.pearsonRamas.toFixed(3)}, Spearman = ${metricas.coberturaVsDefectos.spearmanRamas.toFixed(3)}` } } })
    // Histograma de complejidad: cuántas pruebas tienen complejidad 1, 2, 3...
    const conteo = {}
    metricas.complejidadPorPrueba.forEach(p => { conteo[p.ciclomatica] = (conteo[p.ciclomatica] || 0) + 1 })
    grafico('complejidad', 'bar', Object.keys(conteo).map(c => 'CC = ' + c), [{ label: 'Pruebas', data: Object.values(conteo), backgroundColor: '#5b8c5a' }])
    // Lo que encontró flakeradar en la demo (la suite principal sale con 0)
    const { demo, suitePrincipal, repeticiones } = metricas.inestables
    tabla('inestables', [`Inestable según flakeradar (demo, ${repeticiones} corridas)`, 'Pasó', 'Falló'], demo.inestables.map(d => [d.nombre, d.pasadas, d.fallas]))
    document.getElementById('inestablesNota').textContent = `Suite principal: ${suitePrincipal.pruebas} pruebas, ${suitePrincipal.inestables.length} inestables.`
    const lentas = metricas.tiempos.slice(0, 8)
    grafico('tiempos', 'bar', lentas.map(t => '...' + t.nombre.slice(-35)), [{ label: 'ms', data: lentas.map(t => t.ms), backgroundColor: '#8e6bb8' }],
      { indexAxis: 'y', scales: { x: { type: 'logarithmic' } } })
  }

  if (combinatoria) {
    const versiones = Object.keys(combinatoria.t2.resumen)
    grafico('combinatoria', 'bar', versiones, [
      { label: `t=2 (${combinatoria.t2.totalCasos} casos)`, data: versiones.map(v => combinatoria.t2.resumen[v]), backgroundColor: '#c47f2c' },
      { label: `t=3 (${combinatoria.t3.totalCasos} casos)`, data: versiones.map(v => combinatoria.t3.resumen[v]), backgroundColor: '#2c7fb8' }])
  }

  if (aprendizaje) {
    const a = aprendizaje.apfdHoldout
    grafico('apfd', 'bar', ['Orden de generación', 'Orden por riesgo', 'Orden aprendido (ML)'], [{ label: 'APFD', data: [a.generacion, a.riesgo, a.aprendido], backgroundColor: ['#888', '#c47f2c', '#2c7fb8'] }],
      { scales: { y: { min: 0, max: 1 } } })
    document.getElementById('apfdNota').textContent = `Modelo: exactitud ${aprendizaje.exactitud} (línea base ${aprendizaje.lineaBaseSiempreNoFalla}), AUC ${aprendizaje.auc}.`
  }

  if (estadistica) {
    const d = estadistica.descriptivaSegundos
    const herramientas = Object.keys(d)
    grafico('comparacion', 'bar', herramientas, [{ label: 'Media (s)', data: herramientas.map(h => d[h].media), backgroundColor: ['#c47f2c', '#5b8c5a', '#2c7fb8'] }],
      { plugins: { title: { display: true, text: `${estadistica.pruebaGlobal.nombre}: p = ${estadistica.pruebaGlobal.p}` } } })
    tabla('comparacionTabla', ['Herramienta', 'Desv. (s)', 'Varianza', 'Localizadores a cambiar', 'Fallos web detectados', 'Horas de equilibrio ROI'],
      herramientas.map(h => [h, d[h].desviacion, d[h].varianza, estadistica.mantenibilidad[h].lineasConLocalizadorResultado,
        Object.values(estadistica.deteccion).filter(f => f[h]).length + ' / ' + Object.keys(estadistica.deteccion).length, estadistica.roiEstimado[h].horasEquilibrio]))
  }

  if (confiabilidad) {
    const s = confiabilidad.sys1
    grafico('sys1', 'scatter', null, [
      { label: 'Observado', data: s.curva.observadoT.map((t, i) => ({ x: t, y: i + 1 })), pointRadius: 2, backgroundColor: '#888' },
      { label: 'Mejor modelo por AIC: ' + s.mejorModelo, data: s.curva.t.map((t, i) => ({ x: t, y: s.curva.modelo[i] })), type: 'line', borderColor: '#b3261e', pointRadius: 0 }],
    { scales: { x: { title: { display: true, text: 'Tiempo (s)' } }, y: { title: { display: true, text: 'Fallas acumuladas' } } } })
    // Si surpyval no pudo ajustar, muestro "-" en vez del número
    tabla('modulos', ['Módulo', 'Mejor modelo (AIC)', 'Fallas próximas 20 pruebas', 'Validación (real / predicho)', 'Riesgo relativo'],
      Object.entries(confiabilidad.modulos).map(([m, r]) => [m, r.mejorModelo, r.fallasEsperadasProximas ?? '-',
        `${r.validacion.realesHoldout} / ${r.validacion.predichasHoldout ?? '-'}`, r.riesgoRelativo ?? '-']))
  }
}

main()
