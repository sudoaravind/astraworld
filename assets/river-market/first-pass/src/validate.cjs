const fs = require('node:fs')
const validator = require('../cache/node_modules/gltf-validator')

async function validate() {
  for (const name of process.argv.slice(2)) {
    const data = new Uint8Array(fs.readFileSync('exports/' + name + '.glb'))
    const report = await validator.validateBytes(data, {maxIssues:25, writeTimestamp:false})
    const {numErrors, numWarnings} = report.issues
    console.log(name, numErrors, 'errors,', numWarnings, 'warnings')
    fs.writeFileSync('exports/' + name + '-validator.json', JSON.stringify(report, null, 2))
    if (numErrors || numWarnings) process.exitCode = 1
  }
}
validate().catch(error => {console.error(error); process.exitCode = 1})
