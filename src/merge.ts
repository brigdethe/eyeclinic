import { morphStart } from './preloader.ts'
import { focusPlane, type Line } from './waves.ts'
import { orbitTrack, BARRIER_WIDTH, COMET_HALF_WIDTH } from './orbitTrack.ts'
type Point=[number,number]
export { morphStart }
export const outlinePath=(points:Point[])=>`M${points.map(p=>p.join(' ')).join(' L')} Z`
const mix=(a:number,b:number,t:number)=>t===1?b:a+(b-a)*t
export function morphFrame(width:number,height:number,lines:Line[],combine:number,sweep:number,extend=0) {
 const track=orbitTrack(width,height),plane=focusPlane(width,height,lines)
 const length=track.R*2.1, greenHead=-track.R*Math.PI*.6
 const halfSpan=Math.hypot(plane.end[0]-plane.start[0],plane.end[1]-plane.start[1])/2
 const head=mix(greenHead,length+6,sweep)
 const greenAt=(u:number)=>head-length+u*length
 const cyanHead=mix(greenHead-Math.PI*track.R,greenHead,combine)
 const sample=(group:number,u:number)=>{
  const s=group===0&&combine<1?cyanHead-length+u*length:greenAt(u)
  if(extend===0) return track.at(s)
  // Once the entire window has exited, extend along the SAME tangent line,
  // including its backward continuation. Never interpolate spatial chords.
  const distance=mix(greenAt(u),-halfSpan+2*halfSpan*u,extend)
  return {point:track.T.map((v,i)=>v+distance*track.V[i]),tangent:track.V}
 }
 const points=[0,1].map(group=>{
  const sides:Point[][]=[[],[]]
  for(let j=0;j<=64;j++) {
   const u=j/64, cap=Math.sqrt(Math.max(0,1-(Math.max(0,u-.82)/.18)**2))
   const profile=Math.pow(u,.7)*cap
   const half=mix(COMET_HALF_WIDTH*track.scale*profile,BARRIER_WIDTH/2,extend)
   const {point,tangent}=sample(group,u)
   for(let sign=0;sign<2;sign++) sides[sign].push([point[0]-tangent[1]*half*(sign?1:-1),point[1]+tangent[0]*half*(sign?1:-1)])
  }
  return [...sides[0],...sides[1].reverse()]
 })
 const overlap=Math.max(0,Math.min(1,(combine-.8)/.2))
 const cyanAlpha=combine===1?0:1-overlap*overlap*(3-2*overlap)
 return {points,center:track.C,start:plane.start,end:plane.end,thickness:BARRIER_WIDTH,
  opacity:mix(1,.22,extend),opacities:[cyanAlpha,1],
  eyeOpacity:1-Math.max(0,Math.min(1,head/length)),
  fills:[[mix(51,119,combine),mix(177,163,combine),mix(202,65,combine)],[119,163,65]]
   .map(c=>`rgb(${c.map(v=>Math.round(v*(1-extend))).join(', ')})`)}
}
