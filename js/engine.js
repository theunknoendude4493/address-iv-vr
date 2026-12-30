// ===== Rendering: one shared PS1-style shader, a geometry batcher, and a low-res + VHS output pass =====
THREE.ColorManagement.enabled=false;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)], dist2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];


const NL=8;                                    // the eight strongest nearby lights are picked every frame
const arr=(n,f)=>Array.from({length:n},f);
const U={
  lp:{value:arr(NL,()=>V3(0,0,0))}, lc:{value:arr(NL,()=>V3(0,0,0))}, lr:{value:new Array(NL).fill(1)},
  amb:{value:V3(.1,.1,.12)}, sunD:{value:V3(.4,.8,.3)}, sunC:{value:V3(0,0,0)}, fogC:{value:V3(0,0,0)}, fogD:{value:.03}, time:{value:0},
  cp:{value:V3(0,0,0)}, flash:{value:0}, fp:{value:V3(0,0,0)}, fd:{value:V3(0,0,-1)}, dim:{value:1}, snap:{value:new THREE.Vector2(160,120)}, wind:{value:.05}, warp:{value:0},
  xon:{value:0}, xb:{value:1}, aff:{value:.22}      // headset: tone and dither move into the materials, texture warping is switched off
};
const VS=`
attribute vec3 color; uniform vec2 snap; uniform float time,sway,wind,warp; varying vec3 vC,vW,vN,vA; varying vec2 vUv;
void main(){
#ifdef USE_INSTANCING
  mat4 M=modelMatrix*instanceMatrix;
#else
  mat4 M=modelMatrix;
#endif
  vec4 w=M*vec4(position,1.); vN=mat3(M)*normal; vC=color;
  if(sway>0.){ float k=sway*wind*position.y; w.x+=sin(time*1.3+w.x*.35+w.z*.2)*k; w.z+=cos(time*1.05+w.z*.3)*k*.7; }
  if(warp>0.) w.xyz+=warp*sin(w.yzx*3.+time*4.)*.12;
  vW=w.xyz; vec4 p=projectionMatrix*viewMatrix*w;
  if(p.w>.05){ vec2 s=snap; p.xy=floor(p.xy/p.w*s+.5)/s*p.w; }
  vUv=uv; vA=vec3(uv*p.w,p.w); gl_Position=p; }`;
const XO=`float xb4(vec2 p){p=mod(floor(p),4.);float a=mod(p.x,2.),b=mod(p.y,2.),c=floor(p.x/2.),d=floor(p.y/2.);return((mod(a+b,2.)*2.+b)*4.+mod(c+d,2.)*2.+d)/16.-.47;}
vec3 xo(vec3 c){if(xon<.5)return c;return floor(c*xb*40.+.5+xb4(gl_FragCoord.xy*.5)*.9)/40.;}`;
const FS=`
precision highp float;
uniform sampler2D map; uniform vec3 lp[${NL}],lc[${NL}],amb,sunD,sunC,fogC,cp,fp,fd,tint; uniform float lr[${NL}],dim,fogD,flash,emis,opacity,nofog,leaf,scroll,time,xon,xb,aff;
varying vec3 vC,vW,vN,vA; varying vec2 vUv;
${XO}
void main(){
  vec2 uv=mix(vUv,vA.xy/vA.z,aff); uv.y+=scroll*time; vec4 t=texture2D(map,uv); if(t.a<.35) discard;
  vec3 N=normalize(vN); if(!gl_FrontFacing&&leaf<.5) N=-N;
  vec3 L=amb*(.72+.28*N.y)+sunC*max(dot(N,sunD),leaf*.35);
  for(int i=0;i<${NL};i++){ if(lr[i]<=0.) continue;
    vec3 d=lp[i]-vW; float q=length(d); float k=clamp(1.-q/lr[i],0.,1.); if(k<=0.) continue;
    L+=lc[i]*k*(.35+.65*max(dot(N,d/q),0.))/(1.+.05*q*q);
  }
  vec3 d=vW-fp; float q=length(d); d/=q;
  if(flash>0.){ float c=dot(d,fd); float s=smoothstep(.80,.93,c)*.55+smoothstep(.93,.99,c)*.6;
    L+=flash*s*vec3(.95,.98,1.)*max(dot(N,-d),.3)*3.8/(1.+.022*q*q); }
  L*=dim; q=distance(vW,cp); vec3 c=t.rgb*vC*tint*(min(L,vec3(1.8))+emis);
  float f=1.-exp(-fogD*fogD*q*q*(1.-nofog));
  gl_FragColor=vec4(xo(mix(c,fogC,f)),t.a*opacity);
}`;
function mat(map,o={}){
  return new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,
    uniforms:{...U,map:{value:map},emis:{value:o.emis||0},opacity:{value:o.opacity??1},tint:{value:V3(...(o.tint||[1,1,1]))},nofog:{value:o.nofog||0},sway:{value:o.sway||0},leaf:{value:o.leaf?1:0},scroll:{value:o.scroll||0}},
    transparent:!!o.transparent,depthWrite:!o.transparent&&!o.nodepth,depthTest:!o.nodepth,side:o.double?THREE.DoubleSide:THREE.FrontSide});
}
const _mats={};
function sharedMat(k,o){const id=k+JSON.stringify(o||{});return _mats[id]||(_mats[id]=mat(TX[k],o))}

// Collects boxes / quads / cylinders per texture and merges each texture into a single mesh.
class Batch{
  constructor(){this.t={}}
  _b(k){return this.t[k]||(this.t[k]={p:[],n:[],u:[],c:[],i:[]})}
  quad(k,o,a,b,n,o2={}){
    const B=this._b(k),la=Math.hypot(...a),lb=Math.hypot(...b),sg=o2.seg||1.25;
    const nu=Math.min(24,Math.max(1,Math.ceil(la/sg-.01))),nv=Math.min(24,Math.max(1,Math.ceil(lb/sg-.01)));
    const s=o2.s||1,c=o2.c||[1,1,1],uv=o2.uv||[(o2.u0||0),(o2.v0||0),(o2.u0||0)+la*s,(o2.v0||0)+lb*s],st=B.p.length/3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;
      B.p.push(o[0]+a[0]*u+b[0]*v,o[1]+a[1]*u+b[1]*v,o[2]+a[2]*u+b[2]*v);B.n.push(...n);
      B.u.push(lerp(uv[0],uv[2],u),lerp(uv[1],uv[3],v));B.c.push(...c)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=st+j*(nu+1)+i;B.i.push(q,q+1,q+nu+2,q,q+nu+2,q+nu+1)}
    return this}
  // x,z centre; y base. o: c colour, s uv scale, fit (0..1 uv), ry rotation, skip faces ('b' bottom ...)
  box(k,x,y,z,w,h,d,o={}){
    const cs=Math.cos(o.ry||0),sn=Math.sin(o.ry||0),R=v=>[v[0]*cs+v[2]*sn,v[1],-v[0]*sn+v[2]*cs],P=v=>{const r=R(v);return[r[0]+x,r[1]+y,r[2]+z]};
    const a=w/2,e=d/2,q={...o};if(o.fit)q.uv=[0,0,1,1];
    const f=(kk,oo,A,Bv,n)=>this.quad(kk,P(oo),R(A),R(Bv),R(n),q),sk=o.skip||'';
    f(o.front||k,[-a,0,e],[w,0,0],[0,h,0],[0,0,1]);
    if(!sk.includes('k'))f(k,[a,0,-e],[-w,0,0],[0,h,0],[0,0,-1]);
    f(k,[a,0,e],[0,0,-d],[0,h,0],[1,0,0]); f(k,[-a,0,-e],[0,0,d],[0,h,0],[-1,0,0]);
    if(!sk.includes('t'))f(o.top||k,[-a,h,e],[w,0,0],[0,0,-d],[0,1,0]);
    if(!sk.includes('b'))f(k,[-a,0,-e],[w,0,0],[0,0,d],[0,-1,0]);
    return this}
  cyl(k,x,y,z,r0,r1,h,n=8,o={}){
    const B=this._b(k),c=o.c||[1,1,1],st=B.p.length/3,s=o.s||1;
    for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,q=Math.cos(a),w=Math.sin(a);
      B.p.push(x+q*r0,y,z+w*r0,x+q*r1,y+h,z+w*r1);B.n.push(q,0,w,q,0,w);B.u.push(i/n*2*s,0,i/n*2*s,h*2*s);B.c.push(...c,...c)}
    for(let i=0;i<n;i++){const q=st+i*2;B.i.push(q,q+1,q+3,q,q+3,q+2)}
    for(const top of[0,1]){if(!top&&o.noBottom)continue;const r=top?r1:r0;if(r<.001)continue;const s0=B.p.length/3,yy=top?y+h:y,cc=o.topC&&top?o.topC:c;
      B.p.push(x,yy,z);B.n.push(0,top?1:-1,0);B.u.push(.5,.5);B.c.push(...cc);
      for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;B.p.push(x+Math.cos(a)*r,yy,z+Math.sin(a)*r);B.n.push(0,top?1:-1,0);B.u.push(.5+Math.cos(a)*.5,.5+Math.sin(a)*.5);B.c.push(...cc)}
      for(let i=1;i<=n;i++)top?B.i.push(s0,s0+i+1,s0+i):B.i.push(s0,s0+i,s0+i+1)}
    return this}
  build(g=new THREE.Group(),o){
    for(const k in this.t){const B=this.t[k],G=new THREE.BufferGeometry(),f=(n,a,s)=>G.setAttribute(n,new THREE.Float32BufferAttribute(a,s));
      f('position',B.p,3);f('normal',B.n,3);f('uv',B.u,2);f('color',B.c,3);G.setIndex(B.i);
      g.add(new THREE.Mesh(G,sharedMat(k,o)))}
    this.t={};return g}
}
function plane(map,w,h,o={}){ // single textured quad facing +z, centred
  const b=new Batch();b.quad('white',[-w/2,-h/2,0],[w,0,0],[0,h,0],[0,0,1],{uv:[0,0,1,1],seg:9});
  const g=b.build(),m=g.children[0];g.remove(m);m.material=mat(map,o);return m}


// ===== Output =====
const R={h:240,vhs:0,glitch:0,fade:0,cctv:0,bright:1,vhsScale:1,cold:0,gain:1};
function initRenderer(canvas){
  R.gl=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  R.gl.outputColorSpace=THREE.LinearSRGBColorSpace;R.gl.autoClear=false;
  R.scene=new THREE.Scene();R.vm=new THREE.Scene();R.cam=new THREE.PerspectiveCamera(70,1,.06,100);R.cam.rotation.order='YXZ';
  const rt=(w,h)=>new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true});
  R.rt=rt(320,240);R.mon=rt(128,96);R.shot=rt(176,132);
  R.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{t:{value:R.rt.texture},res:{value:new THREE.Vector2(320,240)},time:U.time,vhs:{value:0},glitch:{value:0},fade:{value:0},cctv:{value:0},bright:{value:1},cold:{value:0},gain:{value:1}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;uniform sampler2D t;uniform vec2 res;uniform float time,vhs,glitch,fade,cctv,bright,cold,gain;varying vec2 v;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float bayer(vec2 p){p=mod(floor(p),4.);float x=p.x,y=p.y;
      float a=mod(x,2.),b=mod(y,2.),c=floor(x/2.),d=floor(y/2.);
      float m1=mod(a+b,2.)*2.+b, m2=mod(c+d,2.)*2.+d; return (m1*4.+m2)/16.-.47;}
    void main(){ vec2 u=v; float tk=floor(time*18.);
      float line=floor(u.y*res.y);
      float w=vhs*.004*sin(u.y*40.+time*3.)+vhs*(h(vec2(line,tk))-.5)*.008;
      float band=smoothstep(.06,0.,abs(u.y-fract(time*.13)))*vhs; w+=band*.02*(h(vec2(line,tk+3.))-.3);
      if(glitch>0.&&h(vec2(floor(u.y*14.),tk))<glitch*.5) w+=(h(vec2(floor(u.y*14.),tk+1.))-.5)*.22*glitch;
      u.x+=w; vec2 px=floor(u*res)+.5; float ca=(vhs*1.6+glitch*3.)/res.x;
      vec2 q=px/res; vec3 c=vec3(texture2D(t,q+vec2(ca,0.)).r,texture2D(t,q).g,texture2D(t,q-vec2(ca,0.)).b);
      if(cctv>.5){c=1.-exp(-c*gain);float g=dot(c,vec3(.35,.5,.15)); c=mix(c,vec3(.8,.95,.88)*g,.55); c+=(h(px+tk)-.5)*.07;}
      c*=bright; c+=(h(px+tk*7.)-.5)*(.012+vhs*.09+glitch*.12)+band*.05;
      c=floor(c*31.+.5+bayer(px)*.95)/31.;
      vec2 e=v-.5; float r=dot(e,e); c*=1.-r*.7; c=mix(c,vec3(.55,.68,.8)*(.35+.4*h(floor(px/2.))),cold*smoothstep(.16,.5,r)*.75);
      c*=.965+.035*sin(v.y*res.y*6.2832);
      gl_FragColor=vec4(max(c,0.)*fade,1.); }`}));
  R.q.frustumCulled=false;R.qs=new THREE.Scene();R.qs.add(R.q);R.qc=new THREE.Camera();
  addEventListener('resize',resizeR);resizeR();
}
function resizeR(){
  if(R.gl.xr.isPresenting)return;
  const w=innerWidth||320,h=innerHeight||240;R.gl.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R.gl.setSize(w,h,false);
  const lh=h>w?Math.round(R.h*1.25):R.h,lw=Math.max(80,Math.round(lh*w/h));
  R.rt.setSize(lw,lh);R.q.material.uniforms.res.value.set(lw,lh);
  R.cam.aspect=w/h;R.fov=h>w?84:70;R.cam.fov=R.fov;R.cam.updateProjectionMatrix();
}
function renderTo(rt,cam){const g=R.gl,f=U.fogC.value;U.snap.value.set(rt.width/2,rt.height/2);U.cp.value.copy(cam.position);
  g.setRenderTarget(rt);g.setClearColor(new THREE.Color(f.x,f.y,f.z),1);g.clear();g.render(R.scene,cam)}
function renderFrame(cam,showVM){
  const g=R.gl,q=R.q.material.uniforms;renderTo(R.rt,cam);
  if(showVM){g.clearDepth();R.vm.position.copy(cam.position);R.vm.quaternion.copy(cam.quaternion);g.render(R.vm,cam)}
  g.setRenderTarget(null);
  q.vhs.value=R.vhs*R.vhsScale;q.glitch.value=R.glitch*R.vhsScale;q.fade.value=R.fade;q.cctv.value=R.cctv;q.bright.value=R.bright;q.cold.value=R.cold;q.gain.value=R.gain;
  g.render(R.qs,R.qc);
}
// Take an actual picture of the world. Returns a small JPEG data URL.
const _sc=document.createElement('canvas');
function snapshot(cam,gain=3.4,o={}){
  const T=R.shot,w=T.width,h=T.height,px=new Uint8Array(w*h*4);renderTo(T,cam);R.gl.readRenderTargetPixels(T,0,0,w,h,px);R.gl.setRenderTarget(null);
  _sc.width=w;_sc.height=h;const g=_sc.getContext('2d',{willReadFrequently:true}),d=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4,n=(Math.random()-.5)*(o.noise??16);for(let k=0;k<3;k++)d.data[i+k]=(1-Math.exp(-px[j+k]/255*gain))*255*[.96,1,.95][k]+n;d.data[i+3]=255}
  g.putImageData(d,0,0);
  if(o.tear)for(let i=0;i<9;i++){const y=Math.random()*h|0,q=2+Math.random()*7|0;g.drawImage(_sc,0,y,w,q,(Math.random()-.5)*40,y,w,q)}
  return _sc.toDataURL('image/jpeg',.72)}

// ===== Procedural low-res textures =====
const TX={};
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c){const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function makeTextures(){
  const nz=(g,w,h,n,a=.12)=>{for(let i=0;i<n;i++){g.fillStyle=Math.random()<.6?`rgba(0,0,0,${rnd(a)})`:`rgba(255,240,210,${rnd(a*.6)})`;const s=Math.random()<.2?2:1;g.fillRect(Math.floor(rnd(w)),Math.floor(rnd(h)),s,s)}};
  const st=(g,w,h,n,a=.1)=>{for(let i=0;i<n;i++){const x=rnd(w),y=rnd(h),r=rnd(3,11);const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(30,18,5,${a})`);q.addColorStop(1,'rgba(30,18,5,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}};
  const T=(k,w,h,f)=>TX[k]=tex(cv(w,h,f)), fill=(g,c,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h)};
  forestTextures(T,nz,st,fill);
  T('white',4,4,(g,w,h)=>fill(g,'#fff',w,h));
  T('checker',64,64,(g,w,h)=>{for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=(x+y)%2?'#7e2a22':'#cbbd9c';g.fillRect(x*32,y*32,32,32);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x*32,y*32,32,1);g.fillRect(x*32,y*32,1,32)}st(g,w,h,7);nz(g,w,h,420)});
  T('ktile',64,64,(g,w,h)=>{fill(g,'#3a2420',w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=pick(['#7b4a3a','#744334','#805041','#6c3f33']);g.fillRect(x*16+1,y*16+1,15,15)}st(g,w,h,9,.2);nz(g,w,h,400)});
  T('dwall',64,64,(g,w,h)=>{fill(g,'#b9a27c',w,h);g.fillStyle='rgba(120,70,40,.22)';for(let x=0;x<64;x+=8)g.fillRect(x,0,3,42);g.fillStyle='#8f2f28';g.fillRect(0,38,64,3);g.fillStyle='#d8cfb8';g.fillRect(0,41,64,1);
    g.fillStyle='#4f3324';g.fillRect(0,42,64,22);g.fillStyle='#3c251a';for(let x=0;x<64;x+=16){g.fillRect(x,42,1,22);g.fillRect(x+3,46,10,1);g.fillRect(x+3,46,1,13)}g.fillStyle='#2a1a12';g.fillRect(0,61,64,3);st(g,w,h,6);nz(g,w,h,450)});
  T('kwall',64,64,(g,w,h)=>{fill(g,'#8d8f86',w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=pick(['#c4c8bd','#bdc1b5','#c9ccc2','#b9bdb0']);g.fillRect(x*8+1,y*8+1,7,7)}g.fillStyle='rgba(60,45,15,.18)';g.fillRect(0,46,64,18);st(g,w,h,10,.16);nz(g,w,h,350)});
  T('hwall',64,64,(g,w,h)=>{fill(g,'#a29c80',w,h);g.fillStyle='#56655a';g.fillRect(0,36,64,28);g.fillStyle='#39443c';g.fillRect(0,35,64,1);g.fillRect(0,60,64,4);st(g,w,h,12,.18);nz(g,w,h,600)});
  T('btile',64,64,(g,w,h)=>{fill(g,'#6e8481',w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=y<3?pick(['#b8b6a5','#b2b09e']):pick(['#8ba39d','#839b96','#91a9a3']);g.fillRect(x*8+1,y*8+1,7,7)}st(g,w,h,12,.2);nz(g,w,h,300)});
  T('frost',64,64,(g,w,h)=>{fill(g,'#8e9ca3',w,h);g.fillStyle='#77858d';for(let x=0;x<64;x+=8)g.fillRect(x,0,1,64);for(let i=0;i<260;i++){g.fillStyle=`rgba(225,240,250,${rnd(.4)})`;g.fillRect(Math.floor(rnd(64)),Math.floor(64-Math.pow(rnd(1),2)*40),2,2)}nz(g,w,h,200)});
  T('ceil',64,64,(g,w,h)=>{fill(g,'#a5a08c',w,h);g.fillStyle='#6d6a5c';g.fillRect(0,0,64,2);g.fillRect(0,0,2,64);nz(g,w,h,900,.25);st(g,w,h,3,.25)});
  T('metal',32,32,(g,w,h)=>{fill(g,'#9aa0a2',w,h);for(let y=0;y<32;y++){g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${rnd(.13)})`;g.fillRect(0,y,32,1)}nz(g,w,h,60)});
  T('wood',32,32,(g,w,h)=>{fill(g,'#6b4528',w,h);for(let i=0;i<32;i++){g.fillStyle=`rgba(${Math.random()<.5?'20,8,0':'190,130,70'},${rnd(.25)})`;g.fillRect(0,i,32,1)}nz(g,w,h,80)});
  T('lam',32,32,(g,w,h)=>{fill(g,'#c9c0a8',w,h);nz(g,w,h,260,.2);st(g,w,h,2)});
  T('vinyl',32,32,(g,w,h)=>{fill(g,'#7c1f22',w,h);g.fillStyle='rgba(0,0,0,.3)';for(let x=0;x<32;x+=8)g.fillRect(x,0,1,32);g.fillStyle='rgba(255,180,160,.14)';for(let x=3;x<32;x+=8)g.fillRect(x,0,2,32);nz(g,w,h,130)});
  T('concrete',64,64,(g,w,h)=>{fill(g,'#77746c',w,h);st(g,w,h,10,.2);nz(g,w,h,900,.2);g.strokeStyle='rgba(20,20,20,.4)';g.beginPath();g.moveTo(10,0);g.lineTo(18,22);g.lineTo(14,40);g.lineTo(27,64);g.stroke()});
  T('asphalt',64,64,(g,w,h)=>{fill(g,'#34363a',w,h);nz(g,w,h,1500,.35)});
  T('brick',64,64,(g,w,h)=>{fill(g,'#4b423c',w,h);for(let y=0;y<8;y++)for(let x=-1;x<4;x++){g.fillStyle=pick(['#6e3a2e','#643429','#774134','#5c3028']);g.fillRect(x*16+(y%2)*8+1,y*8+1,15,7)}nz(g,w,h,400,.2)});
  T('door',32,64,(g,w,h)=>{fill(g,'#5b3b26',w,h);g.fillStyle='#43291a';g.fillRect(4,5,24,22);g.fillRect(4,32,24,27);g.fillStyle='#6a4630';g.fillRect(6,7,20,19);g.fillRect(6,34,20,24);nz(g,w,h,220);g.fillStyle='#b9a25a';g.fillRect(26,31,3,3)});
  T('mdoor',32,64,(g,w,h)=>{fill(g,'#66706c',w,h);g.fillStyle='#4e5753';g.fillRect(0,0,32,1);g.fillRect(0,0,1,64);g.fillRect(31,0,1,64);g.fillStyle='#8c9793';g.fillRect(2,48,28,12);st(g,w,h,5,.25);nz(g,w,h,200);g.fillStyle='#c5c5b8';g.fillRect(25,31,4,3)});
  T('exitdoor',32,64,(g,w,h)=>{fill(g,'#5a2622',w,h);g.fillStyle='#3e1815';g.fillRect(0,0,1,64);g.fillRect(31,0,1,64);g.fillStyle='#c9c9bd';g.fillRect(3,32,26,3);g.fillStyle='#ded6b8';g.fillRect(7,12,18,8);g.fillStyle='#5a2622';g.font='7px monospace';g.fillText('EXIT',8,18);nz(g,w,h,200)});
  T('gdoor',32,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#8d9294';g.fillRect(0,0,32,4);g.fillRect(0,58,32,6);g.fillRect(0,0,4,64);g.fillRect(28,0,4,64);g.fillRect(4,33,24,3)});
  T('cardb',32,32,(g,w,h)=>{fill(g,'#9a7447',w,h);g.fillStyle='#7f5d36';g.fillRect(0,15,32,2);g.fillStyle='rgba(230,205,150,.5)';g.fillRect(13,0,6,32);nz(g,w,h,160)});
  T('shelf',32,32,(g,w,h)=>{fill(g,'#6d6f6c',w,h);g.fillStyle='#4a4c4a';for(let x=0;x<32;x+=4)g.fillRect(x,0,1,32);nz(g,w,h,80,.25)});
  T('drawer',32,16,(g,w,h)=>{fill(g,'#8b8f90',w,h);g.fillStyle='#5b5f60';g.fillRect(0,0,32,1);g.fillRect(0,15,32,1);g.fillRect(0,0,1,16);g.fillRect(31,0,1,16);g.fillStyle='#d5d5cc';g.fillRect(11,5,10,2);g.fillStyle='#3c3f40';g.fillRect(11,7,10,1);nz(g,w,h,40)});
  T('locker',32,64,(g,w,h)=>{fill(g,'#59695f',w,h);g.fillStyle='#36413a';g.fillRect(0,0,1,64);g.fillRect(31,0,1,64);for(let y=6;y<18;y+=3)g.fillRect(8,y,16,1);g.fillStyle='#b5b5a5';g.fillRect(25,32,3,6);st(g,w,h,4,.3);nz(g,w,h,180)});
  T('dirt',32,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<150;i++){const a=rnd(6.28),r=Math.pow(rnd(1),.7)*15;g.fillStyle=pick(['#2d2015','#4a3622','#6b5536','#1c150e']);g.fillRect(16+Math.cos(a)*r,16+Math.sin(a)*r,pick([1,2]),1)}});
  T('stain',32,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<13;i++){g.fillStyle=pick(['rgba(74,32,14,.75)','rgba(94,50,20,.65)','rgba(48,22,12,.8)']);g.beginPath();g.ellipse(rnd(7,25),rnd(7,25),rnd(2,6),rnd(1,5),rnd(3),0,7);g.fill()}});
  T('wet',32,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<9;i++){g.fillStyle='rgba(42,30,20,.62)';g.beginPath();g.ellipse(rnd(9,23),rnd(9,23),rnd(4,9),rnd(3,7),rnd(3),0,7);g.fill()}});
  T('glass',32,32,(g,w,h)=>{fill(g,'rgba(150,180,195,.42)',w,h);g.fillStyle='rgba(230,245,255,.75)';for(let i=0;i<12;i++)g.fillRect(4+i,20-i,2,1);for(let i=0;i<9;i++)g.fillRect(16+i,28-i,1,1)});
  T('fros',64,64,(g,w,h)=>{fill(g,'#8b9393',w,h);nz(g,w,h,2400,.28)});
  T('car',64,32,(g,w,h)=>{fill(g,'#fff',w,h);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(21,0,1,32);g.fillRect(42,0,1,32);g.fillRect(0,26,64,6);nz(g,w,h,150)});
  T('lightp',32,16,(g,w,h)=>{fill(g,'#e9f0df',w,h);g.fillStyle='#9ba398';for(let x=0;x<32;x+=8)g.fillRect(x,0,1,16);g.fillRect(0,0,32,1);g.fillRect(0,15,32,1)});
  T('rubber',16,16,(g,w,h)=>{fill(g,'#232425',w,h);nz(g,w,h,70,.3)});
}

function forestTextures(T,nz,st,fill){
  const px=(g,c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h)};
  T('ground',64,64,(g,w,h)=>{fill(g,'#6f6a52',w,h);for(let i=0;i<900;i++)px(g,pick(['#5b5a41','#7d7458','#4c4a35','#87795a','#65704a','#594a33']),rnd(64),rnd(64),pick([1,2,3]),1);for(let i=0;i<40;i++)px(g,pick(['#9a7b4c','#8a6238','#3b3526']),rnd(64),rnd(64),pick([2,3]),2);nz(g,w,h,500,.25)});
  T('bark',32,64,(g,w,h)=>{fill(g,'#6a5a49',w,h);for(let x=0;x<32;x++)for(let y=0;y<64;y+=2+(x%3))px(g,`rgba(${Math.random()<.6?'25,16,10':'165,145,120'},${rnd(.45)})`,x,y+rnd(2),1,2+rnd(5));for(let i=0;i<8;i++)px(g,'#231a13',rnd(32),rnd(64),2,3+rnd(6));nz(g,w,h,200)});
  T('birch',32,64,(g,w,h)=>{fill(g,'#b9b5a6',w,h);for(let i=0;i<46;i++)px(g,pick(['#2d2a26','#57524a','#8d887a']),rnd(32),rnd(64),2+rnd(8),1);nz(g,w,h,200)});
  T('pine',64,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let y=0;y<64;y++){const e=y>44?(y-44)/20:0;for(let x=0;x<64;x++){const t=(Math.sin(x*1.9)*.5+.5)*.45+(Math.sin(x*.61+2)*.5+.5)*.55;if(e>t)continue;const v=.62+.38*Math.random()-(y%9<2?.22:0)+(y/64)*.15;px(g,`rgb(${58*v|0},${82*v|0},${54*v|0})`,x,y)}}for(let i=0;i<120;i++)px(g,'#7b9a63',rnd(64),rnd(42),1,2)});
  T('leaf',64,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<440;i++){const a=rnd(6.28),r=Math.sqrt(rnd(1))*29;px(g,pick(['#4d5a2c','#6a6a30','#3b4826','#7f6a2f','#59632f']),32+Math.cos(a)*r,32+Math.sin(a)*r*.86,pick([2,3,4]),pick([2,3]))}});
  T('fern',32,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let k=0;k<7;k++){const a=(k-3)*.36;for(let r=0;r<28;r++){const x=16+Math.sin(a)*r,y=31-Math.cos(a*.8)*r*(1-r*.008),q=Math.max(1,4-r*.13);px(g,pick(['#4f6a38','#3e5730','#64804a']),x-q/2,y,q,1)}}});
  T('grass',32,16,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<34;i++){let x=rnd(32);const n=5+rnd(11),b=rnd(-.25,.25),c=pick(['#6d7a45','#586737','#8a8450','#4a5a32']);for(let y=0;y<n;y++){px(g,c,x,15-y);x+=b}}});
  T('water',64,64,(g,w,h)=>{fill(g,'rgba(48,66,74,.86)',w,h);for(let i=0;i<150;i++)px(g,pick(['rgba(130,160,170,.9)','rgba(24,34,42,.9)','rgba(84,110,120,.9)']),rnd(64),rnd(64),pick([1,2]),2+rnd(9))});
  T('rock',32,32,(g,w,h)=>{fill(g,'#7d7b74',w,h);st(g,w,h,6,.3);nz(g,w,h,420,.3);for(let i=0;i<20;i++)px(g,'#5d6b4a',rnd(32),rnd(12),2,1)});
  T('plank',32,32,(g,w,h)=>{for(let y=0;y<4;y++){fill(g,'#000',0,0);g.fillStyle=pick(['#6d5a43','#75614a','#64523d']);g.fillRect(0,y*8,32,7);g.fillStyle='#2b2119';g.fillRect(0,y*8+7,32,1);for(let i=0;i<14;i++)px(g,'rgba(30,20,12,.35)',rnd(32),y*8+rnd(7),4+rnd(8),1);px(g,'#1b1512',2,y*8+3);px(g,'#1b1512',29,y*8+3)}});
  T('log',32,32,(g,w,h)=>{for(let y=0;y<4;y++){for(let i=0;i<8;i++){const v=1-Math.abs(i-3)/6;g.fillStyle=`rgb(${104*v|0},${78*v|0},${54*v|0})`;g.fillRect(0,y*8+i,32,1)}for(let i=0;i<10;i++)px(g,'rgba(20,12,6,.4)',rnd(32),y*8+rnd(8),5+rnd(8),1)}});
  T('tent',32,32,(g,w,h)=>{fill(g,'#b8b49a',w,h);nz(g,w,h,200,.18);st(g,w,h,5,.25);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(15,0,1,32)});
  T('fur',16,16,(g,w,h)=>{fill(g,'#ddd6cc',w,h);nz(g,w,h,170,.35)});
  T('flame',32,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let y=0;y<32;y++){const q=Math.pow(y/31,.8)*11;for(let x=-q;x<q;x++){const e=1-Math.abs(x)/q+(y/31-.6)*.4;if(Math.random()>e*3+.1)continue;px(g,e>.75?'#fff0b0':e>.42?'#ffb53c':'#e2561a',16+x+Math.sin(y*.5)*2,y)}}});
  T('smoke',16,16,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<60;i++){const a=rnd(6.28),r=rnd(7);px(g,'#fff',8+Math.cos(a)*r,8+Math.sin(a)*r)}});
  T('rack',32,64,(g,w,h)=>{fill(g,'#17191b',w,h);for(let y=2;y<62;y+=6){g.fillStyle='#2a2e31';g.fillRect(2,y,28,5);g.fillStyle='#0c0d0e';for(let x=4;x<18;x+=2)g.fillRect(x,y+1,1,3);px(g,pick(['#5dff8a','#5dff8a','#ff4a3a','#ffc04a','#17331f']),22,y+2);px(g,pick(['#5dff8a','#17331f','#4ac8ff']),25,y+2);px(g,pick(['#5dff8a','#17331f']),28,y+2)}});
  T('gwall',64,64,(g,w,h)=>{fill(g,'#8b8f86',w,h);g.fillStyle='#4d5a58';g.fillRect(0,38,64,26);g.fillStyle='#353f3e';g.fillRect(0,37,64,1);g.fillRect(0,61,64,3);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,0,1,64);st(g,w,h,10,.22);nz(g,w,h,700,.16)});
  T('gfloor',64,64,(g,w,h)=>{fill(g,'#5a5f5e',w,h);for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=pick(['#646a68','#5d6361']);g.fillRect(x*32+1,y*32+1,31,31);for(let i=0;i<40;i++)px(g,'#3c4140',x*32+4+(i%8)*3.4,y*32+5+(i/8|0)*5)}st(g,w,h,6,.25);nz(g,w,h,300)});
  T('carpet',32,32,(g,w,h)=>{fill(g,'#4a4c57',w,h);nz(g,w,h,700,.3)});
  T('paperw',32,32,(g,w,h)=>{fill(g,'#59616d',w,h);g.fillStyle='#515966';for(let x=0;x<32;x+=8)g.fillRect(x,0,4,32);g.fillStyle='#6a6f76';for(let x=6;x<32;x+=8)g.fillRect(x,0,1,32);nz(g,w,h,200)});
}
// Text sign helper: lines=[text,size,x,y,colour,font]
function sign(w,h,bg,lines,extra){const c=cv(w,h,g=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.textAlign='center';g.textBaseline='middle';if(extra)extra(g,w,h);for(const[t,s,x,y,col,f]of lines){g.font=`${s}px ${f||'"VT323",monospace'}`;g.fillStyle=col;g.fillText(t,x,y)}});return tex(c)}
