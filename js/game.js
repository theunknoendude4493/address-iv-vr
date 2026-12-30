// ===== State, player, survival, story =====
const SET={sens:1,tsens:1,vol:.8,vhs:1,bright:1.1,flicker:false,res:240,invert:false,night:25};
const saveSet=()=>{try{localStorage.setItem('address4.set',JSON.stringify(SET))}catch(e){}};
const fresh=()=>({v:1,t:17,act:1,x:0,z:114,y:null,yaw:0,zone:'forest',bat:68,warm:82,sta:100,cap:100,inv:{water:0,snack:0,match:0,pb:0,key:0,fuse:0,map:0,badge:0},held:null,fires:{},taken:{},found:{},wild:{},pages:{},sites:{},notes:[],f:{},drops:[]});
let S=fresh();
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
function save(quiet){if(!G.play||G.cine||G.busy)return;S.x=P.x;S.z=P.z;S.y=P.y;S.yaw=P.yaw;S.zone=W.n;S.held=P.held;if(store('address4.save',S)&&!quiet)UI.saved()}
const fireOf=id=>S.fires[id]??={st:0,lf:0,sk:0,lit:0,fuel:0};

// ----- player -----
const P={x:0,z:0,y:0,yaw:0,pitch:0,vx:0,vz:0,bob:0,eyeH:1.62,held:null,flash:false,crouch:false,shake:0,step:0,
  look(dx,dy){if(G.cine||G.lock)return;const k=G.camOn?1/G.zoom:1;this.yaw-=dx*k;this.pitch=clamp(this.pitch-dy*k*(SET.invert?-1:1),-1.45,1.45)},
  tele(x,z,y,yaw){this.x=x;this.z=z;this.y=y??groundAt(x,z);if(yaw!==undefined){this.yaw=yaw;this.pitch=0}this.vx=this.vz=0;FX.dirty=true;this.cam()},
  toggleFlash(){if(S.bat<=0){UI.toast('The phone is dead.');AU.sfx('bad',null,0,0,.4);return}this.flash=!this.flash;AU.sfx('click',null,0,0,.5)},
  dir(){return V3(-Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch))},
  setHeld(h){this.held=h;while(R.vm.children.length)R.vm.remove(R.vm.children[0]);if(h){const n=h.k==='stick'?h.n:1,g=mk(b=>{if(h.k==='branch')b.box('bark',0,0,0,.12,.12,1.6,{ry:.5,seg:9});for(let i=0;i<(h.k==='branch'?0:h.n);i++){if(h.k==='stick')b.box('bark',(i%3)*.055-.05,Math.floor(i/3)*.05,0,.045,.045,.85,{ry:.45+(i*37%7)*.05,seg:9});else if(h.k==='stone')b.cyl('rock',i*.12-.1,(i%2)*.09,0,.1,.07,.12,6,{c:[1.2,1.2,1.15]});else b.quad('leaf',[-.2,i*.05,.2],[.4,0,0],[0,.1,-.4],[0,1,0],{uv:[0,0,1,1],c:[1.8,1.35,.8]})}},R.vm);g.position.set(.3,-.42,-.72);this.vm=g}UI.held()},
  noise(){const v=Math.hypot(this.vx,this.vz);return v<.25?(this.crouch?3:6):this.crouch?6.5:v>3.6?25:13.5},
  cam(){const c=R.cam,b=G.camOn?.3:1;c.position.set(this.x+Math.cos(this.yaw)*Math.sin(this.bob*.5)*.025*b,this.y+this.eyeH+Math.sin(this.bob)*.035*b,this.z);if(this.shake>0){c.position.x+=rnd(-.03,.03)*this.shake*2;c.position.y+=rnd(-.03,.03)*this.shake*2}c.rotation.set(this.pitch,this.yaw,Math.sin(this.bob*.5)*.004*b);c.updateMatrixWorld()},
  update(dt){let mx=IN.mx,mz=IN.mz;if(G.lock||PH.open||UI.modal||G.sleep)mx=mz=0;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
    const cold=S.warm<25,heavy=this.held?.k==='branch'||this.held?.k==='stone',wet=W.n==='forest'&&this.y<.02&&Math.abs(this.z-creekZ(this.x))<3;this.wet=wet;
    const want=IN.run&&!this.crouch&&!G.camOn&&!heavy&&l>.3;if(S.sta<=0)this.tired=true;if(S.sta>22)this.tired=false;const run=want&&!this.tired;
    if(run)S.sta=Math.max(0,S.sta-dt*13);else S.sta=Math.min(S.cap,S.sta+dt*(l>.1?6:12));S.cap=Math.max(45,S.cap-dt*.03);
    const sp=(this.crouch?1.35:run?5:2.75)*(cold?.8:1)*(heavy?.8:1)*(G.camOn?.6:1)*(wet?.65:1),s=Math.sin(this.yaw),c=Math.cos(this.yaw),k=Math.min(1,dt*10);
    this.vx+=((mx*c+mz*s)*sp-this.vx)*k;this.vz+=((-mx*s+mz*c)*sp-this.vz)*k;const v=Math.hypot(this.vx,this.vz);
    if(v>.02){const o={x:this.x+this.vx*dt,z:this.z+this.vz*dt};pushOut(o,.27,this.y+.35,this.y+1.7);if(W.n==='forest'&&this.y<H(this.x,this.z)+1.4)G.edge(o);const h=groundAt(o.x,o.z,this.y+.02);if(h<this.y-1.3){}else{this.x=o.x;this.z=o.z}}
    const gy=groundAt(this.x,this.z,this.y+.02);this.y+=(gy-this.y)*Math.min(1,dt*(gy<this.y?9:12));this.eyeH+=((this.crouch?.95:1.62)-this.eyeH)*Math.min(1,dt*9);
    if(v>.3){this.bob+=dt*v*2.6;this.step+=v*dt;if(this.step>(run?1.5:.95)){this.step=0;const on=W.n!=='forest'||this.y>H(this.x,this.z)+.08;AU.sfx(W.n==='fac'?'step':wet?'wetstep':on?'plankstep':'leafstep',null,0,0,this.crouch?.1:run?.42:.24)}}else this.bob+=(0-this.bob%(Math.PI*2))*Math.min(1,dt*2);
    this.shake=Math.max(0,this.shake-dt);this.cam();
    if(this.vm)this.vm.position.y=-.42+Math.sin(this.bob)*.012}
};

// ----- fires -----
const NEED={st:5,lf:2,sk:5},IT={stick:'sticks',leaf:'dry leaves',stone:'stones',branch:'a fallen branch'},MAXC={stick:6,leaf:3,stone:3,branch:1};
const fireReady=f=>f.st>=5&&f.lf>=2&&f.sk>=3;
function fireLabel(id){const f=fireOf(id),h=P.held;if(f.lit){if(h?.k==='stick'||h?.k==='branch')return'Feed the fire';if(h?.k==='leaf')return'Throw the leaves on';return h?'!'+Math.round(f.fuel)+' minutes of wood left':'Sit by the fire'}
  if(h){if(h.k==='stone')return f.st<5?'Set stones around the fire pit':'!The ring is finished';if(h.k==='leaf')return f.lf<2?'Lay the leaves as tinder':'!Enough tinder';return f.sk<6?'Stack the wood':'!Stacked. Light it.'}
  if(fireReady(f))return S.inv.match>0?'Strike a match (hold)':'!Ready to light. You need matches.';
  const n=[];if(f.st<5)n.push(`${5-f.st} stones`);if(f.lf<2)n.push(`${2-f.lf} leaves`);if(f.sk<3)n.push(`${3-f.sk} sticks`);return`!${f.st+f.lf+f.sk?'Still needs':'A good place for a fire. Needs'} ${n.join(', ')}`}
function fireUse(id){const f=fireOf(id),h=P.held;if(!h){if(f.lit)restMenu(id);return}
  if(f.lit){if(h.k==='stone')return;f.fuel=Math.min(110,f.fuel+(h.k==='branch'?40:h.k==='stick'?h.n*12:4));AU.sfx('wood');P.setHeld(null);UI.toast(`The fire will last about ${Math.round(f.fuel)} minutes.`);return}
  const put=(k,m,e)=>{const n=Math.min(m-f[k],h.n);if(n<=0)return;f[k]+=n;h.n-=n;AU.sfx(e);P.setHeld(h.n>0?h:null)};
  if(h.k==='stone')put('st',5,'stone');else if(h.k==='leaf')put('lf',2,'rustle');else if(h.k==='stick')put('sk',6,'wood');else if(f.sk<6){f.sk=Math.min(6,f.sk+4);AU.sfx('wood');P.setHeld(null)}}
function fireHold(id){const f=fireOf(id);if(P.held||f.lit||!fireReady(f)||S.inv.match<=0)return null;return{t:1.7,start:()=>AU.sfx('match'),fin(){S.inv.match--;f.lit=1;f.fuel=f.sk*12;AU.sfx('ignite');S.f.fire1??=S.t;UI.toast('The fire catches.');save()}}}
function fireOut(id,hiss){const f=fireOf(id);if(hiss)AU.sfx('hiss',FS_[id].x,FS_[id].y,FS_[id].z);f.lit=0;f.fuel=0;f.lf=0;f.sk=0;f.out=1}
function updateFires(dt,gm){for(const id in FS_){const F=FS_[id],f=fireOf(id);if(f.lit&&G.play){f.fuel-=gm;if(f.fuel<=0){fireOut(id);if(dist2(P.x,P.z,F.x,F.z)<22)UI.say('','The fire has gone out. The dark comes all the way in.')}}
    F.st.forEach((m,i)=>m.visible=i<f.st);F.sk.forEach((m,i)=>m.visible=i<(f.lit?Math.max(2,Math.min(6,f.fuel/12)):f.sk));F.lf.visible=!f.lit&&f.lf>0;F.ash.visible=!!(f.lit||f.out);
    const k=f.lit?clamp(f.fuel/26,.45,1):0,t=U.time.value,near=dist2(P.x,P.z,F.x,F.z)<75;F.L.i=k*(2.1+Math.sin(t*11)*.12+Math.sin(t*23+1)*.1);F.L.r=8+11*k;
    F.fl.forEach((m,i)=>{m.visible=k>0&&near;if(m.visible){const q=Math.floor(t*10+i*3);m.scale.set((hash2(q,i)>.5?1:-1)*(.85+hash2(q,i+9)*.3)*k,k*(.8+hash2(i,q)*.45),1);m.position.y=.08+.52*m.scale.y;m.rotation.y=Math.atan2(R.cam.position.x-F.x,R.cam.position.z-F.z)-F.g.parent.rotation.y+i*.9}});
    F.sm.forEach((m,i)=>{m.visible=k>0&&near;if(m.visible){const u=(t*.22+i/6)%1;m.position.set(Math.sin(i*4+t*.4)*.35*u,1+u*3.4,Math.cos(i*3)*.3*u);m.scale.setScalar(.5+u*2.4);m.quaternion.copy(R.cam.quaternion)}})}}
function restMenu(id){const bed=id==='bed',f=bed?null:fireOf(id);const o=['Rest a while (20 minutes)','Rest longer (45 minutes)'];if(!bed)o.push('Put the fire out');o.push('Get up');
  UI.choose(bed?'The bed is cold, but it is a bed.':`Beside the fire. About ${Math.round(f.fuel)} minutes of wood left.`,o,i=>{if(i<0||o[i]==='Get up')return;if(i===2){fireOut(id,1);S.f.putOut=id;return}rest(i?45:20,bed,id)})}
function rest(m,bed,id){if(S.f.dawn&&!S.f.purged){UI.toast('It is light out. There is no reason to wait any more.');return}if(PT.mode==='stalk')return UI.toast('Not now. Something is walking around out there.');
  UI.fade(()=>{const before=S.t;S.t=Math.min(359,S.t+m);const k=S.t-before;for(const q in S.fires){const f=S.fires[q];if(f.lit){f.fuel-=k;if(f.fuel<=0)fireOut(q)}}const out=!bed&&!fireOf(id).lit;S.warm=clamp(S.warm+(bed?-4:out?-12:60),12,100);S.sta=100;S.cap=Math.min(100,S.cap+m*.6);S.bat=Math.max(0,S.bat-k*.03);AN.clear();save();
    if(out)UI.say('','You wake in the dark. The fire burned down while you slept.');else if(G.horror&&Math.random()<.55){if(bed)UI.say('','Somebody has put a chair beside the bed.');else{const F=FS_[id],a=P.yaw+Math.PI+rnd(-.4,.4),p=clearSpot(F.x+Math.sin(a)*15,F.z+Math.cos(a)*15);PT.show(p.x,p.z,undefined,'watch')}}},2.2)}

// ----- helpers used all over -----
function clearSpot(x,z){const o={x,z};for(let i=0;i<4;i++)pushOut(o,.45,H(x,z)+.2,H(x,z)+2);return o}
const nearPOI=()=>{let b=null,m=1e9;for(const p of POI){const d=dist2(P.x,P.z,p.x,p.z);if(d<m&&(p.id!=='hatch'||S.f.hatch)){m=d;b=p}}return[b,m]};
function placeName(){if(W.n!=='forest')return'Unknown';const k=POI.filter(p=>S.found[p.id]).map(p=>[p,dist2(P.x,P.z,p.x,p.z)]).sort((a,b)=>a[1]-b[1])[0];if(!k)return'Off the old forest trail';if(k[1]<18)return k[0].n;const dx=P.x-k[0].x,dz=P.z-k[0].z,d=Math.abs(dx)>Math.abs(dz)?(dx>0?'East':'West'):(dz>0?'South':'North');return`${d} of the ${k[0].n.toLowerCase()}`}
function discover(id){if(S.found[id])return;S.found[id]=S.t;const p=PO[id];if(p){UI.toast(p.n);if(G.play)save(1)}}
function findPage(i){S.pages[i]=1;JP[i]=PAGES[i].mk();AU.sfx('paper');S.f.lastPage=i;UI.photo(PAGES[i].n+(S.f.journal?'':'. It has come out of somebody\'s journal.'),JP[i],PAGES[i].t);if(i===5){R.glitch=.6;G.after(2,()=>{if(!S.f.dawn)G.behind()})}save();checkTruth()}
function findJournal(){S.f.journal=1;journalPhotos();UI.read('FIELD JOURNAL','The first pages are careful and happy. Foxes, rabbits, a doe who comes every night. Times, distances, little drawings of ears.\n\nThen the handwriting gets smaller. Six photographs have been torn out and are missing.\n\nThe last line:\n"I left them where he was standing, so that somebody else would look."\n\nAdded to the Wildlife app on your phone. Press J to read it.');save();checkTruth()}
const TAPES={camp:['Night eleven. The raccoons are back. Listen, you can hear them. That is them.','...','Owen says there is somebody at the edge of the cameras. I told him it is a tree. We have checked nine cards. It is the same tree on every card.','...','I have asked him to stop taking pictures. I do not think it can see us unless we take pictures.']};
function tape(k){if(G.talking)return;AU.sfx('switch');G.talk(TAPES[k].map(t=>['RECORDING',t,{pitch:190,rough:60,v:.4}]),()=>AU.sfx('switch'))}
function radio(){if(G.talking)return;AU.sfx('static');if(S.f.dawn)G.talk([['RADIO','County, all units, we have a possible locate in Hollow Pines.',{pitch:130,rough:80}]]);else if(!S.f.radio){S.f.radio=1;G.talk([['RADIO','Station four, station four. We have your position. Stay where you are.',{pitch:120,rough:80}],['RADIO','We can see your fire. We can see your fire.',{pitch:120,rough:70}],['RADIO','You were supposed to stay.',{pitch:62,rough:21,rate:.17}]],()=>{R.glitch=.4})}else UI.say('','Only the carrier tone now, rising and falling, like somebody breathing in.')}
const ALLANIMALS=()=>SPK.every(k=>S.wild[k]),ALLSITES=()=>['missing','diner','news'].every(k=>S.sites[k]===2);
const missing=()=>{const m=[];const a=SPK.filter(k=>!S.wild[k]);if(a.length)m.push('Photograph: '+a.map(k=>SPECIES[k].n.toLowerCase()).join(', '));if(!S.f.journal)m.push('Find the researcher\'s journal (the wooden cabin)');if(!ALLSITES())m.push('Read the changed pages: '+[['missing','Missing Persons'],['diner','Marlowe\'s'],['news','Emergency News']].filter(q=>S.sites[q[0]]!==2).map(q=>q[1]).join(', '));return m};
function checkTruth(){if(S.f.unk||!S.f.dawn||missing().length||!G.play)return;S.f.unk=1;G.after(3,()=>{PH.notify('UNKNOWN WEBSITE DETECTED','Tap to open','unknown');R.glitch=.8;AU.sfx('modem',null,0,0,.3);save()})}
function lightsFor(p){const L=W.lights.filter(l=>l.on&&l.i>.01).map(l=>[l,Math.hypot(l.x-p.x,l.y-p.y,l.z-p.z)-l.r]).sort((a,b)=>a[1]-b[1]);for(let i=0;i<NL;i++){const l=L[i]?.[0];U.lr.value[i]=l?l.r:0;if(l){U.lp.value[i].set(l.x,l.y,l.z);U.lc.value[i].set(l.c[0]*l.i,l.c[1]*l.i,l.c[2]*l.i)}}}

// ----- the night: sky, fog and light by the clock -----
const KEY=[[0,[.034,.05,.068],[.17,.215,.29],[.1,.13,.18],.03,[.012,.02,.044]],[150,[.026,.038,.052],[.13,.165,.225],[.075,.1,.14],.037,[.01,.016,.036]],[290,[.03,.042,.06],[.135,.17,.24],[.08,.1,.14],.037,[.012,.02,.046]],[322,[.1,.105,.15],[.18,.2,.27],[0,0,0],.031,[.04,.055,.12]],[362,[.55,.38,.29],[.38,.34,.36],[.75,.44,.24],.022,[.2,.27,.44]],[400,[.68,.66,.58],[.5,.5,.48],[.72,.6,.42],.016,[.36,.5,.68]]];
function skyAt(t,clean){let i=0;while(i<KEY.length-2&&t>KEY[i+1][0])i++;const a=KEY[i],b=KEY[i+1],k=clamp((t-a[0])/(b[0]-a[0]),0,1),m=(q,v)=>v.set(...[0,1,2].map(j=>lerp(a[q][j],b[q][j],k)));m(1,U.fogC.value);m(2,U.amb.value);m(3,U.sunC.value);U.fogD.value=lerp(a[4],b[4],k)*(clean?.8:1);m(5,SKY.top.value);SKY.hor.value.copy(U.fogC.value);
  const d=sstep(300,372,t);G.day=d;SKY.star.value=1-sstep(290,340,t);SKY.glow.value=sstep(335,365,t);SKY.sun.value.set(1,-.12+sstep(330,430,t)*.42,-.35);t<322?U.sunD.value.set(-.55,.68,.49):U.sunD.value.copy(SKY.sun.value).normalize()}

// ===== The director =====
const G={play:false,timers:[],cd:30,day:0,zoom:1,pitchA:1,surge:0,
  after(s,f){this.timers.push({t:s,f})},
  get horror(){return S.t>=90},
  get lvl(){return S.f.dawn||S.f.purged?0:S.t<90?0:S.t<150?1:S.t<235?2:3},
  nearFire(x,z){let m=1e9;if(W.n!=='forest')return m;for(const id in FS_)if(S.fires[id]?.lit)m=Math.min(m,dist2(x,z,FS_[id].x,FS_[id].z));return m},
  lampFail(s){this.fail=s},
  // --- speech
  talk(l,cb){this.talking={l:[...l],cb};this.nextLine()},
  nextLine(){const T=this.talking;if(!T)return;const q=T.l.shift();if(!q){this.talking=null;T.cb&&T.cb();return}const[n,t,v]=q;const d=v?AU.voice(t,v):0;const s=Math.max(d+.7,1.5+t.length*.05);UI.sub(n,t,s+.3);T.t=s},
  edge(o){if(S.f.purged||S.f.dawn){o.x=clamp(o.x,-EDGE,EDGE);o.z=clamp(o.z,-145,EDGE-8);return}
    if(S.act>=2&&(Math.abs(o.x)>EDGE-4||o.z>EDGE-14||o.z<-131)){if(!this.fogging){this.swap(-o.z<-100?PO.bridge:null,o.z<-131?'The road was right there. It is further away than it was.':'You have not turned round. You are walking back the way you came.')}}
    if(o.z<-131&&!this.fogging&&S.act<2)this.swap(null,'You can see a streetlight. The trees close up again before you reach it.');
    if(o.z>126){if(!this.tE||S.t>this.tE){this.tE=S.t+4;UI.say('','Not back there. The sign is dark now, but the building is still standing in it.')}}o.x=clamp(o.x,-EDGE,EDGE);o.z=clamp(o.z,-134,128)},
  // --- fog closes, the forest is dealt again, fog opens
  swap(to,line){this.fogging=1.0;this.fogF=()=>{const t=to||null;let x,z,yaw;if(t){x=t.x;z=t.z+rnd(16,20)}else{const T=pick(TRAILS.slice(1,12)),i=1+Math.floor(rnd(T.length-1)),k=rnd(.3,.7);x=lerp(T[i-1][0],T[i][0],k);z=lerp(T[i-1][1],T[i][1],k);yaw=Math.atan2(-(T[i][0]-T[i-1][0]),-(T[i][1]-T[i-1][1]))}P.tele(x,z,undefined,yaw);AN.clear();if(line)this.after(1.6,()=>UI.say('',line))}},
  shiftTrees(n=7,r0=9,r1=36){const L=[];treesNear(P.x,P.z,r1,t=>{if(dist2(t.x,t.z,P.x,P.z)>r0&&!inView(t.x,H(t.x,t.z)+2,t.z,1.2))L.push(t)});let c=0;while(c<n&&L.length){const t=L.splice(Math.floor(rnd(L.length)),1)[0],x=t.x+rnd(-5,5),z=t.z+rnd(-5,5);if(trailD(x,z)<2.4||Math.abs(z-creekZ(x))<4||inView(x,H(x,z)+2,z,1.2)||dist2(x,z,P.x,P.z)<5||POI.some(p=>p.r&&dist2(x,z,p.x,p.z)<p.r))continue;treeMove(t,x,z);c++}},
  crowdTrees(){for(const id of['campA','campB','rocks','campC']){const p=PO[id];if(!S.found[id]||dist2(P.x,P.z,p.x,p.z)<36||S.f['cr_'+id])continue;S.f['cr_'+id]=1;this.crowd(id)}},
  crowd(id){const p=PO[id];for(let i=0;i<10;i++){const a=i/10*6.28+.2,r=p.r*(.72+hash2(i,id.length)*.2);const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(W.col&&ZN.forest.col.some(c=>dist2(c.x,c.z,x,z)<c.hw+c.hd+1)||trailD(x,z)<1.6)continue;treeAdd({x,z,s:.9+hash2(i,3)*.4,ry:i,v:[5,0,5,2][i%4]})}FX.dirty=true},
  uncrowd(){const dead=TREES.splice(NTREE);for(const t of dead){t.dead=1;const a=TG_[tk(t.x,t.z)];a.splice(a.indexOf(t),1)}FX.dirty=true},

  // --- encounters
  spotFor(d0,d1,front=true){for(let i=0;i<40;i++){const a=P.yaw+Math.PI+(front?rnd(-.55,.55):Math.PI+rnd(-.6,.6)),d=rnd(d0,d1),x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d;if(Math.abs(x)>140||Math.abs(z)>132||Math.abs(z-creekZ(x))<3)continue;if(this.nearFire(x,z)<9)continue;const o=clearSpot(x,z);if(front&&blocked(R.cam.position,V3(o.x,H(o.x,o.z)+2.3,o.z),true))continue;return o}return null},
  glimpse(){const a=P.yaw+Math.PI+pick([-1,1])*rnd(.7,1.15);for(let i=0;i<24;i++){const d=rnd(17,27),x=P.x+Math.sin(a+rnd(-.2,.2))*d,z=P.z+Math.cos(a+rnd(-.2,.2))*d;if(Math.abs(z-creekZ(x))<3||this.nearFire(x,z)<9)continue;let T=null;treesNear(x,z,4,t=>{if(t.v===0||t.v===3||t.v===5)T=t});const o=T?{x:T.x+Math.cos(a)*(treeR(T)+.32),z:T.z-Math.sin(a)*(treeR(T)+.32)}:clearSpot(x,z);PT.show(o.x,o.z,undefined,'glimpse').lean=T?.18:0;return true}},
  behind(){const o=this.spotFor(4.2,5.5,false);if(!o)return false;PT.show(o.x,o.z,undefined,'behind');AU.sfx('twig',o.x,.2,o.z,.8);return true},
  edgeLight(){if(!P.flash)return false;const o=this.spotFor(12,14.5);if(!o||inView(o.x,H(o.x,o.z)+1.5,o.z,.25))return false;PT.show(o.x,o.z,undefined,'edge');return true},
  watchFire(){const id=Object.keys(FS_).find(k=>S.fires[k]?.lit&&dist2(P.x,P.z,FS_[k].x,FS_[k].z)<7);if(!id)return false;const F=FS_[id];for(let i=0;i<20;i++){const a=P.yaw+Math.PI+rnd(-1.3,1.3),x=F.x+Math.sin(a)*13.5,z=F.z+Math.cos(a)*13.5,o=clearSpot(x,z);if(dist2(o.x,o.z,P.x,P.z)<9)continue;PT.show(o.x,o.z,undefined,'watch');return true}return false},
  stalk(){if(this.nearFire(P.x,P.z)<11)return false;const o=this.spotFor(19,25,false);if(!o)return false;PT.show(o.x,o.z,undefined,'stalk');return true},
  steps(){const a=rnd(6.28),s=rnd()<.5?1:-1,r=this.nearFire(P.x,P.z)<9?11:8,n=7;for(let i=0;i<n;i++)this.after(i*.72,()=>AU.sfx('stepl',P.x+Math.cos(a+i*.13*s)*r,.2,P.z+Math.sin(a+i*.13*s)*r,.8));if(this.nearFire(P.x,P.z)<9)this.after(2,()=>UI.sound('Footsteps, just outside the light'));return true},
  mimic(){const a=rnd(6.28),d=24,o={x:P.x+Math.cos(a)*d,y:1.7,z:P.z+Math.sin(a)*d,rough:S.act>2?34:90,pitch:pick([110,170,205]),v:1.3};const l=pick(['Hello? Is somebody out there?','Over here. We found you. Over here.','Come back inside, hon. Your table is ready.','Mum? Mum, the computer is on again.','I am at the fire. Where are you?']);AU.voice(l,o);UI.sub('A VOICE, FAR OFF',l,4.5);return true},
  taken(){if(this.busy)return;if(W.n==='fac')return facTaken();this.busy=true;PT.hide();R.glitch=1;AU.sfx('sting');AU.sfx('thud');P.flash=false;PH.close();PH.camera(false);UI.fade(()=>{this.busy=false;S.t=Math.min(352,S.t+25);S.bat=Math.max(3,S.bat-10);S.warm=Math.max(35,S.warm-20);S.f.taken=(S.f.taken||0)+1;P.setHeld(null);const L=POI.filter(p=>S.found[p.id]&&!['hatch','road','bridge','trail'].includes(p.id)&&dist2(p.x,p.z,P.x,P.z)>25),p=pick(L.length?L:[PO.campA]),o=clearSpot(p.x+3,p.z+4);P.tele(o.x,o.z,undefined,rnd(6.28));P.crouch=true;AN.clear();
      placeMe();LM.me.visible=true;const im=pic(P.x+1.6,P.y+3.4,P.z+1.8,P.x,P.y+.6,P.z,{f:60});LM.me.visible=false;SHOTS.push({id:(S.pn=(S.pn||0)+1),sp:null,t:clockStr(S.t-8),loc:'Unknown',a:im,b:im,fig:1});saveShots();this.after(2.5,()=>PH.notify('Photos','1 new picture was added to your gallery.'));UI.say('','You are on the ground. It is later. You did not walk here.');save();this.cd=70},3,'low')},
  collapse(){if(this.busy)return;this.busy=true;PH.close();PH.camera(false);UI.fade(()=>{this.busy=false;S.t=Math.min(352,S.t+30);const f=fireOf('campA');f.st=5;f.sk=0;f.lit=1;f.fuel=Math.max(f.fuel,45);S.warm=55;S.sta=60;PT.hide();P.setHeld(null);const F=FS_.campA;P.tele(F.x+1.6,F.z+1.8,undefined,.7);AN.clear();save();UI.say('',S.t<90?'You wake beside a fire at Pine Hollow. You do not remember walking here.':'You wake beside a fire. You did not light it. Something has put a blanket of leaves over your legs.')},3)},

  // --- scripted beats, once each, in rough order
  beats:[
   ['quiet',90,()=>{G.mute=16;AN.startle(60);UI.say('','The crickets have stopped. All of them, at once.')}],
   ['fox',97,()=>{const o=G.spotFor(9,14);if(!o)return false;const a=AN.make('fox',o.x,o.z,{stare:1,keep:1});a.st='idle';a.ry=Math.atan2(P.x-o.x,P.z-o.z);G.after(16,()=>{a.gaze={x:P.x+Math.sin(P.yaw)*8,z:P.z+Math.cos(P.yaw)*8};UI.say('','It is not looking at you any more. It is looking behind you.')});G.after(25,()=>{a.stare=0;a.keep=0;AN.flee(a)})}],
   ['steps',106,()=>G.steps()],
   ['music',116,()=>{const a=rnd(6.28);S.f.mx=clamp(P.x+Math.cos(a)*34,-120,120);S.f.mz=clamp(P.z+Math.sin(a)*34,-110,110);S.f.mus=1;UI.sound('Very faint: the jukebox from the diner')}],
   ['twig',126,()=>G.behind()],
   ['notif',156,()=>PH.notify("Marlowe's Diner",'Your shift started at 8:30 PM. You are late.','diner')],
   ['lamp',172,()=>{if(W.n!=='forest')return false;const a=P.yaw+Math.PI+rnd(-.4,.4),x=P.x+Math.sin(a)*42,z=P.z+Math.cos(a)*42;if(Math.abs(x)>138||z<-124||z>120)return false;LM.ghost.position.set(x,H(x,z),z);LM.ghost.visible=true;LM.ghostL.x=x;LM.ghostL.y=H(x,z)+5.4;LM.ghostL.z=z;LM.ghostL.i=2;UI.say('','A streetlight, between the trees.')}],
   ['notif2',186,()=>PH.notify('Missing Persons Database','A record has been updated. It is yours.','missing')],
   ['open',198,()=>{const o=G.spotFor(22,30);if(!o)return false;LM.open.position.set(o.x,H(o.x,o.z)+2.1,o.z);LM.open.rotation.y=Math.atan2(P.x-o.x,P.z-o.z);LM.open.visible=true;AU.sfx('chime',o.x,2,o.z,1);G.after(5,()=>{LM.open.visible=false;R.glitch=.3})}],
   ['notif3',214,()=>PH.notify('Emergency News','FIRE AT HOLLOW ROAD DINER. Tap to read.','news')],
   ['gaze',228,()=>{let n=0;for(const a of AN.list){a.gaze={x:P.x+Math.sin(P.yaw)*6,z:P.z+Math.cos(P.yaw)*6};a.stare=1;n++;G.after(12,()=>{a.stare=0;a.gaze=null})}return n>1?undefined:false}],
   ['notif4',262,()=>PH.notify('Weather','Sunrise has been cancelled.','weather')],
  ],
  direct(dt){const L=this.lvl;if(W.n!=='forest'||this.busy||this.cine)return;
    for(const[id,t,run]of this.beats){if(S.f['b_'+id]||S.t<t||S.f.dawn)continue;if((this.bcd||0)>0||PT.mode!=='off'||UI.modal)break;if(run()!==false){S.f['b_'+id]=1;this.bcd=14;this.cd=Math.max(this.cd,22)}else this.bcd=2;break}
    this.bcd=(this.bcd||0)-dt;
    if(S.f.putOut&&this.horror&&!S.f.relit&&!S.f.dawn){const F=FS_[S.f.putOut];if(dist2(P.x,P.z,F.x,F.z)>38){const f=fireOf(S.f.putOut);f.st=5;f.lit=1;f.fuel=70;S.f.relit=1}}
    if(S.f.relit===1&&dist2(P.x,P.z,FS_[S.f.putOut].x,FS_[S.f.putOut].z)<18){S.f.relit=2;UI.say('','You put this fire out. You are sure you put it out.')}
    if(!S.f.relit&&this.horror&&!S.f.dawn)for(const id in FS_)if(S.fires[id]?.out&&!S.fires[id].lit&&id==='campA'&&dist2(P.x,P.z,FS_[id].x,FS_[id].z)>45)S.f.putOut??=id;
    if(!L||PT.mode!=='off')return;this.cd-=dt*(PH.open?.6:1);if(this.cd>0)return;
    const pool=L===1?['glimpse','glimpse','steps','mimic','trees','watch']:L===2?['glimpse','behind','edge','watch','trees','mimic','steps','stalk','loop']:['stalk','stalk','glimpse','behind','edge','watch','trees','mimic','loop'];
    const k=pick(pool);let ok=false;if(k==='trees'){this.shiftTrees(9);ok=true}else if(k==='loop')ok=this.loop();else if(k!=='steps'&&k!=='mimic'&&!this.hush){this.hush=1;this.mute=9;this.cd=rnd(4,8);return}else ok=this[{edge:'edgeLight',watch:'watchFire'}[k]||k]();
    if(ok){this.hush=0;this.cd=rnd(40,80)*(L===3?.75:1);if(k==='trees')this.cd*=.4}else this.cd=2.5},
  loop(){if((S.f.loops||0)>=(S.inv.map?1:3)||trailD(P.x,P.z)>1.7||nearPOI()[1]<26||Math.hypot(P.vx,P.vz)<1||P.held)return false;S.f.loops=(S.f.loops||0)+1;this.swap(null,['This is not where that trail goes.','You have been on this part of the trail before. Then, it went the other way.','The trail has turned round while you were on it.'][S.f.loops-1]);return true},

  // --- story spine
  story(){const n=Object.keys(S.found).length;
    if(S.act===1&&(S.t>=150||(S.t>=112&&n>=6))){S.act=2;UI.title('ACT TWO','THE FOREST AFTER MIDNIGHT');AU.sfx('low');this.after(5,()=>UI.notify('NEW OBJECTIVE','FIND A WAY OUT OF THE FOREST.'));this.after(16,()=>PH.notify('Maps','Your home location has been updated.'));LM.water.material.uniforms.scroll.value=-.16;save()}
    if(S.act>=2&&!S.f.dawn)this.crowdTrees();
    if(S.act===2&&(S.found.tower||S.t>=240)){S.act=3;UI.title('ACT THREE','WAITING FOR SUNRISE');if(!S.found.tower)this.after(6,()=>UI.say('','North, above the trees: the shape of a tower.'));save()}
    if(S.t>=360&&!S.f.dawn&&W.n==='forest'){S.f.dawn=1;if(S.act<3)S.act=3;PT.mode==='stalk'&&PT.hide();S.f.mus=0;S.t=Math.max(S.t,360);AU.sfx('bird');this.after(1,()=>UI.notify('6:00 AM','SUNRISE'));this.after(8,()=>{PH.notify('Phone',S.f.power?'Weak signal. Emergency calls are available at Pine Hollow.':'Weak signal nearby. Try open, high ground.');checkTruth()});save()}
    if(S.f.dawn&&!S.f.called&&!S.f.unk&&!S.f.calling&&S.t>=425&&!S.f.warned){S.f.warned=1;UI.say('','The signal is fading again. If you are going to call, call now.')}
    if(S.f.dawn&&!S.f.called&&!S.f.unk&&!S.f.calling&&S.t>=440&&!this.cine&&!this.busy)endStill()},
  goals(){const o=[],a=(t,d)=>o.push([t,d]),f=fireOf('campA'),lit=Object.values(S.fires).some(f=>f.lit);if(W.n==='fac')return facGoals();
    if(S.f.purged){a('Walk to the road');return['GO HOME',o]}
    if(S.f.dawn){if(!S.f.called)a('Call 911 from somewhere with signal: '+(S.f.power?'Pine Hollow, the split rock or the tower':'the split rock or the tower'));else a('Follow the sirens north to the road');if(S.f.hatch)a('Find hatch A-4, east of the split rock');else if(S.f.unk)a('Open the unknown website on your phone');else for(const m of missing())a(m);return[S.f.called?'RESCUE IS COMING':'YOU MADE IT TO MORNING',o]}
    if(S.act===1){if(!S.found.campA)a('Follow the old trail to a clearing');else{if(!S.f.fire1){a(`Stones for a ring ${f.st}/5`,f.st>=5);a(`Dry leaves for tinder ${f.lf}/2`,f.lf>=2);a(`Sticks ${f.sk}/3 or more`,f.sk>=3);if(!S.inv.match)a('Find matches at the campsite')}else{a(lit?'Keep a fire burning':'Relight a fire',0);a('Search the forest for supplies and shelter')}}a(`Photograph wildlife ${Object.keys(S.wild).length}/7 (optional)`,ALLANIMALS());return['SURVIVE UNTIL SUNRISE',o]}
    if(S.act===2){a(S.f.lm>=4?'Get to high ground: find the observation tower':`Find landmarks to steer by ${Math.min(4,Object.keys(S.found).filter(k=>PO[k]&&k!=='trail').length)}/4`);a(S.inv.map?'Use the paper map':'The phone map is wrong. Look for a paper one');a('Stay warm. Stay near light');return['FIND A WAY OUT OF THE FOREST',o]}
    if(!S.found.tower)a('Reach the observation tower in the north');else{a('Climb and search the tower',S.found.towertop);if(!S.f.power)a(S.inv.fuse?'Fit the fuse in the tower\'s fuse box':S.f.st?'Find the 30 amp fuse in the ranger station':S.inv.key?'Unlock the ranger station':'Find a 30 amp fuse. The locked ranger station may have one',0);else a('Restore the emergency lighting',1);if(S.f.power)a('Study the map table',S.f.table);if(S.f.power&&S.f.table)a('Go back to Pine Hollow and keep the fire lit')}a('Survive until sunrise, 6:00 AM');return['SURVIVE UNTIL SUNRISE',o]},

  // --- the call
  canCall(){return S.f.dawn&&!S.f.called&&W.n==='forest'&&PH.signal()>=2&&P.y<H(P.x,P.z)+20},
  startCall(){PH.close();S.f.calling=1;this.lock=0;let wrong=0;const V={pitch:205,rough:110,v:.45},M={pitch:118,v:.35},[np]=nearPOI(),north=P.z<creekZ(P.x);
    this.after(1,()=>{const o=this.spotFor(17,24)||this.spotFor(17,26,false);if(o&&PT.mode==='off'){PT.show(o.x,o.z,undefined,'still')}});
    const fail=()=>{S.f.calling=0;PT.hide();G.talk([['OPERATOR','I am sorry, that does not match anything on my map. You are breaking...',V]],()=>{AU.sfx('static');UI.say('','The call drops. Look around you, then try again.')})};
    const q1=()=>{const others=POI.filter(p=>p!==np&&p.id!=='hatch').sort(()=>Math.random()-.5).slice(0,2),o=[np,...others].sort(()=>Math.random()-.5);UI.choose('"Tell me what you can see from where you are."',o.map(p=>'I can see '+p.clue+'.'),i=>{if(i<0||o[i]!==np){if(++wrong>1)return fail();G.talk([['OPERATOR','That cannot be right, not with that signal. Take your time. Look again.',V]],q1);return}G.talk([['OPERATOR',`${np.n}. Okay. I have that on the ranger map.`,V]],q2)})};
    const q2=()=>UI.choose('"Coming from Hollow Road, are you across the creek, or on this side of it?"',['Across the creek, on the north side.','I have not crossed it. I am on the south side.'],i=>{if((i===0)!==north){if(++wrong>1)return fail();G.talk([['OPERATOR','Are you sure? Think about which way the diner was.',V]],q2);return}G.talk([['OPERATOR','That is a match. I have units on the county road now. Is anybody there with you?',V]],q3)});
    const q3=()=>UI.choose('"Is anybody there with you?"',['There is someone at the edge of the trees. He is not moving.','No. I am alone.'],i=>{G.talk(i===0?[['OPERATOR','Okay. Do not go towards him. Is he saying anything?',V],['YOU','No. He is just watching the sun come up.',M],['OPERATOR','Walk north to the county road. You will hear them. Follow the sirens.',V]]:[['OPERATOR','Good. Walk north to the county road. You will hear them. Follow the sirens.',V]],done)});
    const done=()=>{S.f.calling=0;S.f.called=1;this.siren=2;this.setRescue(true);UI.title('','RESCUE IS COMING');save();const miss=missing().length;this.after(7,()=>UI.say('',S.f.unk?'You could go to the road. Or you could find out what is under this place.':miss?'You could go to the road now. But something about this night is still unexplained.':''))};
    this.talk([['OPERATOR','911, what\'s your emergency?',V],['YOU','I\'m lost in the woods. I\'ve been here all night. Something has been following me.',M],['OPERATOR','Okay. You are doing fine. Your phone is not giving me a location, so I need you to be my eyes.',V]],q1)},
  setRescue(v){LM.resc.visible=v;LM.rescC.forEach(c=>c.on=v)},
  act4(){S.act=4;save();this.after(2.5,()=>{UI.title('ACT FOUR','THE SIGNAL');UI.say('','Hatch A-4. East of the split rock. It is on the map now.')})},

  // --- every frame while playing
  update(dt){for(const t of[...this.timers]){t.t-=dt;if(t.t<=0){this.timers.splice(this.timers.indexOf(t),1);t.f()}}
    if(this.talking){this.talking.t-=dt;if(this.talking.t<=0)this.nextLine()}
    const forest=W.n==='forest';let gm=0;
    if(forest&&!this.cine&&!S.f.purged&&!this.busy){gm=dt*345/(SET.night*60)*(UI.modal==='choose'?0:1);if(S.f.calling||(S.f.dawn&&(S.f.called||S.f.unk)&&S.t>=425))gm=0;S.t+=gm}
    // battery
    S.bat=Math.max(0,S.bat-dt*(.011+(P.flash?.03:0)+(PH.open?.025:0)+(this.camOn?.035:0))*(W.n==='fac'?.35:1)*(25/SET.night));if(S.bat<=0){if(P.flash)P.flash=false;if(this.camOn)PH.camera(false);if(PH.open&&!S.f.dawn&&forest)PH.close();if(!this.deadS){this.deadS=1;UI.say('','The phone goes dark. A power bank, a car or the tower outlet could bring it back.')}}else this.deadS=0;if(S.bat<15&&!this.low){this.low=1;UI.toast('Battery low.')}if(S.bat>30)this.low=0;
    if(forest){
      // warmth
      const fd=this.nearFire(P.x,P.z),inside=P.y>H(P.x,P.z)+.1&&dist2(P.x,P.z,PO.cabin.x,PO.cabin.z)<4,cool=S.f.dawn||S.f.purged?-.4:(.105+(S.act>1?.02:0))*(inside?.3:1)*(P.wet?6:1)*(25/SET.night);S.warm=clamp(S.warm+dt*(fd<4.5?2.6:fd<8.5?1.1:inside&&S.f.lantern?.35:-cool),0,100);
      if(S.warm<30&&!this.cw){this.cw=1;UI.say('','Your hands are going numb. Find a fire.')}if(S.warm>45)this.cw=0;if(S.warm<=0)this.collapse();
      AN.noise=P.noise();if(!S.f.calling)AN.update(dt);PT.update(dt);this.direct(dt);this.story();
      for(const p of POI)if(!S.found[p.id]&&(p.id!=='hatch'||S.f.hatch)&&dist2(P.x,P.z,p.x,p.z)<(p.r||5)+3)discover(p.id);S.f.lm=Object.keys(S.found).filter(k=>PO[k]&&k!=='trail').length;
      // phantom streetlight, far music
      if(LM.ghost.visible&&dist2(P.x,P.z,LM.ghost.position.x,LM.ghost.position.z)<17){LM.ghost.visible=false;LM.ghostL.i=0;AU.sfx('switch',LM.ghost.position.x,4,LM.ghost.position.z);UI.say('','There is no road here.')}
      if(S.f.mus){if(dist2(P.x,P.z,S.f.mx,S.f.mz)<15){const a=rnd(6.28);S.f.mx=clamp(P.x+Math.cos(a)*44,-125,125);S.f.mz=clamp(P.z+Math.sin(a)*44,-115,115);S.f.mc=(S.f.mc||0)+1;if(S.f.mc>3)S.f.mus=0}AU.musAt(S.f.mx,S.f.mz)}if(AU.mus.on!==!!S.f.mus)AU.music(!!S.f.mus,S.act>1?.72:.88);
      if((S.f.dawn||S.f.purged)&&(this.bt=(this.bt||0)-dt)<0){this.bt=rnd(1.5,6);const a=rnd(6.28);AU.sfx('bird',P.x+Math.cos(a)*9,5,P.z+Math.sin(a)*9,.35)}
      if(S.f.called&&!S.f.purged&&(this.siren-=dt)<0){this.siren=9;AU.sfx('siren',18,3,-140,1.6)}
      if(LM.resc.visible){const q=Math.floor(U.time.value*4)%2;LM.rescL.i=2.4;LM.rescL.c=q?[1,.15,.1]:[.2,.35,1];LM.rl.forEach((f,i)=>f.material.uniforms.tint.value.set(...((q+i)%2?[1,.2,.15]:[.25,.4,1])))}else LM.rescL.i=0;
      if(P.z<-134&&(S.f.dawn||S.f.purged)&&!this.roadA&&!this.cine){this.roadA=1;roadEnd()}if(P.z>-128)this.roadA=0;
      this.fogTick(dt);if(S.f.purged)purgedTick(dt)}
    else if(W.n==='fac')facUpdate(dt);
    if((this.sv=(this.sv||0)+dt)>40&&PT.mode!=='stalk'&&!this.talking&&!S.f.calling&&!S.f.escape){this.sv=0;save()}},
  fogTick(dt){if(this.fogging){this.fogging-=dt*.75;if(this.fogging<=0&&this.fogF){this.fogF();this.fogF=null;this.fogging=0;this.surgeOut=1}this.surge=1-Math.max(0,this.fogging)}else this.surge=Math.max(0,this.surge-dt*.35)},

  // --- look and sound of the current moment
  ambience(dt){const forest=W.n==='forest';this.mute=Math.max(0,(this.mute||0)-dt);this.fail=Math.max(0,(this.fail||0)-dt);U.wind.value=.05+.03*Math.sin(U.time.value*.21);
    if(forest){skyAt(S.t,S.f.purged);const nf=this.nearFire(P.x,P.z);if(S.act>=2&&!S.f.dawn&&nf>12)U.fogD.value*=1.08;if(!S.f.dawn&&!S.f.purged&&this.horror&&!P.flash&&nf>14)U.amb.value.multiplyScalar(.86);if(this.surge>0){U.fogD.value=lerp(U.fogD.value,.5,this.surge*this.surge);const f=U.fogC.value;f.addScalar(.05*this.surge)}}
    else if(W.n==='fac')facAmb(dt);else{U.fogC.value.set(.7,.68,.6);U.amb.value.set(.62,.6,.56);U.sunC.value.set(.5,.44,.34);U.sunD.value.set(-.6,.6,.4).normalize();U.fogD.value=.004}
    const fl=P.flash&&this.fail<=0&&(S.bat>12||hash2(Math.floor(U.time.value*9),3)>.14);U.flash.value+=((fl?(S.f.purged?0:1):0)*(1-this.day*.85)-U.flash.value)*Math.min(1,dt*22);const c=R.cam.position,d=P.dir();U.fp.value.set(c.x+Math.cos(P.yaw)*.16,c.y-.14,c.z-Math.sin(P.yaw)*.16);U.fd.value.copy(d);
    LM.phoneL.i=PH.open||this.camOn?.5:0;LM.phoneL.x=P.x-Math.sin(P.yaw)*.5;LM.phoneL.y=P.y+1.3;LM.phoneL.z=P.z-Math.cos(P.yaw)*.5;
    if(forest){LM.lantern.i=S.f.lantern?1.1+Math.sin(U.time.value*9)*.08:0;LM.towL.i=S.f.power&&!S.f.dawn?1.5:0;LM.towB.visible=!!S.f.power&&Math.sin(U.time.value*2.2)>0;LM.stL.i=S.f.power?.9:0;LM.lamp.visible=true;LM.lampL.i=this.day>.7?0:1.5;LM.stDoor.rotation.y=S.f.st?-1.7:0;LM.stCol.on=!S.f.st;const nd=dist2(P.x,P.z,0,122),nv=S.t<40&&nd<34&&!S.f.purged;LM.neon.visible=nv;LM.dinerL.i=nv?1.6:0;LM.diner.visible=nd<62&&!S.f.purged;if(LM.ghost.visible)LM.ghostL.i=1.8;LM.leaves.visible=!S.f.dug;LM.hatch.rotation.x=S.f.dug?-1.15:0;LM.hatch.position.y=.45}
    if(P.x!==undefined&&forest&&(FX.dirty||dist2(P.x,P.z,FX.x,FX.z)>4))refill(P.x,P.z);lightsFor(c);
    const A=AU.ctx;if(A){const L=(k,v,...p)=>{const l=AU.loop(k,...p);l.set(v);return l};const night=forest&&!S.f.dawn&&!S.f.purged;L('wind',forest?(this.horror&&night?.34:.24):0);L('crickets',night&&!this.mute?(S.act>1?.22:.45):0);if(forest){const cx=clamp(P.x,-150,150);L('creek',.5,cx,0,creekZ(cx)).move(cx,0,creekZ(cx));let b=null,m=1e9;for(const id in FS_)if(S.fires[id]?.lit){const q=dist2(P.x,P.z,FS_[id].x,FS_[id].z);if(q<m){m=q;b=FS_[id]}}const f=L('fire',b?.8:0,0,0,0);if(b)f.move(b.x,b.y+.3,b.z)}else{AU.loops.creek?.set(0);AU.loops.fire?.set(0)}L('drone',forest?(PT.mode!=='off'&&PT.mode!=='still'?.2:this.lvl>2?.07:0):W.n==='fac'?.16:0);L('servers',W.n==='fac'?(S.f.gen?.5:.1):0);if(forest)L('near',PT.mode==='stalk'?clamp(1-dist2(PT.x,PT.z,P.x,P.z)/18,0,.7):0)}
    this.pitchA=S.act>=2&&!S.f.dawn&&!S.f.purged?rnd(.52,.8):1;
    const near=PT.mode!=='off'&&PT.mode!=='still'?clamp(1-dist2(PT.x,PT.z,P.x,P.z)/20,0,1)*.5:0;R.vhsT=Math.max(near,this.vh||0);R.cold+=((forest?clamp((38-S.warm)/38,0,1):0)-R.cold)*Math.min(1,dt)}
};
let NTREE=0;

// ===== Endings outside =====
const cineLook=(c,x,y,z,tx,ty,tz)=>{c.position.set(x,y,z);c.up.set(0,1,0);c.lookAt(tx,ty,tz);c.updateMatrixWorld()};
function startCine(f){PH.close();PH.camera(false);UI.closeAll();UI.hud(false);let t=0;G.cine=dt=>{t+=dt;f(R.cam,t,dt)}}
function roadEnd(){if(S.f.purged)return trueRoad();if(!S.f.called){UI.say('','A road, and nobody on it. You need to tell somebody where you are. Call 911.');P.tele(19,-125,undefined,Math.PI);return}
  const go=()=>ALLANIMALS()&&S.f.journal&&Object.keys(S.pages).length>=6?endPhoto():endFound();
  UI.choose(S.f.hatch||S.f.unk?'The rescuers are right there. If you leave now, whatever is under the forest keeps running.':'The rescuers are right there.',['Go to them','Not yet'],i=>{if(i===0)go();else P.tele(20,-124,undefined,Math.PI)})}
function endFound(){save();PT.hide();AN.clear();const x=18,z=-138,y=1.7+H(18,-138);let sh=0;startCine((c,t)=>{const a=clamp((t-3.5)/6,0,1),e=a*a*(3-2*a),yaw=Math.PI*e;cineLook(c,x,y,z,x+Math.sin(yaw)*6,y-.1,z-Math.cos(yaw)*6);if(!sh){sh=1;AU.sfx('siren',18,2,-142,1);UI.sub('RESCUER','Hey! Hey, we have got you. You are all right now.',4)}if(t>10&&sh<2){sh=2;UI.sub('','There is nobody at the edge of the trees.',4)}R.fade=1-clamp((t-14)/.2,0,1);if(t>16)UI.ending(1)})}
function endPhoto(){save();PT.hide();let L=SPK.map(k=>SHOTS.find(p=>p.id===S.wild[k].ph)).filter(Boolean);
  LM.me.position.set(18,H(18,-134),-134);LM.me.rotation.y=Math.PI;LM.me.visible=true;P.tele(18,-133);const im=pic(21,H(21,-113)+2.4,-113,18,1.4+H(18,-134),-134,{f:34});LM.me.visible=false;
  startCine((c,t)=>{cineLook(c,18,H(18,-137)+1.6,-137,18,H(18,-137)+1.2,-141)});UI.slides([...L.map(p=>({src:p.b,cap:`${SPECIES[p.sp].n}. ${p.t}.`})),{src:im,cap:'The edge of the road. A moment ago. Taken from inside the forest.',last:1}],()=>{R.fade=0;setTimeout(()=>UI.ending(2),1500)},'You open the gallery while they wrap a blanket round you.')}
function endStill(){PT.hide();G.busy=true;UI.say('','No bars. No sirens. The sun is up, and nobody is coming.');let sh=0;startCine((c,t)=>{P.cam();if(t<7)skyAt(S.t);else{const k=clamp((t-7)/5,0,1);S.t=lerp(440,17,k*k*(3-2*k))}if(t>6&&!sh){sh=1;UI.notify('NEW OBJECTIVE','SURVIVE UNTIL SUNRISE.');AU.sfx('low')}if(t>12.5&&sh<2){sh=2;UI.title('','12:17 AM')}R.fade=1-clamp((t-16)/2,0,1);if(t>19){G.busy=false;UI.ending(3)}})}

// ===== Opening =====
function intro(){S=fresh();S.f.dawn=0;P.tele(0,128,undefined,0);R.fade=0;let q=0;startCine((c,t)=>{R.fade=clamp(t/1.5,0,1);const run=Math.min(t,8.4),z=137-run*2.55,yy=H(0,z)+1.6+Math.abs(Math.sin(t*8.5))*.09*(t<8.4?1:0),back=t>2.4&&t<5.6?sstep(2.4,3.2,t)-sstep(4.7,5.6,t):0,a=back*Math.PI*.93;P.x=Math.sin(run)*.25;P.z=z;P.y=H(0,z);cineLook(c,P.x,yy,z,P.x+Math.sin(a)*5,yy+back*.5-.1,z-Math.cos(a)*5);if(t<8.4&&(q-=1)<0){q=t<8?16:99;AU.sfx('leafstep',null,0,0,.5)}
    if(t>9.4&&!G.i1){G.i1=1;$('introph').hidden=false;AU.sfx('notif',null,0,0,.5)}if(t>14.5){$('introph').hidden=true;G.cine=null;G.i1=0;P.yaw=0;P.pitch=0;UI.hud(true);UI.title('ACT ONE','LOST IN THE FOREST');UI.notify('OBJECTIVE','SURVIVE UNTIL SUNRISE.');G.after(7,()=>UI.help());save();grab()}})}
