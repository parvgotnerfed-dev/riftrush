import {dt,angle,clamp,cos,sin,hypot,dist,sight,guns,maps,modes,levels,empty,key,weapons,family} from './arena.mjs?v=5'
import {start,step} from './match.mjs?v=5'
import {Room,clean} from './rooms.mjs?v=5'
import {Sound} from './audio.mjs?v=5'
import {Hud,board} from './hud.mjs?v=5'
import {icon,btn,panel,actions,lv,setup,loadout,options,help} from './ui.mjs?v=5'
const $=id=>document.getElementById(id),home=$('home'),sheet=$('sheet'),hud=new Hud($('hud'))
let score=document.createElement('div');score.id='score';score.hidden=true;document.body.append(score)
const stored=k=>{try{return JSON.parse(localStorage.getItem('rr1'+k)||'{}')}catch{return {}}}
const person={name:'Runner',kit:0,skin:0,optic:0,xp:0,matches:0,wins:0,kills:0,hs:0,best:0,deaths:0,...stored('profile')}
person.name=clean(person.name)
Object.assign(person,weapons(person))
let editSlot="kit"
const opt={touch:matchMedia('(pointer: coarse)').matches,motion:!matchMedia('(prefers-reduced-motion:reduce)').matches,sens:92,music:false,volume:72,muted:false,assist:true,vibrate:true,fov:76,auto:true,fps:false,...stored('options')}
let config={mode:0,map:0,size:4,diff:1,length:1,...stored('config5')}
let offlineSize=config.size||4
let audio=new Sound(opt),room=null,g=null,view=null,screenName='',returnTo='',hostSetup=false,invite='',loading=false,toastTimer,paused=false,finished=false,me=0
let viewModule=import('./view.mjs?v=5').catch(()=>null)
function save(){try{for(let [k,v] of Object.entries({profile:person,options:opt,config5:{...config,size:offlineSize}}))localStorage.setItem('rr1'+k,JSON.stringify(v))}catch{}}
function buzz(n){if(opt.touch&&opt.vibrate)navigator.vibrate?.(n)}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
function title(){
 $('buttons').innerHTML=btn('solo','Play vs bots','big hot','play')+btn('friends','Multiplayer','big','group')
 $('profile').innerHTML=icon('rank')+'<strong>'+person.name+'</strong>'+icon('edit')
 $('tools').innerHTML=btn('settings','','tool','settings','aria-label="Settings"')
 document.body.classList.toggle('mobile',opt.touch)
}
$('pause').innerHTML=icon('pause')
function show(k,html,keep=false){
 let y=keep?sheet.scrollTop:0
 screenName=k;sheet.hidden=!k;sheet.innerHTML=html||'';sheet.scrollTop=y
}
function own(){return g?.players.find(p=>p.id===me)}
function stats(items){return '<div class="stats">'+items.map(([a,b])=>'<div><strong class="stat">'+b+'</strong><small>'+a+'</small></div>').join('')+'</div>'}
function configScreen(keep=false){show('setup',setup(config,hostSetup),keep)}
function friends(){
 show('friends',panel('Multiplayer','<p>Private matches for up to 8 friends. Bots are off by default.</p>'+actions(btn('loadout','Loadout','alt','kit'),btn('host','Create room','primary','group'))+'<label>Room code</label><div class="row"><input id="code" maxlength="5" autocomplete="off" placeholder="ABCDE" style="text-transform:uppercase;letter-spacing:5px" value="'+invite+'">'+btn('join','Join','alt','next')+'</div><p style="margin-top:18px">Uses direct browser connections. Keep the host tab open and active.</p>'))
}
function lobby(){
 if(!room||g)return
 let c=room.config,n=room.roster.length,host=room.host,total=Math.max(c.size,n)
 show('lobby',panel('Private room','<div class="option"><div><small>ROOM CODE</small><div class="code">'+room.code+'</div></div>'+btn('copy','Copy invite','alt')+'</div><p style="margin:12px 0">'+maps[c.map]+' · '+modes[c.mode]+' · '+total+' runners'+(total>n?' · '+levels[c.diff]+' bots':'')+'</p>'+room.roster.map((q,j)=>'<div class="option">'+q.name+(q.id===me?' (you)':'')+'<small>'+(j?'READY':'HOST')+'</small></div>').join('')+(total>n?'<div class="option">Bot fill <b>+'+(total-n)+'</b></div>':'')+actions(btn('leave','Leave'),host?btn('launch','Start match','primary','play',total<2?'disabled':''):'<p>Waiting for the host to start…</p>')+(host&&total<2?'<p>Invite a friend to begin.</p>':''),false,'leave'))
}
function connect(code){
 if(!window.Peer){toast('The room service did not load. Reload and try again.');return}
 room?.close()
 show('connecting',panel('Connecting','<p>Opening a private connection…</p>'+actions(btn('leave','Cancel')),false,'leave'))
 try{
 room=new Room(code,person,{...config},{
  lobby(){me=room.id;lobby()},notice:toast,
  stage(msg){if(screenName==='connecting')sheet.querySelector('p').textContent=msg},
  fail(msg){quit();toast(msg)},
  drop(id){
   let p=g?.players.find(p=>p.id===id)
   if(!p||g.over)return
   if(g.config.size){p.bot=true;toast(p.name+' left. A bot took over.');return}
   g.players=g.players.filter(q=>q!==p)
   g.bombs=g.bombs.filter(b=>b.id!==id)
   toast(p.name+' left.')
   if(new Set(g.players.map(q=>q.team)).size<2){
    g.over=true;g.winner=-1
    room.sync(g,[]);finish()
   }
  },
  begin(game){room.game=game;me=room.id;begin(game)},
  events(list){if(g&&!loading)events(list)},
  end(){if(g)finish()}
 })
 }catch(e){quit();toast('WebRTC unavailable. Use a current browser for multiplayer.')}
}
function finish(){
 if(!g||finished)return
 finished=true;paused=false;audio.playing=false;release();document.body.classList.remove('running')
 let p=own(),won=g.winner===(g.team?p.team:p.id),xp=50+p.k*35+p.heads*15+(won?150:0)
 person.xp+=xp;person.matches++;person.kills+=p.k;person.deaths+=p.d;person.hs+=p.heads;person.best=Math.max(person.best,p.best)
 if(won)person.wins++
 save();audio.play(won?'win':'loss')
 show('results',panel(g.winner===-1?'Draw':won?'Victory':'Defeat','<p>'+maps[g.config.map]+' · '+modes[g.config.mode]+(g.team?' &nbsp; '+g.score.join(' – '):'')+' &nbsp; / &nbsp; <b class="tag">+'+xp+' XP</b></p>'+stats([['Eliminations',p.k],['Accuracy',Math.round(100*p.hits/(p.shots||1))+'%'],['Best streak',p.best]])+board(g,me)+actions(btn('leave','Main menu'),room&&!room.host?'<p>Waiting for the host to rematch…</p>':btn('rematch','Rematch','primary','play')),true,'leave'))
}
function quit(){
 room?.close();room=null;g=null;me=0;loading=false;finished=false;paused=false;release()
 document.body.classList.remove('running');home.hidden=false;audio.playing=false;show('');title()
 if(location.search)history.replaceState(null,'',location.pathname)
}
function release(){clearInput();score.hidden=true;if(document.pointerLockElement)document.exitPointerLock()}
function pause(){
 if(!g||finished||loading)return
 paused=true;release();document.body.classList.remove('running')
 show('pause',panel(room?'Match menu':'Paused','<p>'+maps[g.config.map]+' · '+modes[g.config.mode]+(room?' · Match continues online':'')+'</p>'+board(g,me)+actions(btn('settings','Settings'),btn('help','Controls'))+actions(btn('confirm','Leave'),btn('resume','Resume','primary','play')),true,'resume'))
}
function resume(){if(!g||finished)return;paused=false;show('');document.body.classList.add('running');focusGame()}
async function full(force=false){
 try{
  if(force&&document.fullscreenElement)return document.exitFullscreen()
  if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})
  if(opt.touch)try{await screen.orientation.lock('landscape')}catch{}
 }catch{if(force)toast('Fullscreen is unavailable in this browser.')}
}
function focusGame(){
 if(opt.touch){full();return}
 if(!document.pointerLockElement)try{$('world').requestPointerLock()?.catch(()=>{})}catch{}
}
function back(){
 if(screenName==='setup'&&hostSetup)return friends()
 if(['settings','help'].includes(screenName)&&paused)return pause()
 if(screenName==='loadout'){
  if(returnTo==='setup')return configScreen()
  if(returnTo==='friends')return friends()
  if(returnTo==='career')return click('career')
 }
 if(screenName==='help')return click('settings')
 if(screenName==='career')return click('profile')
 if(['connecting','lobby','results'].includes(screenName))return quit()
 if(screenName==='confirm')return pause()
 if(screenName==='pause')return resume()
 if(!loading)show('')
}
function click(action){
 let [k,val]=action.split(':'),n=Number(val)
 switch(k){
 case 'back':back();break
 case 'profile':show(k,panel('Callsign','<label>Player name</label><input id="name" maxlength="14" autocomplete="off" value="'+person.name+'">'+actions(btn('career','Career','alt','cup'),btn('save','Save','primary'))));$('name').select();break
 case 'save':person.name=clean($('name').value);save();title();show('');break
 case 'solo':case 'host':
  hostSetup=k==='host';config.size=hostSetup?0:offlineSize
  if(opt.touch)full();configScreen();break
 case 'style':if(+(config.mode===1||config.mode===2)!==n)config.mode=n;save();configScreen(true);break
 case 'map':config[k]=n;save();configScreen(true);break
 case 'friends':friends();break
 case 'create':connect('');break
 case 'join':{
  let code=$('code').value.toUpperCase().trim()
  if(!/^[A-Z0-9]{5}$/.test(code))return toast('Enter the five-character room code.')
  connect(code);break
 }
 case 'copy':{
  let url=location.href.split(/[?#]/)[0]+'?room='+room.code
  navigator.clipboard?.writeText(url).then(()=>toast('Invite link copied.')).catch(()=>toast('Share code '+room.code));break
 }
 case 'start':case 'rematch':case 'launch':
  if(loading)return
  if(room&&room.roster.length<2&&!room.config.size){g=null;lobby();break}
  focusGame();if(room)room.launch();else begin(start({...config},[{...person,id:0}]));break
 case 'pause':pause();break
 case 'resume':resume();break
 case 'confirm':show(k,panel('Leave match?','<p>'+(room?.host?'This will end the match for everyone.':'Progress for this match will be lost.')+'</p>'+actions(btn('pause','Cancel'),btn('leave','Leave match','primary'))));break
 case 'leave':quit();break
 case 'loadout':returnTo=screenName;editSlot='kit';show(k,loadout(person,editSlot));break
 case 'slot':editSlot=val;show('loadout',loadout(person,editSlot),true);break
 case 'kit':case 'skin':case 'optic':
  if(k==='skin'&&n>lv(person.xp))return toast('Unlock this finish at level '+n+'.')
  if(k==='kit'){
   let other=editSlot==='kit'?'second':'kit'
   if(person[other]===n)person[other]=person[editSlot]
   k=editSlot
  }
  person[k]=n;show('loadout',loadout(person,editSlot),true);save();break
 case 'career':
  show(k,panel('Career','<p>'+person.name+' &nbsp; / &nbsp; Level '+lv(person.xp)+' · '+person.xp%500+' / 500 XP</p>'+stats([['Matches',person.matches],['Wins',person.wins],['K / D',(person.kills/Math.max(person.deaths,1)).toFixed(2)],['Eliminations',person.kills],['Headshots',person.hs],['Best streak',person.best]])+'<p>Saved on this device. Each finished match grants XP. Earn more for wins, eliminations and headshots.</p>'+actions(btn('loadout','Loadout','primary','kit'))));break
 case 'volume':opt.muted=!opt.muted;audio.volume();title();save();click("settings");break
 case 'full':full(true);break
 case 'help':show(k,help(opt.touch));break
 case 'settings':show(k,options(opt,opt.touch),screenName==='settings');break
 case 'toggle':
  opt[val]=!opt[val]
  if(val==='music'&&opt.music){opt.muted=false;audio.volume()}
  click('settings');title();save();break
 }
}
document.addEventListener('pointerdown',()=>audio.wake(),{capture:true})
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-do]')
 if(b){audio.wake();audio.play('click');click(b.dataset.do)}
 else if(e.target===sheet)back()
})
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('button')&&!e.target.closest('button').contains(e.relatedTarget))audio.play('hover')})
document.addEventListener('change',e=>{let k=e.target.dataset.key;if(k){config[k]=+e.target.value;if(!hostSetup)offlineSize=config.size;save();if(k==='mode'||k==='size')configScreen(true)}})
document.addEventListener('input',e=>{let o=e.target,k=o.dataset.opt;if(k){opt[k]=+o.value;o.parentNode.querySelector('b').textContent=o.value;if(k==='volume'){opt.muted=false;audio.volume();sheet.querySelector('[data-do=volume] span').textContent='Mute'}save()}})
let keys=new Set(),controls=empty(),seq=0,joy={x:0,z:0},pointers=new Map(),mouse=false,clickShot=false,lastLife=0,acc=0,prev=0,fps=60,networkEvents=[],lastShot=0,lastCount=-10,stepAt={},lowAt=0,wasLocked=false
function clearInput(){
 let y=controls.yaw,v=controls.pitch
 keys.clear();controls=empty();controls.yaw=y;controls.pitch=v;joy={x:0,z:0};mouse=clickShot=false;pointers.clear()
 for(let el of document.querySelectorAll('#touch .on'))el.classList.remove('on')
 if($('knob'))$('knob').style.transform=''
}
function active(){return g&&!paused&&!finished&&!loading}
function turn(dx,dy,touch=false){
 let rate=opt.sens*(touch?.000044:.000024)*(controls.aim?[.51,.46,.29,.19][own()?.optic||0]:1)
 if(controls.aim&&family[own()?.weapon]===3&&!own().optic)rate*=.5
 controls.yaw=angle(controls.yaw+dx*rate);controls.pitch=clamp(controls.pitch-dy*rate,-1.42,1.42)
}
function setAim(on){controls.aim=on;document.querySelector('[data-t="aim"]')?.classList.toggle('on',on)}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.repeat){if(screenName)back();else if(active())pause();return}
 if(e.target.tagName==='INPUT'){if(e.key==='Enter'&&['name','code'].includes(e.target.id))click(e.target.id==='name'?'save':'join');return}
 if(!active())return
 if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code);audio.wake()
 let act={ShiftLeft:1,ShiftRight:1,Space:2,KeyR:4,KeyQ:16,KeyE:32,KeyF:64,KeyX:8}[e.code]
 if(/^Digit[123]$/.test(e.code)){act=8;controls.slot=+e.code[5]}
 if(act)controls.act|=act
 if(e.code==='Tab'){score.hidden=false;score.innerHTML=board(g,me)}
})
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')score.hidden=true})
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement)wasLocked=true
 else {if(wasLocked&&active())pause();wasLocked=false}
})
window.addEventListener('blur',()=>{if(active())pause()})
window.addEventListener('contextmenu',e=>{if(g)e.preventDefault()})
window.addEventListener('wheel',e=>{if(active()&&Math.abs(e.deltaY)>1&&performance.now()>(controls.scrollAt||0)){
 controls.act|=8;controls.slot=(own().slot+(e.deltaY>0?1:2))%3+1;controls.scrollAt=performance.now()+140
}})
window.addEventListener('mousemove',e=>{if(active()&&!opt.touch&&(document.pointerLockElement||mouse||e.buttons===2))turn(e.movementX,e.movementY)})
function touchUI(){
 let portrait=innerWidth<innerHeight
 let buttons=[['fire',5,23],['aim',6,46],['jump',17,15],['dash',28,15],['reload',18,35],['grenade',18,52],['swap',29,33],['med',83,46],['drink',75,46]]
 if(portrait)buttons=[['fire',5,19],['aim',6,30],['jump',25,12],['dash',41,12],['reload',26,24],['grenade',26,32],['swap',8,11],['med',82,38],['drink',69,38]]
 $('touch').innerHTML='<div class="pad" data-t="pad"><i id="knob"></i></div>'+buttons.filter(([k])=>g?.config.mode!==3||!['swap','grenade'].includes(k)).map(([k,r,b])=>'<button class="'+k+'" data-t="'+k+'" aria-label="'+k+'" style="right:'+r+'vw;bottom:'+b+'vh">'+icon(k)+'<small></small></button>').join('')
}
function pad(e,el){
 let b=el.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,r=b.width*.36,k=Math.max(r,hypot(dx,dy))
 joy.x=dx/k;joy.z=-dy/k;$('knob').style.transform='translate('+joy.x*r+'px,'+(-joy.z*r)+'px)'
}
window.addEventListener('pointerdown',e=>{
 if(!active())return
 let b=e.target.closest('[data-t]')
 if(!b&&e.target!==$('world'))return
 if(e.pointerType==='mouse'){
  if(!opt.touch&&!document.pointerLockElement)focusGame()
  if(e.button===0)mouse=controls.fire=clickShot=true
  if(e.button===2)setAim(true)
  return
 }
 let k=b?.dataset.t||'look'
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,k,b})
 if(k==='pad')pad(e,b)
 else if(k==='aim')setAim(!controls.aim)
 else if(k==='fire')controls.fire=clickShot=true
 else if(key[k])controls.act|=key[k]
 if(k!=='aim')b?.classList.add('on')
})
window.addEventListener('pointermove',e=>{
 let a=pointers.get(e.pointerId);if(!a||!active())return
 if(a.k==='pad')pad(e,a.b)
 if(a.k==='look'||a.k==='fire')turn(e.clientX-a.x,e.clientY-a.y,true)
 a.x=e.clientX;a.y=e.clientY
})
function up(e){
 if(e.pointerType==='mouse'){
  if(!e.button)controls.fire=mouse=false
  if(e.button===2)setAim(false)
 }
 let a=pointers.get(e.pointerId);if(!a)return
 if(a.k==='pad'){joy.x=joy.z=0;$('knob').style.transform=''}
 if(a.k==='fire')controls.fire=false
 if(a.k!=='aim')a.b?.classList.remove('on')
 pointers.delete(e.pointerId)
}
window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)
window.addEventListener('resize',()=>{if(opt.touch){clearInput();touchUI();if(g&&own()){controls.yaw=own().yaw;controls.pitch=own().pitch}}})
function input(){
 let p=own()
 if(p.life!==lastLife){controls.yaw=p.yaw;controls.pitch=p.pitch;controls.act=controls.slot=0;setAim(false);lastLife=p.life}
 if(paused)return {...empty(),yaw:p.yaw,pitch:p.pitch,seq:++seq}
 const held=k=>keys.has(k)?1:0
 if(held('ArrowLeft')||held('ArrowRight'))turn((held('ArrowRight')-held('ArrowLeft'))*19,0)
 if(opt.touch&&opt.assist&&(controls.fire||controls.aim)&&p.hp){
  let best=.116,adjust
  for(let q of g.players)if(q.team!==p.team&&q.hp&&!q.shield){
   let a=angle(Math.atan2(q.x-p.x,p.z-q.z)-controls.yaw),v=Math.atan2(q.y-p.y-.24,dist(p,q))-controls.pitch,n=hypot(a,v)
   if(n<best&&sight(g.world,p,q)){adjust=[a,v];best=n}
  }
  if(adjust){controls.yaw+=adjust[0]*.13;controls.pitch+=adjust[1]*.13}
 }
 let i={...controls,seq:++seq,x:held('KeyD')-held('KeyA')+joy.x,z:held('KeyW')-held('KeyS')+joy.z,
  fire:controls.fire||clickShot||!!held('KeyZ')}
 controls.act=controls.slot=0;clickShot=false
 return i
}
function localShot(w){
 audio.play('shot',null,null,w);view.shot(w);buzz(family[w]===3?27:9)
 controls.pitch=Math.min(1.42,controls.pitch+([.004,.003,.025,.038,.009][family[w]])*(controls.aim?.46:1))
}
function events(list){
 let p=own()
 if(!p)return
 for(let e of list){
  let [k,a,b,c,d]=e,q=g.players.find(o=>o.id===a)
  view.event(e,g.players,me);hud.event(e,g,p)
  if(k==='shot'){
   if(a===me){if(!room||room.host||performance.now()-lastShot>guns[b].rate*1200)localShot(b)}
   else if(q)audio.play(k,q.x,q.z,b,p)
  }else if(k==='blast')audio.play(k,a,c,0,p)
  else if(k==='bounce')audio.play(k,a,b,0,p)
  else if(k==='hit'){
   if(b===me){audio.play('hurt');buzz(22)}
   if(a===me)audio.play(k,null,null,d)
  }else if(k==='kill'){
   if(a===me)audio.play(k)
   if(b===me){audio.play('dead');setAim(false);buzz([36,35,55])}
  }else if(a===me)audio.play(k)
  else if(q&&['jump','dash','reload','toss','sip'].includes(k))audio.play(k,q.x,q.z,0,p)
 }
}
async function begin(game){
 g=game;finished=false;paused=false;loading=true;audio.playing=true;score.hidden=true
 show('loading',panel(maps[g.config.map],'<p>Preparing arena…</p>',false,''))
 let mod=await viewModule
 if(g!==game)return
 try{
  if(!view){
   if(!mod||!$('world').getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'}))throw Error('WebGL 2 unavailable')
   view=new mod.View($('world'))
  }
  view.setup(g)
 }catch(err){
  console.warn('Reduced graphics',err)
  let el=document.createElement('canvas');el.id='world';$('world').replaceWith(el)
  let fallback=await import('./lite.mjs?v=5');if(g!==game)return
  view=new fallback.Lite(el);view.setup(g);toast('Using software graphics on this device.')
 }
 clearInput();touchUI();lastLife=own().life;controls.yaw=own().yaw;controls.pitch=own().pitch
 lastCount=-10;lastShot=lowAt=0;seq=0;networkEvents=[];stepAt={};hud.reset();acc=0;prev=performance.now()
 show('');home.hidden=true;loading=false;document.body.classList.add('running')
 if(opt.touch&&innerHeight>innerWidth)toast('Rotate your phone for a wider view.')
 if(room&&!room.host&&!opt.touch)toast('Click the arena to capture your mouse.')
}
let check=0,labelsAt=0
function loop(now){
 requestAnimationFrame(loop)
 if(!g||loading||finished||paused&&!room){prev=now;return}
 let seconds=clamp((now-prev)/1000,0,.14);prev=now;acc+=seconds
 fps+=((1/Math.max(.004,seconds))-fps)*.055
 if(now-check>1550){
  if(opt.auto){if(fps<45)view.scale=Math.max(.55,view.scale-.12);else if(fps>57)view.scale=Math.min(1,view.scale+.06)}else view.scale=1
  check=now
 }
 let guest=room&&!room.host
 while(acc>=dt){
  acc-=dt
  if(guest){
   let p=own()
   if(g.tick>=0){
    let i=input();room.predict(p,i)
    if(p.hp&&i.fire&&!p.reload&&!p.use&&!(i.act&8)&&p.cool<=.018&&p.mag&&now-lastShot>=guns[p.weapon].rate*1000){localShot(p.weapon);lastShot=now}
   }else if(p){p.yaw=controls.yaw;p.pitch=controls.pitch}
  }else{
   if(g.tick<0){own().yaw=controls.yaw;own().pitch=controls.pitch}
   step(g,p=>p.id===me?input():room?.command(p))
   if(g.events.length){events(g.events);if(room)networkEvents.push(...g.events);g.events=[]}
   if(room&&room.sync(g,networkEvents))networkEvents=[]
   if(g.over){finish();return}
  }
 }
 if(guest)room.interpolate(seconds)
 let p=own(),cam=p
 if(!p)return
 if(!paused&&p.hp){p.yaw=controls.yaw;p.pitch=controls.pitch;p.aim=controls.aim}
 if(!p.hp)cam=g.players.find(q=>q.id===p.killer&&q.hp)||g.players.find(q=>q.hp)||p
 let count=Math.ceil(-g.tick/60)
 if(count>=0&&count!==lastCount){lastCount=count;audio.play(count?'tick':'go')}
 if(g.tick>=0){
  for(let q of g.players)if(q.hp&&q.ground&&hypot(q.vx,q.vz)>2&&dist(q,p)<16&&(!stepAt[q.id]||now>stepAt[q.id])){
   stepAt[q.id]=now+(q.aim?392:252)
   audio.play('step',q===p?null:q.x,q.z,0,p)
  }
  if(p.hp&&p.hp<=27&&now>lowAt){lowAt=now+940;audio.play('low')}
 }
 view.draw(g,cam,me,seconds,opt)
 let info=[opt.fps?Math.round(fps)+' FPS':'',guest?room.rtt+' ms':''].filter(Boolean).join('  /  ')
 hud.draw(g,p,cam,view,seconds,opt.touch,info)
 if(now>labelsAt){
  labelsAt=now+130
  if(opt.touch)for(let k of ['med','drink','dash','grenade','swap']){
   let el=document.querySelector('[data-t="'+k+'"] small')
   if(el)el.textContent=k==='swap'?(p.slot+1)+'/3':k==='med'||k==='drink'?p[k]:p[k]?Math.ceil(p[k])+'s':''
  }
  if(!score.hidden)score.innerHTML=board(g,me)
 }
}
title();let code=new URLSearchParams(location.search).get('room')
if(/^[A-Z0-9]{5}$/.test(code||'')){invite=code;friends()}
requestAnimationFrame(loop)
