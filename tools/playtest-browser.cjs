// Chrome is the capture reference. Opt in to Playwright's other locally
// installed engines with ASTRA_BROWSER=webkit or ASTRA_BROWSER=firefox.
const {chromium,firefox,webkit}=require('playwright')

module.exports=function launchBrowser(){
  switch(process.env.ASTRA_BROWSER||'chrome'){
    case 'chrome':return chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
    case 'firefox':return firefox.launch()
    case 'webkit':return webkit.launch()
    default:throw Error('Choose chrome, firefox or webkit for ASTRA_BROWSER.')
  }
}
