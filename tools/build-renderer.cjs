// Bundle the same Three.js used by the sunbird viewer. Opt our largest
// static atlases into Three's existing texImage2D path. This avoids a
// synchronous allocation followed by a separate sRGB sub-image upload.
const {build}=require('esbuild')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
let patched=false
build({
  absWorkingDir:root,
  entryPoints:['web/vendor/entry.js'],
  nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),
  bundle:true,format:'esm',minify:true,write:false,
  plugins:[{
    name:'static-atlas',
    setup(builder){
      builder.onLoad({filter:/three\.module\.js$/},({path})=>{
        const source=fs.readFileSync(path,'utf8')
        const start=source.indexOf('function uploadTexture(')
        const end=source.indexOf('function uploadCubeTexture(',start)
        const policy='const useTexStorage = ( texture.isVideoTexture !== true );'
        const at=source.indexOf(policy,start)
        if(start<0||at<start||at>=end)throw Error('Review 2D texture uploads in this Three.js version.')
        // Three r180 reverses the depth test but still biases decals away
        // from the camera. Preserve the direction of contact shadows and paint.
        const offset='gl.polygonOffset( factor, units );'
        if(!source.includes(offset))throw Error('Review reversed polygon offsets in this Three.js version.')
        patched=true
        const rule='const useTexStorage = texture.isVideoTexture !== true && texture.userData.staticAtlas !== true;'
        const contents=source.slice(0,at)+rule+source.slice(at+policy.length)
        return {contents:contents.replace(offset,
          'if ( depthBuffer.getReversed() ) gl.polygonOffset( -factor, -units ); else '+offset)}
      })
    },
  }],
}).then(({outputFiles})=>{
  if(!patched||outputFiles.length!==1)throw Error('Unexpected Three.js bundle.')
  fs.writeFileSync(path.join(root,'web/vendor/three.js'),outputFiles[0].contents)
}).catch(error=>{console.error(error);process.exitCode=1})
