'use strict'
// Load optional npm packages with an actionable message instead of a stack trace.
const path = require('node:path')

function need(...names) {
  try {
    return names.map(name => require(name))
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error
    const scripts = path.dirname(__dirname)
    console.error('Logo Maker helpers need ' + names.join(' and ') + '. Install them once with:\n' +
      '  npm install --prefix ' + JSON.stringify(scripts))
    process.exit(1)
  }
}

module.exports = { need }
