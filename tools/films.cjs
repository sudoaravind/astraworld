// Split one deterministic performance at the actual boundaries of play.
// Publish the index last so a failed take can't replace a working scene.
const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {createHash}=require('node:crypto')

module.exports=async function recordFilms({page,tmp,dir,fps,take,errors,load,variants,events}){
  const target=path.join(dir,take.id.padStart(2,'0'))
  const clips=[]
  let encoder,exit,clip,n=0
  async function finish(){
    if(!encoder)return
    encoder.stdin.end()
    if((await exit)[0]!==0)throw Error('Failed to encode '+take.name)
    encoder=null
    const source=path.join(tmp,'shot.mp4')
    const version=createHash('sha256').update(fs.readFileSync(source)).digest('hex').slice(0,16)
    clip.file=version+'.mp4'
    clip.duration=n/fps
    fs.renameSync(source,path.join(tmp,clip.file))
    clips.push(clip)
  }
  async function branch({flags,events:inputs=events}){
    await load(flags)
    if(clips.length)await page.evaluate(list=>window.astraTake.exclude(list),clips.map(c=>c.sequence))
    for(let i=0;;i++){
      const frame=await page.evaluate(([dt,events])=>window.astraTake.next(dt,events),[i?1/fps:0,inputs])
      if(errors.length)throw Error(errors.join('\n'))
      if(frame.done)break
      if(frame.gap)continue
      if(!encoder || clip.sequence!==frame.sequence || frame.index<clip.starts.length-1){
        await finish()
        n=0
        clip={sequence:frame.sequence,starts:[]}
        encoder=spawn('ffmpeg',['-loglevel','error','-f','image2pipe','-framerate',String(fps),
          '-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','22',
          '-g',String(fps),'-pix_fmt','yuv420p','-movflags','+faststart',path.join(tmp,'shot.mp4')],
          {stdio:['pipe','ignore','inherit']})
        exit=once(encoder,'exit')
        encoder.stdin.on('error',e=>errors.push(e.message))
      }
      if(frame.index===clip.starts.length)clip.starts.push(n/fps)
      if(!frame.jpeg || frame.index!==clip.starts.length-1)throw Error('Missing shot in '+take.name)
      if(!encoder.stdin.write(Buffer.from(frame.jpeg,'base64')))await once(encoder.stdin,'drain')
      n++
    }
    await finish()
  }
  try{
    await branch({})
    for(const variant of variants)await branch(variant)
    fs.mkdirSync(target,{recursive:true})
    for(const file of fs.readdirSync(tmp))fs.renameSync(path.join(tmp,file),path.join(target,file))
    const index=path.join(tmp,'index.json')
    fs.writeFileSync(index,JSON.stringify(clips,null,2)+'\n')
    fs.renameSync(index,path.join(target,'index.json'))
    // Only retire files created by this encoder.
    for(const file of fs.readdirSync(target)){
      if(/^[a-f0-9]{16}\.mp4$/.test(file) && !clips.some(c=>c.file===file))fs.unlinkSync(path.join(target,file))
    }
    console.log('Published',target,clips.length,'conversations,',clips.reduce((n,c)=>n+c.starts.length,0),'shots')
  }finally{if(encoder && encoder.exitCode===null)encoder.kill()}
}
