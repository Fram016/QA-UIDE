// Mi mini framework: junto todo en un solo require.
module.exports = {
  ...require('./espias'),
  ...require('./generacion'),
  ...require('./integracion')
}
