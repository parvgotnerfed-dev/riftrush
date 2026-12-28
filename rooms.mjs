import {personalizedFrame,packFrame,unpackFrame,packInputs,unpackInputs} from './packets.mjs?v=17'
import {dt,maxPlayers,weapons,move,angle,clamp} from './arena.mjs?v=17'
import {snapshot,start} from './match.mjs?v=17'
const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const clean=s=>String(s||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,14)||'Runner'
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0
const safe=(n,m)=>Number.isFinite(n)?clamp(n,-m,m):0
function profile(p,id){return {id,name:clean(p.name),...weapons(p),optic:integer(p.optic,3),skin:integer(p.skin,5),finishes:Array.from({length:8},(_,j)=>integer(p.finishes?.[j]??p.skin,5))}}
// Keep cached 140 m clients out of rooms using the new geometry and frames.
const prefix='riftrush-v6-'
function send(conn,msg){
 if(conn?.open)try{conn.send(msg)}catch{}
}
// Negotiate the same free stream on the existing PeerJS connection. Using
// negotiated:true keeps the PeerJS datachannel handler on the reliable stream.
function movementChannel(c,receive){
 try{
  const channel=c.peerConnection.createDataChannel('movement',{negotiated:true,id:2,ordered:false,maxRetransmits:0})
  channel.binaryType='arraybuffer'
  channel.onmessage=e=>receive(e.data)
  return channel
 }catch{return null}
}
function latest(c,channel,data){
 // Under congestion, skip replaceable updates instead of growing a send queue.
 if(channel?.readyState==='open'){
  if(channel.bufferedAmount>data.byteLength*2)return
  try{channel.send(data);return}catch{}
 }
 if(!(c.dataChannel?.bufferedAmount>4096))send(c,{t:'packet',data})
}
function input(i,rtt){
 return {seq:integer(i.seq,100000),x:safe(i.x,1),z:safe(i.z,1),yaw:angle(safe(i.yaw,10000)),pitch:safe(i.pitch,1.42),
  fire:!!i.fire,aim:!!i.aim,act:integer(i.act,127),slot:integer(i.slot,4),rewind:Math.round((Math.min(rtt,230)*.5+78)/16.67)}
}
export class Room{
 constructor(code,person,config,hooks){
  this.host=!code;this.id=this.host?0:-1;this.config=config;this.cb=hooks;this.roster=[profile(person,0)]
  this.code=code||Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>alphabet[n%alphabet.length]).join('')
  this.links=new Map();this.next=1;this.rtt=0;this.round=0;this.active=false;this.live=false
  this.peer=new Peer(this.host?prefix+this.code:prefix+'guest-'+crypto.randomUUID(),{debug:1})
  this.timer=setTimeout(()=>this.fail('Room service timed out. Try again on another network.'),24000)
  this.peer.on('open',()=>{
   if(this.closed||this.live)return
   if(this.host){clearTimeout(this.timer);this.live=true;this.cb.lobby()}
   else{
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>this.fail('Direct connection timed out. Check the host tab or try another network.'),32000)
    this.cb.stage('Connecting to host…')
    let c=this.server=this.peer.connect(prefix+code,{reliable:true,serialization:'binary'})
    c.on('iceStateChanged',state=>{
     if(!this.live&&!this.closed&&state==='checking')this.cb.stage('Checking network route…')
    })
    c.on('open',()=>{
     this.cb.stage('Joining roster…')
     this.channel=movementChannel(c,data=>this.frame(data))
     send(c,{t:'hello',person:profile(person,0),protocol:1,fast:!!this.channel})
    })
    c.on('data',m=>this.receive(m))
    c.on('close',()=>this.fail('The host closed the room.'))
    c.on('error',()=>this.fail('Connection to the host was lost.'))
   }
  })
  this.peer.on('connection',c=>{
   if(!this.host){c.close();return}
   if(!this.active)this.cb.notice('Player connecting…')
   let id=this.next++,link={c,queue:[],rtt:80}
   c.on('data',m=>{
    if(!m||this.closed)return
    if(!this.links.has(id)){
     if(m.t!=='hello'||!m.person)return
     if(this.active||this.roster.length>=maxPlayers){
      send(c,{t:'reject',msg:this.active?'Match in progress. Try again at results.':'Room full.'});setTimeout(()=>c.close(),500);return
     }
     this.links.set(id,link);let runner=profile(m.person,id)
     if(this.roster.some(r=>r.name===runner.name))runner.name=runner.name.slice(0,10)+' '+(id+1)
     this.roster.push(runner)
     link.packed=m.protocol===1
     if(link.packed&&m.fast)link.channel=movementChannel(c,data=>this.commands(id,link,data))
     send(c,{t:'welcome',id,protocol:link.packed?1:0,fast:!!link.channel});this.lobby();return
    }
    if(m.t==='input'&&m.round===this.round&&!link.packed&&Array.isArray(m.batch))this.enqueue(link,m.batch)
    if(m.t==='packet'&&link.packed)this.commands(id,link,m.data)
    if(m.t==='pong'&&Number.isFinite(m.time)&&m.time===link.ping){
     link.rtt=Math.round(performance.now()-m.time);send(c,{t:'latency',ms:link.rtt})
    }
   })
   let drop=()=>{
    if(!this.links.delete(id)||this.closed)return
    this.roster=this.roster.filter(p=>p.id!==id);this.cb.drop(id);this.lobby()
   }
   c.on('close',drop);c.on('error',drop)
  })
  this.peer.on('disconnected',()=>{if(!this.closed&&!this.peer.destroyed)try{this.peer.reconnect()}catch{}})
  this.peer.on('error',e=>{
   if(this.live){this.cb.notice('Signalling interrupted. Existing peers can keep playing.');return}
   this.fail(e.type==='peer-unavailable'?'Room not found. Check the code.':'Cannot connect to the signalling service. Try again or play solo.')
  })
 }
 fail(msg){if(this.closed)return;this.close();this.cb.fail(msg)}
 close(){this.closed=true;clearTimeout(this.timer);this.peer.destroy()}
 all(m){for(let {c} of this.links.values())send(c,m)}
 lobby(){this.all({t:'lobby',roster:this.roster,config:this.config});this.cb.lobby()}
 launch(){
  this.round++;this.active=true
  for(let l of this.links.values()){l.queue=[];l.last=0;l.missing=0;l.visual=null}
  let g=start(this.config,this.roster)
  this.all({t:'start',config:this.config,roster:this.roster,round:this.round,state:snapshot(g)})
  this.cb.begin(g)
 }
 commands(id,link,data){
  if(!this.active||this.closed||this.links.get(id)!==link)return
  const p=this.game.players.find(q=>q.id===id)
  if(!p)return
  const batch=unpackInputs(data,this.round,p.life,link.last)
  if(batch)this.enqueue(link,batch,p.life)
 }
 enqueue(link,batch,life){
  if(!this.active)return
  for(const raw of batch.slice(0,8)){
   if(!raw||!Number.isInteger(raw.seq)||raw.seq<=link.last)continue
   const i=input(raw,link.rtt)
   if(i.seq<=link.last)continue
   if(life!==undefined){i.view=raw.view;i.life=life}
   link.queue.push(i);link.last=i.seq
  }
  if(link.queue.length>12)link.queue.splice(0,link.queue.length-8)
 }
 command(p){
  const l=this.links.get(p.id)
  if(!l)return null
  const q=l.queue
  while(q.length&&q[0].life!==undefined&&q[0].life!==p.life)q.shift()
  if(!q.length){l.missing=(l.missing||0)+1;return null}
  l.missing=0
  // Catch up at most one extra movement step. Never swallow a tap or a
  // one-shot action by folding it into the following command.
  if(q.length>3&&p.hp&&!q[0].act&&(!q[0].fire||q[1].fire))move(this.game.world,p,q.shift())
  const i=q.shift()
  if(i.view!==undefined){
   // Rewind to the frame actually aimed at, within the combat history limit.
   const cap=Math.min(12,Math.ceil(l.rtt*.06)+7)
   i.rewind=clamp(this.game.tick-1-i.view,0,cap)
  }
  return i
 }
 sync(g,events,skipFrame=false){
  if(g.tick%60===0)for(const l of this.links.values()){l.ping=performance.now();send(l.c,{t:'ping',time:l.ping})}
  const round=this.round
  let data,legacy
  for(const [id,l] of this.links){
   const c=l.c
   if(g.over){
    send(c,{t:'state',round,state:snapshot(g),events})
    continue
   }
   if(l.packed){
    if(events.length)send(c,{t:'fx',round,events})
    if(!skipFrame&&g.tick%2===0){
     const frame=personalizedFrame(g)?packFrame(g,round,id):(data??=packFrame(g,round))
     latest(c,l.channel,frame)
    }
   }else if(g.tick%3===0&&!(c.dataChannel?.bufferedAmount>12000)){
    // Only used for peers without binary updates.
    send(c,{t:'state',round,state:legacy??=snapshot(g),events})
   }else if(events.length)send(c,{t:'fx',round,events})
  }
  if(g.over)this.active=false
  return true
 }
 predict(p,i){
  this.pending.push(i);this.batch.push(i)
  if(p.hp)move(this.game.world,p,i)
  if(this.batch.length>=2||i.act||i.fire!==this.held){
   if(this.packed)latest(this.server,this.channel,packInputs(this.round,p.life,this.pending,Math.round(this.clock)))
   else send(this.server,{t:'input',round:this.round,batch:this.batch})
   this.batch=[]
  }
  this.held=i.fire
  if(this.pending.length>120)this.pending.shift()
 }
 frame(data){
  if(!this.active||this.closed||!this.packed)return
  const state=unpackFrame(data,this.game,this.round)
  if(state)this.apply(state)
 }
 receive(m){
  if(this.closed||!m)return
  if(m.t==='welcome'){
   this.id=m.id;clearTimeout(this.timer);this.live=true;this.packed=m.protocol===1
   if(!m.fast){this.channel?.close();this.channel=null}
  }
  if(m.t==='reject')return this.fail(m.msg)
  if(m.t==='lobby'){this.roster=m.roster.map(p=>profile(p,p.id));this.config=m.config;this.cb.lobby()}
  if(m.t==='ping')send(this.server,{t:'pong',time:m.time})
  if(m.t==='latency')this.rtt=m.ms
  if(m.t==='start'){
   this.round=m.round;this.active=true;this.pending=[];this.batch=[];this.frames=[];this.roster=m.roster
   this.held=false;this.jitter=0;this.arrival=null;this.correction=null
   m.state.players.forEach(p=>p.name=clean(p.name))
   this.game=start(m.config,m.roster,m.state)
   this.clock=m.state.tick-3;this.cb.begin(this.game)
  }
  if(!this.active)return
  if(m.t==='packet')return this.frame(m.data)
  if(m.round!==this.round)return
  if(m.t==='fx')this.cb.events(m.events)
  if(m.t==='state'){
   if(!m.state.over&&m.state.tick<=this.game.tick)return
   m.state.players.forEach(p=>p.name=clean(p.name))
   this.apply(m.state)
   this.cb.events(m.events)
   if(m.state.over){this.active=false;this.cb.end()}
  }
 }
 apply(state){
  const g=this.game,prev=g.players.find(p=>p.id===this.id),p=state.players.find(p=>p.id===this.id)
  if(!p)return
  while(this.pending.length&&this.pending[0].seq<=p.ack)this.pending.shift()
  if(prev.life!==p.life||state.over){this.pending=[];this.batch=[];this.correction=null}
  if(p.hp&&state.tick>=0)for(const i of this.pending)move(g.world,p,i)
  if(p.hp&&prev.hp&&prev.life===p.life&&!state.over){
   // Keep simulation exact. Decay small reconciliation errors on the camera only.
   const c=this.correction,x=prev.x-p.x+(c?.x||0),y=prev.y-p.y+(c?.y||0),z=prev.z-p.z+(c?.z||0)
   const d=x*x+y*y+z*z
   this.correction=d>.000001&&d<.36?{x,y,z}:null
  }else this.correction=null
  const now=performance.now(),gap=state.tick-g.tick
  if(this.arrival!=null){
   const deviation=Math.abs((now-this.arrival)*.06-gap)
   this.jitter+=.12*(Math.min(8,deviation)-this.jitter)
  }else this.jitter=0
  this.arrival=now
  Object.assign(g,state)
  if(g.tick-this.clock>15||this.clock-g.tick>5){this.frames=[];this.clock=g.tick-3}
  const players=g.players.map(({id,life,x,y,z,vx,vz,yaw,pitch})=>({id,life,x,y,z,vx,vz,yaw,pitch}))
  this.frames.push({tick:g.tick,players})
  if(this.frames.length>9)this.frames.shift()
 }
 // Smooth short input gaps in the host's view only. Never move a hitbox,
 // award a pickup or continue firing based on an estimated input.
 hostView(g,seconds){
  const blend=1-Math.exp(-seconds*25)
  const players=g.players.map(p=>{
   const l=this.links.get(p.id)
   if(!l)return p
   const last=l.visual
   if(!last||last.life!==p.life||!p.hp||p.burst||l.missing>3){
    l.visual={life:p.life,x:p.x,y:p.y,z:p.z}
    return p
   }
   const v={...p}
   for(const k of ['x','y','z']){
    const estimate=last[k]+p['v'+k]*seconds
    v[k]=p[k]+clamp((estimate-p[k])*(1-blend),-.16,.16)
   }
   l.visual=v
   return v
  })
  return {...g,players}
 }
 camera(p,seconds){
  const c=this.correction
  if(!c||!p.hp)return p
  const fade=Math.exp(-seconds*22)
  c.x*=fade;c.y*=fade;c.z*=fade
  if(c.x*c.x+c.y*c.y+c.z*c.z<.000001)this.correction=null
  return {...p,x:p.x+c.x,y:p.y+c.y,z:p.z+c.z}
 }
 interpolate(seconds){
  const g=this.game,frames=this.frames
  if(frames.length<2)return
  // Keep a short buffer on clean links, and absorb jitter on variable links.
  const delay=this.packed?clamp(2.5+this.jitter*1.6,2.5,7):5
  this.clock+=seconds*60*clamp(1+(g.tick-delay-this.clock)*.05,.85,1.15)
  this.clock=Math.min(g.tick+3,this.clock)
  let k=frames.findIndex(f=>f.tick>=this.clock)
  if(k<0)k=frames.length-1
  const b=frames[k],a=frames[Math.max(0,k-1)],f=clamp((this.clock-a.tick)/(b.tick-a.tick||1),0,1)
  for(const p of g.players){
   if(p.id===this.id||!p.hp)continue
   const x=a.players.find(q=>q.id===p.id),y=b.players.find(q=>q.id===p.id)
   if(!x||!y||p.life!==x.life||p.life!==y.life)continue
   for(const v of ['x','y','z','pitch'])p[v]=x[v]+(y[v]-x[v])*f
   p.yaw=x.yaw+angle(y.yaw-x.yaw)*f
   const extra=clamp(this.clock-b.tick,0,3)*dt
   p.x+=y.vx*extra;p.z+=y.vz*extra
  }
 }
}
