// Render each take one fixed frame at a time. Browser speed cannot drop a line.
const fs=require('node:fs')
const path=require('node:path')
const {spawn,spawnSync}=require('node:child_process')
const {once}=require('node:events')
const {picture,cancel}=require('./encoding.cjs')
const {parseArgs}=require('node:util')
const {createInterface}=require('node:readline')
const root=path.resolve(__dirname,'..')
const options={}
for(const name of ['out','width','fps','route','demo','seconds','performance','cast'])options[name]={type:'string'}
for(const name of ['clean','quiet','relay','under','no-flowers','list','help','note','films','journey'])options[name]={type:'boolean'}
const {values:args,positionals:ids}=parseArgs({options,allowPositionals:true})
function clock(seconds){
  const n=Math.round(seconds*1000)
  return new Date(n).toISOString().slice(11,23).replace('.',',')
}
function run(command,params){
  const r=spawnSync(command,params,{stdio:['ignore','ignore','inherit']})
  if(r.error)throw r.error
  if(r.status!==0)throw Error(command+' exited '+r.status)
}
function chaptersFile(tmp,starts,n,fps){
  let metadata=';FFMETADATA1\ntitle=The Third Note\n'
  for(const [i,{id,title,at}] of starts.entries()){
    metadata+='[CHAPTER]\nTIMEBASE=1/'+fps+'\nSTART='+at+'\nEND='+(starts[i+1]?.at??n)+'\n'
    metadata+='title='+String(id).padStart(2,'0')+' · '+title+'\n'
  }
  const file=path.join(tmp,'chapters.txt')
  fs.writeFileSync(file,metadata)
  return ['-f','ffmetadata','-i',file,'-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2']
}
async function main(){
  if(args.journey){
    if(args.films||args.demo||ids.some(id=>id!=='all'))throw Error('Use --journey for a continuous performance from the opening.')
    args.note=true
    if(!ids.length)ids.push('all')
  }
  if(args.films){
    args.note=true
    if(args.seconds || args.demo)throw Error('Use --cast for a full film take. Use --note for preview takes.')
    args.out??=path.join(root,'web','films',...(args.cast?['cast',args.cast]:[]))
    if(args.cast && !/^[a-zA-Z0-9_-]+$/.test(args.cast))throw Error('Invalid cast name')
  }
  const scenes=args.note ? Object.entries((await import('../web/note/scenes.mjs')).scenes)
    .map(([id,scene])=>({id,title:scene.title})) : (await import('../web/story/journey.mjs')).scenes
  const performances=args.note ? JSON.parse(fs.readFileSync(args.performance||path.join(__dirname,'performances.json'),'utf8')) : {}
  if(args.journey&&!args.performance){
    Object.assign(performances,require('./playthrough.json'))
    if(args.quiet)Object.assign(performances,require('./quiet-playthrough.json'))
  }
  if(args.list || args.help || !ids.length){
    console.log('--journey records a continuous playthrough with chapter marks. Add --quiet for the alternate route.')
    console.log('node tools/record.cjs <scene ... | all> [--out DIR] [--route open|brace] [--width 1280] [--fps 24] [--clean] [--quiet] [--relay] [--under] [--no-flowers] [--demo Ravi]')
    console.log('The Third Note: add --note and use scene numbers 1–22, [--seconds N] [--performance FILE] [--cast NAME | --demo Gardener]')
    console.log('--films records the dialogue for in-game playback. Use --cast NAME for an alternate cast folder.')
    for(const s of scenes)console.log(s.id.padEnd(12),s.title)
    return
  }
  const master=args.films||args.journey
  const fps=Number(args.fps||(master?60:24)),width=Number(args.width||(master?1920:1280)),height=Math.round(width*9/32)*2
  if(!Number.isInteger(fps)||fps<10||fps>60||!Number.isInteger(width)||width<640||width>3840||width%2)throw Error('Use 10–60 fps and even width 640–3840.')
  if(args.route && !['open','brace'].includes(args.route))throw Error('Unknown route')
  if(args.cast && (!args.note || args.demo))throw Error('Use --cast NAME with --note and without --demo.')
  for(const id of ids)if(id!=='all' && !scenes.some(s=>s.id===id))throw Error('Unknown scene: '+id)
  const takes=[]
  for(const s of scenes){
    if(!ids.includes('all')&&!ids.includes(s.id))continue
    if(args.note){
      if(!performances[s.id]&&!args.seconds)throw Error('Scene '+s.id+' needs --performance FILE or --seconds N for a stationary take.')
      takes.push({id:s.id,name:'note-'+s.id.padStart(2,'0')})
      continue
    }
    const both=['gate','fall','ending'].includes(s.id)
    const routes=args.route?[args.route]:both?['open','brace']:[s.id==='brace'?'brace':'open']
    for(const route of routes){
      if(route==='open' && s.id==='brace' || route==='brace' && s.id==='crossing')continue
      takes.push({id:s.id,route,name:s.id+(both?'-'+route:'')})
    }
  }
  if(args.journey){
    takes.length=0
    takes.push({id:'1',name:'The-Third-Note'+(args.quiet?'-Quiet':'')})
  }
  if(!takes.length)throw Error('No scenes on this route.')
  run('ffmpeg',['-version'])
  const {chromium}=require('playwright')
  const dir=path.resolve(args.out||'recordings')
  fs.mkdirSync(dir,{recursive:true})
  const server=spawn('python3',['serve.py','0'],{cwd:root,stdio:['ignore','pipe','ignore']})
  const ready=once(createInterface({input:server.stdout}),'line')
  let browser
  try {
    const [start]=await Promise.race([ready,once(server,'exit').then(()=>{throw Error('Local server failed')})])
    const url=start.split(' ').at(-1)
    browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
    for(const take of takes){
      const page=await browser.newPage({viewport:{width,height}})
      const tmp=fs.mkdtempSync(path.join(dir,'.render-'))
      let encoder
      try{
        const errors=[]
        page.on('pageerror',err=>errors.push(err.message))
        page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,250))})
        const params=args.note ? new URLSearchParams({mode:'story',rehearse:take.id,capture:1,
          quality:'balanced'}) : new URLSearchParams({take:take.id,route:take.route,quality:'balanced'})
        if(args.note && args.seconds)params.set('seconds',args.seconds)
        if(args.cast)params.set('cast',args.cast)
        if(args.films)params.set('films','1')
        for(const key of ['quiet','clean','relay','under','journey'])if(args[key])params.set(key,'1')
        if(args['no-flowers'])params.set('noFlowers','1')
        if(args.demo)params.set('castDemo',args.demo)
        console.log('Rendering',take.name)
        page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
        const load=async flags=>{
          if(flags)params.set('flags',JSON.stringify(flags))
          else params.delete('flags')
          await page.goto(url+'?'+params)
          if(errors.length)throw Error(errors.join('\n'))
          await page.waitForFunction(()=>window.astraTake || document.querySelector('#load').textContent.includes('Could not'),null,{timeout:90000})
          if(!await page.evaluate(()=>!!window.astraTake))throw Error(await page.locator('#load').textContent())
        }
        if(args.films){
          const variants=args.performance?[]:require('./film-variants.json')[take.id]??[]
          await require('./films.cjs')({page,tmp,dir,fps,take,errors,load,variants,events:performances[take.id]})
          continue
        }
        await load()
        const video=path.join(tmp,'video.mp4'),sound=path.join(tmp,'mix.raw'),dest=path.join(tmp,'take.mp4')
        encoder=spawn('ffmpeg',[...picture(fps,false),video],{stdio:['pipe','ignore','inherit']})
        const exit=once(encoder,'exit')
        encoder.stdin.on('error',e=>errors.push(e.message))
        const starts=[]
        await page.evaluate(keys=>{window.performanceKeys=keys},args.journey?performances:performances[take.id])
        let n=0,last='',from=0,seq=0,srt=''
        while(true){
          const {done,id,text=''}=await page.evaluate(dt=>window.astraTake.next(dt,window.performanceKeys),n?1/fps:0)
          if(args.journey && !done && starts.at(-1)?.id!==id){
            const title=scenes.find(s=>+s.id===id).title
            starts.push({id,title,at:n})
            console.log(clock(n/fps),id,title)
          }
          if(errors.length)throw Error(errors.join('\n'))
          if(last!==text){
            if(last)srt+=(++seq)+'\n'+clock(from/fps)+' --> '+clock(n/fps)+'\n'+last+'\n\n'
            last=text
            from=n
          }
          if(done)break
          if(n>fps*(args.journey?961:181))throw Error('Capture exceeded time limit')
          const jpg=await page.screenshot({type:'jpeg',quality:94})
          if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain')
          n++
        }
        encoder.stdin.end()
        if((await exit)[0]!==0)throw Error('Video encoding failed')
        const samples=Math.round(n*48000/fps)
        if(args.journey){
          const count=48000*8
          for(let start=0;start<samples;start+=count){
            const data=await page.evaluate(([i,size])=>window.astraTake.sound(i,size),[start,count])
            fs.appendFileSync(sound,Buffer.from(data,'base64'))
          }
        }else fs.writeFileSync(sound,Buffer.from(await page.evaluate(()=>window.astraTake.sound()),'base64'))
        // Keep every encoded image, including the last few reordered H.264 frames.
        // Pad the audio to the end of the last picture before encoding it.
        const level=args.journey?'volume=5dB,alimiter=limit=.8:level=false:latency=true,':''
        const fade=args.journey?',afade=t=out:d=1.2:st='+Math.max(0,n/fps-1.2):''
        run('ffmpeg',['-v','error','-i',video,'-f','s16le','-ar','48000','-ac','2','-i',sound,
          ...(args.journey?chaptersFile(tmp,starts,n,fps):[]),
          '-c:v','copy','-af',level+'apad,atrim=end_sample='+samples+fade,'-c:a','aac','-b:a','192k','-movflags','+faststart',dest])
        const stem=path.join(dir,take.name)
        fs.renameSync(dest,stem+'.mp4')
        fs.writeFileSync(stem+'.srt',srt)
        console.log(stem+'.mp4',n,'frames,',seq,'lines')
      }finally{
        await cancel(encoder)
        await page.close()
        fs.rmSync(tmp,{recursive:true,force:true})
      }
    }
  }finally{
    server.kill()
    await browser?.close()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
