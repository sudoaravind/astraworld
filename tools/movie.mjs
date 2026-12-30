// Assemble the current takes without rendering the game or recompressing the picture.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {scenes} from '../web/note/scenes.mjs'

const dir=resolve(process.argv[2]||'recordings')
const title='The Third Note'
const stem='The-Third-Note'
const time=ms=>new Date(Math.round(ms)).toISOString().slice(11,23).replace('.',',')
let frames=0,format,manifest='',metadata=';FFMETADATA1\ntitle='+title+'\n',captions='',lines=0
const sources=[],audio=[]
for(const [id,scene] of Object.entries(scenes)){
  const name='note-'+id.padStart(2,'0')
  const file=join(dir,name+'.mp4')
  const info=execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file])
  const [video,sound]=JSON.parse(info).streams
  if(video?.codec_name!=='h264'||sound?.codec_name!=='aac'||sound.sample_rate!=='48000')
    throw Error('Expected an H.264 take with 48 kHz AAC audio in '+file)
  const layout=[video.width,video.height,video.r_frame_rate,video.time_base].join(' ')
  format??=layout
  if(format!==layout)throw Error('Use the same resolution and frame rate for all takes. Check '+file)
  const [numerator,denominator]=video.r_frame_rate.split('/').map(Number)
  const fps=numerator/denominator
  if(!Number.isInteger(fps)||!(Number(video.nb_frames)>0))throw Error('Invalid frame metadata in '+file)
  const start=frames/fps
  frames+=Number(video.nb_frames)
  const end=frames/fps
  metadata+='[CHAPTER]\nTIMEBASE=1/1000\nSTART='+Math.round(start*1000)+'\nEND='+Math.round(end*1000)+'\n'
  metadata+='title='+id.padStart(2,'0')+' · '+scene.title+'\n'
  manifest+="file '../"+name+".mp4'\nduration "+(end-start).toFixed(9)+'\n'
  // Each AAC clip has its own priming samples. Decode them separately, then
  // align every audio cut to the video clock so delay can't build up over 22 cuts.
  sources.push('-i',file)
  const samples=Math.round(end*48000)-Math.round(start*48000)
  audio.push('['+(audio.length+2)+':a]apad,atrim=end_sample='+samples+',asetpts=PTS-STARTPTS[a'+audio.length+']')
  const subs=readFileSync(join(dir,name+'.srt'),'utf8')
  const shift=stamp=>{
    const [h,m,s,ms]=stamp.split(/[:,]/).map(Number)
    return time(Math.min(end*1000,start*1000+((h*60+m)*60+s)*1000+ms))
  }
  for(const block of subs.trim().split(/\r?\n\r?\n/)){
    if(!block)continue
    const [,timing,...text]=block.split(/\r?\n/)
    const [from,to]=timing.split(' --> ').map(shift)
    if(!to||!text.length)throw Error('Invalid subtitles for '+name)
    captions+=(++lines)+'\n'+from+' --> '+to+'\n'+text.join('\n')+'\n\n'
  }
}
const temp=mkdtempSync(join(dir,'.movie-'))
try{
  const list=join(temp,'takes.txt'),chapters=join(temp,'chapters.txt'),movie=join(temp,'movie.mp4')
  writeFileSync(list,manifest)
  writeFileSync(chapters,metadata)
  const mix=audio.map((_,i)=>'[a'+i+']').join('')+'concat=n='+audio.length+':v=0:a=1[mix]'
  execFileSync('ffmpeg',['-v','error','-copyts','-f','concat','-safe','0','-i',list,'-f','ffmetadata','-i',chapters,
    ...sources,'-filter_complex',audio.join(';')+';'+mix,'-map','0:v:0','-map','[mix]','-map_metadata','1',
    '-map_chapters','1','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',movie],{stdio:'inherit'})
  renameSync(movie,join(dir,stem+'.mp4'))
  writeFileSync(join(dir,stem+'.srt'),captions)
  console.log(join(dir,stem+'.mp4'),audio.length,'chapters,',frames,'frames,',lines,'lines')
}finally{
  rmSync(temp,{recursive:true,force:true})
}
