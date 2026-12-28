import {summary,animateResult} from './progress.mjs?v=15'
import {googleClientId,showSignIn,signOut} from './identity.mjs?v=14'
import {initCareer,award,unlocked,rankName,thresholds} from './career.mjs?v=12'
import {mountTouch} from './mobile.mjs?v=13'
import {knife,dt,angle,clamp,cos,sin,hypot,dist,sight,guns,maps,modes,levels,maxPlayers,empty,key,weapons,family} from './arena.mjs?v=17'
import {cadence,sideways} from './camera.mjs?v=12'
import {start,step} from './match.mjs?v=17'
import {Room,clean} from './rooms.mjs?v=17'
import {Sound} from './audio.mjs?v=12'
import {Hud,board} from './hud.mjs?v=15'
import {dimensions,matchRules,rankCard,icon,btn,panel,actions,lv,setup,loadout,options,help} from './ui.mjs?v=17'
const $=id=>document.getElementById(id),home=$('home'),sheet=$('sheet'),hud=new Hud($('hud'))
let score=document.createElement('div');score.id='score';score.hidden=true;document.body.append(score)
const stored=k=>{try{return JSON.parse(localStorage.getItem('rr1'+k)||'{}')}catch{return {}}}
let slotKey='profile'
const person={}
function readProfile(key){
 slotKey=key
 for(const field of Object.keys(person))delete person[field]
 Object.assign(person,{name:'Runner',kit:0,skin:0,optic:0,xp:0,matches:0,wins:0,kills:0,hs:0,best:0,deaths:0,...stored(key)})
person.name=clean(person.name)
delete person.character
Object.assign(person,weapons(person))
initCareer(person)
}
readProfile(slotKey)
function switchProfile(key){
 if(!['profile','account'].includes(screenName)||g||room)return
 save();readProfile(key);title();show('')
 toast(key==='profile'?'Back to guest':'Google profile active on this device')
}
let editSlot="kit",tally=[]
const opt={touch:matchMedia('(pointer: coarse)').matches,motion:!matchMedia('(prefers-reduced-motion:reduce)').matches,sens:92,music:false,volume:72,muted:false,assist:true,vibrate:true,fov:76,auto:true,fps:false,...stored('options')}
delete opt.third
let config={mode:0,map:0,size:4,diff:1,length:1,...stored('config5')}
let offlineSize=config.size||4
let audio=new Sound(opt),room=null,g=null,view=null,screenName='',returnTo='',hostSetup=false,invite='',loading=false,toastTimer,paused=false,finished=false,me=0
let viewModule=import('./view.mjs?v=17').catch(()=>null)
function save(){try{for(let [k,v] of Object.entries({[slotKey]:person,options:opt,config5:{...config,size:offlineSize}}))localStorage.setItem('rr1'+k,JSON.stringify(v))}catch{}}
function buzz(n){if(opt.touch&&opt.vibrate)navigator.vibrate?.(n)}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
function title(){
 $('buttons').innerHTML=btn('solo','Play vs bots','big hot','play')+btn('friends','Multiplayer','big','group')
 $('profile').innerHTML=icon('rank')+'<strong>'+person.name+'</strong><span class="tier">'+rankName(person)+'</span>'+icon('edit')
 const account=googleClientId?btn('account',slotKey==='profile'?'Google login':'Google ✓','tool account'):''
 $('tools').innerHTML=account+btn('settings','','tool','settings','aria-label="Settings"')
 document.body.classList.toggle('mobile',opt.touch)
}
$('pause').innerHTML=icon('pause')
function show(k,html,keep=false){
 let y=keep?sheet.scrollTop:0
 sheet.classList.toggle('updating',keep);screenName=k;sheet.hidden=!k;sheet.innerHTML=html||'';sheet.scrollTop=y
 if(k==='loadout'){
  import('./bake.mjs?v=13').then(m=>m.previews(sheet,person)).catch(()=>{})
  previewSkin()
 }
}
function previewSkin(n){
 const el=$('finishView'),w=editSlot==='pistol'?4:person[editSlot]
 import('./display.mjs?v=13').then(m=>m.preview(el,w,n??person.finishes[w],opt.motion)).catch(()=>{})
}
function own(){return g?.players.find(p=>p.id===me)}
function stats(items){return '<div class="stats">'+items.map(([a,b])=>'<div><strong class="stat">'+b+'</strong><small>'+a+'</small></div>').join('')+'</div>'}
function configScreen(keep=false){show('setup',setup(config,hostSetup),keep)}
function friends(){
 show('friends',panel('Multiplayer','<p>Private matches for up to '+maxPlayers+' players. The arena scales with the lineup. Bots are off by default.</p>'+actions(btn('loadout','Loadout','alt','kit'),btn('host','Create room','primary','group'))+'<label>Room code</label><div class="row"><input id="code" maxlength="5" autocomplete="off" placeholder="ABCDE" style="text-transform:uppercase;letter-spacing:5px" value="'+invite+'">'+btn('join','Join','alt','next')+'</div><p style="margin-top:18px">Uses direct browser connections. Keep the host tab open and active.</p>'))
}
function lobby(){
 if(!room||g)return
 let c=room.config,n=room.roster.length,host=room.host,total=Math.max(c.size,n)
 show('lobby',panel('Private room','<div class="option"><div><small>ROOM CODE</small><div class="code">'+room.code+'</div></div>'+btn('copy','Copy invite','alt')+'</div><p style="margin:12px 0">'+maps[c.map]+' · '+modes[c.mode]+' · '+(total<2?'Auto size':dimensions(total))+' · '+n+'/'+maxPlayers+' joined'+(total>n?' · '+levels[c.diff]+' bots':'')+'</p><div class="roster">'+room.roster.map((q,j)=>'<div class="option">'+q.name+(q.id===me?' (you)':'')+'<small>'+(j?'READY':'HOST')+'</small></div>').join('')+'</div>'+(total>n?'<div class="option">Bot fill <b>+'+(total-n)+'</b></div>':'')+actions(btn('leave','Leave'),host?btn('launch','Start match','primary','play',total<2?'disabled':''):'<p>Waiting for the host to start…</p>')+(host&&total<2?'<p>Invite a friend to begin.</p>':''),false,'leave'))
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
  end(){if(g)endMatch()}
 })
 }catch(e){quit();toast('WebRTC unavailable. Use a current browser for multiplayer.')}
}
// Show the decisive impact before the scoreboard without advancing the match.
let lastImpact=0
function endMatch(){
 if(loading||paused||document.hidden||!own()?.hp||hud.medal<1.4)return finish()
 touchLayout?.refresh(own())
 lastImpact=.68
}
function finish(){
 if(!g||finished)return
 finished=true;paused=false;audio.playing=false;release();document.body.classList.remove('running')
 let p=own(),won=g.winner===(g.team?p.team:p.id),xp=50+p.k*35+p.heads*15+(won?150:0)
 person.xp+=xp;person.matches++;person.kills+=p.k;person.deaths+=p.d;person.hs+=p.heads;person.best=Math.max(person.best,p.best)
 if(won)person.wins++
 const {unlockedNow,change}=award(person,g,p,tally,!!room)
 const rewards=summary(!room,change)+(unlockedNow.length?'<p class="tag">Unlocked · '+unlockedNow.join(' / ')+'</p>':'')
 save();audio.play(won?'win':'loss')
 show('results',panel(g.winner===-1?'Draw':won?'Victory':'Defeat','<p>'+maps[g.config.map]+' · '+modes[g.config.mode]+(g.team?' &nbsp; '+g.score.join(' – '):'')+' &nbsp; / &nbsp; <b class="tag">+'+xp+' XP</b></p>'+rewards+stats([['Eliminations',p.k],['Accuracy',Math.round(100*p.hits/(p.shots||1))+'%'],['Best streak',p.best]])+board(g,me)+actions(btn('leave','Main menu'),room&&!room.host?'<p>Waiting for the host to rematch…</p>':btn('rematch','Rematch','primary','play')),true,'leave'))
 animateResult($('progression'),person,change,xp,opt.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
}
function quit(){
 room?.close();room=null;g=null;me=0;loading=false;finished=false;paused=false;release()
 document.body.classList.remove('running');home.hidden=false;audio.playing=false;show('');title()
 if(location.search)history.replaceState(null,'',location.pathname)
}
function release(){clearInput();score.hidden=true;if(document.pointerLockElement)document.exitPointerLock()}
function pause(){
 if(!g||finished||loading||g.over)return
 paused=true;release();document.body.classList.remove('running')
 show('pause',panel(room?'Match menu':'Paused','<p>'+maps[g.config.map]+' · '+modes[g.config.mode]+' · '+g.world.radius*2+' × '+g.world.radius*2+' m'+(room?' · Match continues online':'')+'</p>'+board(g,me)+actions(btn('settings','Settings'),btn('help','Controls'))+actions(btn('confirm','Leave'),btn('resume','Resume','primary','play')),true,'resume'))
}
function resume(){if(!g||finished)return;check=performance.now();frames=0;paused=false;show('');document.body.classList.add('running');focusGame()}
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
 if(screenName==='rules')return configScreen()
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
 case 'logout':signOut();switchProfile('profile');break
 case 'account':
 case 'profile':{
  const signed=slotKey!=='profile'
  const account=!googleClientId?'':signed?
   '<div class="identity"><p>Signed in with Google · Saved on this device</p>'+btn('logout','Sign out','alt')+'</div>':
   '<div class="identity"><div id="signIn"></div><p>Google uses a separate career on this device. Sign in again after a refresh. Guest progress stays here.</p></div>'
  show(k,k==='account'?panel(signed?'Google account':'Google login',account):panel('Callsign','<label>Player name</label><input id="name" maxlength="14" autocomplete="off" value="'+person.name+'">'+actions(btn('career','Career','alt','cup'),btn('save','Save','primary'))+account))
  if(googleClientId&&!signed)showSignIn($('signIn'),switchProfile)
  if(k==='profile')$('name').select()
  break
 }
 case 'save':person.name=clean($('name').value);save();title();show('');break
 case 'solo':case 'host':
  hostSetup=k==='host';config.size=hostSetup?0:offlineSize
  if(opt.touch)full();configScreen();break
 case 'rules':show(k,matchRules(config,hostSetup));break
 case 'size':case 'length':
  config[k]=n;if(!hostSetup)offlineSize=config.size
  save();show('rules',matchRules(config,hostSetup),true);break
 case 'mode':case 'diff':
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
  if(k==='skin'){
   const w=editSlot==='pistol'?4:person[editSlot]
   if(!unlocked(person,w,n)){previewSkin(n);return toast('Earn '+(thresholds[n]-person.mastery[w])+' more mastery with the '+guns[w].name+'.')}
   person.finishes[w]=n;show('loadout',loadout(person,editSlot),true);save();break
  }
  if(k==='kit'){
   if(editSlot==='pistol')return
   let other=editSlot==='kit'?'second':'kit'
   if(person[other]===n)person[other]=person[editSlot]
   k=editSlot
  }
  person[k]=n;show('loadout',loadout(person,editSlot),true);save();break
 case 'career':
  show(k,panel('Career',rankCard(person)+'<p>Only finished bot matches affect rank. Wins, eliminations, damage and objective time earn RP. Deaths and losses cost RP. Harder bots reward more.</p><br><p>'+person.name+' &nbsp; / &nbsp; Level '+lv(person.xp)+' · '+person.xp%500+' / 500 XP</p>'+stats([['Matches',person.matches],['Wins',person.wins],['K / D',(person.kills/Math.max(person.deaths,1)).toFixed(2)],['Eliminations',person.kills],['Headshots',person.hs],['Best streak',person.best]])+'<p>Saved on this device. Each finished match grants XP. Earn more for wins, eliminations and headshots.</p>'+actions(btn('loadout','Loadout','primary','kit'))));break
 case 'volume':opt.muted=!opt.muted;audio.volume();title();save();click("settings");break
 case 'full':full(true);break
 case 'help':show(k,help(opt.touch));break
 case 'settings':show(k,options(opt,opt.touch),screenName==='settings');break
 case 'toggle':
  opt[val]=!opt[val]
  if(val==='touch'&&g)touchUI()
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
document.addEventListener('input',e=>{let o=e.target,k=o.dataset.opt;if(k){opt[k]=+o.value;o.parentNode.querySelector('b').textContent=o.value;if(k==='volume'){opt.muted=false;audio.volume();sheet.querySelector('[data-do=volume] span').textContent='Mute'}save()}})
let keys=new Set(),controls=empty(),seq=0,joy={x:0,z:0},pointers=new Map(),mouse=false,rightHeld=false,clickShot=false,lastLife=0,acc=0,prev=0,fps=60,lastShot=0,lastCount=-10,stepAt={},lowAt=0,wasLocked=false
function clearInput(){
 let y=controls.yaw,v=controls.pitch
 keys.clear();controls=empty();controls.yaw=y;controls.pitch=v;joy={x:0,z:0};mouse=rightHeld=clickShot=false;pointers.clear()
 for(let el of document.querySelectorAll('#touch .on'))el.classList.remove('on')
 if($('knob'))$('knob').style.transform=''
}
function active(){return g&&!g.over&&!paused&&!finished&&!loading}
function turn(dx,dy,touch=false){
 let rate=opt.sens*(touch?.000047:.000024)*(controls.aim?[.51,.46,.29,.19][own()?.optic||0]:1)
 if(controls.aim&&family[own()?.weapon]===3&&!own().optic)rate*=.5
 controls.yaw=angle(controls.yaw+dx*rate);controls.pitch=clamp(controls.pitch-dy*rate,-1.42,1.42)
}
function setAim(on){on=on&&own()?.weapon!==knife;controls.aim=on;document.querySelector('[data-t="aim"]')?.classList.toggle('on',on)}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.repeat){if(screenName)back();else if(active())pause();return}
 if(e.target.tagName==='INPUT'){if(e.key==='Enter'&&['name','code'].includes(e.target.id))click(e.target.id==='name'?'save':'join');return}
 if(!active())return
 if((e.ctrlKey&&/^(Key[WASDQERFVXZ]|Digit[1-4])$/.test(e.code))||e.code.startsWith('Control')||e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code);audio.wake()
 if(e.code.startsWith('Shift'))setAim(true)
 let act={ControlLeft:1,ControlRight:1,Space:2,KeyR:4,KeyQ:16,KeyE:32,KeyF:64,KeyX:8}[e.code]
 if(/^Digit[1234]$/.test(e.code)){act=8;controls.slot=+e.code[5]}
 if(act)controls.act|=act
 if(e.code==='Tab'){score.hidden=false;score.innerHTML=board(g,me)}
})
window.addEventListener('keyup',e=>{keys.delete(e.code);if(active()&&e.code.startsWith('Shift'))setAim(rightHeld||keys.has('ShiftLeft')||keys.has('ShiftRight'));if(e.code==='Tab')score.hidden=true})
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement)wasLocked=true
 else {if(wasLocked&&active())pause();wasLocked=false}
})
window.addEventListener('blur',()=>{if(active())pause()})
window.addEventListener('contextmenu',e=>{if(g)e.preventDefault()})
window.addEventListener('wheel',e=>{if(active()&&Math.abs(e.deltaY)>1&&performance.now()>(controls.scrollAt||0)){
 controls.act|=8;controls.slot=(own().slot+(e.deltaY>0?1:3))%4+1;controls.scrollAt=performance.now()+140
}})
window.addEventListener('mousemove',e=>{if(active()&&!opt.touch&&(document.pointerLockElement||mouse||e.buttons===2))turn(e.movementX,e.movementY)})
let touchLayout
function touchUI(){
 touchLayout=null
 $('pause').removeAttribute('style')
 if(!opt.touch||!g)return
 touchLayout=mountTouch($('touch'),$('pause'),g.config.mode===3)
 touchLayout.refresh(own())
}
function pad(e,a){
 // The stick stays fixed until the next resize, so dragging never needs a layout read.
 const [x,y,w]=touchLayout.pad,dx=e.clientX-x-w/2,dy=e.clientY-y-w/2,r=w*.36,k=Math.max(r,hypot(dx,dy))
 joy.x=dx/k;joy.z=-dy/k;a.b.firstElementChild.style.transform='translate('+joy.x*r+'px,'+(-joy.z*r)+'px)'
}
window.addEventListener('pointerdown',e=>{
 if(!active())return
 let b=e.target.closest('[data-t]')
 if(!b&&e.target!==$('world'))return
 if(e.pointerType==='mouse'&&!b){
  if(!opt.touch&&!document.pointerLockElement)focusGame()
  return
 }
 let k=b?.dataset.t||'look'
 if(b&&[...pointers.values()].some(a=>a.b===b))return
 const pointer={x:e.clientX,y:e.clientY,k,b}
 pointers.set(e.pointerId,pointer)
 if(k==='swap'){setAim(false);controls.slot=0}
 if(k==='pad')pad(e,pointer)
 else if(k==='aim')setAim(!controls.aim)
 else if(k==='fire')controls.fire=clickShot=true
 else if(key[k])controls.act|=key[k]
 if(k!=='aim')b?.classList.add('on')
})
window.addEventListener('pointermove',e=>{
 let a=pointers.get(e.pointerId);if(!a||!active())return
 if(a.k==='pad')pad(e,a)
 if(a.k==='look'||a.k==='fire')turn(e.clientX-a.x,e.clientY-a.y,true)
 a.x=e.clientX;a.y=e.clientY
})
window.addEventListener('mousedown',e=>{
 if(!active()||e.target!==$('world')||e.sourceCapabilities?.firesTouchEvents)return
 if(e.button===0)mouse=controls.fire=clickShot=true
 if(e.button===2){rightHeld=true;setAim(true)}
})
window.addEventListener('mouseup',e=>{
 if(e.button===0&&mouse)mouse=controls.fire=false
 if(e.button===2&&rightHeld){rightHeld=false;setAim(keys.has('ShiftLeft')||keys.has('ShiftRight'))}
})
function up(e){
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
 if(controls.aim&&p.weapon===knife)setAim(false)
 if(!opt.touch&&p.hp&&p.weapon!==knife&&!controls.aim&&(rightHeld||keys.has('ShiftLeft')||keys.has('ShiftRight')))setAim(true)
 if(p.life!==lastLife){controls.yaw=p.yaw;controls.pitch=p.pitch;controls.act=controls.slot=0;setAim(false);lastLife=p.life}
 if(paused)return {...empty(),yaw:p.yaw,pitch:p.pitch,seq:++seq}
 const held=k=>keys.has(k)?1:0
 if(held('ArrowLeft')||held('ArrowRight'))turn((held('ArrowRight')-held('ArrowLeft'))*19,0)
 if(p.weapon!==knife&&opt.touch&&opt.assist&&(controls.fire||controls.aim)&&p.hp){
  let best=.116,adjust
  for(let q of g.players)if(q.team!==p.team&&q.hp&&!q.shield){
   const d=dist(p,q),a=angle(Math.atan2(q.x-p.x,p.z-q.z)-controls.yaw)
   // Keep a manually aligned headshot. Only pull toward the torso outside the head.
   const height=p.y+1.55+d*Math.tan(controls.pitch)-q.y
   const v=height>=1.47&&height<=1.97&&Math.abs(a)*d<.26?0:Math.atan2(q.y-p.y-.24,d)-controls.pitch,n=hypot(a,v)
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
function localDash(p){
 audio.play('dash',null,null,sideways(p))
 buzz([15,62,9])
}
function events(list){
 let p=own()
 if(!p)return
 for(let e of list){
  let [k,a,b,c,d]=e,q=g.players.find(o=>o.id===a)
  view.event(e,g.players,me);hud.event(e,g,p)
  if(k==='slash'){
   if(a===me){audio.play('slash');buzz(12)}
   else if(q)audio.play('slash',q.x,q.z,0,p)
  }else if(k==='shot'){
   if(a===me){if(!room||room.host||performance.now()-lastShot>guns[b].rate*1200)localShot(b)}
   else if(q)audio.play(k,q.x,q.z,b,p)
  }else if(k==='blast')audio.play(k,a,c,0,p)
  else if(k==='bounce')audio.play(k,a,b,0,p)
  else if(k==='hit'){
   if(b===me){audio.play('hurt');buzz(22)}
   if(a===me)audio.play(k,null,null,d)
  }else if(k==='kill'){
   if(a===me){audio.play(d?'precision':k,null,null,e[5]);if(guns[c])tally[c]+=d?2:1}
   if(b===me){audio.play('dead');setAim(false);buzz([36,35,55])}
  }else if(k==='dash'&&a===me){if(!room||room.host)localDash(p)}
  else if(a===me)audio.play(k)
  else if(q&&['jump','dash','reload','toss','sip'].includes(k))audio.play(k,q.x,q.z,0,p)
 }
}
async function begin(game){
 lastImpact=0;tally=guns.map(()=>0);g=game;finished=false;paused=false;loading=true;audio.playing=true;score.hidden=true
 show('loading',panel(maps[g.config.map],'<p>Preparing arena…</p>',false,''))
 let mod=await viewModule
 if(g!==game)return
 try{
  if(!view){
   if(!mod||!$('world').getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'}))throw Error('WebGL 2 unavailable')
   view=new mod.View($('world'))
  }
  view.setup(g,opt)
 }catch(err){
  console.warn('Reduced graphics',err)
  let el=document.createElement('canvas');el.id='world';$('world').replaceWith(el)
  let fallback=await import('./lite.mjs?v=15');if(g!==game)return
  view=new fallback.Lite(el);view.setup(g,opt);toast('Using software graphics on this device.')
 }
 check=performance.now();frames=stable=0;fps=60;view.scale=opt.touch&&opt.auto?.88:1
 clearInput();touchUI();lastLife=own().life;controls.yaw=own().yaw;controls.pitch=own().pitch
 lastCount=-10;lastShot=lowAt=0;seq=0;stepAt={};hud.reset();hudTime=0;acc=0;prev=performance.now()
 show('');home.hidden=true;loading=false;document.body.classList.add('running')
 if(opt.touch&&innerHeight>innerWidth)toast('Rotate your phone for a wider view.')
 if(room&&!room.host&&!opt.touch)toast('Click the arena to capture your mouse.')
}
let check=0,labelsAt=0,hudTime=0,frames=0,stable=0
function loop(now){
 requestAnimationFrame(loop)
 if(!g||loading||finished||paused&&!room){prev=now;return}
 let seconds=clamp((now-prev)/1000,0,.14);prev=now;acc+=seconds
 if(lastImpact>0){
  lastImpact-=seconds
  if(lastImpact<=0||document.hidden)return finish()
  const p=own()
  for(let q of g.players)if(!q.hp)q.dead-=seconds
  view.draw(g,p,me,seconds,opt)
  hud.draw(g,p,p,view,seconds,touchLayout,'')
  return
 }
 // Measure actual throughput. Drop resolution early on slow frames and require
 // sustained headroom before reallocating a larger drawing buffer.
 frames++
 if(now-check>=(opt.touch?480:1500)){
  fps=frames*1000/(now-check);check=now;frames=0
  if(!opt.auto){view.scale=1;stable=0}
  else if(fps<(opt.touch?50:45)){
   view.scale=Math.max(opt.touch?.56:.55,view.scale-(fps<34?.2:.1));stable=0
  }else if(fps<57)stable=0
  else if(++stable>=(opt.touch?7:3)){view.scale=Math.min(1,view.scale+.06);stable=0}
 }
 let guest=room&&!room.host
 while(acc>=dt){
  acc-=dt
  if(guest){
   let p=own()
   if(g.tick>=0){
    let i=input(),before=p.dash;room.predict(p,i)
    if(p.dash>before)localDash(p)
    if(p.hp&&i.fire&&!p.reload&&!p.use&&!(i.act&8)&&p.cool<=.018&&p.mag&&now-lastShot>=guns[p.weapon].rate*1000){localShot(p.weapon);lastShot=now}
   }else if(p){p.yaw=controls.yaw;p.pitch=controls.pitch}
  }else{
   if(g.tick<0){own().yaw=controls.yaw;own().pitch=controls.pitch}
   step(g,p=>p.id===me?input():room?.command(p))
   if(g.events.length)events(g.events)
   if(room)room.sync(g,g.events,acc>=2*dt)
   if(g.events.length)g.events=[]
   if(g.over){endMatch();return}
  }
 }
 if(guest)room.interpolate(seconds)
 let p=own(),cam=p
 if(!p)return
 if(p.weapon===knife&&controls.aim)setAim(false)
 if(!paused&&p.hp){p.yaw=controls.yaw;p.pitch=controls.pitch;p.aim=controls.aim}
 if(!p.hp)cam=g.players.find(q=>q.id===p.killer&&q.hp)||g.players.find(q=>q.hp)||p
 let count=Math.ceil(-g.tick/60)
 if(count>=0&&count!==lastCount){lastCount=count;audio.play(count?'tick':'go')}
 if(g.tick>=0){
  for(let q of g.players)if(q.hp&&!q.burst&&q.ground&&hypot(q.vx,q.vz)>2&&dist(q,p)<16&&(!stepAt[q.id]||now>stepAt[q.id])){
   stepAt[q.id]=now+500/cadence(hypot(q.vx,q.vz))
   audio.play('step',q===p?null:q.x,q.z,0,p)
  }
  if(p.hp&&p.hp<=27&&now>lowAt){lowAt=now+940;audio.play('low')}
 }
 if(paused)return
 const scene=room?.host?room.hostView(g,seconds):g
 if(guest&&p.hp)cam=room.camera(p,seconds)
 view.draw(scene,cam,me,seconds,opt)
 hudTime+=seconds
 if(touchLayout&&hudTime<.028&&g.tick>-175&&hud.confirm<=0&&hud.flash<=0)return

 let info=[opt.fps?Math.round(fps)+' FPS':'',guest?room.rtt+' ms':''].filter(Boolean).join('  /  ')
 hud.draw(scene,p,cam,view,hudTime,touchLayout,info);hudTime=0
 touchLayout?.refresh(p)
 if(now>labelsAt){
  labelsAt=now+130
  if(!score.hidden)score.innerHTML=board(g,me)
 }
}
title();let code=new URLSearchParams(location.search).get('room')
if(/^[A-Z0-9]{5}$/.test(code||'')){invite=code;friends()}
requestAnimationFrame(loop)
