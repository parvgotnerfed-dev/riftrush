import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {empty,key,dt} from './arena.mjs'
import {start,step} from './match.mjs'
import {Room} from './rooms.mjs'
import {packFrame,unpackFrame,packInputs,unpackInputs} from './packets.mjs'

const config={map:0,size:0,length:1,diff:1,mode:0}
const roster=Array.from({length:8},(_,id)=>({id,kit:0,second:1,name:'P'+id,finishes:Array(8).fill(2)}))

// A full room, including every grenade in flight, fits in a small datagram.
{
 const g=start(config,roster)
 g.tick=200
 for(const p of g.players){
  Object.assign(p,{x:1.145678923456,z:-.623456712345,vx:3.14159,boost:2.145,ack:199,aim:true,headFall:true})
  g.bombs.push({id:p.id,fuse:25,x:1,y:2,z:3,vx:4,vy:5,vz:6})
 }
 const data=packFrame(g,3),base=start(config,roster)
 assert(data.byteLength<=1200)
 const decoded=unpackFrame(data,base,3)
 assert.deepEqual(decoded.bombs,g.bombs)
 for(const [j,p] of decoded.players.entries()){
  const src=g.players[j]
  for(const [k,v] of Object.entries(src)){
   if(typeof v==='number')assert(Math.abs(p[k]-v)<.00051,k)
   else assert.deepEqual(p[k],v,k)
  }
  assert.equal(p.x,src.x);assert.equal(p.z,src.z)
 }
 assert(!unpackFrame(data,g,3));assert(!unpackFrame(data,base,4))
 assert(!unpackFrame(data.slice(0,-1),base,3))
 const commands=Array.from({length:10},(_,i)=>({...empty(),seq:i+1,act:i===7?key.swap:0,slot:4}))
 const packet=packInputs(3,2,commands,150)
 assert.deepEqual(unpackInputs(packet,3,2,6).map(i=>i.seq),[7,8,9,10])
 assert.equal(unpackInputs(packet,3,2,6)[1].slot,4)
 assert(!unpackInputs(packet,4,2,0));assert(!unpackInputs(packet,3,3,0))
 assert(!unpackInputs(packet.slice(0,15),3,2,0))
 console.log('Full room packet, wall precision, duplicate and stale packet checks passed')
}

// A paired transport with delayed reliable delivery and an unordered path.
// Every tenth movement datagram is lost. A few arrive twice or out of order.
function match(fast){
 let t=0,lost=0,sent=0,ready=[],ends=0,peers=new Map()
 const later=(delay,run)=>ready.push({at:t+delay,run})
 const deliver=()=>{
  const now=ready.filter(e=>e.at<=t);ready=ready.filter(e=>e.at>t)
  for(const e of now)e.run()
 }
 class Link extends EventEmitter{
  open=true
  dataChannel={bufferedAmount:0}
  peerConnection={createDataChannel:(name,options)=>{
   if(!fast)throw Error('No secondary channel')
   assert.equal(options.maxRetransmits,0);assert.equal(options.ordered,false);assert(options.negotiated)
   return this.channel={readyState:'open',bufferedAmount:0,send:data=>{
    const n=++sent
    if(n%10===5){lost++;return}
    const run=()=>this.other.channel.onmessage({data})
    later(1+n*7%5,run)
    if(n%13===0)later(8,run)
   }}
  }}
  send(m){const msg=structuredClone(m);later(3,()=>this.other.emit('data',msg))}
 }
 globalThis.Peer=class extends EventEmitter{
  constructor(id){super();peers.set(id,this);later(1,()=>this.emit('open'))}
  connect(id){
   const a=new Link(),b=new Link()
   a.other=b;b.other=a
   peers.get(id).emit('connection',b);later(1,()=>a.emit('open'))
   return a
  }
  destroy(){}
 }
 const received=[],actual=[]
 const hooks={lobby(){},notice(){},stage(){},fail:assert.fail,events(list){received.push(...list)},end(){ends++}}
 const host=new Room('',roster[0],config,{...hooks,begin(g){host.game=g}})
 const guest=new Room(host.code,roster[1],config,{...hooks,begin(){}})
 try{
  for(;t<24;t++)deliver()
  assert(guest.live&&guest.packed);assert.equal(host.roster.length,2)
  host.launch()
  const g=host.game,link=host.links.get(1)
  let seq=0,lastAck=0,lastTick=-181
  for(;t<690;t++){
   deliver()
   if(guest.game){
    const client=guest.game,p=client.players[1]
    if(client.tick>=0){
     seq++
     const act=seq===37?key.dash:seq===87?key.jump:seq===222?key.swap:seq===306?key.grenade:0
     guest.predict(p,{...empty(),seq,act,slot:2,x:seq<280?1:0,fire:seq===135,pitch:1.2})
    }
    guest.interpolate(dt)
    assert(client.tick>=lastTick&&p.ack>=lastAck)
    assert(Number.isFinite(guest.camera(p,dt).x)&&Number.isFinite(client.players[0].x))
    lastTick=client.tick;lastAck=p.ack
   }
   // Drop the updates carrying the first dash. History must recover it once.
   if(fast)guest.channel.bufferedAmount=seq>=36&&seq<=39?5000:0
   step(g,p=>p.id?host.command(p):empty())
   const x=g.players[1].x
   host.hostView(g,dt);assert.equal(g.players[1].x,x)
   actual.push(...g.events);host.sync(g,g.events);g.events=[]
   assert(link.queue.length<=12)
  }
  assert(lastAck>seq-24);assert(guest.pending.length<24)
  if(fast)assert(lost>40)
  for(const k of ['dash','jump','shot','swap','toss','blast'])assert.equal(actual.filter(e=>e[0]===k).length,1,k)
  const old=packFrame(g,host.round)
  g.over=true;g.winner=1
  if(fast)link.channel.bufferedAmount=9000
  host.sync(g,[])
  for(let i=0;i<10;i++){t++;deliver()}
  assert.equal(ends,1);assert.deepEqual(received,actual)
  assert.equal(guest.game.winner,1);assert.deepEqual(guest.game.players,g.players)
  host.launch()
  for(let i=0;i<5;i++){t++;deliver()}
  guest.frame(old)
  assert.equal(guest.game.tick,-180);assert.equal(guest.pending.length,0)
  assert.equal(host.round,2);assert.equal(guest.round,2)
  console.log(fast?'Delayed, reordered, repeated and lost updates':'Reliable channel fallback','passed including combat, results and rematch')
 }finally{host.close();guest.close()}
}
const original=globalThis.Peer
try{match(true);match(false)}finally{if(original)globalThis.Peer=original;else delete globalThis.Peer}
