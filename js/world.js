// ===== The forest: terrain, trails, trees, landmarks. +x is east, -z is north. Units are metres. =====
const ZN={};let W=null;                               // zones by name, and the one the player is in
function mkZone(n){const z=ZN[n]={n,g:new THREE.Group(),col:[],ia:[],lights:[],plat:[],ground:()=>0};z.g.visible=false;R.scene.add(z.g);return z}
function enterZone(n){for(const k in ZN)ZN[k].g.visible=k===n;W=ZN[n]}
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash2=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const vnoise=(x,z)=>{const X=Math.floor(x),Zz=Math.floor(z),u=sstep(0,1,x-X),v=sstep(0,1,z-Zz);return lerp(lerp(hash2(X,Zz),hash2(X+1,Zz),u),lerp(hash2(X,Zz+1),hash2(X+1,Zz+1),u),v)};
const EDGE=146;

const POI=[
 {id:'trail',n:'Old forest trail',x:0,z:122,r:6,clue:'a trail sign at the south end, near an old diner road'},
 {id:'campA',n:'Pine Hollow clearing',x:-12,z:90,r:11,clue:'a clearing with a stone fire ring and a collapsed tent'},
 {id:'cabin',n:'Wooden cabin',x:-70,z:45,r:9,clue:'a small wooden cabin with a green roof'},
 {id:'campC',n:'Research camp',x:-112,z:94,r:9,clue:'a research tent with tripods outside it'},
 {id:'car',n:'Abandoned vehicle',x:74,z:62,r:7,clue:'an abandoned station wagon on a logging track'},
 {id:'campB',n:'Creekside campsite',x:62,z:22,r:9,clue:'a torn-up campsite beside a creek'},
 {id:'bridge',n:'Wooden bridge',x:0,z:4.2,r:0,clue:'a wooden footbridge over a creek'},
 {id:'blind',n:'Hunting blind',x:-94,z:-24,r:7,clue:'a raised hunting blind facing a meadow'},
 {id:'rocks',n:'Rocky clearing',x:86,z:-46,r:12,clue:'a rocky clearing with one split boulder'},
 {id:'station',n:'Ranger station',x:-46,z:-76,r:10,clue:'a ranger station, number 4, with its shutters down'},
 {id:'tower',n:'Observation tower',x:30,z:-96,r:9,clue:'a ranger observation tower'},
 {id:'road',n:'Distant road',x:18,z:-140,r:8,clue:'a two-lane road with one streetlight'},
 {id:'hatch',n:'Concrete hatch',x:118,z:-88,r:7,clue:'a concrete hatch in the ground'},
];
const PO=Object.fromEntries(POI.map(p=>[p.id,p]));
const TRAILS=[[[0,140],[0,122],[-3,108],[-2,96],[-9,92]],[[-3,108],[3,92],[2,78],[2,64]],[[2,64],[-14,61],[-30,56],[-50,52],[-66,49]],[[-70,49],[-88,62],[-104,80],[-109,90]],[[2,64],[20,59],[36,58],[56,63],[71,62]],[[72,58],[70,42],[63,26]],[[2,64],[4,46],[1,30],[0,12],[0,4],[0,-8],[2,-22]],[[2,-22],[-18,-27],[-40,-29],[-66,-25],[-90,-24]],[[2,-22],[-10,-40],[-22,-56],[-42,-72]],[[-44,-73],[-28,-86],[-8,-93],[27,-95]],[[2,-22],[20,-26],[42,-31],[64,-40],[82,-45]],[[82,-48],[70,-64],[52,-82],[33,-94]],[[30,-98],[28,-112],[21,-126],[18,-138]]];
const creekZ=x=>8*Math.sin(x/26)+5*Math.sin(x/11+1);
function trailD(x,z){let m=1e9;for(const t of TRAILS)for(let i=1;i<t.length;i++){const[a,b]=t[i-1],[c,d]=t[i],ux=c-a,uz=d-b,k=clamp(((x-a)*ux+(z-b)*uz)/(ux*ux+uz*uz),0,1);const q=(x-a-ux*k)**2+(z-b-uz*k)**2;if(q<m)m=q}return Math.sqrt(m)}
function rawH(x,z){let h=1+3.4*vnoise(x/38+9,z/38+4)+.8*vnoise(x/11,z/11);const d=Math.abs(z-creekZ(x));return lerp(.6,h,sstep(4,22,d))}
for(const p of POI)p.y=rawH(p.x,p.z);
function H(x,z){let h=rawH(x,z);for(const p of POI)if(p.r){const d=dist2(x,z,p.x,p.z);if(d<p.r+9)h=lerp(p.y,h,sstep(p.r,p.r+9,d))}const c=Math.abs(z-creekZ(x));if(c<3.4)h-=1*(1-(c/3.4)**2);return h}

// ----- trees: plain data, drawn by refilling a few instanced meshes around the player -----
const TREES=[],TG_={};const tk=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);
function treeAdd(t){TREES.push(t);(TG_[tk(t.x,t.z)]??=[]).push(t)}
function treeMove(t,x,z){const a=TG_[tk(t.x,t.z)];a.splice(a.indexOf(t),1);t.x=x;t.z=z;(TG_[tk(x,z)]??=[]).push(t);FX.dirty=true}
function treesNear(x,z,r,f){for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){const c=TG_[i+','+j];if(c)for(const t of c)if((t.x-x)**2+(t.z-z)**2<r*r)f(t)}}
const FX={dirty:true,x:1e9,z:1e9};
const treeR=t=>t.v===3?.5*t.s:t.v===4?.2:.3*t.s;
function plantTrees(){const r=seeded(41);for(let i=0;i<9000&&TREES.length<3300;i++){const x=(r()-.5)*336,z=(r()-.5)*336,q=r();
    if(trailD(x,z)<2.6||Math.abs(z-creekZ(x))<4.4)continue;let ok=true;for(const p of POI)if(p.r&&dist2(x,z,p.x,p.z)<p.r+1){ok=false;break}if(!ok)continue;
    if(z<-134&&z>-147)continue;if(x<-96&&x>-135&&z<-18&&z>-62&&q<.82)continue; // road, and the deer meadow west of the blind
    treesNear(x,z,2.1,()=>ok=false);if(!ok)continue;const w=r();treeAdd({x,z,s:.8+r()*.6,ry:r()*6.28,v:w<.42?0:w<.64?1:w<.76?2:w<.86?3:w<.95?4:5})}}
function treeModels(){
  const mk=f=>{const b=new Batch();f(b);const g=b.build();return g.children.map(m=>m.geometry)};
  const cone=(b,y,r,h,c)=>{const n=7,B=b._b('pine'),s=B.p.length/3;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,q=Math.cos(a),w=Math.sin(a),j=i%2?.88:1.08;B.p.push(q*r*j,y-(i%2)*.2,w*r*j,q*.06,y+h,w*.06);B.n.push(q*.7,.5,w*.7,q*.4,.9,w*.4);B.u.push(i/n*3,0,i/n*3,1);B.c.push(c*.75,c*.75,c*.75,c,c,c)}for(let i=0;i<n;i++){const q=s+i*2;B.i.push(q,q+1,q+3,q,q+3,q+2)}};
  const cards=(b,k,y,w,h,n,x=0,z=0,c=[1,1,1])=>{for(let i=0;i<n;i++){const a=i/n*Math.PI+.3,cx=Math.cos(a),sz=Math.sin(a);b.quad(k,[x-cx*w/2,y,z-sz*w/2],[cx*w,0,sz*w],[0,h,0],[-sz*.5,.8,cx*.5],{uv:[0,0,1,1],seg:99,c})}};
  const V=[
   b=>{b.cyl('bark',0,-.4,0,.3,.07,12.5,6,{s:1.2,noBottom:1});cone(b,4.4,2.6,4,.85);cone(b,6.8,2.1,3.8,.95);cone(b,9.2,1.5,4,1.05)},
   b=>{b.cyl('bark',0,-.4,0,.22,.05,8.4,5,{s:1,noBottom:1});cone(b,2.2,2.1,2.6,.8);cone(b,3.8,1.7,2.6,.9);cone(b,5.3,1.25,3.3,1)},
   b=>{b.cyl('birch',0,-.4,0,.17,.08,9.5,5,{s:1,noBottom:1});cards(b,'leaf',5,4.4,4.8,3)},
   b=>{b.cyl('bark',0,-.4,0,.52,.3,5,7,{s:1.6,noBottom:1});for(let i=0;i<4;i++){const a=i*1.6+.4;b.quad('bark',[0,4+i*.2,0],[Math.cos(a)*2.2,1.7,Math.sin(a)*2.2],[0,.34,0],[-Math.sin(a),0,Math.cos(a)],{seg:9});b.quad('bark',[Math.cos(a)*2.2,5.7+i*.2,Math.sin(a)*2.2],[-Math.cos(a)*2.2,-1.7,-Math.sin(a)*2.2],[0,.34,0],[Math.sin(a),0,-Math.cos(a)],{seg:9})}cards(b,'leaf',4,8,5.6,4,0,0,[.9,.9,.8])},
   b=>cards(b,'leaf',-.25,2,1.6,3,0,0,[.7,.75,.6]),
   b=>{b.cyl('bark',0,-.4,0,.24,.09,6.8,5,{s:1,noBottom:1,c:[.75,.72,.7]});for(let i=0;i<5;i++){const a=i*2.3,y=2.4+i*.8;b.quad('bark',[0,y,0],[Math.cos(a)*1.3,.7,Math.sin(a)*1.3],[0,.12,0],[-Math.sin(a),0,Math.cos(a)],{seg:9,c:[.7,.7,.7]});b.quad('bark',[Math.cos(a)*1.3,y+.7,Math.sin(a)*1.3],[-Math.cos(a)*1.3,-.7,-Math.sin(a)*1.3],[0,.12,0],[Math.sin(a),0,-Math.cos(a)],{seg:9,c:[.7,.7,.7]})}}];
  FX.tree=V.map(f=>{const b=new Batch();f(b);const g=b.build();return g.children.map(m=>{const k=Object.keys(_mats).find(q=>_mats[q]===m.material)?.replace('undefined','')||'';const leaf=/^(pine|leaf)/.test(k);const I=new THREE.InstancedMesh(m.geometry,leaf?sharedMat(k.startsWith('pine')?'pine':'leaf',{leaf:1,double:1,sway:.12}):m.material,760);I.count=0;I.frustumCulled=false;ZN.forest.g.add(I);return I})});
  const small=(k,f,n,o)=>{const b=new Batch();f(b);const g=b.build();const I=new THREE.InstancedMesh(g.children[0].geometry,sharedMat(k,o),n);I.count=0;I.frustumCulled=false;ZN.forest.g.add(I);return I};
  const lf={leaf:1,double:1,sway:.9};
  FX.grass=small('grass',b=>cards(b,'grass',-.04,1,.5,2),900,lf);FX.fern=small('fern',b=>cards(b,'fern',-.05,1.1,.85,3),420,lf);FX.rock=small('rock',b=>b.cyl('rock',0,-.1,0,.4,.2,.42,5),160);
  FX.items={stick:small('bark',b=>{b.box('bark',0,.02,0,.9,.045,.05,{seg:9});b.box('bark',.18,.03,.08,.4,.035,.035,{ry:.7,seg:9})},130),branch:small('bark',b=>{b.box('bark',0,.03,0,1.9,.12,.12,{seg:9});b.box('bark',.4,.05,.22,.7,.06,.06,{ry:.8,seg:9});b.box('bark',-.4,.05,-.2,.6,.06,.06,{ry:.9,seg:9})},60),
    leaf:small('leaf',b=>{for(let i=0;i<3;i++)b.quad('leaf',[-.4,.03+i*.05,.4],[.8,0,0],[0,.02,-.8],[0,1,0],{uv:[0,0,1,1],seg:9,c:[1.9,1.4,.8]})},70,{double:1,leaf:1}),stone:small('rock',b=>b.cyl('rock',0,-.02,0,.16,.1,.17,6,{c:[1.25,1.25,1.2]}),70)}}
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=V3(0,0,0),_s=V3(1,1,1);
const inst=(I,x,y,z,ry,s,sy=s,tilt=0)=>{if(I.count>=I.instanceMatrix.count)return;_e.set(tilt,ry,0);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(s,sy,s);_m4.compose(_p,_q,_s);I.setMatrixAt(I.count++,_m4)};
const _ug=new Map();
function under(i,j){const k=i*4096+j;let v=_ug.get(k);if(v!==undefined)return v;const x=i*1.9+hash2(i,j+77)*1.7,z=j*1.9+hash2(i+31,j)*1.7,h=hash2(i,j),t=trailD(x,z),c=Math.abs(z-creekZ(x));v=0;
  if(t>1.5&&c>2.9){let ok=1;for(const p of POI)if(p.r&&dist2(x,z,p.x,p.z)<p.r*.72)ok=0;if(ok){const mead=x<-96&&x>-135&&z<-18&&z>-62;v=h<(mead?.85:.46)?1:h<.62?2:h<.67?3:0}}else if(c<3.4&&h<.16)v=3;if(v)v={v,x,z,y:H(x,z),ry:h*40,s:.7+hash2(j,i)*.8};if(_ug.size>9000)_ug.clear();_ug.set(k,v);return v}
function refill(px,pz){FX.dirty=false;FX.x=px;FX.z=pz;for(const L of FX.tree)for(const I of L)I.count=0;
  treesNear(px,pz,FX.far||58,t=>{const y=H(t.x,t.z);for(const I of FX.tree[t.v])inst(I,t.x,y,t.z,t.ry,t.s)});
  FX.grass.count=FX.fern.count=FX.rock.count=0;const n=13,ci=Math.floor(px/1.9),cj=Math.floor(pz/1.9);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){if(i*i+j*j>n*n)continue;const v=under(ci+i,cj+j);if(v)inst(v.v===1?FX.grass:v.v===2?FX.fern:FX.rock,v.x,v.y,v.z,v.ry,v.s)}
  for(const k in FX.items)FX.items[k].count=0;for(const o of ITEMS)if(!S.taken[o.id]&&Math.abs(o.x-px)<36&&Math.abs(o.z-pz)<36)inst(FX.items[o.k],o.x,groundAt(o.x,o.z,o.y??99),o.z,o.ry,1);
  for(const L of[...FX.tree,[FX.grass,FX.fern,FX.rock],Object.values(FX.items)])for(const I of L)I.instanceMatrix.needsUpdate=true}

// ----- loose firewood, tinder and stones -----
let ITEMS=[];
function seedItems(){ITEMS=[];const r=seeded(77);let n=0;const put=(k,x,z)=>ITEMS.push({id:'i'+n++,k,x,z,ry:r()*6.28}),A=PO.campA;
  for(const[k,c]of[['stick',9],['leaf',4],['stone',7],['branch',2]])for(let i=0;i<c;i++){const a=r()*6.28,d=9+r()*11;put(k,A.x+Math.cos(a)*d,A.z+Math.sin(a)*d)}
  for(const[k,c]of[['stick',190],['branch',46],['leaf',60],['stone',60]])for(let i=0;i<c;i++){let x,z;if(r()<.62){const t=TRAILS[r()*TRAILS.length|0],q=1+(r()*(t.length-1)|0),f=r();x=lerp(t[q-1][0],t[q][0],f)+(r()-.5)*13;z=lerp(t[q-1][1],t[q][1],f)+(r()-.5)*13}else{x=(r()-.5)*270;z=(r()-.5)*260}const w=k==='stone'?0:3;if(Math.abs(z-creekZ(x))<w)continue;put(k,x,z)}}

// ----- a landmark is built in its own local space, then dropped on the terrain -----
class Site{
  constructor(z,x,zz,ry=0,y){this.z=z;this.x=x;this.zz=zz;this.ry=ry;this.y=y??z.ground(x,zz);this.c=Math.cos(ry);this.s=Math.sin(ry);this.g=new THREE.Group();this.g.position.set(x,this.y,zz);this.g.rotation.y=ry;z.g.add(this.g);this.b=new Batch()}
  w(x,z){return[this.x+x*this.c+z*this.s,this.zz-x*this.s+z*this.c]}
  col(x,z,w,d,y0=0,y1=3,o={}){const[a,b]=this.w(x,z),c={x:a,z:b,hw:w/2,hd:d/2,c:this.c,s:this.s,y0:this.y+y0,y1:this.y+y1,on:true,...o};this.z.col.push(c);return c}
  plat(x,z,w,d,y){const[a,b]=this.w(x,z);this.z.plat.push({x:a,z:b,hw:w/2,hd:d/2,c:this.c,s:this.s,y:this.y+y})}
  ia(x,y,z,s,o){const[a,b]=this.w(x,z),i={p:V3(a,this.y+y,b),s,on:true,...o};this.z.ia.push(i);return i}
  light(x,y,z,c,i,r,o={}){const[a,b]=this.w(x,z),l={x:a,y:this.y+y,z:b,c,i,r,on:true,...o};this.z.lights.push(l);return l}
  mesh(f,x=0,y=0,z=0,ry=0,p=this.g){const b=new Batch();f(b);const g=b.build();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g}
  plane(t,x,y,z,ry,w,h,o){const m=plane(t,w,h,o);m.position.set(x,y,z);m.rotation.y=ry;this.g.add(m);return m}
  done(){this.b.build(this.g);return this}
}
const inBox=(o,x,z,m=0)=>{const dx=x-o.x,dz=z-o.z,lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c;return Math.abs(lx)<o.hw+m&&Math.abs(lz)<o.hd+m};
function groundAt(x,z,y=99,W_=W){let h=W_.ground(x,z);for(const p of W_.plat)if(p.y>h&&y>=p.y-.62&&inBox(p,x,z,.1))h=p.y;return h}
function pushOut(o,r,y0,y1){ // o:{x,z}; returns true if it touched something
  let hit=false;for(let k=0;k<2;k++)for(const c of W.col){if(!c.on||y1<c.y0||y0>c.y1-.02)continue;const dx=o.x-c.x,dz=o.z-c.z;if(Math.abs(dx)+Math.abs(dz)>c.hw+c.hd+r+1)continue;const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hw,c.hw),qz=clamp(lz,-c.hd,c.hd);let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);if(d>=r)continue;hit=true;
    let nx,nz;if(d>1e-5){nx=qx+ex/d*r;nz=qz+ez/d*r}else{const a=c.hw-Math.abs(lx),b=c.hd-Math.abs(lz);nx=lx;nz=lz;if(a<b)nx=Math.sign(lx||1)*(c.hw+r);else nz=Math.sign(lz||1)*(c.hd+r)}
    o.x=c.x+nx*c.c+nz*c.s;o.z=c.z-nx*c.s+nz*c.c}
  if(W.n==='forest'&&y0<6)treesNear(o.x,o.z,r+.7,t=>{if(t.v===4)return;const q=treeR(t)+r,dx=o.x-t.x,dz=o.z-t.z,d=Math.hypot(dx,dz);if(d<q&&d>1e-4){o.x=t.x+dx/d*q;o.z=t.z+dz/d*q;hit=true}});return hit}
function blocked(a,b,trees){const d=a.distanceTo(b),n=Math.ceil(d/.22);for(let i=1;i<n;i++){const k=i/n,x=lerp(a.x,b.x,k),y=lerp(a.y,b.y,k),z=lerp(a.z,b.z,k);for(const c of W.col)if(c.on&&!c.soft&&y>c.y0&&y<c.y1&&inBox(c,x,z))return true;if(trees&&W.n==='forest'){let h=false;if(i%2)treesNear(x,z,.6,t=>{if(t.v!==4&&dist2(x,z,t.x,t.z)<treeR(t)*.8)h=true});if(h)return true}}return false}
function rayBox(o,d,p,s,m,max){let t0=0,t1=max;for(const[k,i]of[['x',0],['y',1],['z',2]]){const lo=p[k]-s[i]/2-m,hi=p[k]+s[i]/2+m,D=d[k];if(Math.abs(D)<1e-6){if(o[k]<lo||o[k]>hi)return-1;continue}let a=(lo-o[k])/D,c=(hi-o[k])/D;if(a>c)[a,c]=[c,a];if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)return-1}return t0}

// ----- sky -----
const SKY={top:{value:V3(.01,.015,.03)},hor:{value:V3(.02,.03,.04)},star:{value:1},sun:{value:V3(.5,-.1,-.4)},glow:{value:0}};
function makeSky(){const m=new THREE.Mesh(new THREE.SphereGeometry(85,24,14),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{...SKY,time:U.time,xon:U.xon,xb:U.xb},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
  fragmentShader:`precision highp float;varying vec3 d;uniform vec3 top,hor,sun;uniform float star,glow,time,xon,xb;${XO}float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 n=normalize(d);float y=clamp(n.y,0.,1.);vec3 c=mix(hor,top,pow(y,.55));vec2 g=floor(vec2(atan(n.z,n.x)*150.,n.y*170.));float s=step(.9955,h(g))*step(.12,n.y);c+=s*star*(.35+.4*h(g+3.)+.15*sin(time*2.+h(g)*40.));
  vec3 mo=normalize(vec3(-.5,.62,.45));float m=dot(n,mo);float cr=step(.9988,m);c+=star*(cr*vec3(.75,.78,.72)*(.8+.2*h(floor(n.xy*300.)))+vec3(.05,.06,.07)*smoothstep(.96,1.,m));
  float q=max(dot(n,normalize(sun)),0.);c+=glow*(vec3(1.,.5,.2)*pow(q,7.)*.5+vec3(1.,.8,.5)*step(.9975,q));gl_FragColor=vec4(xo(c),1.);}`}));m.renderOrder=-10;m.frustumCulled=false;ZN.forest.g.add(m)}

// ----- build everything outdoors -----
const FS_={};   // fire sites by id
const LM={};    // named moving parts of landmarks
function buildForest(){
  const z=mkZone('forest');z.ground=H;makeSky();plantTrees();treeModels();
  // terrain, in tiles so off-screen parts are skipped
  const N=8,SZ=42,st=2,M=sharedMat('ground');for(let a=0;a<N;a++)for(let c=0;c<N;c++){const n=SZ/st,p=[],nr=[],uv=[],co=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=-168+a*SZ+i*st,w=-168+c*SZ+j*st,h=H(x,w);p.push(x,h,w);const e=1;const nx=H(x-e,w)-H(x+e,w),nz=H(x,w-e)-H(x,w+e),l=Math.hypot(nx,2,nz);nr.push(nx/l,2/l,nz/l);uv.push(x*.3,w*.3);
      const t=trailD(x,w),k=1-sstep(.7,2.4,t),q=.82+.3*vnoise(x/6,w/6),cr=Math.abs(w-creekZ(x));let C=[.78*q,.86*q,.68*q];if(k)C=C.map((v,i)=>lerp(v,[1.5,1.32,1.08][i],k*.8));if(cr<4)C=C.map((v,i)=>lerp([.62,.6,.55][i],v,cr/4));if(w<-134.5&&w>-146)C=[.5,.5,.52];co.push(...C)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;ix.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2)}
    const G=new THREE.BufferGeometry(),f=(k,v,s)=>G.setAttribute(k,new THREE.Float32BufferAttribute(v,s));f('position',p,3);f('normal',nr,3);f('uv',uv,2);f('color',co,3);G.setIndex(ix);z.g.add(new THREE.Mesh(G,M))}
  // creek
  {const B=new Batch();const Q=B._b('water');for(let i=0;i<=168;i++){const x=-168+i*2,c=creekZ(x);Q.p.push(x,.02,c-3.2,x,.02,c+3.2);Q.n.push(0,1,0,0,1,0);Q.u.push(0,x*.16,1.4,x*.16);Q.c.push(1,1,1,1,1,1);if(i<168){const q=i*2;Q.i.push(q,q+1,q+3,q,q+3,q+2)}}const g=B.build(new THREE.Group(),{transparent:1,opacity:.86,scroll:.16});LM.water=g.children[0];z.g.add(g)}
  const wood={s:1.2};let s,b;
  const tent=(s,x,zz,ry,c,sag=0)=>{const g=new THREE.Group(),B=new Batch();const w=1.15,h=1.45-sag,l=2.3;for(const q of[-1,1]){const n=[q*h/1.85,w/1.85,0];B.quad('tent',q>0?[w,0,l/2]:[-w,0,-l/2],q>0?[0,0,-l]:[0,0,l],[-q*w,h,0],n,{c,s:.6});B.quad('tent',q>0?[w,0,-l/2]:[-w,0,l/2],q>0?[0,0,l]:[0,0,-l],[-q*w,h,0],[-n[0],-n[1],0],{c:c.map(v=>v*.5),s:.6})}
    for(const q of[-1,1])for(const f of[-1,1]){if(q>0&&f>0)continue;const Q=B._b('tent'),i=Q.p.length/3;Q.p.push(-w,0,q*l/2,w,0,q*l/2,0,h,q*l/2);for(let k=0;k<3;k++){Q.n.push(0,0,f);Q.c.push(...c.map(v=>v*.8))}Q.u.push(0,0,1,0,.5,1);f>0?Q.i.push(i,i+1,i+2):Q.i.push(i,i+2,i+1)}
    B.build(g);g.position.set(x,0,zz);g.rotation.y=ry;s.g.add(g);s.col(x,zz,1.7,1.7,0,1.2)};
  const logSeat=(s,x,zz,ry)=>{s.b.box('log',x,.02,zz,1.7,.36,.36,{ry});const a=s.w(x,zz);s.z.col.push({x:a[0],z:a[1],hw:.85,hd:.2,c:Math.cos(ry+s.ry),s:Math.sin(ry+s.ry),y0:s.y,y1:s.y+.38,on:true,soft:1})};
  const fire=(s,id,x,zz)=>{const g=new THREE.Group();g.position.set(x,0,zz);s.g.add(g);const F=FS_[id]={id,g,st:[],sk:[]};for(let i=0;i<5;i++){const a=i/5*6.28;F.st.push(s.mesh(b=>b.cyl('rock',0,0,0,.19,.12,.2,6),Math.cos(a)*.62,0,Math.sin(a)*.62,a,g))}
    F.lf=s.mesh(b=>b.quad('leaf',[-.35,.05,.35],[.7,0,0],[0,.05,-.7],[0,1,0],{uv:[0,0,1,1],c:[1.7,1.3,.8]}),0,0,0,0,g);for(let i=0;i<6;i++){const m=s.mesh(b=>b.box('bark',0,0,0,.07,.8,.07,{seg:9}),0,.02,0,0,g);m.rotation.set(.62,i*1.05,0,'YXZ');m.position.set(-Math.sin(i*1.05)*.4,.02,-Math.cos(i*1.05)*.4);F.sk.push(m)}
    F.ash=s.mesh(b=>b.cyl('rock',0,0,0,.5,.45,.03,8,{c:[.25,.24,.23]}),0,.01,0,0,g);F.fl=[0,1,2].map(i=>{const m=plane(TX.flame,.9-i*.18,1.15-i*.2,{emis:1.6,nofog:.5,double:1,leaf:1});m.position.y=.5+i*.04;g.add(m);return m});
    F.sm=[0,1,2,3,4,5].map(()=>{const m=plane(TX.smoke,.3,.3,{emis:.12,tint:[.3,.3,.32],double:1});g.add(m);return m});
    const w=s.w(x,zz);F.x=w[0];F.z=w[1];F.y=s.y;F.L=s.light(x,.9,zz,[1,.52,.2],0,15);s.col(x,zz,.9,.9,0,.4,{soft:1});F.ia=s.ia(x,.35,zz,[1.5,.9,1.5],{label:()=>fireLabel(id),use:()=>fireUse(id),hold:()=>fireHold(id)})};
  const bottle=(s,x,y,zz,id)=>pickup(s,x,y,zz,id,'Take bottled water',b=>{b.cyl('white',0,0,0,.045,.045,.2,6,{c:[.6,.78,.9]});b.cyl('white',0,.2,0,.02,.02,.04,5,{c:[.2,.4,.7]})},()=>{S.inv.water++;UI.toast('Bottled water. Drink it from your inventory.')});
  const note=(s,x,y,zz,id,page)=>pickup(s,x,y,zz,id,'Take the loose photograph',b=>b.quad('white',[-.11,0,.08],[.22,0,0],[0,0,-.16],[0,1,0],{c:[.95,.93,.85]}),()=>findPage(page));
  const sgn=(s,x,zz,ry,t,h=1.35)=>{s.b.box('wood',x,0,zz,.09,h+.2,.09,{ry});const m=plane(sign(96,32,'#4e3b27',t.map((q,i)=>[q,15,48,t.length>1?9+i*14:17,'#e4d9b4'])),1.15,.4);m.position.set(x+Math.sin(ry)*.06,h,zz+Math.cos(ry)*.06);m.rotation.y=ry;s.g.add(m);s.b.box('wood',x,h-.22,zz,1.2,.44,.05,{ry})};

  // trailhead and the diner behind it
  s=new Site(z,0,122);sgn(s,1.8,0,0,['OLD FOREST TRAIL','PINE HOLLOW 0.3']);s.b.box('log',-2.2,0,.6,.25,.9,.25);s.b.box('log',2.9,0,.6,.25,.9,.25);
  s.ia(1.8,1.35,0,[1.2,.6,.4],{label:()=>'Read the sign',use:()=>UI.read('OLD FOREST TRAIL','Pine Hollow clearing       north\nCabin                       north-west\nBridge, Station 4, Tower    north\n\nHOLLOW PINES STATE FOREST\nCarry water. Keep fires small and never leave one burning.\n\nSomebody has cut a line into the post, low down, at the height of a tall man\'s hand.')});s.done();
  s=new Site(z,0,157,Math.PI);b=s.b;b.box('brick',0,0,0,18,3.4,6,{s:.5});b.box('white',0,2.9,3.1,18.2,.14,.6,{c:[.55,.13,.1]});for(let i=-2;i<=2;i++)b.box('white',i*3.3,.9,3.02,2.6,1.6,.06,{c:i?[1.5,1.05,.5]:[.4,.3,.2]});LM.neon=s.plane(sign(256,64,null,[["Marlowe's",44,84,30,'#ff5a48','"Yellowtail",cursive'],['DINER',34,212,34,'#9fe8d8']]),0,4.3,3.2,0,8,2,{emis:1.6,nofog:.75,double:1});LM.dinerL=s.light(0,3,5,[1,.35,.25],1.6,22);LM.diner=s.g;s.done();s.col(0,0,19,7);

  // Pine Hollow: the first clearing
  let p=PO.campA;s=new Site(z,p.x,p.z,.2);fire(s,'campA',0,0);logSeat(s,0,2.1,0);logSeat(s,-2.2,.2,1.5);tent(s,4.6,-3.8,-.7,[.75,.5,.3],.45);b=s.b;b.box('cardb',3,0,-5.4,.6,.4,.45,{fit:1});b.cyl('metal',-3.8,0,-3.4,.16,.16,.3,7);
  bottle(s,3.3,.4,-5.4,'wA');pickup(s,2.6,.42,-5.35,'matches','Take the matches',b=>b.box('white',0,0,0,.12,.03,.07,{c:[.8,.2,.15]}),()=>{S.inv.match+=8;UI.toast('A box of matches. Eight left.')});pickup(s,1,.4,2.1,'snackA','Take the trail mix',b=>b.box('white',0,0,0,.14,.18,.05,{c:[.7,.55,.2]}),()=>{S.inv.snack++;UI.toast('Trail mix. Still in date.')});s.done();

  // cabin (door faces south-east)
  p=PO.cabin;s=new Site(z,p.x,p.z,.35);b=s.b;const cw=3,cd=2.5,ch=2.5;b.box('plank',0,.0,0,cw*2,.22,cd*2,{s:1});s.plat(0,0,cw*2,cd*2,.22);b.box('plank',0,0,cd+.7,2,.12,1.4,{s:1});s.plat(0,cd+.7,2,1.4,.12);
  const wl=(x,zz,w,d,y=.22,h=ch)=>{b.box('log',x,y,zz,w,h,d,{s:1});s.col(x,zz,w,d,0,3)};wl(0,-cd,cw*2,.2);wl(-cw,0,.2,cd*2);wl(cw,-1.6,.2,1.8);wl(cw,1.6,.2,1.8);b.box('log',cw,.22,0,.2,.9,1.4,{s:1});b.box('log',cw,2,0,.2,.72,1.4,{s:1});s.col(cw,0,.2,1.4,0,1.2);wl(-1.9,cd,2.2,.2);wl(1.9,cd,2.2,.2);b.box('log',0,2.25,cd,1.6,.47,.2,{s:1});
  for(const q of[-1,1]){const n=[0,.87,q*.5];const A=q>0?[-cw-.4,2.6,cd+.5]:[cw+.4,2.6,-cd-.5],D=q>0?[cw*2+.8,0,0]:[-cw*2-.8,0,0],E=[0,1.6,-q*(cd+.5)];b.quad('shelf',A,D,E,n,{c:[.4,.62,.45],s:.5});b.quad('plank',[A[0]+D[0],A[1],A[2]],[-D[0],0,0],E,n.map(v=>-v),{c:[.5,.5,.5]})}
  for(const q of[-1,1]){const Q=b._b('log'),i=Q.p.length/3,x=q*cw;Q.p.push(x,2.6,cd+.1,x,2.6,-cd-.1,x,4.1,0);for(let k=0;k<3;k++){Q.n.push(q,0,0);Q.c.push(.9,.9,.9)}Q.u.push(0,0,4,0,2,1.6);Q.i.push(i,i+1,i+2,i,i+2,i+1)}
  LM.cabDoor=s.mesh(b=>b.box('door',.72,0,0,1.44,2,.06,{fit:1}),-.75,.22,cd,-1.9);b.box('wood',-2.2,.22,-1.5,1.1,.45,1.9,{s:1});b.box('tent',-2.2,.67,-1.4,1,.14,1.7,{c:[.45,.4,.55]});b.box('wood',1.6,.95,-1.9,1.9,.07,.8);for(const x of[-.85,.85])for(const y of[-.3,.3])b.box('wood',1.6+x,.22,-1.9+y,.07,.73,.07);b.box('wood',1.5,.22,-1,.45,.45,.45);b.cyl('metal',-.2,.22,-2,.3,.3,.8,8,{c:[.3,.3,.32]});b.cyl('metal',-.2,1,-2,.08,.08,2.4,6,{c:[.3,.3,.32]});s.col(1.6,-1.9,1.9,.8,0,1);s.col(-2.2,-1.5,1.1,1.9,0,.8);s.col(-.2,-2,.6,.6,0,1.6);
  s.plane(sign(64,48,'#b9ad8d',[['STAY ON',12,32,16,'#5a2a22'],['THE TRAIL',12,32,30,'#5a2a22']]),-2.88,1.7,.6,Math.PI/2,.7,.5);LM.lantern=s.light(1.1,1.5,-1.8,[1,.7,.35],0,7);b.cyl('metal',.95,1.02,-1.75,.08,.06,.24,6,{c:[.6,.5,.2]});
  s.ia(.95,1.15,-1.75,[.25,.35,.25],{label:()=>S.f.lantern?'Put out the lantern':'Light the lantern',use(){if(!S.f.lantern&&!S.inv.match)return UI.toast('No matches.');if(!S.f.lantern){S.inv.match--;AU.sfx('match')}S.f.lantern=!S.f.lantern}});
  pickup(s,1.9,1.03,-1.85,'journal','Take the research journal',b=>{b.box('white',0,0,0,.24,.05,.32,{c:[.35,.18,.12]});b.box('white',.01,.01,0,.22,.035,.31,{c:[.9,.88,.8]})},()=>findJournal());bottle(s,2.35,1.03,-1.75,'wCab');
  s.ia(-2.2,.9,-1.4,[1.1,.5,1.8],{label:()=>'Lie down',use:()=>restMenu('bed')});sgn(s,3.6,3.6,.3,['CABIN 2','LOCK YOUR FOOD']);s.done();

  // research camp
  p=PO.campC;s=new Site(z,p.x,p.z,-.6);b=s.b;fire(s,'campC',1,1.5);tent(s,-3.6,-2,.4,[.45,.55,.4]);tent(s,-1,-4.8,.1,[.45,.55,.4],.2);for(const[x,q]of[[3.6,-2],[4.6,.2]]){for(let i=0;i<3;i++){const a=i*2.09;b.quad('metal',[x+Math.cos(a)*.4,0,q+Math.sin(a)*.4],[.03,0,.03],[-Math.cos(a)*.4,1.2,-Math.sin(a)*.4],[Math.cos(a),.2,Math.sin(a)],{c:[.3,.3,.3]});b.quad('metal',[x+Math.cos(a)*.4+.03,0,q+Math.sin(a)*.4+.03],[-.03,0,-.03],[-Math.cos(a)*.4,1.2,-Math.sin(a)*.4],[-Math.cos(a),-.2,-Math.sin(a)],{c:[.3,.3,.3]})}b.box('rubber',x,1.2,q,.16,.13,.24)}
  b.box('shelf',2.2,0,-3.6,1.4,.75,.6);s.col(2.2,-3.6,1.4,.6,0,.8);b.box('rubber',1.9,.75,-3.6,.34,.1,.22,{c:[2,2,2.2]});note(s,2.55,.77,-3.55,'pg1',0);s.ia(1.9,.85,-3.6,[.45,.3,.35],{label:()=>'Play the tape recorder',use:()=>tape('camp')});
  s.ia(3.6,1.25,-2,[.35,.4,.4],{label:()=>'Check the trail camera',use:()=>UI.say('','The lens is cracked from the inside. All of the cameras are pointing at the tents.')});bottle(s,-2.2,0,1.2,'wC');s.done();

  // station wagon
  p=PO.car;s=new Site(z,p.x,p.z,1.1);b=s.b;const cc=[.42,.4,.3];b.box('car',0,.32,0,1.8,.55,4.5,{fit:1,c:cc});b.box('car',0,.87,-.35,1.6,.55,2.9,{fit:1,c:cc.map(v=>v*.45)});b.box('car',0,1.42,-.35,1.62,.05,2.9,{c:cc});for(const x of[-.8,.8])for(const y of[-1.4,1.4])b.box('rubber',x,0,y,.24,.6,.6);for(const x of[-.6,.6])b.box('white',x,.55,2.26,.28,.16,.03,{c:[1,.95,.8]});s.col(0,0,1.9,4.6,0,1.5);
  LM.carDoor=s.mesh(b=>b.box('car',.5,0,0,1,.95,.06,{fit:1,c:cc}),.9,.35,.9,.5);LM.carL=s.light(0,1.2,.2,[1,.8,.5],.35,4);
  pickup(s,.7,1.02,.75,'pmap','Take the paper trail map from the dash',b=>b.box('white',0,0,0,.3,.02,.2,{c:[.8,.85,.65]}),()=>{S.inv.map=1;UI.toast('A paper trail map. It does not need a signal, and it does not change its mind.');save()},[.6,.5,.6]);
  s.ia(.9,.75,.2,[.35,.5,.5],{label:()=>S.f.carC?'!The car battery is flat':'Plug your phone into the lighter socket',use(){S.f.carC=1;S.bat=Math.min(100,S.bat+22);AU.sfx('good');UI.say('','The dash lights come up. The clock says 8:30 PM. Your phone takes what is left in the battery.')}});
  note(s,-.3,1.475,-.2,'pg2',1);s.ia(-.3,.7,-2.3,[1.4,.6,.4],{label:()=>'Look in the back',use:()=>{UI.read('FOUND IN THE STATION WAGON','A folded reservation slip.\n\nMARLOWE\'S DINER, HOLLOW ROAD\nTABLE 5, PARTY OF FOUR\n\nOn the back, a child\'s drawing. Four people hold hands beside a car. A fifth has been added, twice the height of the others, in a different pen.');S.f.slip=1}});s.done();

  // creekside campsite, torn up
  p=PO.campB;s=new Site(z,p.x,p.z,-.3);b=s.b;fire(s,'campB',0,0);tent(s,-3.4,-2.2,1,[.3,.45,.62],.6);b.quad('tent',[2,.03,3.4],[1.8,0,.3],[.2,.05,-1.3],[0,1,0],{c:[.3,.45,.62]});logSeat(s,1.9,.8,1.2);b.box('cardb',3.4,0,-2.2,.7,.4,.5,{ry:.6,c:[.4,.6,.8]});b.box('cardb',4.1,0,-1.2,.35,.3,.3,{ry:.2});for(let i=0;i<4;i++)b.quad('dirt',[-2.4+i*1.5,.03,2.4],[.9,0,.2],[-.1,0,-.9],[0,1,0],{uv:[0,0,1,1],c:[.6,.6,.6]});
  pickup(s,3.4,.42,-2.2,'pbank','Take the portable charger',b=>{b.box('rubber',0,0,0,.12,.05,.2,{c:[2,2,2]});b.box('white',0,.05,.07,.02,.006,.02,{c:[.2,3,.5]})},()=>{S.inv.pb=2;UI.toast('Portable charger. Two charges left. Use it from your inventory.');save()});bottle(s,4.1,.32,-1.2,'wB1');bottle(s,-1.8,0,2.8,'wB2');
  s.ia(-3.4,.7,-2.2,[1.9,1.1,1.9],{label:()=>'Look at the tent',use:()=>UI.say('','Pulled apart along the seams. Nothing has been eaten. The sleeping bags have been folded, very neatly, and stacked.')});s.done();

  // bridge
  s=new Site(z,0,creekZ(0),0,0);b=s.b;b.box('plank',0,.85,0,2.2,.14,9.6,{s:1});for(const x of[-1,1]){for(let i=-2;i<=2;i++)b.box('wood',x*1.05,.6,i*2.2,.1,1.35,.1);b.box('wood',x*1.05,1.85,0,.08,.08,9.2);s.col(x*1.12,0,.12,9.4,.5,2)}s.plat(0,0,2.2,9.6,.99);for(const q of[-1,1]){b.box('plank',0,.55,q*5.05,2,.12,.6);s.plat(0,q*5.05,2.2,.7,.67)}sgn(s,1.9,6.2,0,['HOLLOW CREEK'],1.6);s.done();

  // hunting blind, on stilts
  p=PO.blind;s=new Site(z,p.x,p.z,-Math.PI/2);const sB=s;b=s.b;const by=2.4;for(const x of[-1.2,1.2])for(const y of[-1.2,1.2]){b.box('wood',x,0,y,.14,by+2.2,.14);s.col(x,y,.16,.16,0,by)}b.box('plank',0,by-.12,0,2.8,.12,2.8);s.plat(0,0,2.7,2.7,by);for(const[x,y,w,d]of[[0,1.3,2.7,.08],[-1.3,0,.08,2.7],[1.3,0,.08,2.7]]){b.box('plank',x,by,y,w,.95,d,{c:[.7,.75,.6]});b.box('plank',x,by+1.75,y,w,.4,d,{c:[.7,.75,.6]});s.col(x,y,w+.1,d+.1,by,by+2.2)}s.col(0,-1.34,2.7,.08,by,by+2.2);b.box('shelf',0,by+2.15,0,3.1,.08,3.1,{c:[.45,.5,.4]});
  for(let i=0;i<8;i++)b.box('wood',.7,.25+i*.3,-1.5,.6,.05,.08);for(const x of[.42,.98])b.box('wood',x,0,-1.5,.06,by+.6,.08);s.ia(.7,1.3,-1.5,[.8,2.4,.4],{label:()=>P.y>sB.y+1.5?null:'Climb up',use:()=>UI.fade(()=>P.tele(...sB.w(.4,-.5),sB.y+by,sB.ry+Math.PI))});s.ia(.7,by+.35,-1.25,[.8,.7,.3],{label:()=>P.y>sB.y+1.5?'Climb down':null,use:()=>UI.fade(()=>P.tele(...sB.w(.7,-2.4),sB.y))});
  b.box('wood',-.9,by,.8,.45,.42,.45);pickup(s,-.95,by+.44,.85,'key','Take the key',b=>{b.box('metal',0,0,0,.05,.015,.14,{c:[1.2,1,.5]});b.box('white',.07,0,.05,.1,.01,.06,{c:[.8,.3,.2]})},()=>{S.inv.key=1;UI.toast('A key on a red tag: STATION 4.');save()});note(s,.8,by+.02,.9,'pg3',2);
  s.ia(0,by+1.35,1.3,[2.4,.6,.2],{label:()=>'Read the carving',use:()=>UI.say('','Tally marks, hundreds of them, for deer. After that, a single mark, cut again and again in the same place.')});s.done();

  // rocky clearing
  p=PO.rocks;s=new Site(z,p.x,p.z,0);b=s.b;fire(s,'rocks',-3,3);const rk=(x,q,r,h,c=1)=>{b.cyl('rock',x,-.3,q,r,r*.62,h+.3,7,{s:1.4,c:[c,c,c]});s.col(x,q,r*1.6,r*1.6,0,h)};rk(2.2,-3,1.9,2.6);rk(5.2,-2.4,1.7,2.5,.95);rk(-6,-5,1.4,1.5);rk(7.4,4.5,1.2,1.1);rk(-7.5,4,1,.8);rk(-1,-8,1.6,1.3);rk(0,7.6,.8,.6);note(s,3.7,.04,-1.6,'pg4',3);bottle(s,-5.6,0,-3.2,'wR');
  s.ia(3.7,.9,-2.8,[1,1.6,1],{label:()=>'Look into the split',use:()=>UI.say('','The two halves would not fit together. The edges are perfectly smooth, like a picture that was cut.')});s.done();

  // ranger station
  p=PO.station;s=new Site(z,p.x,p.z,.75);b=s.b;const W2=3.6,D2=3;b.box('concrete',0,0,0,W2*2,.18,D2*2);s.plat(0,0,W2*2,D2*2,.18);const w2=(x,q,w,d)=>{b.box('plank',x,.18,q,w,2.7,d,{s:.8,c:[.75,.85,.7]});s.col(x,q,w,d,0,3)};w2(0,-D2,W2*2,.18);w2(-W2,0,.18,D2*2);w2(W2,0,.18,D2*2);w2(-2.1,D2,3,.18);w2(2.1,D2,3,.18);b.box('plank',0,2.3,D2,1.2,.58,.18,{c:[.75,.85,.7]});b.box('shelf',0,2.88,0,W2*2+.8,.14,D2*2+.9,{c:[.5,.5,.45]});for(const x of[-2.2,2.2])b.box('shelf',x,1.1,D2+.11,1.2,1,.05,{c:[.6,.65,.55]});
  LM.stDoor=s.mesh(b=>b.box('mdoor',.6,0,0,1.2,2.1,.07,{fit:1}),-.6,.18,D2);LM.stCol=s.col(0,D2,1.2,.16,0,2.3);LM.stIa=s.ia(0,1.2,D2+.1,[1.1,1.8,.3],{label:()=>S.f.st?null:S.inv.key?'Unlock the station':'!Locked. The plate says STATION 4.',use(){S.f.st=1;AU.sfx('unlock');AU.sfx('door',LM.stIa.p.x,1,LM.stIa.p.z);save()}});
  s.plane(sign(128,32,'#3c4a35',[['RANGER STATION 4',18,64,17,'#e4d9b4']]),0,2.62,D2+.12,0,2.6,.5);b.box('shelf',-2.3,.18,-1.9,1.8,.78,.8);s.col(-2.3,-1.9,1.8,.8,0,1);b.box('rubber',-2.7,.96,-2.05,.5,.24,.3,{c:[1.6,1.7,1.6]});b.box('locker',2.9,.18,-2.4,.9,1.9,.6,{fit:1});s.col(2.9,-2.4,.9,.6,0,2);b.box('wood',2.7,.18,.6,.8,.8,1.4);s.col(2.7,.6,.8,1.4,0,1);
  LM.stL=s.light(0,2.4,0,[.8,.9,.75],0,8);s.plane(sign(128,80,'#a5906a',[['MISSING',16,64,10,'#5a1a14'],['HASKELL 79   OKONJO 86',11,64,30,'#241a12'],['VANCE 91   PRUITT 94',11,64,44,'#241a12'],['ALL LAST SEEN: HOLLOW ROAD',10,64,62,'#241a12']]),-1.2,1.75,-2.89,0,1.7,1.05);
  s.ia(-1.2,1.75,-2.85,[1.7,1.1,.2],{label:()=>'Read the board',use:()=>{S.f.board=1;UI.read('STATION 4 NOTICE BOARD','MISSING\nR. Haskell, 1979\nT. Okonjo, 1986\nM. Vance, 1991\nJ. Pruitt, 1994\nAll four worked nights at Marlowe\'s Diner, Hollow Road.\n\nPinned under it, in ranger\'s block capitals:\n\n"POWER COMPANY SAYS WE DRAW 40x WHAT WE SHOULD. LINE RUNS EAST, UNDERGROUND, PAST THE SPLIT ROCK. NOBODY WILL TELL ME WHAT IS ON THE OTHER END OF IT."')}});
  s.ia(-2.7,1.1,-2.05,[.6,.4,.4],{label:()=>'Try the radio',use:()=>radio()});pickup(s,2.6,1,.4,'fuse','Take the 30 amp fuse',b=>b.cyl('white',0,.03,0,.03,.03,.14,6,{c:[.8,.7,.4]}),()=>{S.inv.fuse=1;UI.toast('A 30 amp fuse, labelled TOWER.')});bottle(s,2.8,1,.95,'wS');note(s,-1.8,.98,-1.75,'pg5',4);
  s.ia(2.9,1.2,-2.1,[.9,1.8,.3],{label:()=>'Open the locker',use:()=>{if(!S.f.lock){S.f.lock=1;S.inv.snack++;S.inv.match+=4}UI.say('','A ranger jacket, a ration bar and four matches. The name tape on the jacket has been unpicked.')}});s.done();

  // observation tower
  p=PO.tower;s=new Site(z,p.x,p.z,0);const sT=s;b=s.b;const ty=11;for(const x of[-1,1])for(const y of[-1,1]){b.box('wood',x*2,0,y*2,.24,ty+2.6,.24);s.col(x*2,y*2,.3,.3,0,4)}for(let k=0;k<3;k++){const y=.6+k*3.4;for(const q of[-1,1]){for(const[r,d]of[[0,0],[1,0]]){const A=r?[q*2,y,-2]:[-2,y,q*2],D=r?[0,3.2,4]:[4,3.2,0];b.quad('wood',A,D,[0,.18,0],r?[q,0,0]:[0,0,q],{seg:9});b.quad('wood',[A[0]+D[0],A[1]+D[1],A[2]+D[2]],D.map(v=>-v),[0,.18,0],r?[-q,0,0]:[0,0,-q],{seg:9})}}}
  for(let i=0;i<26;i++){const f=Math.floor(i/9),q=(i%9)/8,ddir=f%2?-1:1;b.box('plank',ddir*(-1.3+q*2.6),.2+i*(ty-.4)/26,f%2?.6:1.4,.42,.06,.8)}b.box('plank',0,ty-.16,0,5.4,.16,5.4,{s:.8});s.plat(0,0,5.3,5.3,ty);
  for(const q of[-1,1]){b.box('wood',q*2.65,ty+.95,0,.07,.07,5.3);b.box('wood',0,ty+.95,q*2.65,5.3,.07,.07);b.box('wood',q*2.65,ty+.45,0,.05,.05,5.3);b.box('wood',0,ty+.45,q*2.65,5.3,.05,.05);s.col(q*2.72,0,.15,5.6,ty-.5,ty+3);s.col(0,q*2.72,5.6,.15,ty-.5,ty+3)}
  b.box('shelf',0,ty+2.6,0,6.2,.14,6.2,{c:[.5,.55,.45]});b.box('wood',0,ty,0,1.2,.85,.9);s.col(0,0,1.2,.9,ty,ty+1);b.box('metal',-2.2,ty+.7,-2.4,.5,.7,.2,{c:[.5,.6,.55]});b.cyl('metal',2.2,ty+2.7,2.2,.04,.02,3.4,5);
  LM.towL=s.light(0,ty+2.2,0,[1,.25,.18],0,9);LM.towB=s.plane(TX.white,2.2,ty+6.1,2.2,0,.35,.35,{emis:1.5,tint:[1,.15,.1],nofog:.93,double:1});LM.towB.visible=false;
  s.ia(-1.3,1,1.4,[1.2,1.8,1.4],{label:()=>P.y>sT.y+5?null:'Climb the tower',use:()=>UI.fade(()=>{P.tele(...sT.w(1.6,1.6),sT.y+ty,Math.PI*.25);discover('towertop')},1.4,'plankstep')});s.ia(1.6,ty+.2,2.1,[1.2,.5,.8],{label:()=>'Climb down',use:()=>UI.fade(()=>P.tele(...sT.w(-3.2,1.6),sT.y,Math.PI/2),1.4,'plankstep')});b.box('white',1.6,ty,2.1,1.1,.015,.7,{c:[.12,.1,.08]});
  s.ia(-2.2,ty+1.05,-2.4,[.6,.8,.35],{label:()=>S.f.power?'!Emergency lighting is on':S.inv.fuse?'Fit the fuse':'!Fuse box. The socket marked 30A is empty.',hold:()=>S.inv.fuse&&!S.f.power?{t:2.2,fin(){S.f.power=1;S.inv.fuse=0;AU.sfx('powerup');UI.toast('Emergency lighting restored. The repeater on the mast is warming up.');save()}}:null});
  s.ia(0,ty+.95,0,[1.3,.35,1],{label:()=>'Study the map table',use:()=>{S.f.table=1;UI.read('TOWER 4 SECTOR MAP',S.f.power?'Under the red light the map can be read at last.\n\nNORTH      County road. Patrol passes at dawn.\nSOUTH-WEST Station 4\nEAST       Split rock. Good reception on the open ground.\nSOUTH      Pine Hollow clearing. SAFE AREA IN AN EMERGENCY.\n\n"If you are lost: go back to your fire, keep it lit, and wait for daylight. The repeater on this mast covers Pine Hollow."\n\nFurther east than the split rock, somebody has scratched the paper through to the wood.':'Too dark to read more than the title. There must be emergency lighting up here. The fuse box is on the north rail.')}});
  s.ia(2.4,ty+.4,0,[.3,.4,.4],{label:()=>S.f.power?(S.bat>96?'!The phone is charged':'Charge your phone at the outlet'):'!An outlet. It is dead.',hold:()=>S.f.power&&S.bat<=96?{t:3,fin(){S.bat=100;AU.sfx('good');UI.toast('Phone charged.')}}:null});b.box('white',2.5,ty+.35,0,.05,.14,.1,{c:[.8,.8,.75]});note(s,.35,ty+.87,.2,'pg6',5);bottle(s,-.4,ty+.86,.1,'wT');s.done();

  // road
  s=new Site(z,18,-140,0,H(18,-140));b=s.b;b.box('asphalt',0,-.3,0,300,.36,8,{s:.4,skip:'b'});for(let i=-36;i<36;i++)b.box('white',i*4,.06,0,2,.012,.14,{c:[.8,.7,.25]});s.plat(0,0,300,8,.06);b.cyl('metal',3,0,4.6,.1,.07,6,6,{c:[.4,.4,.42]});b.box('metal',3,5.9,3.7,.12,.1,1.9,{c:[.4,.4,.42]});LM.lamp=s.plane(TX.white,3,5.85,2.9,0,.5,.18,{emis:1.6,tint:[1,.85,.55],nofog:.85,double:1});LM.lampL=s.light(3,5.6,2.9,[1,.75,.42],0,16);sgn(s,-3,5,Math.PI*0,['HOLLOW ROAD'],1.7);s.done();
  // rescue vehicles, hidden until they are called
  LM.resc=new THREE.Group();for(const[i,x]of[[0,-9],[1,6]]){const q=s.mesh(b=>{b.box('car',0,.35,0,2,.7,4.8,{fit:1,c:[.85,.85,.85]});b.box('car',0,1.05,-.3,1.8,.6,3,{fit:1,c:[.3,.32,.36]});b.box('white',0,.75,0,2.02,.12,4.82,{c:i?[.8,.2,.15]:[.15,.25,.6]});for(const a of[-.9,.9])for(const c of[-1.5,1.5])b.box('rubber',a,0,c,.24,.66,.66)},x,.06,-1.6,Math.PI/2-.1,LM.resc);const f=plane(TX.white,.9,.16,{emis:1.6,nofog:.8,double:1});f.position.set(0,1.75,0);q.add(f);(LM.rl??=[]).push(f)}s.g.add(LM.resc);LM.resc.visible=false;LM.rescL=s.light(-1,2.4,1,[1,.2,.2],0,26);LM.rescC=[s.col(-9,-1.6,5,2.2,0,2),s.col(6,-1.6,5,2.2,0,2)];LM.rescC.forEach(c=>c.on=false);

  // hatch
  p=PO.hatch;s=new Site(z,p.x,p.z,-.5);b=s.b;b.cyl('rock',-3,-.4,-2,2.6,1.6,2.2,7,{s:1.4});s.col(-3,-2,3.6,3.6,0,2);b.box('concrete',0,-.2,0,3,.65,3);s.plat(0,0,3,3,.45);b.box('concrete',2.6,-.2,-1.9,.5,2.4,.5);s.col(2.6,-1.9,.5,.5,0,2);s.plane(sign(64,32,'#8b8f86',[['A-4',24,32,17,'#241a12']]),2.6,1.7,-1.64,0,.45,.24);
  LM.leaves=s.mesh(b=>{for(let i=0;i<9;i++)b.quad('leaf',[-1.4+(i%3)*.8,.48+i*.01,1.3-(i/3|0)*.8],[1.2,0,0],[0,.03,-1.2],[0,1,0],{uv:[0,0,1,1],c:[1.5,1.2,.7]})});LM.hatch=s.mesh(b=>{b.box('metal',0,0,.8,1.5,.1,1.6,{c:[.55,.6,.55]});b.box('metal',0,.1,1.2,.5,.08,.08,{c:[.9,.7,.2]})},0,.45,-.8);
  s.ia(0,.6,0,[2.6,.7,2.6],{label:()=>!S.f.hatch?'!Dead leaves, on something flat. Concrete.':S.f.purged?'!Smoke. It is over.':!S.f.dug?'Clear the leaves away':'Go down',hold:()=>S.f.hatch&&!S.f.dug?{t:2.2,loop:'steps',fin(){S.f.dug=1;AU.sfx('rustle')}}:null,use:()=>{if(S.f.dug&&!S.f.purged)goFacility()}});s.done();LM.hatchS=s;
  z.lights.push(LM.phoneL={x:0,y:0,z:0,c:[.5,.7,1],i:0,r:3.5,on:true});
  buildFigures()}

function pickup(s,x,y,z,id,label,f,cb,size){const m=s.mesh(f,x,y,z,(x*7+z*3)%3),i=s.ia(x,y+.08,z,size||[.42,.36,.42],{small:1,id,label:()=>S.taken[id]?null:label,use(){S.taken[id]=1;m.visible=false;AU.sfx('pickup');cb()}});i.m=m;return i}
function syncPickups(){for(const k in ZN)for(const i of ZN[k].ia)if(i.m)i.m.visible=!S.taken[i.id]}

// ----- a plain figure that stands in for the player in photographs, and the shadow people of the last act -----
function person(c,shirt,pants,skin,hair){const g=new THREE.Group(),b=new Batch();for(const s of[-1,1]){b.box('white',s*.1,0,0,.14,.86,.16,{c:pants});b.box('white',s*.1,0,.05,.13,.09,.27,{c:[.12,.1,.1]});b.box('white',s*.26,.8,.02,.1,.6,.12,{c:shirt});b.box('white',s*.26,.72,.02,.08,.1,.09,{c:skin})}b.box('white',0,.84,0,.38,.58,.22,{c:shirt});b.box('white',0,1.42,0,.1,.08,.1,{c:skin});b.box('white',0,1.48,0,.2,.25,.21,{c:skin});b.box('white',0,1.66,-.02,.22,.1,.23,{c:hair});b.box('white',0,1.5,-.09,.215,.2,.06,{c:hair});b.build(g);g.visible=false;R.scene.add(g);return g}
function buildFigures(){LM.me=person(0,[.42,.2,.18],[.2,.22,.3],[.72,.56,.45],[.2,.14,.1])}
const placeMe=()=>{LM.me.position.set(P.x,P.y,P.z);LM.me.rotation.y=P.yaw+Math.PI};
