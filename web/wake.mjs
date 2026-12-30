// A small patch of water in metres, sampled on the flight clock. The origin
// moves in whole cells so waves already in the pool stay where they were made.
export const size = 224
const cell = 1/160
export const extent = size*cell
const field = () => new Float32Array(size*size)
const wingOffset = .038
const reach = .38

export function wingProximity(y,bank,side) {
  const gap=y+side*wingOffset*Math.sin(bank)
  return Math.max(0,Math.min(1,(reach-gap)/.328))
}

export class Wake {
  height = field()
  velocity = field()
  nextHeight = field()
  nextVelocity = field()
  pixels = new Uint8Array(size*size).fill(128)
  x = 0
  z = 0
  previous = null
  remaining = 0

  update({ticks,x,y,z,heading,bank}, stroke) {
    const from = this.previous
    if (from && ticks === from.ticks) return false
    this.previous = {ticks,x,y,z,heading,bank,stroke}
    const steps = from ? ticks-from.ticks : 0
    if (steps < 1 || steps > 6 || Math.hypot(x-from.x,z-from.z)>extent) {
      this.height.fill(0)
      this.velocity.fill(0)
      this.pixels.fill(128)
      this.remaining = 0
      this.x = Math.round(x/cell)*cell
      this.z = Math.round(z/cell)*cell
      return true
    }
    // A bank can bring one wing within reach before the body descends.
    const drop = wingOffset*Math.max(Math.abs(bank),Math.abs(from.bank))
    if (!this.remaining && Math.min(y,from.y)-drop >= reach) return false
    const substeps = steps*3
    const travelX=(x-from.x)/(cell*substeps), travelZ=(z-from.z)/(cell*substeps)
    for (let i=1; i<=substeps; i++) {
      const mix = (a,b) => a+(b-a)*i/substeps
      this.step(mix(from.x,x),mix(from.z,z),mix(from.y,y),mix(from.heading,heading),
        mix(from.bank,bank),mix(from.stroke,stroke),travelX,travelZ)
    }
    if (!this.remaining) {
      this.pixels.fill(128)
      return true
    }
    for (let i=0; i<this.pixels.length; i++) {
      this.pixels[i] = Math.max(0, Math.min(255, Math.round(128+this.height[i]*155)))
    }
    return true
  }

  step(x,z,y,heading,bank,stroke,travelX,travelZ) {
    const dx = Math.round((x-this.x)/cell), dz = Math.round((z-this.z)/cell)
    this.x += dx*cell
    this.z += dz*cell
    const h=this.height, v=this.velocity, next=this.nextHeight, speed=this.nextVelocity
    next.fill(0)
    speed.fill(0)
    // Damped wave equation at 180 Hz. Read from the old grid, offset by
    // the move, and leave newly exposed water flat.
    if (this.remaining > 0) {
      this.remaining--
      const endX=Math.min(size-1,size-1-dx), endZ=Math.min(size-1,size-1-dz)
      for(let j=Math.max(1,1-dz); j<endZ; j++) {
        for(let i=Math.max(1,1-dx); i<endX; i++) {
          const k=j*size+i, old=k+dz*size+dx
          const lap=h[old+1]+h[old-1]+h[old+size]+h[old-size]-4*h[old]
          speed[k]=.974*v[old]+.42*lap
          next[k]=h[old]+speed[k]
        }
      }
    }
    this.height=next
    this.velocity=speed
    this.nextHeight=h
    this.nextVelocity=v
    // Sweep each wing's pressure footprint along the path. A glide leaves
    // two soft trails and a hovering downstroke sends a pulse outwards.
    const length=Math.hypot(travelX,travelZ)
    const count=Math.max(1,Math.ceil(length/2))
    for(const side of [-1,1]){
      const proximity=wingProximity(y,bank,side)
      if(!proximity)continue
      this.remaining=300
      // Let the glide subside between strokes, even when the bird is fast.
      const strength=proximity**2*(.33*stroke**4/(1+length)+(.043+.035*stroke)*length)/count
      const cx=(size-1)/2+(x-this.x+side*wingOffset*Math.cos(heading))/cell
      const cz=(size-1)/2+(z-this.z+side*wingOffset*Math.sin(heading))/cell
      const radius=.03/cell
      for(let s=0;s<count;s++) {
        const u=cx-travelX*s/count, w=cz-travelZ*s/count
        for(let j=Math.ceil(w-radius);j<=w+radius;j++)for(let i=Math.ceil(u-radius);i<=u+radius;i++){
          const falloff=1-((i-u)**2+(j-w)**2)/radius**2
          if(falloff>0)next[j*size+i]-=strength*falloff**3
        }
      }
    }
  }
}

// Leave wider, sunlit ripples behind the short pressure field. Space the
// impressions by distance so a fast pass still draws a continuous wake.
export function skimTrail(ring) {
  let last, previous, carry=0
  const ripples=[]
  return ({game:g,step,time,perched})=>{
    if(step>=0 || previous!==g || perched){
      ripples.length=0
      last=null
      carry=0
      previous=g
      if(step>=0 || perched)return
    }
    const {x,y,z,heading,bank,fold}=g
    const distance=last ? Math.hypot(x-last.x,z-last.z) : 0
    if(distance>0 && distance<2 && g.speed>2 && Math.min(y,last.y)<reach){
      const dx=Math.cos(heading),dz=Math.sin(heading)
      for(;carry<distance;carry+=.085){
        const t=carry/distance
        const h=last.y+(y-last.y)*t
        for(const side of [-1,1]){
          const strength=wingProximity(h,bank,side)**2*(1-fold)
          if(strength<.02)continue
          ripples.push({x:last.x+(x-last.x)*t+side*dx*.044,z:last.z+(z-last.z)*t+side*dz*.044,
            heading:-heading,side,time:last.time+(time-last.time)*t,strength})
        }
      }
      carry-=distance
    }
    last={x,y,z,time}
    while(ripples.length && (time-ripples[0].time>.55 || ripples.length>32))ripples.shift()
    for(const p of ripples){
      const age=(time-p.time)/.55
      ring(p.x,0,p.z,.016+.32*age,.084+.21*age,p.heading,.38-.3*age,p.strength*(1-age)*.72,false,p.side)
    }
  }
}
