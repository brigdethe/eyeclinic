import * as THREE from 'three';

const IRIS = {
  blue:  {deep:'#0b2136', mid:'#3d7299', light:'#c3dde6', inner:'#b5762f'},
  green: {deep:'#14210f', mid:'#5d7a45', light:'#c3cb90', inner:'#b0742c'},
  hazel: {deep:'#1d1408', mid:'#7a6331', light:'#cdb573', inner:'#a3541c'},
  brown: {deep:'#120603', mid:'#5e2f14', light:'#b87a42', inner:'#7d3d14'},
  grey:  {deep:'#161e25', mid:'#6b7c87', light:'#d9e1e2', inner:'#a39070'},
};

const NOISE = /* glsl */`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n(vec2 p,float per,float sd){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=mod(i.x,per),b=mod(i.x+1.,per);
  return mix(mix(h21(vec2(a,i.y)+sd),h21(vec2(b,i.y)+sd),f.x),
             mix(h21(vec2(a,i.y+1.)+sd),h21(vec2(b,i.y+1.)+sd),f.x),f.y);
}
// collarette: the ragged ring where the two iris zones meet
float collar(float u){return .25+.07*(n(vec2(u*15.,1.),15.,21.)-.5)+.05*(n(vec2(u*52.,2.),52.,22.)-.5);}
`;

// Eye outline: a unit sphere smoothly joined to a tighter corneal sphere.
// Returns the radius and its slope for an angle off the gaze axis.
const PROFILE = /* glsl */`
vec2 profile(float c,float s){
  const float RC=.65,CZ=.445,K=.03;
  float q=sqrt(RC*RC-CZ*CZ*s*s),rc=CZ*c+q;
  float h=clamp(.5+.5*(rc-1.)/K,0.,1.);
  return vec2(mix(1.,rc,h)+K*h*(1.-h),h*(-CZ*s-CZ*CZ*s*c/q));
}`;

// Iris data map in polar space: u = angle, v = pupil edge (0) to rim (1).
// R fibre relief, G shade from crypts, folds and freckles.
const BAKE = /* glsl */`
precision highp float;
in vec2 vUv; out vec4 o;
${NOISE}
float ridge(vec2 p,float per,float sd){float r=1.-abs(2.*n(p,per,sd)-1.);return r*r;}
vec2 stroma(float u,float v){
  // openings in the stroma, long in the radial direction
  float cry=0.,rim=0.,bend=0.;
  for(int L=0;L<2;L++){
    float per=L==0?22.:46.,rows=L==0?3.2:5.;
    vec2 g=vec2(u*per,v*rows+float(L)*.4),id=floor(g);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 c=id+vec2(x,y),k=vec2(mod(c.x,per),c.y)+float(L)*71.;
      float r1=h21(k+3.1),r2=h21(k+9.7),r3=h21(k+17.3);
      if(r3<.62)continue;
      vec2 d=g-c-vec2(.2+.6*r1,.2+.6*r2);
      d.x+=.10*(n(vec2(u*per*3.,v*14.),per*3.,5.)-.5);
      float e=length(d/vec2(.16+.17*r3,.34+.26*r1))+.22*abs(d.y);
      cry=max(cry,smoothstep(1.08,.45,e)*(L==0?.9:.6));
      rim=max(rim,smoothstep(.3,0.,abs(e-1.08)));
      bend+=d.x*exp(-e*e*1.3)*(L==0?.011:.004);
    }
  }
  float zone=smoothstep(.10,.24,v)*smoothstep(.86,.55,v);
  cry*=zone;rim*=zone;
  // fibres wander, part around the openings, and cross each other
  float w=u+bend*zone+.010*(n(vec2(u*20.,v*2.5),20.,1.)-.5)+.0045*(n(vec2(u*64.,v*5.),64.,2.)-.5);
  float a=ridge(vec2(w*150.+v*2.2,v*1.6),150.,11.);
  float b=ridge(vec2(w*150.-v*2.6,v*1.9),150.,12.);
  float c=ridge(vec2(w*330.+v*3.,v*2.6),330.,13.);
  float d=ridge(vec2(w*640.-v*2.,v*4.),640.,14.);
  float clump=n(vec2(w*44.,v*1.8),44.,15.);
  float fib=max(a,b*.9)*.5+c*.34+d*.22;
  fib*=.55+.75*clump;
  float cl=collar(u);
  float ring=exp(-pow((v-cl)/.035,2.));
  float inner=smoothstep(cl+.02,cl-.03,v);
  fib=mix(fib,.22+.5*c+.38*ridge(vec2(w*210.,v*2.),210.,23.),inner*.8);
  fib+=ring*(.16+.28*n(vec2(u*90.,3.),90.,24.));
  // contraction folds, broken arcs towards the rim
  float fw=v*7.5+1.1*n(vec2(u*9.,v*2.),9.,31.);
  float fold=pow(.5+.5*cos(fw*6.2832),7.)*smoothstep(.42,.62,v)*smoothstep(.98,.85,v)*n(vec2(u*13.,v*5.),13.,32.);
  float H=clamp(mix(fib+rim*.12,.10+.42*c+.2*d,cry*.85),0.,1.);
  float occ=clamp((1.-.50*cry)*(1.-.5*fold)*(.62+.55*smoothstep(0.,.4,fib)),0.,1.);
  // a few freckles
  float sp=0.;vec2 g=vec2(u*18.,v*4.),id=floor(g);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 q=id+vec2(x,y),k=vec2(mod(q.x,18.),q.y)+130.;
    if(h21(k)<.86)continue;
    vec2 e=(g-q-vec2(h21(k+1.),h21(k+2.)))*vec2(1.,1.3);
    sp=max(sp,smoothstep(.17,.06,length(e)+.09*(n(vec2(u*300.,v*40.),300.,51.)-.5)));
  }
  return vec2(H,occ*(1.-.8*sp));
}
void main(){                      // 8 samples per texel keeps fine fibres clean in a small map
  vec2 px=vec2(dFdx(vUv.x),dFdy(vUv.y)),sum=vec2(0);
  for(int i=0;i<8;i++)sum+=stroma(vUv.x+(float(i)-3.5)/8.*px.x,vUv.y+(float(i%2)-.5)*.5*px.y);
  o=vec4(sum/8.,0.,1.);
}`;

const VERT = /* glsl */`
out vec3 vP;
${PROFILE}
void main(){
  vec3 d=normalize(position);
  vP=d*profile(d.z,length(d.xy)).x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
}`;

const FRAG = /* glsl */`
in vec3 vP;
uniform vec3 uCam,uDeep,uMid,uHi,uInner;
uniform mat3 uRot;
uniform float uPupil,uKey;
uniform sampler2D tIris,tVein;
${NOISE}
${PROFILE}
const float TAU=6.2831853,RI=.535,ZI=.785;
const vec3 KEY=vec3(-.600,.600,.529),RIM=vec3(.86,.12,-.49);

float vn(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
}
// rectangular light seen in direction d
float panel(vec3 d,vec3 c,vec2 hs,float soft){
  float z=dot(d,c);if(z<=.02)return 0.;
  vec3 x=normalize(cross(vec3(0,1,0),c)),y=cross(c,x);
  vec2 p=vec2(dot(d,x),dot(d,y))/z,q=abs(p)-hs;
  float s=length(max(q,0.))+min(max(q.x,q.y),0.)-.03;
  float m=smoothstep(soft,-soft,s)*(.72+.28*clamp(p.y/hs.y,-1.,1.));
  return m;
}
float cloudPuff(vec3 p,vec3 center,vec3 radii){
  return (length((p-center)/radii)-1.)*min(radii.x,min(radii.y,radii.z));
}
float cloudDensity(vec3 p,float soft){
  float shape=cloudPuff(p,vec3(-.06,.13,0.),vec3(.23,.25,.19));
  shape=min(shape,cloudPuff(p,vec3(-.30,-.05,.01),vec3(.20,.17,.15)));
  shape=min(shape,cloudPuff(p,vec3(.23,.02,-.02),vec3(.23,.20,.18)));
  shape=min(shape,cloudPuff(p,vec3(.18,.19,-.02),vec3(.14,.15,.14)));
  shape=min(shape,cloudPuff(p,vec3(.43,-.11,.01),vec3(.13,.11,.11)));
  shape=min(shape,cloudPuff(p,vec3(.02,-.12,0.),vec3(.40,.13,.18)));
  // Multiple noise scales break up both the silhouette and the cloud's interior.
  float billows=.55*vn(p*18.)+.30*vn(p*37.+7.3)+.15*vn(p*79.+19.1);
  float edge=max(.014,soft*.4);
  float body=1.-smoothstep(-edge,edge,shape+(.52-billows)*.075);
  float wisps=(1.-smoothstep(.005,.055,shape))*smoothstep(.56,.79,billows)*.3;
  return clamp(body+wisps,0.,1.);
}
// A small volume of sunlit cloud, seen through the curved wet reflection.
vec3 cloudLight(vec3 d,float soft){
  float z=dot(d,KEY);if(z<=.02)return vec3(0.);
  vec3 x=normalize(cross(vec3(0,1,0),KEY)),y=cross(KEY,x);
  vec2 p=vec2(dot(d,x),dot(d,y))/z;
  if(p.x<-.58||p.x>.64||p.y<-.35||p.y>.48)return vec3(0.);
  vec3 color=vec3(0.);float transmission=1.;
  for(int i=0;i<12;i++){
    vec3 samplePoint=vec3(p,.27-(float(i)+.5)*.045);
    float density=cloudDensity(samplePoint,soft);
    if(density<.001)continue;
    float shadow=cloudDensity(samplePoint+vec3(-.08,.12,.08),soft);
    float sunlight=exp(-2.4*shadow);
    vec3 light=mix(vec3(.22,.29,.39),vec3(1.,.98,.93),sunlight);
    float alpha=1.-exp(-density*.85);
    color+=transmission*alpha*light;
    transmission*=1.-alpha;
    if(transmission<.01)break;
  }
  return color;
}
// The room: a cloud reflection, a tall strip light, warm floor, dim ceiling.
vec3 room(vec3 d,float soft){
  vec3 c=mix(vec3(.10,.035,.03),vec3(.16,.17,.20),smoothstep(-.5,.8,d.y));
  c+=vec3(.20,.09,.06)*smoothstep(.1,-.9,d.y);
  c+=uKey*vec3(25.,26.,27.5)*cloudLight(d,soft);
  c+=vec3(12.,10.,8.6)*panel(d,vec3(.876,.10,.471),vec2(.055,.62),soft*1.5);
  return c;
}
void main(){
  vec3 d=normalize(vP),V;
  float c=d.z,s=sqrt(max(1e-7,1.-c*c)),th=acos(clamp(c,-1.,1.));
  vec2 dir=d.xy/s,pr=profile(c,s);
  vec3 P=d*pr.x,N=normalize(pr.x*d-pr.y*vec3(dir*c,-s));
  V=normalize(uCam-P);
  float ndv=dot(N,V),ff=ndv*abs(ndv);
  float cover=clamp(ff/max(fwidth(ff),1e-5)+.0,0.,1.);   // soft outline without MSAA
  ndv=max(ndv,0.);
  vec3 L=KEY*uRot,R2=RIM*uRot,Up=vec3(0,1,0)*uRot;       // world to eye space

  // ---------- white of the eye ----------
  float mott=vn(P*5.)*.6+vn(P*13.)*.4;
  float ang=atan(d.y,d.x)/TAU;
  vec2 dx=dFdx(d.xy),dy=dFdy(d.xy);
  float is2=1./max(s*s,1e-4);
  vec2 vu=vec2(ang,(th-.42)/1.9);
  vec2 gx=vec2((d.x*dx.y-d.y*dx.x)*is2/TAU,dFdx(th)/1.9),gy=vec2((d.x*dy.y-d.y*dy.x)*is2/TAU,dFdy(th)/1.9);
  float vx=textureGrad(tVein,vu,gx,gy).r;
  vec2 ve=vec2(clamp((vx-.2)/.68,0.,1.)*.88,min(vx*5.,1.)*.376)*smoothstep(2.32,1.9,th);
  float back=smoothstep(.75,2.3,th+.35*(mott-.5));
  vec3 alb=mix(vec3(.80,.755,.70),vec3(.62,.27,.21),back*.85);
  alb*=mix(vec3(.93,.90,.87),vec3(1.03),mott);
  alb=mix(alb,vec3(.60,.61,.63),.45*smoothstep(.66,.50,th));
  alb*=mix(vec3(1.),vec3(.86,.60,.62),ve.g*.75);
  alb*=mix(vec3(1.),vec3(.70,.13,.10),ve.r*.88);
  // light bleeds past the shadow line, red furthest
  vec3 wr=vec3(.40,.29,.245);
  vec3 kd=pow(clamp((dot(N,L)+wr)/(1.+wr),0.,1.),vec3(1.35));
  vec3 rd2=pow(clamp((dot(N,R2)+wr)/(1.+wr),0.,1.),vec3(1.6));
  float up=.5+.5*dot(N,Up);
  vec3 amb=mix(vec3(.15,.066,.052),vec3(.10,.10,.118),up);
  vec3 lit=uKey*vec3(1.16,1.12,1.06)*kd+vec3(.62,.42,.35)*rd2+amb;
  vec3 scl=alb*lit;

  // ---------- iris, seen through the cornea ----------
  vec3 T=refract(-V,N,1./1.336);
  T.z=min(T.z,-.12);
  float rp=uPupil,hz=.03;vec3 q=P;vec2 ir=vec2(0);float r=0.,v=0.;vec2 iu=vec2(0),ix=vec2(0),iy=vec2(0);
  for(int i=0;i<3;i++){
    q=P+T*((ZI+hz-P.z)/T.z);
    r=length(q.xy);v=(r-rp)/(RI-rp);
    iu=vec2(atan(q.y,q.x)/TAU,clamp(v,.004,.996));
    if(i==0){
      vec2 ax=dFdx(q.xy),ay=dFdy(q.xy);float k=1./max(r*r,1e-4),m=1./(max(r,1e-3)*(RI-rp));
      ix=vec2((q.x*ax.y-q.y*ax.x)*k/TAU,dot(q.xy,ax)*m);
      iy=vec2((q.x*ay.y-q.y*ay.x)*k/TAU,dot(q.xy,ay)*m);
    }
    ir=textureGrad(tIris,iu,ix,iy).rg;
    hz=.045*(1.-clamp(v,0.,1.))+.030*(ir.r-.4);
  }
  float e1=1./1024.,e2=1./160.;
  float hu=textureGrad(tIris,iu+vec2(e1,0),ix,iy).r-ir.r;
  float hv=textureGrad(tIris,iu+vec2(0,e2),ix,iy).r-ir.r;
  vec2 ra=q.xy/max(r,1e-3),ta=vec2(-ra.y,ra.x);
  float gu=.030*hu/(e1*TAU*max(r,.08)),gv=.030*hv/(e2*(RI-rp))-.045/(RI-rp);
  vec3 In=normalize(vec3(-ta*clamp(gu,-1.6,1.6)-ra*clamp(gv,-1.2,1.2),1.));

  float cv=clamp(v,0.,1.),cl=collar(iu.x);
  float pig=clamp(smoothstep(cl+.02,cl-.03,cv)*.75+smoothstep(cl+.34*n(vec2(iu.x*34.,cv*2.),34.,41.)+.10,cl-.05,cv)*.7,0.,1.);
  float hi=smoothstep(.42,1.05,ir.r);
  vec3 ic=mix(uDeep,uMid,smoothstep(.02,.52,ir.r));
  ic=mix(ic,uHi,hi*.62);
  ic=mix(ic,uInner*(.16+1.05*ir.r),pig*.68);
  ic*=ir.g;
  ic*=mix(1.,.07,smoothstep(.62,1.0,v));                         // dark outer ring
  float ruff=smoothstep(.055,.012,v+.018*(ir.r-.5));
  ic=mix(ic,vec3(.020,.008,.004),ruff);

  vec3 Li=normalize(mix(L,vec3(0,0,1),.34));                      // light bent by the cornea
  vec2 thr=q.xy+Li.xy/max(Li.z,.15)*.10;
  float open=smoothstep(.56,.40,length(thr))*smoothstep(-.05,.25,L.z);
  float foc=clamp(.5-.5*dot(q.xy/RI,normalize(L.xy+1e-4)),0.,1.);
  float caus=1.+2.3*foc*foc*foc*length(L.xy);                     // focused glow opposite the light
  float nl=max(dot(In,Li),0.);
  vec3 iL=uKey*vec3(1.42,1.40,1.35)*(nl*.88+.12)*open*caus+uKey*vec3(.16)*ir.r+amb*1.5;
  vec3 iris=ic*iL;
  float pup=smoothstep(rp-.007,rp+.005,r+.006*(ir.r-.4));
  iris=mix(vec3(.0025,.0016,.0014),iris,pup);

  // ---------- join, then the wet surface on top ----------
  float edge=th+.028*(mott-.5);
  float clear=smoothstep(.560,.455,edge);
  vec3 col=mix(scl,iris,clear);
  col*=1.-.30*exp(-pow((th-.505)/.035,2.));

  float wet=smoothstep(.43,.58,th);
  vec3 bp=P*17.;float b0=vn(bp);
  vec3 bg=vec3(vn(bp+vec3(.35,0,0)),vn(bp+vec3(0,.35,0)),vn(bp+vec3(0,0,.35)))-b0;
  vec3 Ns=normalize(N-wet*(.075*(bg-N*dot(bg,N))));
  vec3 rf=uRot*reflect(-V,Ns);
  float nv=max(dot(Ns,V),0.);
  float F=.026+.974*pow(1.-nv,5.);
  F=mix(F,F*.6,wet);
  vec3 spec=room(rf,mix(.012,.075,wet));
  float hor=clamp(1.+1.4*dot(uRot*N,rf),0.,1.);
  col=col*(1.-F)+min(spec,vec3(40.))*F*hor;

  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*cover,cover);
}`;

function createEyeball(renderer, {iris = 'blue', pupil = .4, seed = 7} = {}) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const IW = 1280, IH = 160, VW = 896, VH = 384;      // baked map sizes

  // 1. iris map, drawn once on the GPU
  const rt = new THREE.WebGLRenderTarget(IW, IH, {
    format: THREE.RGFormat, depthBuffer: false, generateMipmaps: true, wrapS: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter, anisotropy: aniso,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    vertexShader: 'in vec3 position;in vec2 uv;out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.);}',
    fragmentShader: BAKE,
  }));
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(before);
  quad.geometry.dispose(); quad.material.dispose();

  // 2. blood vessels, grown as branching paths, one byte per texel
  const veins = growVeins(VW, VH, seed);
  veins.anisotropy = aniso;

  // 3. the mesh
  const u = {
    uCam: {value: new THREE.Vector3()}, uRot: {value: new THREE.Matrix3()},
    uPupil: {value: 0}, uKey: {value: 1}, tIris: {value: rt.texture}, tVein: {value: veins},
    uDeep: {value: new THREE.Color()}, uMid: {value: new THREE.Color()},
    uHi: {value: new THREE.Color()}, uInner: {value: new THREE.Color()},
  };
  const ball = new THREE.SphereGeometry(1, 88, 44).rotateX(Math.PI / 2), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Int16Array.from(ball.attributes.position.array, x => Math.round(x * 32767)), 3, true));
  const tri = Array.from(ball.index.array), nIdx = tri.length, far = [];
  for (let i = nIdx - 3; i >= 0; i -= 3) far.push(tri[i], tri[i + 1], tri[i + 2]);
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array([...tri, ...far]), 1));
  const poleFirst = ball.attributes.position.getZ(tri[0]) > 0;
  ball.dispose();
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1);
  const eye = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: VERT, fragmentShader: FRAG, glslVersion: null,
    transparent: true, premultipliedAlpha: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  const m = new THREE.Matrix4();
  eye.onBeforeRender = (_r, _s, cam) => {
    u.uCam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(m.copy(eye.matrixWorld).invert());
    // far triangles first: the cornea goes last when seen from the front, first from behind
    geo.setDrawRange((u.uCam.value.z > 0) === poleFirst ? nIdx : 0, nIdx);
    u.uRot.value.setFromMatrix4(m.extractRotation(eye.matrixWorld));
  };
  eye.setIris = p => {
    const k = typeof p === 'string' ? IRIS[p] : p;
    u.uDeep.value.set(k.deep); u.uMid.value.set(k.mid); u.uHi.value.set(k.light); u.uInner.value.set(k.inner);
  };
  eye.setPupil = t => { u.uPupil.value = .085 + .24 * Math.min(1, Math.max(0, t)); };
  eye.setLight = n => { u.uKey.value = n; };
  eye.textureBytes = Math.round((IW * IH * 2 + VW * VH) * 4 / 3);
  eye.dispose = () => { geo.dispose(); eye.material.dispose(); rt.dispose(); veins.dispose(); };
  eye.setIris(iris); eye.setPupil(pupil);
  return eye;
}

function growVeins(W, H, seed) {
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', {willReadFrequently: true});
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighten'; g.lineCap = 'round';
  const T0 = .42, TS = 1.9, X = W / (2 * Math.PI), Y = H / TS;
  const seg = (p0, t0, p1, t1, w, col) => {
    g.strokeStyle = col; g.lineWidth = Math.max(.7, w * X / Math.max(.45, Math.sin(t0)));
    const x0 = p0 * X, x1 = p1 * X, y0 = (t0 - T0) * Y, y1 = (t1 - T0) * Y;
    for (const o of [-W, 0, W]) {
      if (Math.max(x0, x1) + o < -20 || Math.min(x0, x1) + o > W + 20) continue;
      g.beginPath(); g.moveTo(x0 + o, y0); g.lineTo(x1 + o, y1); g.stroke();
    }
  };
  // walk from the back of the eye towards the iris, wriggling and splitting
  const grow = (p, t, head, w, len, deep, gen) => {
    const f1 = 16 + rnd() * 22, f2 = 45 + rnd() * 50, a1 = .35 + rnd() * .5, a2 = .25 + rnd() * .45, o1 = rnd() * 6, o2 = rnd() * 6;
    const st = .011; let s = 0, drift = head;
    while (s < len && t > .57 && t < 2.35) {
      drift += (rnd() - .5) * .16; drift *= .992;
      const wob = (a1 * Math.sin(s * f1 + o1) + a2 * Math.sin(s * f2 + o2)) * (deep ? .5 : 1);
      const a = drift + wob, np = p + Math.sin(a) * st / Math.sin(t), nt = t - Math.cos(a) * st;
      const fade = Math.min(1, (len - s) / (len * .45)) * Math.min(1, (t - .55) / .16), ww = w * (.35 + .65 * fade);
      const al = fade * Math.min(1, .35 + w * 55);
      if (deep) for (const [k, v] of [[3, 18], [2.1, 35], [1.2, 50]]) seg(p, t, np, nt, ww * k, `rgb(${al * v | 0},0,0)`);
      else { seg(p, t, np, nt, ww * 2.6, `rgb(${al * 32 | 0},0,0)`); seg(p, t, np, nt, ww, `rgb(${al * 225 | 0},0,0)`); }
      if (gen < 4 && rnd() < (deep ? .016 : .034)) grow(np, nt, drift + (rnd() < .5 ? -1 : 1) * (.4 + rnd() * .6), w * (.5 + rnd() * .25), (len - s) * (.35 + rnd() * .5), deep, gen + 1);
      p = np; t = nt; s += st;
    }
  };
  for (let i = 0; i < 120; i++) {
    // more vessels at the two corners of the eye than above and below
    let p; do p = rnd() * 2 * Math.PI; while (rnd() > .28 + .72 * Math.cos(p) ** 2);
    const deep = i % 5 === 0;
    grow(p, 1.15 + rnd() * 1.1, (rnd() - .5) * .7, deep ? .005 + rnd() * .005 : .0026 + rnd() * rnd() * .0085, .45 + rnd() * .95, deep, 0);
  }
  const px = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4];
  cv.width = cv.height = 0;
  const tex = new THREE.DataTexture(out, W, H, THREE.RedFormat);
  tex.wrapS = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.onUpdate = () => { tex.image.data = null; tex.onUpdate = null; };   // free the CPU copy once uploaded
  tex.needsUpdate = true;
  return tex;
}

export { createEyeball };
