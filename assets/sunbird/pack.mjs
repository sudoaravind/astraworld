import {readFileSync,writeFileSync} from 'node:fs';
import {build} from './.work/node_modules/esbuild/lib/main.js';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const bundle=await build({entryPoints:['viewer.js'],nodePaths:[resolve('.work/node_modules')],bundle:true,minify:true,write:false,legalComments:'inline',format:'iife'});
const b64=name=>readFileSync(name).toString('base64');
const page=readFileSync('layout.html','utf8')
  .replace('CANOPY_URL','data:image/png;base64,'+b64('.work/Canopy.png'))
  .replace('BIRD_BASE64',b64('Sunbird.glb')).replace('TWIG_BASE64',b64('.work/Twig.glb'))
  .replace('VIEWER_SOURCE',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
  .replace('</head>',()=> '<!-- '+readFileSync('.work/node_modules/three/LICENSE','utf8')+' -->\n</head>');
writeFileSync('Sunbird.html',page);
