// Reporter JUnit XML para Jasmine (de jasmine-reporters). Lo necesito porque flakeradar lee JUnit XML.
// Jasmine hace "new" de lo que exporto, así que devuelvo el reporter ya configurado.
const { JUnitXmlReporter } = require('jasmine-reporters')

module.exports = function ReporteJunit() {
  // Todo en un solo archivo: reports/tmp/junit.xml
  return new JUnitXmlReporter({ savePath: 'reports/tmp', filePrefix: 'junit', consolidateAll: true })
}
