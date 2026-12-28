import {maxPlayers} from './arena.mjs?v=17'
// Full, independent frames. Only the initial roster and match rules are shared
// across frames, so a lost packet never invalidates the next one.
const position=['x','y','z'] // doubles keep both sides of a wall contact exact
const motion=['vx','vy','vz','yaw','pitch']
const counts=['ack','life','hold','k','d','streak','best','heads','damage','shots','hits']
const small=['hp','weapon','slot','mag','burst','med','drink','item','rounds','windup']
const timers=['shield','dash','cool','reload','grenade','boost','use','dead','heat','drawTime','sinceShot']
const playerBytes=2+position.length*8+motion.length*4+counts.length*2+small.length+timers.length*2+10
const header=17,bombBytes=27,allPlayers=255
// In large rooms keep the recipient's complete prediction state, including
// exact wall contacts. Other players need poses and scoreboard data only.
// Timers use ticks, except the 12-second grenade cooldown (20 Hz).
const visibleCounts=['life','k','d','heads','damage']
const visibleBytes=['hp','weapon','item','burst']
const visibleTimes=['shield','dash','reload','use','dead','drawTime','sinceShot','heat','grenade']
const velocity=['vx','vy','vz']
const remoteBytes=2+12+6+8+visibleCounts.length*2+2+visibleBytes.length+visibleTimes.length+1
const frameSize=(n,m,kits,compact)=>header+kits*2+(compact?
 playerBytes+(n-1)*remoteBytes+m*9:n*playerBytes+m*bombBytes)
const flags=p=>(p.bot?1:0)|(p.ground?2:0)|(p.aim?4:0)|(p.headFall?8:0)

export const personalizedFrame=g=>g.players.length>8||g.bombs.length>8

export function packFrame(g,round,viewer=g.players[0].id){
 const n=g.players.length,m=g.bombs.length,compact=personalizedFrame(g)
 const self=compact?g.players.findIndex(p=>p.id===viewer):allPlayers
 const v=new DataView(new ArrayBuffer(frameSize(n,m,g.kits.length,compact)))
 v.setUint32(0,round);v.setInt32(4,g.tick)
 v.setUint16(8,g.score[0]);v.setUint16(10,g.score[1]);v.setUint8(12,g.zone);v.setInt8(13,g.owner)
 v.setUint8(14,n);v.setUint8(15,m);v.setUint8(16,self)
 let o=header
 for(let j=0;j<n;j++){
  const p=g.players[j]
  v.setUint16(o,p.id);o+=2
  if(compact&&j!==self){
   for(const k of position){v.setFloat32(o,p[k]);o+=4}
   for(const k of velocity){v.setInt16(o,Math.round(p[k]*512));o+=2}
   v.setFloat32(o,p.yaw);v.setFloat32(o+4,p.pitch);o+=8
   for(const k of visibleCounts){v.setUint16(o,p[k]);o+=2}
   v.setInt16(o,p.fired);o+=2
   for(const k of visibleBytes)v.setUint8(o++,p[k])
   for(const k of visibleTimes)v.setUint8(o++,Math.round(p[k]*(k==='grenade'?20:60)))
   v.setUint8(o++,flags(p))
   continue
  }
  for(const k of position){v.setFloat64(o,p[k]);o+=8}
  for(const k of motion){v.setFloat32(o,p[k]);o+=4}
  for(const k of counts){v.setUint16(o,p[k]);o+=2}
  for(const k of small)v.setUint8(o++,p[k])
  for(const k of timers){v.setInt16(o,Math.round(p[k]*1000));o+=2}
  v.setInt16(o,p.killer);v.setInt16(o+2,p.last);v.setInt16(o+4,p.fired);o+=6
  for(const n of p.ammo)v.setUint8(o++,n)
  v.setUint8(o++,flags(p))
 }
 for(const n of g.kits){v.setUint16(o,n);o+=2}
 for(const b of g.bombs){
  v.setUint16(o,b.id);o+=2;v.setUint8(o++,b.fuse)
  if(compact){
   for(const k of position){v.setInt16(o,Math.round(b[k]*128));o+=2}
  }else for(const k of ['x','y','z','vx','vy','vz']){v.setFloat32(o,b[k]);o+=4}
 }
 return v.buffer
}

export function unpackFrame(data,g,round){
 if(!(data instanceof ArrayBuffer)||data.byteLength<header)return
 const v=new DataView(data),tick=v.getInt32(4),n=v.getUint8(14),m=v.getUint8(15)
 const self=v.getUint8(16),compact=self!==allPlayers
 if(v.getUint32(0)!==round||tick<=g.tick||!n||n>maxPlayers||m>maxPlayers||
    (compact&&self>=n)||data.byteLength!==frameSize(n,m,g.kits.length,compact))return
 const players=[],bombs=[],kits=[]
 let o=header
 for(let j=0;j<n;j++){
  const id=v.getUint16(o),base=g.players.find(p=>p.id===id);o+=2
  if(!base)return
  const p={...base}
  if(compact&&j!==self){
   for(const k of position){p[k]=v.getFloat32(o);o+=4}
   for(const k of velocity){p[k]=v.getInt16(o)/512;o+=2}
   p.yaw=v.getFloat32(o);p.pitch=v.getFloat32(o+4);o+=8
   for(const k of visibleCounts){p[k]=v.getUint16(o);o+=2}
   p.fired=v.getInt16(o);o+=2
   for(const k of visibleBytes)p[k]=v.getUint8(o++)
   for(const k of visibleTimes)p[k]=v.getUint8(o++)/(k==='grenade'?20:60)
  }else{
   for(const k of position){p[k]=v.getFloat64(o);o+=8}
   for(const k of motion){p[k]=v.getFloat32(o);o+=4}
   for(const k of counts){p[k]=v.getUint16(o);o+=2}
   for(const k of small)p[k]=v.getUint8(o++)
   for(const k of timers){p[k]=v.getInt16(o)/1000;o+=2}
   p.killer=v.getInt16(o);p.last=v.getInt16(o+2);p.fired=v.getInt16(o+4);o+=6
   p.ammo=[v.getUint8(o++),v.getUint8(o++),v.getUint8(o++)]
  }
  const flags=v.getUint8(o++)
  p.bot=!!(flags&1);p.ground=!!(flags&2);p.aim=!!(flags&4);p.headFall=!!(flags&8)
  players.push(p)
 }
 for(let j=0;j<g.kits.length;j++){kits.push(v.getUint16(o));o+=2}
 for(let j=0;j<m;j++){
  const b={id:v.getUint16(o),fuse:v.getUint8(o+2)};o+=3
  if(compact){
   for(const k of position){b[k]=v.getInt16(o)/128;o+=2}
  }else for(const k of ['x','y','z','vx','vy','vz']){b[k]=v.getFloat32(o);o+=4}
  bombs.push(b)
 }
 return {tick,score:[v.getUint16(8),v.getUint16(10)],zone:v.getUint8(12),owner:v.getInt8(13),players,kits,bombs}
}

// Each datagram repeats recent unacknowledged ticks, including one-shot
// actions. Sequence numbers suppress duplicates and late deliveries.
const inputBytes=18,lead=12
export function packInputs(round,life,history,viewTick){
 const first=Math.max(0,history.length-8)
 const v=new DataView(new ArrayBuffer(lead+inputBytes*(history.length-first)))
 v.setUint32(0,round);v.setUint16(4,life);v.setUint32(6,history[first].seq);v.setInt16(10,viewTick)
 for(let j=first,o=lead;j<history.length;j++,o+=inputBytes){
  const i=history[j]
  v.setFloat32(o,i.x);v.setFloat32(o+4,i.z);v.setFloat32(o+8,i.yaw);v.setFloat32(o+12,i.pitch)
  v.setUint8(o+16,i.act);v.setUint8(o+17,(i.slot||0)|(i.fire?8:0)|(i.aim?16:0))
 }
 return v.buffer
}

export function unpackInputs(data,round,life,last){
 if(!(data instanceof ArrayBuffer))return
 const v=new DataView(data),n=(data.byteLength-lead)/inputBytes
 if(!Number.isInteger(n)||n<1||n>8||v.getUint32(0)!==round||v.getUint16(4)!==life)return
 const batch=[],first=v.getUint32(6),view=v.getInt16(10)
 for(let j=0,o=lead;j<n;j++,o+=inputBytes){
  const seq=first+j
  if(seq<=last)continue
  const flags=v.getUint8(o+17)
  batch.push({seq,x:v.getFloat32(o),z:v.getFloat32(o+4),yaw:v.getFloat32(o+8),pitch:v.getFloat32(o+12),
   act:v.getUint8(o+16),slot:flags&7,fire:!!(flags&8),aim:!!(flags&16),view:view-(n-1-j)})
 }
 return batch
}
