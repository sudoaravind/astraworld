const fs=require('node:fs'),vm=require('node:vm')
const html=fs.readFileSync('gallery.html','utf8')
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],{children:[],append(b){this.children.push(b);this.firstChild=this.children[0]}}]))
let matches=new Set()
function inspect(s){for(const m of s.matchAll(/(?:href|src)="([^"]+)"/g)){if(!fs.existsSync(m[1]))throw Error(m[1]);matches.add(m[1])}}
inspect(html.split('<script>')[0])
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document:{getElementById(id){return ids[id]},createElement(){return {setAttribute(){},click(){this.onclick()}}}}})
for(const item of Object.values(ids)){for(const b of item.children){b.click();for(const el of Object.values(ids))inspect(el.innerHTML||'')}}
console.log('Gallery files checked',matches.size)
