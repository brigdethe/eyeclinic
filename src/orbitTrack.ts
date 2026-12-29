export const BARRIER_WIDTH = 2.2
export const COMET_HALF_WIDTH = 13.362009904531874
// One CSS-pixel centerline for comet windows and both correction renderers.
export function orbitTrack(width:number,height:number) {
 const d=Math.hypot(width,height), U=[width/d,-height/d], V=[height/d,width/d]
 const scale=Math.min(width<768?142.857:171.429,width*.9,height*.9)/480
 const R=156*scale, C=[width/2,height/2], T=C.map((v,i)=>v+R*U[i])
 const theta=Math.atan2(U[1],U[0])
 const at=(s:number)=> {
  if(s>=0) return {point:T.map((v,i)=>v+s*V[i]),tangent:V}
  const a=theta+s/R
  return {point:[C[0]+R*Math.cos(a),C[1]+R*Math.sin(a)],tangent:[-Math.sin(a),Math.cos(a)]}
 }
 return {C,R,T,U,V,scale,at}
}
