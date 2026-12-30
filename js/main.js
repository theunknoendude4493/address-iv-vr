// ===== HUD, menus, input, main loop =====
const IN={mx:0,mz:0,run:false,joy:false,use:false,press:false,keys:{},lock:false,noLock:false,drag:false};
const PAUSING=['pause','settings','controls','inv','read','photo','endings'];
const ENDS={1:['ENDING ONE','Found','You followed the sirens out. The camera in your pocket still has the pictures on it.'],2:['ENDING TWO','Last Photograph','Seven animals. Six torn pages. One more photograph than you took.'],3:['ENDING THREE','Still Lost','12:17 AM. No service.'],4:['TRUE ENDING','The End of Address','All four records closed.']};
const UI={touch:matchMedia('(pointer:coarse)').matches,modal:null,screen:'boot',back:null,fk:1,fd:null,
  show(id,v){$(id).hidden=!v},
  hud(v){this.show('hud',v);if(!v){for(const i of['notify','title','banner','help'])this.show(i,false);$('sub').innerHTML='';$('toast').className=''}},
  setTouch(){this.touch=true;document.body.classList.add('t');this.show('touch',true)},
  open(id,back){if(this.modal)this.show(this.modal,false);if(PH.open&&UI.screen==='game')PH.close();this.modal=id;this.back=back||null;this.show(id,true);IN.use=IN.press=false;releaseHold();ungrab();if(!this.touch)$(id).querySelector('button,input')?.focus({preventScroll:true})},
  close(){const m=this.modal;if(!m)return;this.show(m,false);this.modal=null;if(this.back){const b=this.back;this.back=null;if(b!=='menu')this.open(b);return}if(m==='choose'&&this.onChoose){const f=this.onChoose;this.onChoose=null;f(-1)}if(G.play)grab()},
  closeAll(){this.back=null;if(this.modal){this.show(this.modal,false);this.modal=null}this.onChoose=null},
  obj(){const[h,l]=G.goals(),s=h+l.map(q=>q.join()).join();if(s===this.os)return;const fresh_=this.os!==undefined;this.os=s;$('act').textContent=h;$('objl').innerHTML=l.map(([t,d])=>`<li class="${d?'d':''}">${esc(t)}</li>`).join('');this.wake()},
  wake(){$('obj').classList.remove('q');clearTimeout(this.ot);this.ot=setTimeout(()=>$('obj').classList.add('q'),14000)},
  sub(n,t,d){$('sub').innerHTML=(n?`<b>${esc(n)}</b>`:'')+esc(t);clearTimeout(this.st);this.st=setTimeout(()=>$('sub').innerHTML='',(d||4)*1000)},
  say(n,t){if(!t)return;if(G.talking)return G.after(4,()=>UI.say(n,t));this.sub(n,t,2.4+t.length*.055)},
  sound(t){$('sub').innerHTML=`<i>${esc(t)}</i>`;clearTimeout(this.st);this.st=setTimeout(()=>$('sub').innerHTML='',3500)},
  toast(t){const e=$('toast');e.textContent=t;e.className='on';clearTimeout(this.tt);this.tt=setTimeout(()=>e.className='',3000)},
  notify(a,b){const e=$('notify');e.children[0].textContent=a;e.children[1].textContent=b;e.hidden=false;AU.sfx('low',null,0,0,.4);clearTimeout(this.nt);this.nt=setTimeout(()=>e.hidden=true,4600)},
  title(a,b){const e=$('title');e.hidden=true;void e.offsetWidth;e.children[0].textContent=a;e.children[1].textContent=b;e.hidden=false;clearTimeout(this.xt);this.xt=setTimeout(()=>e.hidden=true,4600)},
  banner(a,b){const e=$('banner');e.innerHTML=`<b>${esc(a)}</b>${esc(b)}`;e.hidden=false;clearTimeout(this.bt);this.bt=setTimeout(()=>e.hidden=true,6500)},
  help(){const t=this.touch;$('help').innerHTML=t?'Left thumb moves, right thumb looks. Pick up sticks, leaves and stones and carry them to the fire pit in the clearing ahead. Your phone has a camera, maps and a browser.':'<b>WASD</b> move, <b>E</b> use or pick up, <b>G</b> drop. <b>F</b> light, <b>P</b> phone, <b>J</b> journal, <b>Tab</b> items. Carry sticks, leaves and stones to the fire pit in the clearing ahead.';this.show('help',true);clearTimeout(this.ht);this.ht=setTimeout(()=>this.show('help',false),17000)},
  saved(){const e=$('save');e.className='on';clearTimeout(this.vt);this.vt=setTimeout(()=>e.className='',1300)},
  held(){const h=P.held;$('heldn').textContent=!h?'':h.k==='branch'?'Fallen branch':`${{stick:'Sticks',leaf:'Dry leaves',stone:'Stones'}[h.k]} ${h.n}/${MAXC[h.k]}`},
  fade(cb,sec=1.4,snd){if(this.fd)return;if(snd)AU.sfx(snd);G.sleep=true;this.fd={t:0,s:sec/2,cb}},
  read(n,t){const e=$('read');e.children[0].textContent=n;e.children[1].textContent=t;AU.sfx('paper');this.open('read')},
  photo(n,src,t){const e=$('photo');e.children[0].textContent=n;e.children[1].src=src;e.children[2].textContent=t;this.open('photo')},
  choose(t,o,cb){$('choose').children[0].textContent=t;$('choose').children[1].innerHTML=o.map((x,i)=>`<button data-o="${i}">${esc(x)}</button>`).join('');this.onChoose=cb;const f=this.modal;this.open('choose')},
  keypad(cb){let s='';const d=()=>$('kp').textContent=[0,1,2,3].map(i=>s[i]||'_').join(' ');d();$('keys').innerHTML=[1,2,3,4,5,6,7,8,9,'C',0].map(k=>`<button data-k="${k}">${k}</button>`).join('');this.kp=k=>{if(k==='C')s='';else if(s.length<4)s+=k;AU.sfx('beep',null,0,0,.5);d();if(s.length===4){if(cb(s))this.close();else{s='';$('kp').textContent='ERROR'}}};this.open('keypad')},
  inv(re){const I=S.inv,a=[],r=(t,b,k)=>a.push(`<div class="it"><span>${t}</span>${b?`<button data-i="${k}">${b}</button>`:''}</div>`);if(I.water)r(`Bottled water x${I.water}`,'Drink','water');if(I.snack)r(`Food x${I.snack}`,'Eat','snack');if(I.pb)r(`Portable charger, ${I.pb} left`,'Charge phone','pb');if(I.match)r(`Matches x${I.match}`);if(I.map)r('Paper trail map','Look','map');if(I.key)r('Key, red tag: STATION 4');if(I.fuse)r('30 amp fuse');if(I.badge)r('Laboratory badge');if(S.f.journal)r('The researcher\'s journal','Read','jr');if(P.held)r('In your arms: '+$('heldn').textContent,'Drop','drop');
    const[h,l]=G.goals();$('invl').innerHTML=(a.join('')||'<p class="dim">Lint, and an apron string.</p>')+`<h3>${esc(h)}</h3><ul>${l.map(([t,d])=>`<li class="${d?'d':''}">${esc(t)}</li>`).join('')}</ul>`;if(!re)this.open('inv')},
  slides(L,cb,cap,last='Put the phone away'){let i=0;const e=$('slides'),im=e.querySelector('img'),p=e.querySelector('p'),b=e.querySelector('button'),d=()=>{im.src=L[i].src;p.textContent=L[i].cap;b.textContent=i===L.length-1?last:'Next photo';e.querySelector('small').textContent=`${cap||''}`;if(L[i].last)R.glitch=.5};d();e.hidden=false;ungrab();b.onclick=()=>{AU.sfx('tap');if(++i>=L.length){e.hidden=true;cb()}else d()};if(!this.touch)b.focus()},
  ending(n){const got=load('address4.ends',[]);if(!got.includes(n)){got.push(n);store('address4.ends',got)}if(n===3){S.t=364;S.f.warned=0;G.cine=null;P.tele(PO.campA.x+2,PO.campA.z+3);store('address4.save',{...S,x:P.x,z:P.z,y:null,held:null})}
    G.play=false;G.cine=null;AU.hush(n===4?.15:0);AU.stopLoops();AU.music(false);this.hud(false);this.screen='end';const e=$('end'),E=ENDS[n];e.className='scr'+(n===4?' tr':'');e.children[0].textContent=n===4?'':E[0];e.children[1].textContent=n===4?'ADDRESS IV: INTO THE WOODS':E[1];e.children[2].innerHTML=n===4?'THE CORRUPTION HAS ENDED.<br>THANK YOU FOR PLAYING.':esc(E[2]);R.fade=0;e.hidden=false;ungrab()},
  menu(){for(const s of['end','off','boot','slides','introph'])this.show(s,false);PH.close();PH.camera(false);this.closeAll();this.hud(false);G.play=false;G.cine=null;G.talking=null;G.timers=[];this.screen='menu';S=menuS();resetWorld();P.x=PO.campA.x;P.z=PO.campA.z;P.y=PO.campA.y;FX.dirty=true;G.mt=0;AU.hush(.6);this.show('menu',true);const e=load('address4.ends',[]);$('ends').textContent=e.length?`Endings found: ${e.length} of 4`:'';$('mCont').disabled=!load('address4.save',null);SHOTS=load('address4.shots',[])}
};
const menuS=()=>{const s=fresh();s.t=60;s.fires.campA={st:5,lf:0,sk:5,lit:1,fuel:90};return s};

// ----- (re)starting: put every movable thing where the state says it is -----
function resetWorld(){enterZone(S.zone==='fac'?'fac':'forest');AN.clear();PT.hide();G.timers=[];G.talking=null;G.cd=30;G.bcd=0;G.busy=false;G.lock=false;G.sleep=false;G.fogging=0;G.fogF=null;G.surge=0;G.mute=0;G.camOn=false;G.out=0;G.roadA=0;UI.fd=null;UI.fk=1;UI.os=undefined;R.glitch=0;R.fade=1;R.cctv=0;R.cam.fov=R.fov;R.cam.updateProjectionMatrix();U.dim.value=1;
  G.uncrowd();for(const t of TREES)if(t.x0!==undefined&&(t.x!==t.x0||t.z!==t.z0))treeMove(t,t.x0,t.z0);if(S.act>=2&&!S.f.purged)for(const k in S.f)if(k.startsWith('cr_'))G.crowd(k.slice(3));seedItems();ITEMS.push(...S.drops);syncPickups();for(const k in JP)delete JP[k];LM.ghost.visible=LM.open.visible=false;LM.ghostL.i=0;LM.me.visible=false;for(const g of LM.sh||[])g.visible=false;LM.pg=0;LM.water.material.uniforms.scroll.value=S.act>=2&&!S.f.purged?-.16:.16;G.setRescue(!!(S.f.called||S.f.purged));AU.stopLoops();AU.music(false);G.siren=6;S.f.calling=0;P.flash=false;P.crouch=false;P.setHeld(S.held||null);AU.hush(1);
  if(W.n==='fac'){syncFac();if(S.f.purge)for(const k in FD)openFD(k,1);if(S.f.met&&!S.f.purge)PT.show(0,2.2,0,'still')}else{G.after(.2,()=>{for(const i in S.pages)JP[i]??=PAGES[i].mk()})}FX.dirty=true}
function startGame(isNew){UI.show('menu',false);UI.screen='game';AU.init();if(isNew){SHOTS=[];saveShots();S=fresh();resetWorld();G.play=true;P.y=H(0,128);intro()}else{S=Object.assign(fresh(),load('address4.save',{}));SHOTS=load('address4.shots',[]);resetWorld();if(S.f.purge&&!S.f.purged)S.f.escape=1;P.tele(S.x,S.z,S.y??undefined,S.yaw);G.play=true;UI.hud(true);UI.fk=0;UI.fd={t:1,s:1,cb(){},half:1};grab()}}

// ----- input -----
const canvas=$('view');
function grab(){if(R.gl.xr.isPresenting||UI.touch||IN.noLock||!G.play||PH.open||G.cine)return;try{const p=canvas.requestPointerLock();p&&p.catch&&p.catch(()=>{IN.noLock=true})}catch(e){IN.noLock=true}}
document.addEventListener('pointerlockerror',()=>IN.noLock=true);
const ungrab=()=>{if(document.pointerLockElement){IN.exp=true;document.exitPointerLock()}};
document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===canvas,ours=!l&&IN.exp;if(!l)IN.exp=false;if(l)IN.noLock=false;if(IN.lock&&!l&&!ours&&G.play&&!UI.modal&&!PH.open&&!G.cine){if(G.camOn)PH.camera(false);UI.open('pause')}IN.lock=l});
addEventListener('mousemove',e=>{if(!G.play||UI.modal||PH.open||UI.touch)return;if(IN.lock||IN.drag){const k=.0023*SET.sens;P.look(clamp(e.movementX,-180,180)*k,clamp(e.movementY,-180,180)*k)}});
canvas.addEventListener('mousedown',e=>{if(UI.touch||!G.play||G.cine)return;if(PH.open){PH.close();return}if(!IN.lock&&!IN.noLock){grab();return}if(IN.lock&&e.button===0){if(G.camOn)PH.shoot();else IN.use=IN.press=true}else if(!IN.lock)IN.drag=true});
addEventListener('mouseup',()=>{if(IN.lock)IN.use=false;IN.drag=false});
addEventListener('wheel',e=>{if(G.camOn)PH.zoom(-e.deltaY)},{passive:true});
addEventListener('contextmenu',e=>e.preventDefault());
const mv=()=>{const k=IN.keys;if(IN.joy)return;IN.mx=(k.KeyD?1:0)-(k.KeyA?1:0);IN.mz=(k.KeyS?1:0)-(k.KeyW?1:0);IN.run=!!(k.ShiftLeft||k.ShiftRight)};
addEventListener('keydown',e=>{const c=e.code;if(UI.screen==='boot'){startBoot();return}if(c==='Tab'&&G.play||(G.play&&!UI.modal&&!PH.open&&/^(Arrow|Space)/.test(c)))e.preventDefault();
  if(UI.modal==='keypad'&&/^(Digit|Numpad)\d$/.test(c)){UI.kp(c.slice(-1));return}
  if(c==='Escape'){if(e.repeat)return;if(PH.open)PH.close();else if(G.camOn)PH.camera(false);else if(UI.modal){if(UI.modal!=='choose')UI.close();else UI.close()}else if(G.play&&!G.cine)UI.open('pause');return}
  if(UI.modal){if(!e.repeat&&((c==='Tab'&&UI.modal==='inv')||(c==='KeyE'&&['read','photo','inv'].includes(UI.modal)))){e.preventDefault();UI.close()}if(UI.modal==='choose'&&/^Digit[1-9]$/.test(c))$('choose').querySelector(`[data-o="${c.slice(-1)-1}"]`)?.click();return}
  if(!G.play||e.repeat||G.cine)return;
  if(PH.open){if(c==='KeyP'||c==='KeyJ')PH.close();else if(c==='Backspace')PH.back();else if(c==='KeyF')P.toggleFlash();return}
  IN.keys[c]=true;mv();
  if(c==='KeyE'||c==='Space'){if(G.camOn)PH.shoot();else IN.use=IN.press=true}else if(c==='KeyF')P.toggleFlash();else if(c==='KeyC')P.crouch=!P.crouch;else if(c==='KeyG'||c==='KeyQ')drop();else if(c==='KeyP')G.camOn?PH.camera(false):PH.show();else if(c==='KeyJ')PH.show('journal');else if(c==='KeyM')PH.show('maps');else if(c==='KeyV')PH.camera(!G.camOn);else if(c==='Tab')UI.inv();else if(G.camOn&&(c==='Equal'||c==='Minus'))PH.zoom(c==='Equal'?1:-1)});
addEventListener('keyup',e=>{IN.keys[e.code]=false;mv();if(e.code==='KeyE'||e.code==='Space')IN.use=false});
addEventListener('blur',()=>{IN.keys={};mv();IN.use=false});
// touch: left side moves (the stick re-centres under your thumb), right side looks
const TS={move:null,look:null};
addEventListener('touchstart',()=>{if(!UI.touch)UI.setTouch()},{passive:true});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!G.play||UI.modal||G.cine)return;if(PH.open){PH.close();return}if(!UI.touch)UI.setTouch();e.preventDefault();canvas.setPointerCapture?.(e.pointerId);
  if(e.clientX<innerWidth*.42&&TS.move===null){TS.move=e.pointerId;TS.x=e.clientX;TS.y=e.clientY;IN.joy=true;const s=$('stick').style;s.left=e.clientX-64+'px';s.bottom='auto';s.top=e.clientY-64+'px'}else if(TS.look===null){TS.look=e.pointerId;TS.lx=e.clientX;TS.ly=e.clientY}});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===TS.move){let x=(e.clientX-TS.x)/54,y=(e.clientY-TS.y)/54;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}IN.mx=l<.14?0:x;IN.mz=l<.14?0:y;$('stick').firstElementChild.style.transform=`translate(${x*46}px,${y*46}px)`}
  else if(e.pointerId===TS.look){const k=.0062*SET.tsens;P.look((e.clientX-TS.lx)*k,(e.clientY-TS.ly)*k);TS.lx=e.clientX;TS.ly=e.clientY}});
const tend=e=>{if(e.pointerId===TS.move){TS.move=null;IN.joy=false;IN.mx=IN.mz=0;$('stick').removeAttribute('style');$('stick').firstElementChild.style.transform=''}else if(e.pointerId===TS.look)TS.look=null};
canvas.addEventListener('pointerup',tend);canvas.addEventListener('pointercancel',tend);
const tb=(id,dn,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(UI.modal||!G.play||G.cine)return;b.classList.add('on');dn()});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');up&&up()})};
tb('bUse',()=>{if(G.camOn)PH.shoot();else IN.use=IN.press=true},()=>IN.use=false);tb('bPick',()=>{if(TG?.item||TG?.i?.small)IN.press=true;else UI.toast('Nothing to pick up here.')});tb('bDrop',()=>drop());tb('bCr',()=>{P.crouch=!P.crouch;$('bCr').classList.toggle('lit',P.crouch)});tb('bRun',()=>{IN.run=!IN.run;$('bRun').classList.toggle('lit',IN.run)});tb('bFl',()=>P.toggleFlash());tb('bPh',()=>G.camOn?PH.camera(false):PH.toggle());tb('bInv',()=>UI.inv());tb('bPause',()=>UI.open('pause'));
tb('fshut',()=>PH.shoot());tb('fin',()=>PH.zoom(1));tb('fout',()=>PH.zoom(-1));tb('fx',()=>PH.camera(false));
document.addEventListener('gesturestart',e=>e.preventDefault());

const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement),fsLabel=t=>document.querySelectorAll('[data-a=full]').forEach(b=>b.textContent=t||(fsOn()?'Exit full screen':'Full screen'));
async function toggleFull(){const e=document.documentElement;try{if(fsOn()){await(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}await(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'});if(UI.touch)screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch(x){fsLabel('Full screen not available here');setTimeout(()=>fsLabel(),2600)}}
for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>{fsLabel();resizeR()});

// ----- menus -----
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#phone'))return;if(b.closest('.mod,.scr'))AU.sfx('tap');const D=b.dataset,A=D.a;
  if(A==='full')toggleFull();else if(A==='resume'||A==='back')UI.close();else if(A==='settings')UI.open('settings','pause');else if(A==='controls')UI.open('controls','pause');else if(A==='retry'){UI.closeAll();startGame(false)}else if(A==='quit'){save(1);UI.menu()}
  if(D.o!==undefined&&UI.modal==='choose'){const f=UI.onChoose;UI.onChoose=null;UI.close();f(+D.o)}if(D.k!==undefined)UI.kp(D.k);
  if(D.i&&UI.modal==='inv'){const I=S.inv;if(D.i==='water'){I.water--;S.cap=100;S.sta=100;AU.sfx('drink');UI.toast('Cold, and clean. You can run properly again.')}else if(D.i==='snack'){I.snack--;S.cap=Math.min(100,S.cap+30);S.warm=Math.min(100,S.warm+14);UI.toast('A little warmth comes back.')}else if(D.i==='pb'){I.pb--;S.bat=Math.min(100,S.bat+45);AU.sfx('good');UI.toast(`Battery ${Math.ceil(S.bat)}%.`)}else if(D.i==='map'){UI.close();PH.show('maps');return}else if(D.i==='jr'){UI.close();PH.show('journal','notes');journalPhotos();return}else if(D.i==='drop'){UI.close();drop();return}UI.inv(true)}});
const sureNew=()=>{const b=$('mNew');if(load('address4.save',null)&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Erase this night and start over?';setTimeout(()=>{delete b.dataset.sure;b.textContent='New Game'},3500);return}delete b.dataset.sure;b.textContent='New Game';startGame(true)};
$('mNew').onclick=sureNew;$('mCont').onclick=()=>startGame(false);$('mSet').onclick=()=>UI.open('settings','menu');
const fromMenu=(app)=>{const m=S;S=Object.assign(fresh(),load('address4.save',{}));S.bat=Math.max(S.bat,1);G.phoneClosed=()=>{S=m;G.phoneClosed=null;$('menu').hidden=UI.screen!=='menu'};$('menu').hidden=true;PH.show(app)};
$('mJr').onclick=()=>fromMenu('journal');$('mGal').onclick=()=>fromMenu('gallery');
$('mEnd').onclick=()=>{const g=load('address4.ends',[]);$('endl').innerHTML=[1,2,3,4].map(n=>`<div class="en ${g.includes(n)?'':'no'}"><b>${g.includes(n)?ENDS[n][1]:'Not found'}</b><small>${ENDS[n][0]}. ${g.includes(n)?ENDS[n][2]:['','Tell somebody where you are, then go to them.','Every animal, every torn page, then the road.','Survive the night, but tell nobody.','Everything the forest is hiding, and the place under it.'][n]}</small></div>`).join('');UI.open('endings','menu')};
$('mQuit').onclick=()=>{UI.show('menu',false);AU.hush(0);UI.screen='off';UI.show('off',true)};$('oBack').onclick=()=>UI.menu();$('eMenu').onclick=()=>UI.menu();
try{Object.assign(SET,matchMedia('(prefers-reduced-motion:reduce)').matches?{flicker:true,vhs:.4}:{},load('address4.set',{}))}catch(e){}
const applySet=()=>{AU.setVol(SET.vol);R.bright=SET.bright*1.22;R.vhsScale=SET.vhs*(SET.flicker?.35:1);if(R.h!==+SET.res){R.h=+SET.res;resizeR()}};
for(const[i,k]of[['sSens','sens'],['sTsens','tsens'],['sVol','vol'],['sBright','bright'],['sVhs','vhs'],['sRes','res'],['sNight','night']]){$(i).value=SET[k];$(i).oninput=()=>{SET[k]=+$(i).value;applySet();saveSet()}}
for(const[i,k]of[['sFlicker','flicker'],['sInvert','invert']]){$(i).checked=SET[k];$(i).onchange=()=>{SET[k]=$(i).checked;applySet();saveSet()}}

// ----- picking up, dropping, aiming, using -----
function takeItem(o){const h=P.held;if(h&&(h.k!==o.k||h.n>=MAXC[o.k]))return;S.taken[o.id]=1;const di=S.drops.indexOf(o);if(di>=0){S.drops.splice(di,1);ITEMS.splice(ITEMS.indexOf(o),1);delete S.taken[o.id]}P.setHeld({k:o.k,n:(h?.n||0)+1});AU.sfx(o.k==='stone'?'stone':o.k==='leaf'?'rustle':'wood',null,0,0,.5);FX.dirty=true}
function drop(){const h=P.held;if(!h||W.n!=='forest'){if(!h)UI.toast('Your hands are empty.');return}for(let i=0;i<h.n;i++){const a=P.yaw+Math.PI+(i-(h.n-1)/2)*.35,o={id:'d'+(S.dn=(S.dn||0)+1),k:h.k,x:P.x+Math.sin(a)*1.1,z:P.z+Math.cos(a)*1.1,ry:rnd(6.28),y:P.y+.3};S.drops.push(o);ITEMS.push(o)}P.setHeld(null);AU.sfx('wood');FX.dirty=true}
let TG=null,HOLD=null;
function releaseHold(){if(!HOLD)return;const h=HOLD;HOLD=null;h.L&&h.L.set(0);$('ring').className=''}
const ISZ={stick:[.95,.3,.95],branch:[1.7,.35,1.7],leaf:[.85,.3,.85],stone:[.45,.35,.45]},INAME={stick:'Pick up stick',branch:'Drag the fallen branch',leaf:'Gather dry leaves',stone:'Pick up stone'};
const walled=(e,d,t)=>{for(let q=.15;q<t-.32;q+=.12){const x=e.x+d.x*q,y=e.y+d.y*q,z=e.z+d.z*q;for(const c of W.col)if(c.on&&!c.soft&&c.y1-c.y0>1.9&&y>c.y0&&y<c.y1&&inBox(c,x,z))return true}return false};
let AIM=null;                                        // headset: {o,d}, the ray of the hand that is reaching
function aim(){let best=null,bs=9;const e=AIM?AIM.o:R.cam.position,d=AIM?AIM.d:P.dir(),R3=2.75,m=UI.touch?.1:.04;
  for(const i of W.ia){if(!i.on)continue;const dx=i.p.x-e.x,dz=i.p.z-e.z;if(dx*dx+dz*dz>14)continue;const t=rayBox(e,d,i.p,i.s,m+(i.small?.06:0),R3);if(t<0)continue;const sc=t-(i.small?.4:0);if(sc>=bs)continue;const l=i.label();if(!l||walled(e,d,t))continue;bs=sc+(l[0]==='!'?.35:0);best={i,l}}
  if(W.n==='forest'&&(!best||best.l[0]==='!'))for(const o of ITEMS){if(Math.abs(o.x-e.x)>3||Math.abs(o.z-e.z)>3||S.taken[o.id])continue;const p={x:o.x,y:groundAt(o.x,o.z,o.y??99)+.1,z:o.z};const t=rayBox(e,d,p,ISZ[o.k],m,3.2);if(t<0||t>=bs)continue;const h=P.held,full=h&&(h.k!==o.k||h.n>=MAXC[o.k]);bs=t+.1;best={i:{use:()=>takeItem(o)},l:full?'!'+(h.k===o.k?'You cannot carry any more':'Your arms are full'):INAME[o.k],item:o}}
  TG=best?{i:best.i,l:best.l,item:best.item}:null;const p=$('prompt');if(!best)p.hidden=true;else{const inf=best.l[0]==='!';p.hidden=false;p.className=inf?'i':'';const h=inf?esc(best.l.slice(1)):(UI.touch?'':'<kbd>E</kbd>')+esc(best.l);if(p._h!==h){p._h=h;$('ptext').innerHTML=h}}
  if(IN.press){IN.press=false;if(TG&&TG.l[0]!=='!'){const h=TG.i.hold&&TG.i.hold();if(h){HOLD={...h,i:TG.i,q:0};h.start&&h.start();if(h.loop){HOLD.L=AU.loop(h.loop);HOLD.L.set(.35)}$('ring').className='on'}else if(TG.i.use)TG.i.use()}}}
function holdTick(dt){const h=HOLD;if(!h)return;if(!IN.use||TG?.i!==h.i){releaseHold();return}h.q+=dt;$('ring').style.setProperty('--k',Math.min(1,h.q/h.t)*100+'%');if(h.q>=h.t){releaseHold();IN.use=false;h.fin()}}

// ----- loop -----
let last=0,hudT=0;
function step(dt){
  U.time.value+=dt;const paused=PAUSING.includes(UI.modal);
  if(UI.fd){const f=UI.fd;f.t+=dt;if(!f.half){UI.fk=1-clamp(f.t/f.s,0,1);if(f.t>=f.s+.15){f.half=1;f.t=0;f.cb()}}else{UI.fk=clamp(f.t/f.s,0,1);if(f.t>=f.s){UI.fd=null;UI.fk=1}if(f.t>.1)G.sleep=false}}
  if(G.play&&!paused){
    if(G.cine){G.cine(dt);if(G.play){G.update(dt)}}
    else{if(!PH.open&&!UI.modal){const k=G.camOn?1/G.zoom:1;if(IN.keys.ArrowLeft)P.look(-dt*1.9*k/k,0);if(IN.keys.ArrowRight)P.look(dt*1.9,0);if(IN.keys.ArrowUp)P.look(0,-dt*1.4);if(IN.keys.ArrowDown)P.look(0,dt*1.4)}
      P.update(dt);G.update(dt);if(G.play&&!UI.modal&&!PH.open&&!G.cine&&!G.camOn&&!G.sleep){aim();holdTick(dt)}else{releaseHold();TG=null;IN.press=false;$('prompt').hidden=true}}
    if(G.camOn){const f=2*Math.atan(Math.tan(R.fov*Math.PI/360)/G.zoom)*180/Math.PI;R.cam.fov+=(f-R.cam.fov)*Math.min(1,dt*9);R.cam.updateProjectionMatrix();R.gain=S.f.dawn||S.f.purged?1.6+(1-G.day)*2:P.flash?1.7:3.4}
    if(W.n==='forest')updateFires(dt,G.cine?0:dt*345/(SET.night*60));
    G.ambience(dt);
    if((hudT-=dt)<0){hudT=.25;$('time').textContent=S.zone==='fac'||W.n==='fac'?'12:17 AM':clockStr();if(!G.cine)UI.obj();$('bat').firstElementChild.style.width=S.bat+'%';$('bat').className=S.bat<15?'lo':'';$('warm').firstElementChild.style.width=S.warm+'%';$('warm').className=S.warm<30?'lo':'';$('sta').firstElementChild.style.width=S.sta+'%';$('sta').style.opacity=S.sta<S.cap-1?1:.25;$('fbat').textContent=Math.ceil(S.bat)+'%  '+clockStr();if(PH.open){PH.bar();if(PH.app==='maps')PH.map()}}
    AU.listen(R.cam.position,G.cine?Math.atan2(-R.cam.matrixWorld.elements[8]*-1,R.cam.matrixWorld.elements[10]):P.yaw);
  }else if(UI.screen==='menu'){G.mt+=dt;const t=G.mt,F=FS_.campA,a=5.1+Math.sin(t*.05)*.75;R.fade=clamp(t/2,0,1);const x=F.x+Math.sin(a)*6.4,z=F.z+Math.cos(a)*6.4;P.yaw=a;cineLook(R.cam,x,H(x,z)+1.25+Math.sin(t*.2)*.1,z,F.x-Math.cos(a)*2.6,F.y+1.9,F.z+Math.sin(a)*2.6);S.fires.campA.fuel=80;G.ambience(dt);updateFires(dt,0);R.vhsT=.1;
    const w=t%26;if(w>15&&w<21){if(!PT.g.visible){const b=a+Math.PI+.5,o=clearSpot(F.x+Math.sin(b)*13,F.z+Math.cos(b)*13);PT.show(o.x,o.z,undefined,'still')}PT.pose(dt)}else if(PT.g.visible)PT.hide();AU.listen(R.cam.position,a)}
  AU.tick();R.vhs+=((R.vhsT||0)-R.vhs)*Math.min(1,dt*3);R.glitch=Math.max(0,R.glitch-dt*1.2);if(SET.flicker)R.glitch=Math.min(R.glitch,.12)}
function draw(){if(['boot','off','end'].includes(UI.screen))return;const f=R.fade;R.fade=f*UI.fk;renderFrame(R.cam,G.play&&!G.cine&&!G.camOn);R.fade=f}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(window.__test||R.gl.xr.isPresenting)return;step(dt);draw()}
document.addEventListener('visibilitychange',()=>{if(R.gl?.xr.isPresenting)return;if(document.hidden){if(G.play&&!UI.modal&&!G.cine){save(1);UI.open('pause')}AU.ctx?.suspend?.()}else AU.ctx?.resume?.()});

function logo(){const c=$('logo'),g=c.getContext('2d'),f='"IM Fell English SC",Georgia,serif';g.clearRect(0,0,360,120);g.textBaseline='alphabetic';const D=(t,s,x,y,col)=>{g.font=s+'px '+f;g.fillStyle='#000';g.fillText(t,x+2,y+2);g.fillStyle=col;g.fillText(t,x,y)};g.font='62px '+f;const z=Math.min(62,Math.floor(62*350/g.measureText('ADDRESS IV').width));D('ADDRESS IV',z,2,56,'#ece3c8');D('Into the Woods',36,4,96,'#8fae7c');
  const d=g.getImageData(0,0,360,120);for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]>110?255:0;g.putImageData(d,0,0);g.fillStyle='#ece3c8';g.globalCompositeOperation='destination-out';for(let i=0;i<9;i++){const x=20+i*41,h=14+(i*37%22);g.beginPath();g.moveTo(x,60);g.lineTo(x+3,60-h);g.lineTo(x+6,60);g.fill()}g.globalCompositeOperation='source-over'}
let ready=false;
function startBoot(){if(!ready||UI.screen!=='boot')return;AU.init();UI.menu()}
$('boot').addEventListener('click',startBoot);
(async()=>{try{await Promise.race([Promise.all([document.fonts.load('20px VT323'),document.fonts.load('46px Yellowtail'),document.fonts.load('60px "IM Fell English SC"')]),new Promise(r=>setTimeout(r,3500))])}catch(e){}
  const say=t=>{$('bmsg').textContent=t;return new Promise(r=>setTimeout(r,30))};
  try{makeTextures();initRenderer(canvas);PT.build();await say('Growing the forest');buildForest();NTREE=TREES.length;for(const t of TREES){t.x0=t.x;t.z0=t.z}
    // two things that should not be out here
    const z=ZN.forest;LM.ghost=mk(b=>{b.cyl('metal',0,-.3,0,.1,.07,5.9,6,{c:[.4,.4,.42]});b.box('metal',0,5.5,.6,.1,.1,1.4,{c:[.4,.4,.42]})},z.g);const gl=plane(TX.white,.6,.2,{emis:1.7,tint:[1,.85,.55],nofog:.9,double:1});gl.position.set(0,5.4,1.2);LM.ghost.add(gl);LM.ghost.visible=false;LM.ghostL={x:0,y:0,z:0,c:[1,.75,.42],i:0,r:17,on:true};z.lights.push(LM.ghostL);
    LM.open=plane(sign(64,28,null,[['OPEN',26,32,15,'#ff5a48','"Yellowtail",cursive']]),1.7,.75,{emis:1.6,nofog:.85,double:1});LM.open.visible=false;z.g.add(LM.open);
    AN.build();await say('Digging underneath it');buildFac();buildHouse();S=menuS();resetWorld()}catch(e){$('bmsg').textContent='This game needs WebGL.';$('bnote').textContent='Your browser could not start 3D graphics. Try another browser, or turn on hardware acceleration.';console.error(e);return}
  if(UI.touch)UI.setTouch();applySet();logo();ready=true;$('bmsg').textContent=UI.touch?'Tap to enter the woods':'Click to enter the woods';$('boot').classList.add('go');requestAnimationFrame(loop)})();
