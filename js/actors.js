// ===== Wildlife and The Patron =====
const mk=(f,p)=>{const b=new Batch();f(b);const g=b.build();(p||R.scene).add(g);return g};
const joint=(p,x,y,z,f)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);if(f)mk(f,q);return q};
const inMeadow=(x,z)=>x<-90&&x>-140&&z<-14&&z>-66;
// hab(x,z): how well this species likes a place (0 = never). shy multiplies how far your noise carries to it.
const SPECIES={
 fox:{n:'Red fox',hab:(x,z)=>trailD(x,z)<16?1:.25,shy:.9,walk:1.3,run:6.5,h:.5,call:[14,40],where:'Forest edges and old trails',desc:'Small, quick and curious. Hunts along trails and stops to watch before it moves on.',
   note:'A small fox was watching me from behind the trees. It stayed completely still before disappearing into the darkness.'},
 rabbit:{n:'Cottontail rabbit',hab:(x,z)=>Math.min(...[PO.campA,PO.campC,PO.cabin,PO.trail].map(p=>dist2(x,z,p.x,p.z)))<34?1:inMeadow(x,z)?.7:.12,shy:1.05,walk:1,run:6,h:.3,call:[30,60],where:'Grassy clearings and their edges',desc:'Feeds in the open after dark. Freezes first, runs second.',
   note:'It was eating like nothing in the world was wrong. I could see its ears turning, one at a time.'},
 deer:{n:'White-tailed deer',hab:(x,z)=>inMeadow(x,z)?3:z<creekZ(x)-14?.35:0,shy:1.35,walk:1.1,run:8,h:1.5,call:[22,50],where:'The meadow west of the hunting blind, north of Hollow Creek',desc:'Grazes at night in small groups. Raises its head at the slightest noise.',
   note:'She lifted her head and looked straight past me. Then she went back to the grass. I did not breathe the whole time.'},
 owl:{n:'Barred owl',hab:()=>0,shy:.55,walk:0,run:5,h:.55,call:[9,24],where:'Perches near the cabin, the bridge, the blind and the tower. Follow the call.',desc:'Four notes, then silence. Listen, stop, and look up.',
   note:'I heard it long before I saw it. Its head turned all the way round to look at me, and then all the way back.'},
 raccoon:{n:'Raccoon',hab:(x,z)=>Math.min(...[PO.campA,PO.campB,PO.campC,PO.car].map(p=>dist2(x,z,p.x,p.z)))<26?1.3:Math.abs(z-creekZ(x))<9?.6:0,shy:.75,walk:.9,run:4,h:.4,call:[16,40],where:'Campsites and creek banks',desc:'Investigates anything people leave behind. Not very shy.',
   note:'It was washing something in its hands, over and over. It looked at me as if I was the one who should explain.'},
 bear:{n:'Black bear',hab:(x,z)=>dist2(x,z,86,-46)<44?1.6:x>34&&Math.abs(z-creekZ(x))<16?.9:0,shy:.6,walk:1,run:5,h:1.2,call:[20,45],where:'The rocky clearing, and the creek east of the bridge',desc:'Usually avoids people. Keep well back, stay quiet and never get between it and the trees.',
   note:'It was enormous, and it did not care about me at all. It turned over a stone, ate something, and walked away.'},
 squirrel:{n:'Flying squirrel',hab:()=>.55,shy:.7,walk:.9,run:4,h:.25,call:[12,30],where:'Trunks of big trees, anywhere in the forest',desc:'The only squirrel here that is awake at night. Huge black eyes. Clings to bark and circles behind the trunk.',
   note:'Two black eyes halfway up a tree. It leaned out into the air and just did not fall.'}};
const SPK=Object.keys(SPECIES);

function quad4(o){ // a four-legged animal out of boxes. Faces +z.
  const g=new THREE.Group(),C=o.c,D=o.dark||C.map(v=>v*.45),[bw,bh,bl]=o.body,L=o.leg,A={g,legs:[]};
  A.body=joint(g,0,L,0,b=>{b.box('fur',0,0,0,bw,bh,bl,{c:C});b.box('fur',0,-.01,0,bw*.8,bh*.3,bl*.9,{c:o.belly||C});if(o.hump)b.box('fur',0,bh*.8,bl*.22,bw*.8,bh*.35,bl*.4,{c:C})});
  for(const z of[1,-1])for(const x of[-1,1])A.legs.push(joint(A.body,x*bw*.34,bh*.25,z*bl*.38,b=>{const t=o.lt||bw*.22;b.box('fur',0,-L*.55-bh*.2,0,t*1.25,L*.55+bh*.2,t*1.3,{c:C});b.box('fur',0,-L-bh*.25,0,t,L*.48,t,{c:D});}));
  const hy=bh*.75+o.neck,hz=bl*.5+o.nz;A.neck=joint(A.body,0,bh*.7,bl*.42,b=>{if(o.neck>.08)b.quad('fur',[-bw*.2,0,.1],[bw*.4,0,0],[0,o.neck+.06,o.nz],[0,0,1],{c:C}).quad('fur',[bw*.2,0,-.12],[-bw*.4,0,0],[0,o.neck+.06,o.nz],[0,0,-1],{c:C}).quad('fur',[bw*.2,0,.1],[0,0,-.22],[0,o.neck+.06,o.nz],[1,0,0],{c:C}).quad('fur',[-bw*.2,0,-.12],[0,0,.22],[0,o.neck+.06,o.nz],[-1,0,0],{c:C})});
  const[w,h,l]=o.head;A.head=joint(A.neck,0,o.neck,o.nz,b=>{b.box('fur',0,-h*.2,l*.3,w,h,l,{c:C});b.box('fur',0,-h*.2,l*.8+o.snout*.5,w*.5,h*.5,o.snout,{c:o.sc||C});b.box('white',0,h*.12,l*.8+o.snout,w*.2,h*.16,.02,{c:[.05,.04,.04]});
    for(const s of[-1,1]){b.box('fur',s*w*.34,h*.75,l*.12,w*(o.ew||.3),o.ear,.04,{c:o.ec||C});}if(o.mask)b.box('white',0,h*.32,l*.8+.004,w*1.01,h*.26,.02,{c:[.05,.05,.06]});if(o.antler)for(const s of[-1,1]){b.box('fur',s*.1,h*.8,0,.03,.34,.03,{c:[.8,.7,.5]});b.box('fur',s*.2,h*.8+.2,.03,.2,.03,.03,{c:[.8,.7,.5]});b.box('fur',s*.28,h*.8+.2,.03,.03,.2,.03,{c:[.8,.7,.5]})}});
  const em=mat(TX.white,{emis:.55,tint:o.eye||[1,.95,.6],nofog:.5});A.em=em;for(const s of[-1,1]){const e=new THREE.Mesh(EYE,em);e.position.set(s*w*.3,h*.42,l*.8+.018);e.scale.setScalar(o.es||1);A.head.add(e)}
  A.tail=joint(A.body,0,bh*.8,-bl*.5,b=>{const[tw,tl]=o.tail;b.box('fur',0,-tw/2,-tl/2,tw,tw,tl,{c:o.tc||C});if(o.tt)b.box('fur',0,-tw*.4,-tl-.03,tw*.8,tw*.8,.1,{c:o.tt});if(o.rings)for(let i=0;i<3;i++)b.box('fur',0,-tw*.53,-tl*(.3+i*.28),tw*1.06,tw*1.06,.05,{c:[.08,.08,.08]})});A.L=L;A.o=o;return A}
let EYE;
const MODEL={
 fox:()=>quad4({c:[.95,.42,.14],belly:[1,.95,.85],dark:[.12,.09,.08],body:[.2,.22,.56],leg:.27,neck:.12,nz:.08,head:[.17,.15,.17],snout:.13,sc:[1,.9,.78],ear:.12,ec:[.35,.15,.08],tail:[.13,.44],tt:[1,1,.95]}),
 rabbit:()=>quad4({c:[.66,.54,.42],belly:[.9,.86,.8],body:[.17,.18,.27],leg:.09,neck:.06,nz:.05,head:[.12,.12,.12],snout:.04,ear:.19,ew:.26,ec:[.7,.52,.42],tail:[.09,.05],tc:[1,1,1],eye:[1,.5,.4],es:.8}),
 deer:()=>quad4({c:[.68,.5,.34],belly:[.95,.88,.78],dark:[.4,.3,.22],body:[.36,.42,1.05],leg:.72,lt:.08,neck:.46,nz:.26,head:[.19,.2,.24],snout:.17,sc:[.5,.38,.28],ear:.17,ew:.4,tail:[.1,.18],tt:[1,1,1],antler:Math.random()<.4,es:1.5}),
 raccoon:()=>quad4({c:[.5,.48,.47],belly:[.6,.57,.54],dark:[.12,.12,.12],body:[.25,.26,.42],leg:.16,neck:.06,nz:.1,head:[.2,.17,.15],snout:.08,sc:[.8,.78,.74],ear:.08,tail:[.12,.36],rings:1,mask:1}),
 bear:()=>quad4({c:[.17,.15,.14],belly:[.15,.13,.12],body:[.72,.74,1.35],leg:.5,lt:.2,neck:.1,nz:.22,head:[.42,.38,.36],snout:.24,sc:[.5,.36,.24],ear:.13,hump:1,tail:[.12,.08],es:1.6}),
 squirrel:()=>quad4({c:[.56,.48,.42],belly:[.95,.92,.86],body:[.14,.1,.22],leg:.05,neck:.03,nz:.04,head:[.1,.1,.1],snout:.03,ear:.05,tail:[.09,.24],es:1.3,eye:[1,.75,.5]}),
 owl(){const g=new THREE.Group(),A={g,legs:[]};A.body=joint(g,0,0,0,b=>{b.cyl('fur',0,.02,0,.1,.15,.22,7,{c:[.52,.44,.36]});b.cyl('fur',0,.24,0,.15,.1,.16,7,{c:[.6,.52,.43]});b.box('fur',0,-.14,-.09,.13,.2,.04,{c:[.4,.33,.27]})});A.wing=[-1,1].map(s=>joint(A.body,s*.13,.34,0,b=>b.box('fur',s*.02,-.32,-.02,.05,.33,.2,{c:[.42,.34,.27]})));
   A.head=joint(A.body,0,.42,0,b=>{b.cyl('fur',0,-.05,0,.14,.12,.2,8,{c:[.62,.54,.45]});for(const s of[-1,1])b.box('fur',s*.055,-.01,.105,.1,.12,.04,{c:[.9,.85,.76]});b.box('white',0,.0,.14,.025,.05,.03,{c:[.95,.75,.25]})});const em=mat(TX.white,{emis:.6,tint:[1,.8,.4],nofog:.5});A.em=em;for(const s of[-1,1]){const e=new THREE.Mesh(EYE,em);e.position.set(s*.055,.055,.128);e.scale.setScalar(1.7);A.head.add(e)}A.tail=A.body;return A}};

const PERCH=[[-61,39,4.6],[-79,37,5],[6,14,4.4],[-7,-14,4.6],[-84,-34,5.2],[22,-88,5.4],[41,-88,5],[-20,80,4.8],[70,70,4.6],[76,-58,4.8]];
const AN={list:[],t:0,noise:0,
  build(){EYE=new THREE.BoxGeometry(.028,.03,.01);const n=EYE.attributes.position.count;EYE.setAttribute('color',new THREE.Float32BufferAttribute(new Array(n*3).fill(1),3));this.list=[]},
  make(sp,x,z,o={}){const A=MODEL[sp]();ZN.forest.g.add(A.g);const a={sp,d:SPECIES[sp],A,x,z,y:H(x,z),ry:rnd(6.28),st:'idle',t:rnd(1,4),ph:rnd(9),v:0,call:rnd(4,12),gaze:null,...o};this.list.push(a);return a},
  kill(a){ZN.forest.g.remove(a.A.g);a.dead=true;this.list=this.list.filter(q=>q!==a)},
  clear(){for(const a of[...this.list])this.kill(a)},
  // Keep a handful of animals alive around the player, in places they would actually be.
  spawn(){if(this.list.length>=(S.f.purged?11:8))return;const c={};for(const a of this.list)c[a.sp]=(c[a.sp]||0)+1;
    const quiet=G.horror&&!S.f.dawn&&!S.f.purged;let best=null,bw=0;
    for(let i=0;i<14;i++){const sp=pick(SPK);if((c[sp]||0)>=(sp==='deer'?3:sp==='bear'?1:2))continue;if(quiet&&sp==='rabbit'&&Math.random()<.35)continue;let x,z,o={};
      if(sp==='owl'){const p=pick(PERCH);x=p[0];z=p[1];o={py:p[2]};if(this.list.some(a=>a.sp==='owl'&&a.x===x))continue;const d=dist2(x,z,P.x,P.z);if(d>62||d<13)continue}
      else{const a=rnd(6.28),d=rnd(20,42);x=P.x+Math.cos(a)*d;z=P.z+Math.sin(a)*d;if(Math.abs(x)>140||z<-128||z>134)continue;if(sp==='squirrel'){let t=null;treesNear(x,z,7,q=>{if(q.v===0||q.v===3)t=q});if(!t)continue;o={tree:t,cl:rnd(1.6,3.4),ang:rnd(6.28)};x=t.x;z=t.z}else{let bad=false;treesNear(x,z,1.4,q=>bad=true);if(bad||Math.abs(z-creekZ(x))<3.4)continue}
        if(inView(x,H(x,z)+.6,z,1)&&dist2(x,z,P.x,P.z)<(S.f.dawn?40:27))continue}
      const near=SPECIES[sp].hab(x,z)||(sp==='owl'?1.6:0);const w=near*(S.wild[sp]?.4:1.6)*rnd(.6,1.4);if(w>bw){bw=w;best=[sp,x,z,o]}}
    if(best){const a=this.make(...best);if(best[0]==='deer'&&Math.random()<.6)this.make('deer',best[1]+rnd(-4,4),best[2]+rnd(-4,4))}},
  update(dt){this.t-=dt;if(this.t<0){this.t=1.6;this.spawn()}for(const a of[...this.list])this.tick(a,dt)},
  startle(r=30){for(const a of this.list)if(dist2(a.x,a.z,P.x,P.z)<r)this.flee(a)},
  flee(a){if(a.st==='flee')return;a.st='flee';a.t=rnd(2.5,4.5);a.ry=Math.atan2(a.x-P.x,a.z-P.z)+rnd(-.5,.5);if(a.sp==='deer'&&!G.mute)AU.sfx('deer',a.x,1,a.z,.5,G.pitchA);if(a.sp==='rabbit')AU.sfx('rustle',a.x,.3,a.z,.4)},
  tick(a,dt){const d=dist2(a.x,a.z,P.x,P.z),A=a.A,D=a.d;a.ph+=dt;
    if(d>78&&!a.keep||a.gone){this.kill(a);return}
    a.call-=dt;if(a.call<0){a.call=rnd(...D.call);if(!G.mute&&!(a.sp==='owl'&&G.horror&&!S.f.dawn)&&a.st!=='flee')AU.sfx(a.sp==='bear'?'huff':a.sp,a.x,a.y+1,a.z,a.sp==='owl'?.55:.34,G.pitchA)}
    // hearing you
    const ear=this.noise*D.shy*(P.flash?1.15:1),still=a.stare;
    if(!still&&a.sp!=='bear'){if(d<ear*.62)this.flee(a);else if(d<ear&&a.st!=='flee'&&a.st!=='alert'){a.st='alert';a.t=rnd(1.5,3.2)}}
    if(a.sp==='owl'){this.owl(a,dt,d);return}if(a.sp==='squirrel'){this.squirrel(a,dt,d,ear);return}
    a.t-=dt;let sp=0;
    if(a.sp==='bear'&&!a.done){if(d<8&&a.st!=='bluff'&&a.st!=='flee'){a.st='bluff';a.t=2.6;AU.sfx('bear',a.x,1.2,a.z,1);UI.say('',P.crouch?'It has seen you. Back away slowly.':'Too close. Back away slowly.')}
      if(a.st==='bluff'){a.ry+=angDiff(Math.atan2(P.x-a.x,P.z-a.z),a.ry)*Math.min(1,dt*5);if(d>3.2&&a.t<1.5&&a.t>.4){sp=4.6;P.shake=.35}if(a.t<0){a.st='flee';a.t=6;a.done=1;a.ry+=Math.PI}}}
    if(a.st==='flee'){sp=D.run;if(a.t<0){a.st='idle';a.t=2;if(d>38)a.gone=1}}
    else if(a.st==='walk'){sp=D.walk;if(a.t<0){a.st=Math.random()<.6?'graze':'idle';a.t=rnd(2.5,7)}}
    else if(a.st==='alert'){if(a.t<0){a.st='idle';a.t=1.5}}
    else if(a.st!=='bluff'&&a.t<0){if(still){a.t=1}else{a.st='walk';a.t=rnd(2,5);let k=0,best=0;for(let i=0;i<5;i++){const r=rnd(6.28),h=D.hab(a.x+Math.sin(r)*9,a.z+Math.cos(r)*9)+rnd(.2);if(h>best){best=h;k=r}}a.ry=k}}
    a.v+=(sp-a.v)*Math.min(1,dt*7);if(a.v>.05){const o={x:a.x+Math.sin(a.ry)*a.v*dt,z:a.z+Math.cos(a.ry)*a.v*dt};const ox=o.x,oz=o.z;pushOut(o,D.h*.32+.08,H(o.x,o.z)+.1,H(o.x,o.z)+1);if(dist2(o.x,o.z,ox,oz)>.004)a.ry+=(((a.ph*3|0)%2)?1:-1)*dt*5;if(Math.abs(o.z-creekZ(o.x))<2.6&&a.sp!=='raccoon'&&a.sp!=='bear'&&a.st!=='flee')a.ry+=Math.PI*dt*3;a.x=o.x;a.z=o.z}
    a.y+=(H(a.x,a.z)-a.y)*Math.min(1,dt*9);
    const t=Math.floor(a.ph*14)/14,g=A.g,hop=a.sp==='rabbit';g.position.set(a.x,a.y+(hop&&a.v>.2?Math.abs(Math.sin(t*(a.v>3?15:8)))*(.06+a.v*.03):0),a.z);a.rr??=a.ry;a.rr+=angDiff(a.ry,a.rr)*Math.min(1,dt*8);g.rotation.y=a.rr;
    const run=a.v>3,fq=(run?13:7)/Math.sqrt(D.h+.4),am=clamp(a.v*.35,0,run?.85:.5);A.legs.forEach((l,i)=>{const ph=run?(i<2?0:2.2)+(i%2)*.4:(i===0||i===3?0:Math.PI);l.rotation.x=Math.sin(t*fq+ph)*am});
    if(run)A.body.rotation.x=Math.sin(t*fq)*.09;else A.body.rotation.x=a.st==='bluff'&&a.t>1.5?-.55:0;A.body.position.y=A.L+(a.st==='bluff'&&a.t>1.5?.35:0);
    // where the head points
    let hx=Math.sin(t*.8+a.ph*.01)*.06,hy=Math.sin(t*.45)*.4;if(a.st==='graze'){hx=a.sp==='deer'?1.5:.7;hy=Math.sin(t*2)*.1}const look=a.gaze||((a.st==='alert'||a.st==='bluff'||still)?P:null);if(look){hy=clamp(angDiff(Math.atan2(look.x-a.x,look.z-a.z),a.rr),-1.5,1.5);hx=0}
    A.neck.rotation.x+=(hx*.65-A.neck.rotation.x)*Math.min(1,dt*4);A.head.rotation.x=A.neck.rotation.x*(a.st==='graze'?-.15:.3);A.head.rotation.y+=(hy-A.head.rotation.y)*Math.min(1,dt*6);A.tail.rotation.x=a.sp==='fox'?-.35+Math.sin(t*1.4)*.1:a.sp==='deer'&&run?1:0;A.tail.rotation.y=Math.sin(t*1.7)*.2;
    this.eyes(a,d)},
  eyes(a,d){a.A.em.uniforms.emis.value=P.flash&&d<34?1.7:.35},
  owl(a,dt,d){const A=a.A,t=Math.floor(a.ph*12)/12;if(a.st==='flee'){a.py+=dt*2.6;a.x+=Math.sin(a.ry)*dt*7;a.z+=Math.cos(a.ry)*dt*7;A.wing.forEach((w,i)=>w.rotation.z=(i?1:-1)*(1.4+Math.sin(t*16)*.8));A.body.rotation.x=.9;A.g.rotation.y=a.ry;if(d>55)a.gone=1}else{A.wing.forEach((w,i)=>w.rotation.z=0);A.g.rotation.y=a.base??=Math.atan2(P.x-a.x,P.z-a.z);let hy=Math.sin(t*.3)*1.2;if(d<26||a.gaze){const l=a.gaze||P;hy=angDiff(Math.atan2(l.x-a.x,l.z-a.z),a.base)}A.head.rotation.y+=(hy-A.head.rotation.y)*Math.min(1,dt*3);if(!a.br){a.br=mk(b=>{b.cyl('bark',0,-a.py-.6,-.1,.2,.09,a.py+1.6,5);b.box('bark',0,-.2,0,1.1,.09,.1,{seg:9})},A.g)}}
    A.g.position.set(a.x,H(a.x,a.z)+a.py,a.z);a.y=A.g.position.y;if(a.st==='flee'&&a.br){A.g.remove(a.br);ZN.forest.g.add(a.br);a.br.position.copy(A.g.position);a.br.position.y=H(a.x,a.z)+a.py;const b=a.br;a.br=null;G.after(9,()=>ZN.forest.g.remove(b))}this.eyes(a,d)},
  squirrel(a,dt,d,ear){const A=a.A,T=a.tree,r=treeR(T)*(T.v===3?.86:.8)+.06;const behind=Math.atan2(T.x-P.x,T.z-P.z);a.t-=dt;
    if(a.st==='flee'){a.cl+=dt*3;a.ang+=angDiff(behind,a.ang)*dt*2;if(a.t<0){a.st='idle';a.t=6;if(a.cl>5)a.gone=d>14}}else{if(a.t<0){a.t=rnd(1.5,5);a.tg=clamp(a.cl+rnd(-1.2,1.2),1.1,3.8);a.ta=a.ang+rnd(-1.3,1.3);if(Math.cos(a.ta-behind)>.2)a.ta=behind+Math.PI+rnd(-.9,.9)}if(a.tg){a.cl+=(a.tg-a.cl)*dt*1.8;a.ang+=angDiff(a.ta,a.ang)*dt*1.4}}
    if(T.dead||dist2(T.x,T.z,a.tx??=T.x,a.tz??=T.z)>.1){a.gone=1;return}a.x=T.x+Math.sin(a.ang)*r;a.z=T.z+Math.cos(a.ang)*r;a.y=H(T.x,T.z)+a.cl;A.g.position.set(a.x,a.y,a.z);A.g.rotation.set(-1.45,a.ang+Math.PI,0,'YXZ');A.head.rotation.x=-.75;A.tail.rotation.x=.25+Math.sin(a.ph*3)*.15;this.eyes(a,d)}
};

// Is a point on screen (and in front)? m is a margin on normalised device coordinates.
const _v=V3(0,0,0);
function inView(x,y,z,m=1,cam=R.cam){_v.set(x,y,z).project(cam);return _v.z<1&&Math.abs(_v.x)<m&&Math.abs(_v.y)<m+.3}

// ----- The Patron: about 2.8 m tall, limbs a joint too long, seven poses a second. The same model he has worn since the diner. -----
const PT={mode:'off',x:0,z:0,y:0,ry:0,t:0,step:0,mv:0,
  build(){const g=this.g=new THREE.Group();g.visible=false;R.scene.add(g);const D=[.075,.07,.07],SH=[.05,.048,.05],SK=[.2,.185,.17],J=joint;
    this.hip=J(g,0,1.42,0,b=>b.box('lam',0,-.06,0,.27,.16,.17,{c:D}));this.tor=J(this.hip,0,.08,0,b=>b.box('lam',0,0,0,.25,.34,.16,{c:D}));
    this.che=J(this.tor,0,.34,0,b=>{b.box('lam',0,0,0,.34,.3,.19,{c:D});b.box('lam',.02,.26,-.01,.46,.12,.18,{c:SH});b.box('lam',0,.04,.097,.08,.3,.006,{c:[.3,.28,.25]});b.box('lam',0,.02,.101,.03,.27,.006,{c:SH})});
    this.nec=J(this.che,0,.36,0,b=>b.cyl('lam',0,0,0,.055,.05,.24,6,{c:SK}));this.head=J(this.nec,0,.2,.02);
    const Q=new THREE.SphereGeometry(1,14,12),p=Q.attributes.position,uv=Q.attributes.uv,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.setXY(i,.5+x*.485,.5+y*.485);const k=z>-.05?1:0;c.push(k,k,k);if(y<0)p.setX(i,x*(1+y*.16))}Q.setAttribute('color',new THREE.Float32BufferAttribute(c,3));Q.scale(.185,.255,.17);Q.computeVertexNormals();
    const im=new Image(),t=this.faceT=new THREE.Texture(im);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;im.onload=()=>{t.needsUpdate=true};im.src=FACE_SRC;this.im=im;
    this.fm=mat(t,{emis:.5,nofog:.5});const hm=new THREE.Mesh(Q,this.fm);hm.position.y=.21;this.head.add(hm);
    this.arm=[-1,1].map(s=>{const a=J(this.che,s*.25,s>0?.33:.27,0,b=>b.box('lam',0,-.68,0,.085,.7,.095,{c:D}));a.e=J(a,0,-.68,0,b=>{b.box('lam',0,-.62,0,.07,.64,.075,{c:D});b.box('lam',0,-.71,0,.05,.1,.055,{c:SK})});a.h=J(a.e,0,-.7,0,b=>{b.box('lam',0,-.11,0,.085,.12,.035,{c:SK});for(let i=0;i<4;i++)b.box('lam',-.033+i*.022,-.34-(i%2)*.03,0,.014,.25,.016,{c:SK});b.box('lam',.05,-.2,.02,.014,.14,.016,{c:SK})});return a});
    this.leg=[-1,1].map(s=>{const a=J(this.hip,s*.09,0,0,b=>b.box('lam',0,-.72,0,.12,.74,.13,{c:D}));a.e=J(a,0,-.7,0,b=>{b.box('lam',0,-.68,0,.095,.7,.1,{c:D});b.box('lam',0,-.72,.06,.1,.07,.32,{c:SH})});return a})},
  show(x,z,ry,mode='stand'){this.x=x;this.z=z;this.ry=ry??Math.atan2(P.x-x,P.z-z);this.mode=mode;this.g.visible=true;this.mv=0;this.seen=0;this.life=0;this.y=groundAt(x,z);this.lean=0;this.pose(0);return this},
  hide(){this.mode='off';this.g.visible=false;this.mv=0},
  eye(){return V3(this.x,this.y+2.45,this.z)},
  pose(dt,tgt){const g=this.g;this.t+=dt;const T=Math.floor(this.t*7),t=T/7,j=n=>Math.sin(T*12.9+n*7.7)*.012,lean=this.lean||0,mv=this.mv;g.position.set(this.x,this.y,this.z);g.rotation.y=this.ry;
    this.hip.position.y=1.42-(mv?Math.abs(Math.sin(this.step*2.2))*.05:0);this.hip.rotation.z=.05+lean*.35;const w=mv?Math.sin(this.step*2.2):0;
    this.leg.forEach((l,i)=>{const q=i?1:-1;l.rotation.x=q*w*.42-(i?0:.06);l.e.rotation.x=mv?Math.max(0,-q*Math.cos(this.step*2.2))*.6:i?0:.1});this.tor.rotation.set(.09,0,-.06+j(1)+lean*.3);this.che.rotation.set(.13,j(2),.09+j(3));
    this.arm.forEach((a,i)=>{const q=i?1:-1;a.rotation.x=-q*w*.2+.02;a.rotation.z=q*(i?.05:.1)+j(4+i)-(i?0:lean*.9);a.e.rotation.x=i?-.1:-.24;a.h.rotation.x=-.12});
    const c=tgt||R.cam.position,hy=clamp(angDiff(Math.atan2(c.x-this.x,c.z-this.z),this.ry),-2.1,2.1),hx=clamp(Math.atan2(this.y+2.4-c.y,dist2(this.x,this.z,c.x,c.z)),-.4,.8),k=dt?Math.min(1,dt*1.6):1;this.hy=lerp(this.hy||0,hy,k);this.nec.rotation.set(.12,this.hy*.4,.1);this.head.rotation.set(hx*.6-.25,this.hy*.6,-.17+j(6)*1.5)},
  visible(m=1){if(!this.g.visible)return false;const e=this.eye();return inView(e.x,e.y,e.z,m)&&!blocked(R.cam.position,e,true)},
  // Which kind of encounter this is decides how he leaves.
  update(dt){if(this.mode==='off')return;this.life+=dt;const d=dist2(this.x,this.z,P.x,P.z),see=this.visible(1.02),lit=P.flash&&this.visible(.5)&&d<17;if(see)this.seen+=dt;this.mv=0;
    const gone=(glitch=.12)=>{if(glitch)R.glitch=Math.max(R.glitch,glitch);this.hide();FX.dirty=true};
    if(this.mode==='glimpse'){if((this.seen>1.5&&!see)||(lit&&this.seen>.5)||d<9||(this.seen>4.5)||this.life>34)gone(see?.35:0)}
    else if(this.mode==='behind'){if(see&&this.seen>.55){AU.sfx('sting',null,0,0,.4);G.lampFail(1.1);gone(.6)}else if(this.life>11||d>13)gone(0)}
    else if(this.mode==='edge'){if(!P.flash&&this.seen>.2)gone(0);else if(this.seen>1.1||this.life>10)gone(.3)}
    else if(this.mode==='watch'){if(d<11&&see&&this.seen>1.2)gone(.3);else if(!see&&this.seen>2)gone(0);else if(this.life>40)gone(0)}
    else if(this.mode==='stalk'){ // walks only while nobody looks at him
      const safe=G.nearFire(this.x,this.z)<9.5||(W.n==='forest'&&P.y>H(P.x,P.z)+1.6);
      if(this.life>46||d>42||safe&&d<14){if(!see)gone(0);else if(this.seen>6)gone(.3)}
      else if(!see){const v=(S.act>=3?2.5:2.05)*(d>16?1.6:1);this.mv=1;this.step+=v*dt;const a=Math.atan2(P.x-this.x,P.z-this.z);this.ry=a;const o={x:this.x+Math.sin(a)*v*dt,z:this.z+Math.cos(a)*v*dt};if(!safe){pushOut(o,.3,this.y+.1,this.y+2);this.x=o.x;this.z=o.z}this.y=groundAt(this.x,this.z,this.y+.5);this.sd=(this.sd||0)+v*dt;if(this.sd>1.15){this.sd=0;AU.sfx('stepl',this.x,.2,this.z,.8)}if(d<1.5)G.taken()}
      if(this.seen>7){gone(.5)}R.vhsT=Math.max(R.vhsT,clamp(1-d/14,0,.6))}
    else if(this.mode==='still'){} // placed by the story
    if(this.mode!=='off')this.pose(dt)}
};
