// ===== Headset play (WebXR): arm-powered movement, a phone you hold, menus painted into the world =====
// Without a headset this file does nothing and the game plays as it always did.
Object.assign(SET,{vrMove:'arms',vrTurn:'45',vrHand:'l',vrArm:1.25,vrEye:1.05,vrRes:.8,vrVig:true},(({vrMove,vrTurn,vrHand,vrArm,vrEye,vrRes,vrVig})=>Object.fromEntries(Object.entries({vrMove,vrTurn,vrHand,vrArm,vrEye,vrRes,vrVig}).filter(e=>e[1]!==undefined)))(load('address4.set',{})));
PAUSING.push('vrset','vrhow');

const VR={on:false,yaw:0,base:1.6,vel:V3(0,0,0),v:V3(0,0,0),hist:[],head:{l:V3(0,1.6,0),q:new THREE.Quaternion(),w:V3(0,0,0)},hands:[],act:1,crouch:false,ground:true,vig:0,turnT:false,near:{c:[],t:[]}};
const HR=.055,HEADR=.17,ARM=1.55,UP=V3(0,1,0),_a=V3(0,0,0),_b=V3(0,0,0),_c=V3(0,0,0),_d=V3(0,0,0),_n=V3(0,0,0),_yq=new THREE.Quaternion();
const phoneI=()=>SET.vrHand==='r'?1:0;

// ----- solid world -----
// The game itself collides in 2D. Hands need the real thing, so its boxes, floors and trunks are read here as 3D solids.
const TRUNK=[[.3,.07,12.5],[.22,.05,8.4],[.17,.08,9.5],[.52,.3,5],null,[.24,.09,6.8]],trunkR=(t,y)=>{const[a,b,h]=TRUNK[t.v],k=((y-H(t.x,t.z))/t.s+.4)/h;return k>1?-9:lerp(a,b,clamp(k,0,1))*t.s*.93};
function nearby(x,z){const c=VR.near.c=[],t=VR.near.t=[];for(const o of W.col)if(o.on&&Math.abs(o.x-x)+Math.abs(o.z-z)<o.hw+o.hd+3.2)c.push(o);
  for(const p of W.plat)if(Math.abs(p.x-x)+Math.abs(p.z-z)<p.hw+p.hd+3.2)c.push({...p,y0:p.y-.16,y1:p.y,plat:1});
  if(W.n==='forest')treesNear(x,z,3.4,o=>{if(o.v!==4&&!o.off)t.push(o)})}
const CEIL=()=>W.n==='forest'?1e9:2.7;
// Push a ball out of whatever it is inside. True if it touched; _n is the way out, VR.kind what it touched.
function solid(p,r){let hit=false;VR.kind=null;
  for(let k=0;k<3;k++){let any=false;
    for(const c of VR.near.c){if(p.y-r>=c.y1||p.y+r<=c.y0)continue;const dx=p.x-c.x,dz=p.z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hw,c.hw),qy=clamp(p.y,c.y0,c.y1),qz=clamp(lz,-c.hd,c.hd);let ex=lx-qx,ey=p.y-qy,ez=lz-qz,d=Math.hypot(ex,ey,ez);if(d>=r-1e-6)continue;
      let nx,ny,nz,m;if(d>1e-6){nx=ex/d;ny=ey/d;nz=ez/d;m=r-d}else{const a=c.hw-Math.abs(lx),b=c.hd-Math.abs(lz),t=c.y1-p.y;nx=ny=nz=0;if(t<a&&t<b){ny=1;m=t+r}else if(a<b){nx=Math.sign(lx||1);m=a+r}else{nz=Math.sign(lz||1);m=b+r}}
      _n.set(nx*c.c+nz*c.s,ny,-nx*c.s+nz*c.c);p.addScaledVector(_n,m);any=true;VR.kind=_n.y>.6?'floor':'wall'}
    for(const t of VR.near.t){const q=trunkR(t,p.y)+r,dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz);if(d>=q-1e-6)continue;if(d<1e-5){_n.set(1,0,0)}else _n.set(dx/d,0,dz/d);p.addScaledVector(_n,q-d);any=true;VR.kind='tree'}
    const g=W.ground(p.x,p.z)+r;if(p.y<g-1e-6){p.y=g;_n.set(0,1,0);any=true;VR.kind='ground'}
    if(p.y>CEIL()-r){p.y=CEIL()-r;_n.set(0,-1,0);any=true;VR.kind='wall'}
    if(!any)break;hit=true}
  return hit}
// Move a ball from a by d, stopping at the first thing it touches.
function sweep(a,d,r,out){const n=Math.max(1,Math.ceil(d.length()/(r*.6)));for(let i=1;i<=n;i++){out.copy(a).addScaledVector(d,i/n);if(solid(out,r))return true}return false}
// The game keeps you out of locked buildings with walls 3 m high. An arm-powered jump clears 3 m, so for your body they have no top.
function fence(o){let hit=false;if(W.n!=='forest')return hit;for(const id of['station','cabin']){const p=PO[id];if(dist2(o.x,o.z,p.x,p.z)>p.r+3)continue;for(const c of VR.near.c){if(c.plat||c.y1-c.y0<1.9)continue;const dx=o.x-c.x,dz=o.z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hw,c.hw),qz=clamp(lz,-c.hd,c.hd),ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);if(d>=.22||d<1e-5)continue;const nx=qx+ex/d*.22,nz=qz+ez/d*.22;o.x=c.x+nx*c.c+nz*c.s;o.z=c.z-nx*c.s+nz*c.c;hit=true}}return hit}

// ----- where you are: the rig is your real floor, placed in the forest -----
const rig=()=>VR.rig.position;
function toWorld(l,out){return out.copy(l).applyAxisAngle(UP,VR.yaw).add(rig())}
const bodyLen=()=>clamp(SET.vrEye+VR.head.l.y-VR.base,.34,SET.vrEye+.6)-(VR.crouch?.38:0)*clamp((SET.vrEye+VR.head.l.y-VR.base-.5)/.4,0,1);
function syncHead(){toWorld(VR.head.l,VR.head.w);_yq.setFromAxisAngle(UP,VR.yaw);const c=R.cam;c.position.copy(VR.head.w);c.quaternion.copy(_yq).multiply(VR.head.q);
  const e=c.rotation;P.pitch=clamp(e.x,-1.45,1.45);P.yaw=VR.lastYaw=e.y;c.updateMatrixWorld();P.x=VR.head.w.x;P.z=VR.head.w.z;P.y=VR.head.w.y-bodyLen()}
function turn(a){const h=toWorld(VR.head.l,_a).clone();VR.yaw+=a;toWorld(VR.head.l,_b);rig().add(h.clone().sub(_b));for(const o of VR.hands)o.last.sub(h).applyAxisAngle(UP,a).add(h);VR.vel.applyAxisAngle(UP,a)}
function handTarget(o,out){ // arms are a little longer than yours, so the ground is in reach without bending double
  _d.copy(VR.head.l);_d.y-=.15;out.copy(o.l).sub(_d).multiplyScalar(SET.vrArm);const n=out.length();if(n>ARM)out.multiplyScalar(ARM/n);out.add(_d);return toWorld(out,out)}
function settleHands(){for(const o of VR.hands){handTarget(o,o.last);o.touch=false}VR.hist.length=0}

// ----- arm-powered movement -----
const TOP=6.2;
function moveArms(dt){const locked=G.lock||G.sleep,H_=VR.hands,h0=VR.head.w;nearby(h0.x,h0.z);
  // walking about in the real room: walls still count
  _a.copy(h0);if(solid(_a,HEADR-.02))rig().add(_a.sub(h0));
  toWorld(VR.head.l,h0);let n=0;const mv=V3(0,0,0),was=H_.some(o=>o.touch);
  for(const o of H_){handTarget(o,o.t);o.ok&&=!locked;if(!o.ok){o.last.copy(o.t);o.touch=o.grab=false;continue}
    if(grip(o)){o.hit=true;o.kind='tree';o.steep=true;o.slip=false;mv.add(_b.copy(o.last).sub(o.t));n++;continue}
    _d.copy(o.t).sub(o.last);_d.y-=2*9.8*dt*dt;o.hit=sweep(o.last,_d,HR,o.end);o.kind=o.hit?VR.kind:null;
    if(o.hit){const steep=o.kind==='tree'||o.kind==='wall';o.steep=steep;
      if(steep&&(S.sta<=0||P.tired||o.end.y>W.ground(o.end.x,o.end.z)+(o.kind==='tree'?6.5:99))){o.hit=false;o.slip=true;continue}
      o.slip=false;mv.add(o.touch?_b.copy(o.last).sub(o.t):_b.copy(o.end).sub(o.t));n++}}
  if(n>1)mv.multiplyScalar(1/n);
  if(n){VR.vel.set(0,0,0);if(mv.length()>.35)mv.setLength(.35);
    // arms cannot press you into the floor: the palms slide up instead
    const low=Math.min(0,groundAt(h0.x,h0.z,h0.y-bodyLen()+.02)-(h0.y-bodyLen()));if(mv.y<low){const c=low-mv.y;mv.y=low;for(const o of H_)if(o.ok&&o.hit&&o.touch)o.last.y+=c}}
  // your head is solid too
  const before=h0.clone();if(n){sweep(h0,mv,HEADR,_a)?0:_a.copy(h0).add(mv);rig().add(_a.sub(h0))}
  toWorld(VR.head.l,h0);
  // free flight, gravity, landing
  const len=bodyLen();
  if(!n){VR.vel.y-=9.8*dt;if(VR.stick)VR.vel.lerp(_b.set(VR.stick.x,VR.vel.y,VR.stick.z),Math.min(1,dt*(VR.ground?9:1.2)));
    _d.copy(VR.vel).multiplyScalar(dt);const free=!sweep(h0,_d,HEADR,_a);if(!free){const m=_n.dot(VR.vel);if(m<0)VR.vel.addScaledVector(_n,-m)}rig().add(_a.sub(h0));toWorld(VR.head.l,h0)}
  // the rest of your body
  const o={x:h0.x,z:h0.z},fy=h0.y-len;pushOut(o,.2,fy+.36,h0.y);fence(o);if(W.n==='forest'&&fy<H(h0.x,h0.z)+1.4||W.n==='forest'&&(Math.abs(h0.x)>EDGE-3||h0.z>EDGE-12||h0.z<-131)){const x=rig().x;G.edge(o);if(rig().x!==x){settleHands();return}}
  if(o.x!==h0.x||o.z!==h0.z){const ex=o.x-h0.x,ez=o.z-h0.z,m=Math.hypot(ex,ez),q=(VR.vel.x*ex+VR.vel.z*ez)/(m||1);if(q<0){VR.vel.x-=ex/m*q;VR.vel.z-=ez/m*q}rig().x+=ex;rig().z+=ez;toWorld(VR.head.l,h0)}
  const g=groundAt(h0.x,h0.z,h0.y-len+.02),gap=g-(h0.y-len);VR.ground=gap>-.03;
  if(gap>0){rig().y+=Math.min(gap,Math.max(.02,dt*(gap>.2?5:3)));if(VR.vel.y<0){if(VR.vel.y<-3)land(-VR.vel.y);VR.vel.y=0}if(!n&&!VR.stick){const f=Math.exp(-dt*2.6);VR.vel.x*=f;VR.vel.z*=f;if(Math.hypot(VR.vel.x,VR.vel.z)<.25)VR.vel.x=VR.vel.z=0}}
  toWorld(VR.head.l,h0);
  // remember how fast you were really going, so that letting go keeps it
  VR.hist.push([dt,h0.x-before.x,h0.y-before.y,h0.z-before.z]);let T=0,i=VR.hist.length;const v=VR.v.set(0,0,0);while(i>0&&T<.09){const q=VR.hist[--i];T+=q[0];v.x+=q[1];v.y+=q[2];v.z+=q[3]}VR.hist.splice(0,Math.max(0,i));v.multiplyScalar(1/Math.max(T,1e-3));
  let any=0;for(const o of H_){if(!o.ok)continue;handTarget(o,o.t);_d.copy(o.t).sub(o.last);if(o.hit&&o.touch)_d.y-=1e-4;const hit=sweep(o.last,_d,HR,o.end);
    if(o.hit&&o.touch){/* the palm stays exactly where it was planted */}else o.last.copy(o.end);
    const now=o.hit||(hit&&!o.slip);if(now&&!o.touch){const s=o.v||0;pulse(o,clamp(.15+s*.12,.15,.8),28);AU.sfx(o.kind==='tree'||o.kind==='wall'&&W.n==='forest'?'wood':W.n==='fac'?'step':P.wet?'wetstep':groundAt(o.last.x,o.last.z,o.last.y+.1)>W.ground(o.last.x,o.last.z)+.08?'plankstep':'leafstep',null,0,0,P.crouch?.08:clamp(.1+s*.06,.1,.45))}o.touch=now;if(now)any++;
    // an arm that has been left behind lets go
    if(!o.grab&&o.last.distanceTo(o.t)>.9&&!blockedLine(h0,o.t)){o.last.copy(o.t);o.touch=false}}
  if(was&&!n&&!any){const s=v.length();if(s>.4){const heavy=P.held?.k==='branch'||P.held?.k==='stone',max=(P.tired?2.6:TOP)*(S.warm<25?.8:1)*(heavy?.8:1);VR.vel.copy(v).multiplyScalar(Math.min(max/s,1.12));VR.hist.length=0}}
  VR.arm=n;return v}
// Squeeze the grip on a trunk to hold the bark. Your arms tire, and the thin top will not take you.
function grip(o){const can=o.b[1]&&S.sta>0&&!P.tired&&W.n==='forest';if(!can){o.grab=false;return false}if(o.grab)return o.grab=o.last.distanceTo(o.t)<1.1;
  _a.copy(o.t);let hit=false;for(const t of VR.near.t){const q=trunkR(t,_a.y),dx=_a.x-t.x,dz=_a.z-t.z,d=Math.hypot(dx,dz);if(q<.07||d>q+HR+.12||_a.y>H(t.x,t.z)+7)continue;const m=q+HR*.6;_a.x=t.x+dx/(d||1)*m;_a.z=t.z+dz/(d||1)*m;hit=true}
  if(hit){o.last.copy(_a);o.grab=true;if(!o.touch){pulse(o,.6,30);AU.sfx('wood',null,0,0,.3)}o.touch=true}return hit}
function blockedLine(a,b){_d.copy(b).sub(a);return sweep(a,_d,.03,_c)}
function land(v){AU.sfx(W.n==='fac'?'step':'leafstep',null,0,0,clamp(v*.07,.2,.5));for(const o of VR.hands)pulse(o,.3,40)}
function pulse(o,k,ms){try{const a=o.src?.gamepad?.hapticActuators?.[0];a&&a.pulse&&a.pulse(k,ms)}catch(e){}}

const flatP={update:P.update,cam:P.cam,tele:P.tele,setHeld:P.setHeld};
P.cam=function(){if(!VR.on)return flatP.cam.call(this);syncHead()};
P.tele=function(x,z,y,yaw){if(!VR.on)return flatP.tele.call(this,x,z,y,yaw);const f=y??groundAt(x,z);if(yaw!==undefined){syncHead();VR.yaw+=yaw-P.yaw}toWorld(VR.head.l,_a);rig().x+=x-_a.x;rig().z+=z-_a.z;rig().y+=f+bodyLen()-_a.y;VR.vel.set(0,0,0);this.vx=this.vz=0;syncHead();settleHands();FX.dirty=true};
P.update=function(dt){if(!VR.on)return flatP.update.call(this,dt);
  this.wet=W.n==='forest'&&this.y<.02&&Math.abs(this.z-creekZ(this.x))<3;this.crouch=bodyLen()<SET.vrEye-.24;
  const v=moveArms(dt)||VR.v.set(0,0,0),sp=Math.hypot(v.x,v.z);syncHead();this.vx+=(v.x-this.vx)*Math.min(1,dt*8);this.vz+=(v.z-this.vz)*Math.min(1,dt*8);VR.speed=v.length();
  const hang=!VR.ground&&VR.hands.some(o=>o.touch&&o.steep),fast=sp>3.4&&VR.arm;
  S.sta=clamp(S.sta+dt*(hang?-6:fast?-11:sp>.5?6:12),0,S.cap);if(S.sta<=0)this.tired=true;if(S.sta>22)this.tired=false;S.cap=Math.max(45,S.cap-dt*.03);
  if(VR.stick&&VR.ground){this.step+=sp*dt;if(this.step>.95){this.step=0;AU.sfx(W.n==='fac'?'step':this.wet?'wetstep':this.y>W.ground(this.x,this.z)+.08?'plankstep':'leafstep',null,0,0,this.crouch?.1:.24)}}
  this.shake=Math.max(0,this.shake-dt)};
P.setHeld=function(h){flatP.setHeld.call(this,h);if(!VR.carry)return;VR.carry.clear();const m=R.vm.children[0];if(m&&VR.on){R.vm.remove(m);m.position.set(0,-.02,-.12);m.scale.setScalar(.62);VR.carry.add(m)}};

// ----- painting the game's own HTML onto a surface -----
// Headsets do not show the page while you play, so phone apps and menus are laid out by the browser as usual and then drawn, box by box, onto a texture.
class Surface{
  constructor(ppx){this.c=document.createElement('canvas');this.g=this.c.getContext('2d');this.c.width=this.c.height=8;this.ppx=ppx;this.hits=[];this.root=null;this.dirty=true;this.t=0;this.hover=null;this.tex=this.mk();
    this.ob=new MutationObserver(()=>this.dirty=true)}
  mk(){const t=new THREE.CanvasTexture(this.c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t}
  set(root){if(root===this.root)return;this.ob.disconnect();this.root=root;this.hover=null;this.hits=[];this.dirty=true;this.t=0;if(root)this.ob.observe(root,{subtree:true,childList:true,attributes:true,characterData:true})}
  size(w,h){if(this.c.width===w&&this.c.height===h)return;this.c.width=w;this.c.height=h;this.tex.dispose()}
  update(dt){this.t-=dt;const live=this.root&&this.root.querySelector('.ld,#pmap');if(!this.root||(!this.dirty&&!live)||this.t>0)return false;this.t=live&&!this.dirty?.2:.07;this.dirty=false;this.paint();return true}
  paint(){if(document.activeElement!==document.body)document.activeElement?.blur?.();const e=this.root,r=e.getBoundingClientRect(),k=this.ppx,g=this.g;this.w=r.width;this.h=r.height;this.size(Math.max(8,Math.round(r.width*k)),Math.max(8,Math.round(r.height*k)));g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,this.c.width,this.c.height);g.setTransform(k,0,0,k,-r.left*k,-r.top*k);this.hits=[];this.ox=r.left;this.oy=r.top;g.imageSmoothingEnabled=false;this.walk(e,{l:r.left,t:r.top,r:r.right,b:r.bottom},1,null,null);this.tex.needsUpdate=true}
  box(r,rad){const g=this.g;g.beginPath();rad>0&&g.roundRect?g.roundRect(r.left,r.top,r.width,r.height,Math.min(rad,r.width/2,r.height/2)):g.rect(r.left,r.top,r.width,r.height)}
  walk(e,cl,op,deco,ink){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return;op*=+cs.opacity;if(op<.04)return;const r=e.getBoundingClientRect(),g=this.g,tag=e.tagName;if(r.bottom<cl.t-2||r.top>cl.b+2)return;
    g.save();g.globalAlpha=op;const rad=parseFloat(cs.borderTopLeftRadius)*(cs.borderTopLeftRadius.endsWith('%')?r.width/100:1)||0,on=e===this.hover;
    if(on){const ph=!!e.closest('#phone');this.box(r,rad);g.fillStyle=ph?(e.closest('.home,#pfoot,.go,.unk')?'#ffffff3a':'#00000024'):'#e8693c';if(ph&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'){g.fillStyle=cs.backgroundColor;g.fill();g.fillStyle='#ffffff3a'}g.fill();if(!ph)ink='#0b0d08'}
    else if(cs.backgroundColor!=='rgba(0, 0, 0, 0)'){this.box(r,rad);g.fillStyle=cs.backgroundColor;g.fill()}
    const bw=['Top','Right','Bottom','Left'].map(s=>cs['border'+s+'Style']==='none'?0:parseFloat(cs['border'+s+'Width']));
    if(bw[0]&&bw[0]===bw[1]&&bw[0]===bw[2]){const q=bw[0];this.box({left:r.left+q/2,top:r.top+q/2,width:r.width-q,height:r.height-q},Math.max(0,rad-q/2));g.lineWidth=q;g.strokeStyle=cs.borderTopColor;g.stroke()}
    else{const R4=[[r.left,r.top,r.width,bw[0]],[r.right-bw[1],r.top,bw[1],r.height],[r.left,r.bottom-bw[2],r.width,bw[2]],[r.left,r.top,bw[3],r.height]];['Top','Right','Bottom','Left'].forEach((s,i)=>{if(bw[i]){g.fillStyle=cs['border'+s+'Color'];g.fillRect(...R4[i])}})}
    if(cs.overflowY!=='visible'){cl={l:Math.max(cl.l,r.left+bw[3]),t:Math.max(cl.t,r.top+bw[0]),r:Math.min(cl.r,r.right-bw[1]),b:Math.min(cl.b,r.bottom-bw[2])};this.box({left:cl.l,top:cl.t,width:Math.max(0,cl.r-cl.l),height:Math.max(0,cl.b-cl.t)},Math.max(0,rad-bw[0]));g.clip()}
    if((tag==='BUTTON'||tag==='INPUT'||tag==='SELECT')&&!e.disabled)this.hits.push({e,l:Math.max(cl.l,r.left),t:Math.max(cl.t,r.top),r:Math.min(cl.r,r.right),b:Math.min(cl.b,r.bottom)});
    if(cs.textDecorationLine==='line-through')deco=true;
    if(tag==='IMG'){if(e.complete&&e.naturalWidth)g.drawImage(e,r.left,r.top,r.width,r.height);else if(e.src)e.addEventListener('load',()=>this.dirty=true,{once:true})}
    else if(tag==='CANVAS')g.drawImage(e,r.left,r.top,r.width,r.height);
    else if(tag==='svg'){const p=parseFloat(cs.paddingLeft)||0,s=(r.width-2*p)/24;g.translate(r.left+p,r.top+p);g.scale(s,s);for(const q of e.querySelectorAll('path')){g.fillStyle=q.getAttribute('fill');g.fill(new Path2D(q.getAttribute('d')),q.getAttribute('fill-rule')||'nonzero')}}
    else if(tag==='INPUT'){const light=!!e.closest('#phone'),c=light?'#22251d':'#ece3c8';if(e.type==='range'){const k=(e.value-e.min)/(e.max-e.min),y=r.top+r.height/2;g.fillStyle=light?'#0003':'#ffffff33';g.fillRect(r.left,y-3,r.width,6);g.fillStyle='#e8693c';g.fillRect(r.left,y-3,r.width*k,6);g.fillStyle=on?'#fff':c;g.fillRect(r.left+(r.width-14)*k,y-13,14,26)}else{g.strokeStyle=c;g.lineWidth=2;g.strokeRect(r.left+1,r.top+1,r.width-2,r.height-2);if(e.checked){g.fillStyle='#e8693c';g.fillRect(r.left+5,r.top+5,r.width-10,r.height-10)}}}
    else if(tag==='SELECT')this.text(e.selectedOptions[0]?.textContent||'',{left:r.left+10,top:r.top,height:r.height},cs,ink||cs.color);
    else for(const n of e.childNodes){if(n.nodeType===1)this.walk(n,cl,op,deco,ink);else if(n.nodeType===3&&n.data.trim()){const q=document.createRange(),re=/\S+/g;let m;while(m=re.exec(n.data)){q.setStart(n,m.index);q.setEnd(n,m.index+m[0].length);const b=q.getClientRects()[0];if(!b||b.bottom<cl.t||b.top>cl.b)continue;this.text(m[0],b,cs,ink||cs.color);if(deco){g.fillRect(b.left-3,b.top+b.height*.55,b.width+6,1.5)}}}}
    g.restore()}
  text(s,b,cs,ink){const g=this.g;g.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;if('letterSpacing'in g)g.letterSpacing=cs.letterSpacing==='normal'?'0px':cs.letterSpacing;const m=g.measureText(s),a=m.fontBoundingBoxAscent,d=m.fontBoundingBoxDescent;g.fillStyle=ink;g.textBaseline='alphabetic';g.fillText(s,b.left,b.top+(b.height-a-d)/2+a)}
  at(u,v){const x=this.ox+u*this.w,y=this.oy+(1-v)*this.h;let f=null;for(const h of this.hits)if(x>=h.l-3&&x<=h.r+3&&y>=h.t&&y<=h.b)f=h;return{h:f,x,y}}
  point(u,v){const q=this.at(u,v),e=q.h?.e||null;if(e!==this.hover){this.hover=e;this.dirty=true;return!!e}return false}
  press(u,v){const q=this.at(u,v),e=q.h?.e;if(!e)return;if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('input',{bubbles:true}));AU.sfx('tap')}else if(e.type==='range')this.drag=e;else e.click();this.dirty=true;this.slide(u,v)}
  slide(u,v){const e=this.drag;if(!e)return;const r=e.getBoundingClientRect(),x=this.ox+u*this.w,k=clamp((x-r.left)/r.width,0,1),s=+e.step||1,n=+e.min+Math.round(k*(e.max-e.min)/s)*s;if(+(+e.value).toFixed(3)!==+n.toFixed(3)){e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));this.dirty=true}}
  scroll(d){const e=this.root;if(!e)return;const s=e.id==='phone'?$('pbody'):e,y=s.scrollTop;s.scrollTop+=d;if(s.scrollTop!==y)this.dirty=true}
}

// ----- things you can see: hands, phone, panel, captions -----
function buildVR(){if(VR.scene)return;VR.scene=new THREE.Scene();VR.rig=new THREE.Group();VR.scene.add(VR.rig);VR.cam=new THREE.PerspectiveCamera(80,1,.05,100);VR.rig.add(VR.cam);
  const sk=[.78,.58,.46],hand=s=>mk(b=>{b.box('white',0,-.022,-.01,.085,.04,.1,{c:sk});for(let i=0;i<4;i++)b.box('white',(-.032+i*.0215),-.02,-.085,.018,.024,.062-(i===0||i===3?.012:0),{c:sk.map(v=>v*(.94+.03*(i%2)))});b.box('white',-s*.054,-.02,-.02,.022,.024,.06,{c:sk});b.box('white',0,-.02,.07,.07,.044,.07,{c:[.33,.12,.1]})},VR.scene);
  for(let i=0;i<2;i++){const g=new THREE.Group();VR.scene.add(g);const m=hand(i?1:-1);g.add(m);const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(0,0,0),V3(0,0,-1)]),new THREE.LineBasicMaterial({color:0xe8d9b0,transparent:true,opacity:.5}));line.visible=false;line.frustumCulled=false;VR.scene.add(line);
    VR.hands.push({i,g,m,line,ok:false,l:V3(0,1,0),q:new THREE.Quaternion(),wq:new THREE.Quaternion(),t:V3(0,0,0),last:V3(0,0,0),end:V3(0,0,0),dir:V3(0,0,-1),pl:V3(0,1,0),v:0,b:[],touch:false,ax:[0,0]})}
  VR.carry=new THREE.Group();VR.scene.add(VR.carry);
  // phone
  const ph=VR.phone=new THREE.Group();VR.scene.add(ph);const PW=VR.PW=.135,PHh=VR.PH=PW*660/370;VR.lock=document.createElement('canvas');VR.lock.width=370;VR.lock.height=660;VR.lockT=new THREE.CanvasTexture(VR.lock);VR.lockT.generateMipmaps=false;VR.lockT.minFilter=THREE.LinearFilter;
  ph.add(mk(b=>b.box('white',0,-PHh/2-.004,-.007,PW+.01,PHh+.008,.012,{c:[.09,.09,.1]}),ph));VR.view=new THREE.WebGLRenderTarget(330,186,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  VR.scr=new THREE.Mesh(new THREE.PlaneGeometry(PW,PHh),new THREE.ShaderMaterial({uniforms:{t:{value:VR.lockT},gain:{value:0},turn:{value:0},lum:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;uniform sampler2D t;uniform float gain,turn,lum;varying vec2 v;void main(){vec2 u=turn>.5?vec2(1.-v.y,v.x):v;vec3 c=texture2D(t,u).rgb;if(gain>0.){c=1.-exp(-c*gain);c=mix(c,vec3(.8,.95,.88)*dot(c,vec3(.35,.5,.15)),.45);}gl_FragColor=vec4(c*lum,1.);}'}));VR.scr.position.z=.001;ph.add(VR.scr);
  // floating panel, captions, label
  const pane=()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=20;m.visible=false;return m};
  VR.sPhone=new Surface(1.8);VR.sPanel=new Surface(1.6);VR.panel=pane();VR.panel.material.map=VR.sPanel.tex;VR.rig.add(VR.panel);
  const cv2=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;const m=pane();m.material.map=t;m.renderOrder=22;return{c,g:c.getContext('2d'),t,m,s:''}};
  VR.cap=cv2(1024,512);VR.cap.m.scale.set(1.35,.675,1);VR.scene.add(VR.cap.m);VR.lab=cv2(512,96);VR.lab.m.scale.set(.34,.064,1);VR.scene.add(VR.lab.m);
  VR.dot=new THREE.Mesh(new THREE.CircleGeometry(.007,12),new THREE.MeshBasicMaterial({color:0xffe9b8,depthTest:false,transparent:true}));VR.dot.renderOrder=30;VR.dot.visible=false;VR.scene.add(VR.dot);
  // comfort tunnel, also frost when you are freezing
  VR.tun=new THREE.Mesh(new THREE.SphereGeometry(.4,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthTest:false,depthWrite:false,uniforms:{k:{value:0},cold:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;varying vec3 d;uniform float k,cold;void main(){float c=-normalize(d).z;float a=k*smoothstep(mix(.55,.88,k),mix(.3,.7,k),c),f=cold*.5*smoothstep(.86,.6,c);gl_FragColor=vec4(vec3(.55,.68,.8)*.35*step(a,f),max(a,f));}'}));VR.tun.renderOrder=10;VR.tun.frustumCulled=false;VR.cam.add(VR.tun)}

function words(g,t,w){const L=[];let s='';for(const q of String(t).split(/\s+/)){if(g.measureText(s+' '+q).width>w&&s){L.push(s);s=q}else s=s?s+' '+q:q}if(s)L.push(s);return L}
const shown=i=>!$(i).hidden,txt=e=>(e.textContent||'').trim();
function captions(){const L=[],hush=UI.modal&&PAUSING.includes(UI.modal),F='"VT323",monospace',add=(t,s,c,f)=>t&&!hush&&L.push([t,s,c,f||F]);
  if(shown('hud')||G.cine||G.talking||shown('title')){if(shown('title')){add(txt($('title').children[0]),34,'#ece3c8');add(txt($('title').children[1]),74,'#ece3c8','"IM Fell English SC",Georgia,serif')}if(shown('notify')){add(txt($('notify').children[0]),32,'#a49b84');add(txt($('notify').children[1]),50,'#e8693c')}}
  if(shown('banner')&&!PH.open){const b=$('banner').firstElementChild;add('Phone: '+txt(b),32,'#a9cf8f');add(txt($('banner')).slice(txt(b).length),34,'#ece3c8')}
  if($('toast').className==='on')add(txt($('toast')),38,'#a9cf8f');if(shown('help')&&!PH.open&&!shown('notify')&&!shown('title'))add(txt($('help')),34,'#ece3c8');
  const s=$('sub'),b=s.querySelector('b');if(b)add(txt(b),32,'#e8693c');add(b?txt(s).slice(txt(b).length):txt(s),42,'#fffaf0');
  const k=JSON.stringify(L),C=VR.cap;if(k===C.s)return;C.s=k;const g=C.g;g.clearRect(0,0,1024,512);C.m.visible=L.length>0;let rows=[];for(const[t,s,c,f]of L){g.font=s+'px '+f;for(const w of words(g,t,980))rows.push([w,s,c,f])}while(rows.reduce((a,r)=>a+r[1]*1.12,0)>490)rows.shift();
  let y=500-rows.reduce((a,r)=>a+r[1]*1.12,0);g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';for(const[t,s,c,f]of rows){g.font=s+'px '+f;g.lineWidth=9;g.strokeStyle='#000';y+=s*1.12;g.strokeText(t,512,y-s*.25);g.fillStyle=c;g.fillText(t,512,y-s*.25)}C.t.needsUpdate=true}
function lockScreen(){const g=VR.lock.getContext('2d'),F='"VT323",monospace',[h,l]=G.play?G.goals():['',[]],s=[Math.ceil(S.bat),Math.round(S.warm),Math.round(S.sta/4),clockStr(),W.n,h,JSON.stringify(l),$('heldn').textContent,P.flash].join('|');if(s===VR.lockS)return;VR.lockS=s;
  const dead=S.bat<=0;g.fillStyle=dead?'#050606':'#0c1410';g.fillRect(0,0,370,660);g.textBaseline='top';g.textAlign='center';g.fillStyle='#ece3c8';g.font='74px '+F;g.fillText(W.n==='fac'?'12:17 AM':clockStr(),185,26);g.font='24px '+F;g.fillStyle=S.bat<15?'#ff8d6a':'#a49b84';g.fillText(dead?'Battery empty':`Battery ${Math.ceil(S.bat)}%${P.flash?', light on':''}`,185,100);
  g.textAlign='left';let y=146;for(const[n,v,c]of[['Warmth',S.warm,'#e0964a'],['Stamina',S.sta,'#ece3c8']]){g.fillStyle='#a49b84';g.font='25px '+F;g.fillText(n,24,y);g.fillStyle='#ffffff22';g.fillRect(130,y+7,216,14);g.fillStyle=v<28?'#e8693c':c;g.fillRect(130,y+7,216*clamp(v/100,0,1),14);y+=34}
  y+=16;g.fillStyle='#e8693c';g.font='30px '+F;for(const w of words(g,h,322)){g.fillText(w,24,y);y+=30}y+=6;g.font='25px '+F;for(const[t,d]of l){g.fillStyle=d?'#7d7764':'#ece3c8';for(const w of words(g,(d?'x ':'- ')+t,322)){if(y>590)break;g.fillText(w,24,y);y+=25}y+=6}
  const held=$('heldn').textContent;if(held){g.fillStyle='#a9cf8f';g.fillText('Carrying: '+held,24,624)}VR.lockT.needsUpdate=true}

// ----- per frame -----
function rootNow(){if(UI.modal)return $(UI.modal);for(const i of['slides','end','menu','off','boot','introph'])if(shown(i))return $(i);return null}
function readInput(frame,ref){const vp=frame.getViewerPose(ref);if(vp){const t=vp.transform;VR.head.l.set(t.position.x,t.position.y,t.position.z);VR.head.q.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w)}
  for(const o of VR.hands){o.src=null;o.ok=false}
  for(const s of VR.session.inputSources){if(s.handedness!=='left'&&s.handedness!=='right')continue;const o=VR.hands[s.handedness==='left'?0:1],a=frame.getPose(s.targetRaySpace,ref),gp=s.gripSpace&&frame.getPose(s.gripSpace,ref);if(!a)continue;const p=(gp||a).transform.position,q=a.transform.orientation;o.src=s;o.ok=true;o.l.set(p.x,p.y,p.z);o.q.set(q.x,q.y,q.z,q.w);
    const G_=s.gamepad,B=G_?.buttons||[],d=i=>!!B[i]?.pressed||(B[i]?.value||0)>.6;const now=[G_?d(0):!!o.sel,d(1),0,d(3),d(4),d(5)];o.e=now.map((v,i)=>v&&!o.b[i]);o.u=now.map((v,i)=>!v&&o.b[i]);o.b=now;const A=G_?.axes||[];o.ax=A.length>=4?[A[2],A[3]]:[A[0]||0,A[1]||0]}
  for(const o of VR.hands)if(!o.src){o.e=[];o.u=[];o.b=[];o.ax=[0,0]}
  if(vp&&!VR.cal){VR.cal=true;VR.base=VR.head.l.y;VR.fresh=true}}
function ray(o){o.wq.setFromAxisAngle(UP,VR.yaw).multiply(o.q);o.dir.set(0,0,-1).applyQuaternion(o.wq)}
const _m=new THREE.Matrix4(),_o=V3(0,0,0),_e2=V3(0,0,0);
function hitPlane(m,o,w,h){if(!m.visible)return null;m.updateWorldMatrix(true,false);_m.copy(m.matrixWorld).invert();_o.copy(o.last).applyMatrix4(_m);_e2.copy(o.last).add(o.dir).applyMatrix4(_m).sub(_o);if(Math.abs(_e2.z)<1e-6)return null;const t=-_o.z/_e2.z;if(t<0)return null;const x=_o.x+_e2.x*t,y=_o.y+_e2.y*t;return Math.abs(x)>w/2||Math.abs(y)>h/2||t>6?null:{u:x/w+.5,v:y/h+.5,t}}
function pointers(){VR.ui=null;const pi=phoneI();for(const o of VR.hands){o.ptr=null;if(!o.src)continue;let q=null,s=null;if(PH.open&&o.i!==pi&&(q=hitPlane(VR.scr,o,VR.PW,VR.PH)))s=VR.sPhone;else if(VR.sPanel.root&&(q=hitPlane(VR.panel,o,1,1)))s=VR.sPanel;if(q)o.ptr={s,...q}}
  for(const s of[VR.sPhone,VR.sPanel]){const L=VR.hands.filter(o=>o.ptr?.s===s),o=L.find(o=>o.i===VR.act)||L[0];if(!o){if(s.hover){s.hover=null;s.dirty=true}}else{if(s.point(o.ptr.u,o.ptr.v))pulse(o,.12,12)}}
  for(const o of VR.hands){if(o.e[0])VR.act=o.i;const p=o.ptr;if(p&&o.e[0]){pulse(o,.3,18);p.s.point(p.u,p.v);p.s.press(p.u,p.v);o.eat=true}else if(p&&o.b[0]&&p.s.drag)p.s.slide(p.u,p.v);if(o.u[0]){VR.sPhone.drag=VR.sPanel.drag=null}}}
function buttons(dt){const pi=phoneI(),A=VR.hands[pi],B=VR.hands[1-pi],busy=!G.play||G.cine;
  if(!busy&&!UI.modal){if(A.e[4])G.camOn?PH.camera(false):PH.toggle();if(A.e[5])P.toggleFlash();if(B.e[4]){if(PH.open)PH.close();PH.camera(!G.camOn)}if(B.e[5]&&!PH.open)P.held?drop():UI.inv();if(B.e[3]){VR.crouch=!VR.crouch;UI.toast(VR.crouch?'Crouching.':'Standing.')}}
  else if(UI.modal&&(A.e[5]||B.e[5]))UI.close();
  if(!busy&&A.e[3])UI.modal==='pause'?UI.close():UI.modal||UI.open('pause');
  // sticks: turn, scroll or zoom, and walk if you have asked for it
  const x=B.ax[0],y=Math.abs(B.ax[1])>Math.abs(x)?B.ax[1]:0;const s=UI.modal?VR.sPanel:PH.open?VR.sPhone:VR.sPanel.root?VR.sPanel:null;
  if(G.camOn){if(Math.abs(y)>.6){if((VR.zT=(VR.zT||0)-dt)<0){VR.zT=.22;PH.zoom(-y)}}else VR.zT=0}else if(s&&Math.abs(y)>.25)s.scroll(y*dt*900);
  if(!G.cine&&G.play){if(SET.vrTurn==='smooth'){if(Math.abs(x)>.25&&!y)turn(-x*dt*2.1)}else if(SET.vrTurn!=='off'){if(Math.abs(x)>.65&&!VR.turnT){VR.turnT=true;turn(-Math.sign(x)*SET.vrTurn*Math.PI/180);VR.blink=.12}else if(Math.abs(x)<.35)VR.turnT=false}}
  VR.stick=null;if(SET.vrMove==='both'){const[mx,mz]=A.ax,l=Math.hypot(mx,mz);if(l>.18&&!G.lock&&!G.sleep&&!UI.modal){const sp=(P.crouch?1.35:2.75)*Math.min(1,l)/l;VR.stick=V3(mx*sp,0,mz*sp).applyAxisAngle(UP,P.yaw)}else VR.stick=VR.ground&&VR.wasStick?V3(0,0,0):null;VR.wasStick=l>.18}
  // hands on things
  for(const o of VR.hands){if(o.u[0]){o.eat=false;if(o.i===VR.act)IN.use=false}if(!o.e[0]||o.eat||busy||UI.modal)continue;if(G.camOn){shootPhone();o.eat=true}else if(!PH.open||o.i!==pi)IN.use=IN.press=true}
  const h=VR.hands[VR.act];AIM={o:h.last,d:h.dir}}
const HAZE=()=>S.f.dawn||S.f.purged?1.6+(1-G.day)*2:P.flash?1.7:3.4;
function phoneCam(){const c=VR.pc||(VR.pc=new THREE.PerspectiveCamera(60,330/186,.06,100)),o=VR.hands[phoneI()];c.position.copy(o.last).addScaledVector(o.dir,.09);if(!VR.pq)VR.pq=o.wq.clone();VR.pq.slerp(o.wq,1/(1+G.zoom*1.6));c.quaternion.copy(VR.pq);const f=2*Math.atan(Math.tan(33*Math.PI/180)/G.zoom)*180/Math.PI;c.fov=f;c.aspect=330/186;c.updateProjectionMatrix();c.updateMatrixWorld();return c}
function shootPhone(){const c=R.cam,k=[c.position.clone(),c.quaternion.clone(),c.fov,c.aspect,P.yaw],p=phoneCam();c.position.copy(p.position);c.quaternion.copy(p.quaternion);c.fov=p.fov;c.updateProjectionMatrix();c.updateMatrixWorld();P.yaw=c.rotation.y;try{PH.shoot()}finally{c.position.copy(k[0]);c.quaternion.copy(k[1]);c.fov=k[2];c.aspect=k[3];P.yaw=k[4];c.updateProjectionMatrix();c.updateMatrixWorld()}for(const o of VR.hands)pulse(o,.6,40)}
const flat=f=>(...a)=>{const x=R.gl.xr,e=x.enabled,q=U.xon.value,af=U.aff.value;x.enabled=false;U.xon.value=0;U.aff.value=.22;try{return f(...a)}finally{x.enabled=e;U.xon.value=q;U.aff.value=af}};
renderTo=flat(renderTo); // photographs, monitors and the viewfinder are ordinary pictures, taken outside the headset's view

function place(dt){const pi=phoneI();VR.rig.rotation.y=VR.yaw;VR.rig.updateMatrixWorld(true);
  for(const o of VR.hands){ray(o);o.g.visible=!!o.src;o.g.position.copy(o.last);o.g.quaternion.copy(o.wq)}
  const A=VR.hands[pi],B=VR.hands[1-pi],ph=VR.phone,cam=G.camOn;ph.visible=A.g.visible;ph.position.set(0,cam?.085:.1,-.07).applyQuaternion(A.wq).add(A.last);ph.quaternion.copy(A.wq).multiply(_yq.setFromEuler(_e.set(cam?0:PH.open?-.75:-.95,0,cam?Math.PI/2:0)));if(!cam&&!PH.open)ph.position.add(_a.set(0,-.03,.0).applyQuaternion(A.wq));
  VR.carry.visible=B.g.visible&&G.play&&!G.cine;VR.carry.position.copy(B.last);VR.carry.quaternion.copy(B.wq);
  // panel: hangs where you were looking when it opened
  const r=rootNow(),P_=VR.panel;if(r!==VR.sPanel.root){VR.sPanel.set(r);VR.panelT=.05;if(r){P_.userData.y=null}}
  if(VR.sPanel.update(dt)&&P_.material.map!==VR.sPanel.tex)P_.material.map=VR.sPanel.tex;P_.visible=!!r;
  if(r){const w=VR.sPanel.w*.00195,h=VR.sPanel.h*.00195;P_.scale.set(w,h,1);if(P_.userData.y==null||P_.position.distanceTo(VR.head.l)>2.6){_e.setFromQuaternion(VR.head.q,'YXZ');const y=_e.y;_e.order='XYZ';P_.userData.y=y;P_.position.set(-Math.sin(y)*1.5,0,-Math.cos(y)*1.5).add(VR.head.l);P_.position.y=VR.head.l.y-.06;P_.rotation.y=y}}
  // phone screen
  const m=VR.scr.material.uniforms,prev=$('fprev');VR.sPhone.set(PH.open?$('phone'):null);
  if(PH.open){VR.sPhone.update(dt);m.t.value=VR.sPhone.tex;m.gain.value=0;m.turn.value=0}
  else if(cam){if(prev.className==='on'&&prev.src!==VR.prevS&&prev.complete){VR.prevS=prev.src;const g=VR.lock.getContext('2d');VR.lockS='';g.save();g.translate(370,0);g.rotate(Math.PI/2);g.fillStyle='#111';g.fillRect(0,0,660,370);g.imageSmoothingEnabled=false;g.drawImage(prev,84,0,492,370);g.restore();VR.lockT.needsUpdate=true;VR.prevOn=true}
    if(prev.className!=='on')VR.prevOn=false;if(VR.prevOn){m.t.value=VR.lockT;m.gain.value=0;m.turn.value=0}else{m.t.value=VR.view.texture;m.gain.value=HAZE();m.turn.value=1}}
  else{lockScreen();m.t.value=VR.lockT;m.gain.value=0;m.turn.value=0}
  m.lum.value=G.play&&!G.cine?1:.5;
  captions();const C=VR.cap.m;if(C.visible){_a.set(0,0,-1).applyQuaternion(R.cam.quaternion);_a.y=clamp(_a.y,-.5,.5)-.16;_a.normalize().multiplyScalar(1.7).add(VR.head.w);if(C.userData.on&&C.position.distanceTo(_a)<1.6)C.position.lerp(_a,Math.min(1,dt*4));else C.position.copy(_a);C.lookAt(VR.head.w)}C.userData.on=C.visible;
  // label over the reaching hand
  const lb=VR.lab,h=VR.hands[VR.act];let t='';if(G.play&&TG&&!G.cine&&!UI.modal&&!h.ptr)t=TG.l[0]==='!'?TG.l.slice(1):TG.l;else if(cam&&G.play)t=G.zoom.toFixed(1)+'x  '+Math.ceil(S.bat)+'%';const k=HOLD?Math.round(HOLD.q/HOLD.t*40):-1,key=t+k;
  lb.m.visible=!!t;if(t&&key!==lb.s){lb.s=key;const g=lb.g;g.clearRect(0,0,512,96);g.font='40px "VT323",monospace';const f=Math.min(1,500/g.measureText(t).width);g.font=40*f+'px "VT323",monospace';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=8;g.strokeStyle='#000';g.strokeText(t,256,38);g.fillStyle=TG?.l[0]==='!'?'#b8b09a':'#fffaf0';g.fillText(t,256,38);if(k>=0){g.fillStyle='#000a';g.fillRect(106,70,300,16);g.fillStyle='#e8693c';g.fillRect(108,72,296*k/40,12)}lb.t.needsUpdate=true}
  if(t){const q=cam?VR.hands[pi]:h;lb.m.position.copy(q.last);lb.m.position.y+=cam?.19:.13;lb.m.position.addScaledVector(q.dir,cam?.05:.22);lb.m.lookAt(VR.head.w)}
  let dot=false;for(const o of VR.hands){const p=o.ptr,tg=o.i===VR.act&&TG&&G.play&&!UI.modal,L=o.line,len=p?p.t:tg?1.2:0;L.visible=!!len&&o.g.visible;if(len){L.position.copy(o.last);L.quaternion.copy(o.wq);L.scale.set(1,1,len);L.material.opacity=p?.7:.3}if(p&&(o.i===VR.act||!dot)){dot=true;VR.dot.position.copy(o.last).addScaledVector(o.dir,p.t-.003);VR.dot.lookAt(VR.head.w)}}VR.dot.visible=dot}

function vrFrame(now,frame){if(!frame||!VR.on)return;const dt=Math.min(.05,(now-(VR.t0||now))/1000||.011);VR.t0=now;const g=R.gl,x=g.xr,target=g.getRenderTarget();
  readInput(frame,x.getReferenceSpace());if(VR.fresh){VR.fresh=false;if(G.play&&!G.cine)P.tele(P.x,P.z,P.y,P.yaw);settleHands()}
  VR.vel0=0;for(const o of VR.hands){o.v=o.pl.distanceTo(o.l)/dt;o.pl.copy(o.l);ray(o)}
  const paused=UI.modal&&PAUSING.includes(UI.modal);toWorld(VR.head.l,VR.head.w);
  R.fov=R.cam.fov=100;R.cam.aspect=1.1;R.cam.updateProjectionMatrix();
  if(!G.play||paused||G.cine)settleHands();
  VR.rig.rotation.y=VR.yaw;VR.rig.updateMatrixWorld(true);pointers();buttons(dt);
  if(G.play&&!G.cine&&!paused)syncHead();const cine0=!!G.cine;
  x.enabled=false;try{step(dt)}finally{x.enabled=true}
  if(G.play&&!G.cine){if(cine0)P.tele(P.x,P.z,groundAt(P.x,P.z,P.y+.3),P.yaw);else if(Math.abs(angDiff(P.yaw,VR.lastYaw))>.02)turn(angDiff(P.yaw,VR.lastYaw));if(paused)settleHands();syncHead();VR.menu=0}
  else if(UI.screen==='menu'||G.cine){ // scripted views carry you, but never tilt you or take your head
    const c=R.cam,e=_e.setFromQuaternion(c.quaternion,'YXZ'),y=e.y;_e.order='XYZ';if(UI.screen==='menu'&&!G.cine?VR.menu!==1:true){VR.menu=G.cine?0:1;VR.yaw=y;const p=_a.copy(c.position);if(!G.cine)VR.anchor=null;VR.anchor??=V3(VR.head.l.x,VR.head.l.y,VR.head.l.z);_b.copy(VR.anchor).applyAxisAngle(UP,VR.yaw);rig().copy(p).sub(_b)}
    toWorld(VR.head.l,VR.head.w);settleHands();c.position.copy(VR.head.w);c.quaternion.setFromAxisAngle(UP,VR.yaw).multiply(VR.head.q);c.updateMatrixWorld()}
  if(!G.cine&&UI.screen!=='menu')VR.anchor=null;
  place(dt);
  // the beam and the glow come from the phone in your hand
  const L=VR.hands[phoneI()];if(G.play&&!G.cine&&L.src){U.fp.value.copy(L.last).addScaledVector(L.dir,.1);U.fd.value.copy(L.dir);LM.phoneL.x=L.last.x;LM.phoneL.y=L.last.y+.1;LM.phoneL.z=L.last.z}
  if(G.camOn&&(VR.vf=(VR.vf||0)+1)%2===0){renderTo(VR.view,phoneCam())}
  const mv=G.cine?1:G.play&&!paused?clamp(((VR.speed||0)-1.2)/3.5,0,1):0;VR.vig+=((SET.vrVig?mv*.85:0)-VR.vig)*Math.min(1,dt*7);VR.blink=Math.max(0,(VR.blink||0)-dt);const t=VR.tun.material.uniforms;t.k.value=Math.max(VR.vig,SET.vrVig&&VR.blink?.9:0);t.cold.value=R.cold;VR.tun.visible=t.k.value>.01||R.cold>.02;
  const black=['boot','off','end'].includes(UI.screen),f=U.fogC.value;U.xon.value=1;U.aff.value=0;U.snap.value.set(1400,1400);U.cp.value.copy(VR.head.w);
  U.xb.value=black?0:R.fade*UI.fk*R.bright*(1-(SET.flicker?0:R.glitch*.55*(hash2(Math.floor(U.time.value*16),5)>.5?1:0)));
  g.setRenderTarget(target);const k=U.xb.value;g.setClearColor(new THREE.Color(f.x*k,f.y*k,f.z*k),1);g.clear();if(k>0)g.render(R.scene,VR.cam);g.render(VR.scene,VR.cam);U.xon.value=0;U.aff.value=.22}

// ----- entering and leaving -----
const vrText=()=>document.querySelectorAll('.vrb').forEach(b=>b.textContent=VR.on?'Leave VR':'Enter VR');
async function enterVR(){if(VR.on||VR.starting)return;VR.starting=true;try{const s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});AU.init();AU.ctx?.resume?.();buildVR();VR.session=s;const x=R.gl.xr;x.enabled=true;x.setReferenceSpaceType('local-floor');x.setFramebufferScaleFactor(+SET.vrRes||.8);s.addEventListener('end',leftVR);
    s.addEventListener('visibilitychange',()=>{if(s.visibilityState!=='visible'&&G.play&&!UI.modal&&!G.cine){save(1);UI.open('pause')}});for(const[n,v]of[['selectstart',true],['selectend',false]])s.addEventListener(n,e=>{const o=VR.hands[e.inputSource.handedness==='left'?0:1];if(o)o.sel=v});
    ungrab();document.body.classList.add('vr');await x.setSession(s);x.setFoveation?.(1);VR.keep=[R.fov,R.h];VR.on=true;VR.cal=false;VR.t0=0;VR.menu=0;VR.yaw=P.yaw;VR.vel.set(0,0,0);VR.sPanel.set(null);P.setHeld(P.held);vrText();R.gl.setAnimationLoop(vrFrame)}
  catch(e){console.error(e);document.body.classList.remove('vr');R.gl.xr.enabled=false;UI.toast('VR could not start: '+(e.message||e.name));document.querySelectorAll('.vrb').forEach(b=>{b.textContent='VR could not start';setTimeout(vrText,3000)})}
  VR.starting=false}
function leftVR(){const y=P.yaw;R.gl.setAnimationLoop(null);VR.on=false;AIM=null;R.gl.xr.enabled=false;R.gl.setRenderTarget(null);U.xon.value=0;U.aff.value=.22;document.body.classList.remove('vr');VR.crouch=P.crouch=false;P.eyeH=1.62;P.pitch=0;P.yaw=y;IN.use=IN.press=false;vrText();resizeR();for(const s of[VR.sPhone,VR.sPanel])s.set(null);
  if(G.play&&!G.cine){P.y=groundAt(P.x,P.z,P.y+.1);P.vx=P.vz=0;P.setHeld(P.held);P.cam();if(!UI.modal){save(1);UI.open('pause')}}}
document.addEventListener('click',e=>{const A=e.target.closest('button')?.dataset.a;if(A==='vr')VR.on?VR.session.end():enterVR();else if(A==='vrset'||A==='vrhow')UI.open(A,G.play?'pause':'menu');else if(A==='vrheight'){VR.base=VR.head.l.y;UI.toast('Height set.')}});
const quit0=$('mQuit').onclick;$('mQuit').onclick=()=>{if(VR.on)VR.session.end();else quit0()};
const help0=UI.help;UI.help=function(){help0.call(this);if(VR.on)$('help').textContent='Push off the ground with your hands to move. Point and pull the trigger to pick up sticks, leaves and stones, and carry them to the fire pit ahead. X opens your phone, Y is the light, A is the camera.'};
for(const[i,k]of[['vMove','vrMove'],['vTurn','vrTurn'],['vHand','vrHand'],['vArm','vrArm'],['vEye','vrEye'],['vRes','vrRes']]){const e=$(i);e.value=SET[k];e.oninput=()=>{SET[k]=e.type==='range'||k==='vrRes'?+e.value:e.value;saveSet()}}
$('vVig').checked=SET.vrVig;$('vVig').onchange=()=>{SET.vrVig=$('vVig').checked;saveSet()};
navigator.xr?.isSessionSupported?.('immersive-vr').then(v=>{if(v)document.querySelectorAll('.vrb').forEach(b=>b.hidden=false)}).catch(()=>{});
