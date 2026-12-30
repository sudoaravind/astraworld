import {isNight,isEvening} from './daylight.mjs'
// Sound is local to the listener. The game clock triggers gestures and the
// audio clock resolves the much finer timing inside a chirp, impact or rustle.
import { wingProximity } from '../wake.mjs'
import { cascadePools } from './sites.mjs'

const { sin, PI, random, hypot } = Math
const rand = (a,b) => a + random()*(b-a)
const clamp = x => Math.max(0,Math.min(1,x))
const near = (p,q,r) => q ? clamp(1-hypot(q.x-p.x,q.y-p.y,q.z-p.z)/r) : 0

// The camera can orbit independently of Pip. Its first column points right.
function side({game:p,view},q) {
  const right = view.matrixWorld.elements
  const x = q.x-p.x, z = q.z-p.z
  return .8*(x*right[0]+z*right[2])/Math.max(2,hypot(x,z))
}

export function waterMix(f,{sites,gardens}) {
  const {game:p,step,age} = f
  const surge = step === 22 ? clamp((age-4)*.7) : step === 23 ? 1 : 0
  let rush = near(p,sites.gate,43)*surge*.76
  let balance = rush ? side(f,sites.gate) : 0
  // Blend the bearings as Pip passes each ledge. The loudest pool sets
  // the overall level so the middle of the ravine doesn't get too loud.
  let weight = 0, sum = 0
  for (const pool of cascadePools) {
    const strength = near(p,pool,40)
    if (!strength) continue
    rush = Math.max(rush,strength)
    weight += strength**2
    sum += strength**2*side(f,pool)
  }
  if (weight) balance = sum/weight

  // Zero is both the unflooded river level and the flood map's dry value.
  const surface = f.water(p.x,p.z)
  const gap = surface >= gardens.height(p.x,p.z) ? p.y-surface : Infinity
  const lapping = clamp(1-gap/2.4)
  const wake = !lapping || f.perched || f.cinematic ? 0 : Math.max(
    wingProximity(gap,p.bank,-1), wingProximity(gap,p.bank,1))**2
  return {rush,balance,lapping,wake}
}

function noiseBuffer(ac) {
  const buffer = ac.createBuffer(2,Math.floor(ac.sampleRate*3.73),ac.sampleRate)
  for (let ch=0; ch<2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i=0; i<data.length; i++) data[i] = 2*random()-1
  }
  return buffer
}

// A whistle follows a pitch curve within each syllable. Phase stays
// continuous through the scoops. Breath roughens the pitch at both ends.
function whistle(ac,hz,seconds,bends,human) {
  const rate = ac.sampleRate
  const buffer = ac.createBuffer(1,Math.ceil(seconds*rate),rate)
  const data = buffer.getChannelData(0)
  const tremor = rand(0,2*PI), flutter = rand(0,2*PI)
  let phase = 0, air = 0
  for (let i=0; i<data.length; i++) {
    const u = i/data.length, t = i/rate
    const f = u*(bends.length-1), j = Math.floor(f), k = f-j
    const curve = bends[j] + (bends[j+1]-bends[j])*k*k*(3-2*k)
    const vibrato = sin(tremor+t*(human?37:77))
    const attack = clamp(t/(human ? .036 : .013))
    const release = clamp((seconds-t)/(seconds*.32))
    const envelope = sin(attack*PI/2)*sin(release*PI/2)
    air = .985*air + .015*(2*random()-1)
    phase += 2*PI*hz/rate*(curve + .009*vibrato + air*(.13-.1*envelope))
    const tone = sin(phase) + (human ? .042 : .134)*sin(2*phase+.3*vibrato) + .018*sin(3*phase)
    data[i] = envelope*(.91+.05*vibrato+.04*sin(flutter+103*t)+air)*tone
  }
  return buffer
}

function makeMix(ac,noise,ctx) {
  const {sites} = ctx
  const output = ac.createGain()
  output.connect(ac.destination)
  const effects = ac.createGain()
  effects.connect(output)
  const sources = new Set()
  let now = ac.currentTime

  function band(hz,q) {
    const filter = ac.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    return filter
  }

  function pan(x) {
    const node = ac.createStereoPanner()
    node.pan.value = x
    return node
  }

  // Two quiet, diffuse reflections from opposite banks.
  for (const [lag,x,level] of [[.079,-.62,.135],[.183,.73,.079]]) {
    const delay = ac.createDelay(.25), gain = ac.createGain()
    delay.delayTime.value = lag
    gain.gain.value = level
    effects.connect(delay).connect(band(1350,.43)).connect(pan(x)).connect(gain).connect(output)
  }

  function sample(buffer) {
    const node = ac.createBufferSource()
    node.buffer = buffer
    return node
  }

  function play(source,start,seconds,level,x,attack,filter) {
    const volume = ac.createGain()
    const end = start+seconds
    if (attack == null) volume.gain.value = level
    else {
      volume.gain.setValueAtTime(0,start)
      volume.gain.linearRampToValueAtTime(level,start+attack)
      volume.gain.exponentialRampToValueAtTime(.00001,end)
    }
    const signal = filter ? source.connect(filter) : source
    signal.connect(volume).connect(pan(x)).connect(effects)
    sources.add(source)
    source.onended = () => sources.delete(source)
    if (source.buffer === noise) {
      source.loop = true
      source.start(start,random()*noise.duration)
    } else source.start(start)
    source.stop(end)
  }

  function brush(delay,hz,length,level,x,attack=.004,q=.78,to=hz) {
    const filter = band(hz,q)
    if (hz !== to) {
      filter.frequency.setValueAtTime(hz,now+delay)
      filter.frequency.exponentialRampToValueAtTime(to,now+delay+length)
    }
    play(sample(noise),now+delay,length,level,x,attack,filter)
  }

  function ring(delay,hz,length,level,x,to=hz) {
    const node = ac.createOscillator()
    node.frequency.setValueAtTime(hz,now+delay)
    if (to !== hz) node.frequency.exponentialRampToValueAtTime(to,now+delay+length)
    play(node,now+delay,length,level,x,.003)
  }

  function chirp(delay,hz,length,bends,level,x,human=false) {
    const buffer = whistle(ac,hz,length,bends,human)
    play(sample(buffer),now+delay+.012,buffer.duration,level,x)
    brush(delay,hz*1.12,length*1.75,level*(human?1.65:.45),x,.023,2.4,hz*.82)
  }

  function call(who,level,x,after=false,pairOnly=false) {
    const bird = who === 'Pip', kids = who === 'Kayal' || who === 'Child'
    const base = (bird?2090:kids?1230:1045)*rand(.985,1.015)
    const second = bird ? .165 : .235
    const last = bird ? .382 : kids ? .69 : .526
    chirp(0,base,bird ? .117 : .166,[.83,.988,1.014,1,.983,.94],level,x,!bird)
    chirp(second,base*1.288,bird ? .151 : .202,[.89,.987,1,1.024,1.015,.95],level*.88,x,!bird)
    if(pairOnly)return
    // Mullai always comes in a little flat. Ilango finishes Kayal's call.
    const finish = bird ? 1 : kids ? (after ? 1 : rand(.82,.89)) : .966
    const bends = kids && !after ? [.81,.97,1.07,.99,.94,.83] : [.95,1.025,1,.99,.995,.98,.91]
    chirp(last,base*1.115*finish,bird ? .249 : .326,bends,level*.93,kids ? x*.7+.22 : x,!bird)
  }

  // The Third Note shares the garden's soundscape. Calls are directed by
  // the scene so a wild bird, a lure and a human reply can sound different.
  function cue(f,{name,position,voice}) {
    const x=position ? side(f,position) : 0
    const gain=position ? .45+.55*near(f.game,position,26) : 1
    switch(name){
      case 'call':
        chirp(0,2180,.115,[.72,1,1.12,.91],.115*gain,x)
        return chirp(.10,2740,.089,[1.05,1,.92,.81],.071*gain,x)
      case 'reply':
        chirp(.06,1740,.16,[1.08,1,.88,.86,1.04],.091*gain,x)
        return chirp(.215,1815,.093,[1,.89,.79],.071*gain,x)
      case 'echo':
        chirp(.12,1670,.18,[.86,1.02,1,.92],.095*gain,x)
        return chirp(.37,2151,.235,[.82,1,1,.97,.76],.078*gain,x)
      case 'dew':
        brush(0,846,.157,.034*gain,x,.012,.7,1466)
        return ring(.026,932,.091,.014*gain,x,1588)
      case 'tap':
        wood(0,.034,715,x)
        return ring(.017,1884,.323,.045,x,1492)
      case 'swing':
        // A dry pivot and a lighter scrape on the way back.
        wood(.12,.023*gain,414,x)
        brush(.14,836,.24,.104*gain,x,.038,9,1528)
        brush(.18,1752,.134,.041*gain,x,.018,14,2340)
        return brush(1.13,1301,.21,.078*gain,x,.027,11,819)
      case 'bronze': {
        const f=voice==='small'?1953:voice==='large'?1269:1577
        wood(0,.048*gain,617,x)
        for(const [partial,volume,length] of [[1,1,1.85],[1.013,.45,1.427],[2.408,.394,.89],[3.167,.27,.547],[4.59,.11,.372]])
          ring(.002,f*partial,length,.076*volume*gain,x)
        return
      }
      case 'mimic': {
        const f=voice==='small'?1953:voice==='large'?1269:1577
        chirp(0,f,.232,[.86,1,1.032,.974,.99,1.02,.89],.126*gain,x)
        return chirp(.042,f*2.142,.122,[.991,1.019,.971,.949],.031*gain,x)
      }
      case 'pin':
        wood(0,.102,502,x)
        ring(.064,1280,.56,.032,x)
        return brush(.086,510,.58,.113,x,.035,1,310)
      case 'cheep':
        chirp(0,2850,.096,[.81,1,1.19,1,.78],.083*gain,x)
        return chirp(.17,2510,.111,[.69,.96,1,1.09,.87],.097*gain,x)
      case 'duck':
        for(const t of [0,.324]){
          brush(t,964,.168,.088*gain,x,.026,1,674)
          for(let i=1;i<5;i++)ring(t,238*i,.237,.052*gain/i,x,173*i)
        }
        return
      case 'croak': {
        const hz=voice==='treble'?802:561
        for(let i=0;i<6;i++){
          const t=i*.025,base=hz*(1+.067*Math.sin(i*.73))
          ring(t,base,.043,.04*gain,x,base*.93)
          ring(t,base*1.94,.032,.013*gain,x,base*2.15)
        }
        return brush(0,hz*1.67,.163,.064*gain,x,.015,1,hz)
      }
      case 'paddle':
        brush(0,425,.76,.125*gain,x,.07,.72,1180)
        return brush(.32,1340,.43,.061*gain,x,.084,1.3,640)
      case 'footfall':
        brush(0,120,.49,.27*gain,x,.034,.6,68)
        return brush(.01,820,.48,.091*gain,x,.017,.72,340)
      case 'pair': return call(voice??'Pip',.14*gain,x,false,true)
      case 'imitate':
        chirp(0,1961,.154,[.62,1.09,.89,.98,1.02,.85],.092*gain,x)
        return chirp(.224,2553,.19,[.77,1.11,.93,1.05,.86],.093*gain,x)
      case 'last':
        if(voice==='First bird')return chirp(0,1987,.415,[.92,1.006,1.02,.997,1,.926,.89],.148*gain,x)
        if(voice==='Pip')return chirp(0,2330,.25,[.95,1.025,1,.99,.995,.98,.91],.14*gain,x)
        return chirp(0,1125,.42,[.94,1.02,1,.99,.97,.9],.14*gain,x,true)
      case 'whisper': return chirp(0,1770,.44,[.87,1,.94,1.08,.88],.065,x)
      case 'water': return splash(.24*gain,x)
      case 'bell': return bell(.09*gain)
      case 'alarm':
        wood(0,.14,380,x)
        return wood(.14,.11,260,x)
      case 'rustle': return brush(0,1860,.62,.22,x,.018,.7,540)
      case 'wing': return brush(0,810,.24,.15,x,.03,.56,1920)
      case 'wind': return brush(0,170,1.8,.27,x,.43,1,410)
      case 'rain': return brush(0,2400,1.2,.11,x,.1)
    }
  }

  function bell(level) {
    // Split modes give the bronze a slow beating tail after the hard strike.
    for (const [hz,amp,decay] of [[157,.42,6],[159,.26,5.9],[312,1,6.3],[314.7,.54,5.8],
      [374,.37,4.5],[468,.23,4],[631,.54,4.1],[849,.22,2.9],[1118,.39,2.7],
      [1387,.28,1.9],[1878,.19,1.3],[2521,.16,.9],[3599,.11,.42]]) {
      ring(0,hz,decay,level*amp,rand(-.34,.34))
    }
    brush(0,1750,.29,level*2.4,-.1)
    ring(.002,116,.26,level*.65,0,71)
  }

  function wood(delay,level,hz,x) {
    brush(delay,hz*3,.105,level*2,x,.001)
    ring(delay,hz,.168,level,x,hz*.87)
    ring(delay+.003,hz*2.83,.08,level*.45,x)
  }

  function splash(level,x) {
    brush(0,590,.79,level,x,.064,.52,1320)
    for (let i=0; i<8; i++) {
      const hz = rand(330,1680)
      ring(rand(.02,.36),hz,rand(.035,.135),level*.055,x,hz*1.9)
    }
  }

  // A small curl of water breaks into a few rising bubbles. Keep these
  // much shorter and lighter than the oar or the breaking branches.
  function ripple(level,x) {
    const pitch = rand(310,675)
    brush(0,pitch,.42,level*.74,x,.026,.67,pitch*2.6)
    for (let i=0; i<9; i++) {
      const hz = pitch*rand(.78,3.5)
      ring(rand(0,.19),hz,rand(.066,.18),level*rand(.055,.22),x,hz*rand(1.6,3.1))
    }
  }

  function wildlife(twilight,night,level,x) {
    if (twilight) {
      const hz = rand(3340,4290)
      for (let i=0; i<7; i++) brush(i*.079,hz,.086,level*4.6,x,.018,24)
      if (night) for (let i=0; i<3; i++) ring(1+i*.18,335,.32,level*.86,-x,178)
    } else if (random() < .5) {
      const hz = rand(1690,3260)
      chirp(0,hz,.19,[.7,.93,1,.97,.74,.58],level,x)
      for (let i=0; i<3; i++) chirp(.27+i*.089,hz,.074,[.89,1.23,.97],level*.75,x)
    } else {
      const hz = rand(1120,1860)
      chirp(0,hz,.28,[.84,.86,.92,1.08,1.15,1.11],level,x)
      chirp(.37,hz,.22,[1.1,1.16,1,.79,.83],level*.84,x)
      if (random()<.6) chirp(.98,hz*.91,.34,[.86,.92,1.08,1.13,1.1],level*.54,-x)
    }
  }

  function split(power) {
    for (let i=0; i<7; i++) wood(rand(0,.25),power*rand(.24,1),rand(105,570),rand(-.53,.53))
    brush(0,160,1.45,power*4,0,.045,2,63)
  }

  function scene(id,at,f) {
    if (id === 'memory') {
      if (at(.5)) brush(0,1620,.68,.074,-.12,.19,.91,2890)
      if (at(4.27)) chirp(0,2560,.183,[.73,.99,1.03,.95,.82],.076,.07)
    }
    if ((id==='duet' || id==='ending') && at(1.8))call('Kayal',.128,.1,id==='ending')
    if (id==='rescue' && at(6))call('Kayal',.125,.1)
    if (id==='bank' && at(1.48))wood(0,.09,135,-.2)
    if (id==='fall' && f.salvaged && at(12.05))wood(0,.095,231,.16)
    if (id==='bank' && at(6.8))call('Mullai',.14,-.16)
    if (id==='gate' && f.salvaged && at(8)){split(.085);splash(.48,-.6)}
    if ((id==='reply' && at(1.55)) || (id==='ending' && at(9.7))) {
      call('Mullai',.138,-.16)
    }
    if (id==='workers' && f.relay && (at(.15)||at(.85)||at(1.55)))bell(.087)
    if (id === 'bell') {
      if (at(2.82)) bell(.105)
      if (at(4.11)) bell(.091)
    }
    if (id === 'gate') {
      if (at(4)) {
        wood(0,.13,178,-.23)
        brush(0,297,1.88,.46,-.15,.28,5,114)
        brush(.28,218,3,f.salvaged?.29:.79,0,.74,.49,1510)
      }
      if (at(5.66)) splash(.38,.3)
    }
    if (id === 'fall' && !f.salvaged) {
      if (at(.29)) split(.043)
      if (at(1.34)) split(.081)
      if (at(2.38)) {
        split(.106)
        brush(0,685,2.14,.47,.2,.74,.54,2580)
      }
      if (at(3.18)) {
        ring(0,91,1.93,.28,0,31)
        brush(0,114,2.8,1.6,0,.023,.44,55)
        split(.087)
        splash(.61,-.22)
      }
    }
    if ((id === 'launch' || id === 'rescue') && (at(.54) || at(2.18))) {
      wood(0,.039,227,-.25)
      splash(.17,.34)
    }
    if (id === 'workers' && at(2.78)) {
      brush(0,184,1.3,.53,.16,.18,.47,88)
      splash(.26,.2)
    }
  }

  function layer(hz,q,bus=output) {
    const source = sample(noise), filter = band(hz,q), gain = ac.createGain()
    gain.gain.value = 0
    source.connect(filter).connect(gain).connect(bus)
    source.loop = true
    source.start(now,random()*noise.duration)
    sources.add(source)
    return (volume,freq=hz,x=.17) => {
      gain.gain.setTargetAtTime(volume,now,x)
      filter.frequency.setTargetAtTime(freq,now,.17)
    }
  }
  const current = pan(0)
  current.connect(output)
  const wind = layer(245,.71), leaves = layer(1290,.94), rain = layer(5030,.74)
  const falls = layer(213,.55,current), spray = layer(1760,.68,current)
  const wings = layer(902,.96), wash = layer(720,.68)

  let nextWild = rand(1.6,2.8), nextDrop = .16, nextSplash = .8, nextMix = 0
  let response, nextRipple = .26
  function update(f,prev) {
    now = (f.recordTime ?? ac.currentTime)+.004
    const {game:p, time, dt, step, callAge, actors, cinematic, sun, perched} = f
    const id = cinematic?.id, t = cinematic?.t
    const storm = id === 'memory' ? .37 : f.rain
    const night = isNight(sun), twilight = night || isEvening(sun)
    const mullai = actors?.Mullai?.position ?? sites.mullai
    const kayal = actors?.Kayal?.position ?? sites.cloth
    const garden = near(p,mullai,22), village = near(p,kayal,30)
    const at = mark => t >= mark && t-mark < .25 && (prev?.id !== id || prev.t < mark)
    const called = callAge < .2 && (prev == null || callAge < prev.callAge)
    if (!id && step===18 && prev && time%5<prev.time%5)call('Kayal',.105,side(f,kayal))
    if (!id && f.question!=null && prev?.question==null)call('Kayal',.13,.15,false,true)
    if (f.shoreCue) cue(f,f.shoreCue)
    if (f.cues) for(const sound of f.cues)cue(f,sound)
    if (called && !f.cues) {
      if(id==='launch')chirp(0,2090*1.115,.27,[.95,1.025,1,.99,.995,.98,.91],.132,0)
      else call('Pip',.132,0)
      response = prev?.step===18 && step===19 ? 'Kayal' : garden > .13 ? 'Mullai' : village > .15 ? 'Kayal' : null
    }
    if (id) {
      response = null
      scene(id,at,f)
    } else if (response && callAge > .91) {
      const child = response === 'Kayal'
      if (callAge < 1.17) call(response,.068+.061*(child?village:garden),side(f,child?kayal:mullai),step>=26)
      response = null
    }

    const kidsPlaying = step < 15 || step >= 26
    const playTime = prev && time > prev.time && time%10 < prev.time%10
    if (!f.cues && playTime && !id && !night && kidsPlaying && village > .36 && callAge > 2.4) {
      call('Kayal',.104*village,side(f,kayal),step>=26)
      nextWild = 3
    }
    const boat = f.boat?.root.position
    const rowing = near(p,boat,14)
    if (!id && (step < 24 || step===26 && !f.salvaged) && rowing && prev && sin(time*3.1) > 0 && sin(prev.time*3.1) <= 0) {
      const x = side(f,boat)
      wood(0,.026*rowing,268,x)
      splash(.155*rowing,x)
    }
    const speed = Math.abs(p.speed), flight = clamp(speed/9.5)
    const {rush,balance,lapping,wake} = waterMix(f,ctx)
    const gust = .5 + .29*sin(time*1.84+p.z*.1) + .21*sin(time*2.2)
    const shelter = Math.max(near(p,sites.reeds,30),near(p,sites.lake,30))*clamp((5-p.y)/2)
    const breeze = (.39+gust)*(.12+.92*storm+.23*clamp(p.y/20))*(1-.78*shelter)
    const beat = perched || id ? 0 : f.downstroke
    const focus = (id === 'gate' && t < 3.8 || callAge < 2 || id === 'ending' || id === 'bell') ? .48 : 1
    if ((nextMix-=dt) <= 0) {
      nextMix = .026
      wind((.045+.29*breeze+.089*flight)*focus,126+95*gust+91*flight)
      leaves((.017+.048*breeze+.065*flight*shelter)*focus,1050+1210*gust)
      rain(storm*(.048+.031*gust)*focus,3110+1640*gust)
      current.pan.setTargetAtTime(balance,now,.095)
      falls(.61*rush*focus,192+135*gust)
      spray(.147*rush*focus,1260+770*gust)
      // The rig already blends glides and strokes. Use the same pulse as
      // the visible wake, with a slower decay for water than for feathers.
      wings(.076*beat*(.61+.74*clamp(p.climb/2.55))*focus,560+620*beat,.018)
      wash((lapping*(.022+.03*gust)+wake*(.09*flight+.07*beat**3))*focus,480+360*flight+210*beat,.052)
    }

    if (prev && !prev.id && f.mode === prev.mode && step >= prev.step && step <= prev.step+1) {
      if (prev.step === 3 && step === 4) {
        wood(0,.086,238,-.3)
        splash(.29,-.3)
      }
      if (f.carry !== prev.carry) {
        brush(0,1890,.47,.13,.1,.038,.71,3690)
        if ((f.carry || prev.carry) === 'twig') wood(.046,.049,rand(620,810),-.16)
        else brush(.098,3200,.29,.109,-.3,.045)
      }
      if (perched !== prev.perched) {
        brush(0,926,.29,.147,0,.027,.81,2140)
        if (perched) wood(.018,.027,725,.16)
      }
    }

    if ((nextDrop-=dt) <= 0) {
      nextDrop = rand(.04,.23)/(.33+storm)
      if (storm > .07) {
        const x = rand(-.88,.88), hz = rand(420,2030)
        const level = rand(.4,1.45)*Math.sqrt(storm)
        brush(0,hz*2.3,rand(.068,.164),.106*level,x,.002)
        ring(0,hz,.079,.019*level,x,hz*1.48)
      }
    }
    if ((nextSplash-=dt) <= 0) {
      nextSplash = rand(.45,1.17)
      if (rush > .13) splash(.112*rush,balance+rand(-.18,.18))
    }
    if ((nextRipple-=dt) <= 0) {
      nextRipple = rand(.34,1.1)/(1+2*flight*wake)
      if (lapping > .1 && !id) ripple((.06*lapping+.073*wake)*focus,rand(-.71,.71))
    }
    if ((nextWild-=dt) <= 0) {
      nextWild = rand(3.7,8.9)*(sun === 'dawn' ? .57 : twilight ? .64 : 1)
      if (!f.interior && !id && callAge > 2.4 && storm < .59 && rush < .51) {
        const x = rand(-.89,.89), level = rand(.016,.043)*(1-storm)*(1-.71*clamp(p.y/35))
        wildlife(twilight,night,level,x)
      }
    }
  }

  function stop() {
    const t = ac.currentTime
    output.gain.setTargetAtTime(0,t,.003)
    for (const source of sources) source.stop(t+.023)
    sources.clear()
  }
  return {update,stop}
}

export function makeAudio(ctx) {
  let ac, noise, mix, prev, muted = false
  let offline=false
  function record(seconds) {
    offline=true
    ac=new OfflineAudioContext(2,Math.ceil(seconds*48000),48000)
    noise=noiseBuffer(ac)
    return ac
  }
  function unlock() {
    if (offline || muted || ac?.state === 'running') return
    if (!ac) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      try { ac = new Context({latencyHint:'interactive'}) }
      catch { return }
      noise = noiseBuffer(ac)
    }
    if (ac.state !== 'running') ac.resume().catch(()=>{})
  }
  function stop() {
    mix?.stop()
    mix = null
  }
  function mute(value) {
    if (muted === value) return
    muted = value
    if (muted) stop()
    else unlock()
  }
  function update(f) {
    // Starting the context can take a frame. Don't consume the call that
    // unlocked playback or compare new actions with pre-interruption state.
    if (!ac || !offline && ac.state !== 'running' || muted) {
      stop()
      prev = null
      return
    }
    // Resetting flight input gives the camera one zero-length frame. Keep
    // the previous call time until the mixer can actually play its onset.
    if (!f.dt && !f.paused && !f.aerial && !f.editing) return
    const {step,time,callAge,carry,perched,mode,cinematic} = f
    const id = cinematic?.id, t = cinematic?.t
    const skipped = prev?.id && prev.id !== id && prev.t < prev.duration-.15
    if (skipped || prev?.mode !== mode || (prev?.id && prev.id === id && t < prev.t)) stop()
    if (f.paused || f.aerial || f.editing) stop()
    else {
      mix ??= makeMix(ac,noise,ctx)
      mix.update(f,prev)
    }
    prev = {question:f.question,step,time,callAge,carry,perched,mode,id,t,duration:cinematic?.duration}
    return true
  }
  return {update,unlock,mute,stop,record}
}
