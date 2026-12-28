import {dt,weapons,move,angle,clamp} from './arena.mjs?v=12'
import {snapshot,start} from './match.mjs?v=12'
const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const clean=s=>String(s||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,14)||'Runner'
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0
const safe=(n,m)=>Number.isFinite(n)?clamp(n,-m,m):0
function profile(p,id){return {id,name:clean(p.name),...weapons(p),optic:integer(p.optic,3),skin:integer(p.skin,5),finishes:Array.from({length:8},(_,j)=>integer(p.finishes?.[j]??p.skin,5))}}
const prefix='riftrush-v5-'
function send(conn,msg){
 if(conn?.open)try{conn.send(msg)}catch{}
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
    c.on('open',()=>{this.cb.stage('Joining roster…');send(c,{t:'hello',person:profile(person,0)})})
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
     if(this.active||this.roster.length>=8){
      send(c,{t:'reject',msg:this.active?'Match in progress. Try again at results.':'Room full.'});setTimeout(()=>c.close(),500);return
     }
     this.links.set(id,link);let runner=profile(m.person,id)
     if(this.roster.some(r=>r.name===runner.name))runner.name=runner.name.slice(0,10)+' '+(id+1)
     this.roster.push(runner)
     send(c,{t:'welcome',id});this.lobby();return
    }
    if(m.t==='input'&&m.round===this.round&&this.active&&Array.isArray(m.batch)){
     for(let raw of m.batch.slice(0,8)){
      if(!raw)continue
      let i=input(raw,link.rtt)
      if(i.seq>(link.last||0)){link.queue.push(i);link.last=i.seq}
     }
     if(link.queue.length>16)link.queue.splice(0,link.queue.length-8)
    }
    if(m.t==='pong'&&m.time===link.ping){link.rtt=Math.round(performance.now()-m.time);send(c,{t:'latency',ms:link.rtt})}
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
  for(let l of this.links.values()){l.queue=[];l.last=0}
  let g=start(this.config,this.roster)
  this.all({t:'start',config:this.config,roster:this.roster,round:this.round,state:snapshot(g)})
  this.cb.begin(g)
 }
 command(p){
  let l=this.links.get(p.id)
  if(!l)return null
  // Recover a lost simulation tick without teleporting through walls.
  if(l.queue.length>4&&p.hp){
   const i=l.queue.shift(),before=p.dash
   move(this.game.world,p,i)
   if(p.dash>before)this.game.events.push(['dash',p.id])
   const next=l.queue[0]
   if(!(next.act&8))next.slot=i.slot
   next.act|=i.act&124
  }
  return l.queue.shift()
 }
 sync(g,events){
  if(g.tick%60===0)for(let l of this.links.values()){l.ping=performance.now();send(l.c,{t:'ping',time:l.ping})}
  if(g.tick%3!==0&&!g.over)return false
  let state=snapshot(g)
  // Keep exact contact coordinates. Rounding into a wall can eject a guest sideways.
  state.players=g.players.map(q=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,typeof v==='number'&&k!=='x'&&k!=='z'?Math.round(v*1000)/1000:v])))
  for(let {c} of this.links.values()){
   if(c.dataChannel?.bufferedAmount>32000&&!g.over){
    if(events.length)send(c,{t:'fx',round:this.round,events})
   }else send(c,{t:'state',round:this.round,state,events})
  }
  if(g.over)this.active=false
  return true
 }
 predict(p,i){
  this.pending.push(i);this.batch.push(i)
  if(p.hp)move(this.game.world,p,i)
  if(this.batch.length>=2||i.act||i.fire&&!this.held){
   send(this.server,{t:'input',round:this.round,batch:this.batch});this.batch=[]
  }
  this.held=i.fire
  if(this.pending.length>120)this.pending.shift()
 }
 receive(m){
  if(this.closed||!m)return
  if(m.t==='welcome'){this.id=m.id;clearTimeout(this.timer);this.live=true}
  if(m.t==='reject')return this.fail(m.msg)
  if(m.t==='lobby'){this.roster=m.roster.map(p=>profile(p,p.id));this.config=m.config;this.cb.lobby()}
  if(m.t==='ping')send(this.server,{t:'pong',time:m.time})
  if(m.t==='latency')this.rtt=m.ms
  if(m.t==='start'){
   this.round=m.round;this.active=true;this.pending=[];this.batch=[];this.frames=[];this.roster=m.roster
   m.state.players.forEach(p=>p.name=clean(p.name));this.game=Object.assign(start(m.config,m.roster),m.state);this.cb.begin(this.game);this.clock=m.state.tick
  }
  if(m.round!==this.round||!this.active)return
  if(m.t==='fx')this.cb.events(m.events)
  if(m.t==='state'){
   let g=this.game,prev=g.players.find(p=>p.id===this.id),p=m.state.players.find(p=>p.id===this.id)
   if(!p)return
   this.pending=this.pending.filter(i=>i.seq>p.ack)
   if(prev.life!==p.life){this.pending=[];this.batch=[]}
   if(p.hp&&m.state.tick>=0)for(let i of this.pending)move(g.world,p,i)
   m.state.players.forEach(p=>p.name=clean(p.name));Object.assign(g,m.state);this.frames.push({tick:g.tick,players:g.players.map(q=>({...q}))})
   if(this.frames.length>9)this.frames.shift()
   if(Math.abs(this.clock-g.tick)>15)this.clock=g.tick-5
   this.cb.events(m.events)
   if(g.over){this.active=false;this.cb.end()}
  }
 }
 interpolate(seconds){
  let g=this.game,frames=this.frames
  if(frames.length<2)return
  this.clock+=seconds*60*clamp(1+(g.tick-5-this.clock)*.045,.83,1.16)
  this.clock=Math.min(g.tick+3,this.clock)
  let k=frames.findIndex(f=>f.tick>=this.clock)
  if(k<0)k=frames.length-1
  let b=frames[k],a=frames[Math.max(0,k-1)],f=clamp((this.clock-a.tick)/(b.tick-a.tick||1),0,1)
  for(let p of g.players){
   if(p.id===this.id)continue
   let x=a.players.find(q=>q.id===p.id),y=b.players.find(q=>q.id===p.id)
   if(!x||!y||p.life!==x.life||p.life!==y.life)continue
   for(let v of ['x','y','z','pitch'])p[v]=x[v]+(y[v]-x[v])*f
   p.yaw=x.yaw+angle(y.yaw-x.yaw)*f
   let extra=clamp(this.clock-b.tick,0,3)*dt
   p.x+=y.vx*extra;p.z+=y.vz*extra
  }
 }
}
