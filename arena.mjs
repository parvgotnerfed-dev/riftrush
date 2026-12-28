// RiftRush | deterministic world and movement. Seconds and metres.
export const dt=1/60, sin=Math.sin, cos=Math.cos, hypot=Math.hypot, clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const modes=['Deathmatch','Team clash','Control','Arsenal']
export const maps=['Outpost 09','Nightfall','Frostline','Colossus']
export const rules=['Every runner for themselves. Reach the elimination target first.','Orange against blue. Each elimination scores for your squad.','Hold the marked ring without an enemy inside. The point moves every 30s.','Each elimination switches your weapon. Race through the weapon ladder.']
export const levels=['Easy','Normal','Hard','Elite']
export const skins=['Signal','Icebreaker','Volt','Orchid','Gold rush','Carbon']
export const colors=['#ff4c18','#22dcef','#b4f03a','#bc71ff','#ffb521','#485066']
export const guns=[
 // magazine, cadence, reload, body damage, still spread, pellets, multiplier, effective range
 ['M4A1','Assault rifle',30,.104,1.55,23,.009,1,1.8,31],
 ['MP5','Submachine gun',30,.075,1.32,16,.018,1,1.6,16],
 ['M870','Pump shotgun',7,.74,1.95,15,.106,9,1.35,9],
 ['AWM','Bolt-action sniper',5,1.02,2.15,85,.015,1,2.1,65],
 ['USP .45','Heavy pistol',12,.245,1.1,36,.013,1,1.9,25],
 ['M16A4','Burst rifle',30,.075,1.65,27,.008,1,1.7,36],
 ['M249','Light machine gun',100,.085,3.3,25,.017,1,1.6,37],
 ['MK 14','Marksman rifle',20,.335,1.84,48,.006,1,2,52],
].map(([name,type,mag,rate,reload,dmg,spread,pellets,multi,range])=>({name,type,mag,rate,reload,dmg,spread,pellets,multi,range}))
export const targets=[[8,15,25],[15,30,50],[30,60,100],[5,8,16]]
export const primaries=[0,1,2,3,5,6,7]
export function weapons({kit,second}){
 if(!primaries.includes(kit))kit=0
 if(!primaries.includes(second)||second===kit)second=kit===2?0:2
 return {kit,second}
}
export const ladder=[0,1,7,2,5,6,3,4]
export const family=[0,1,2,3,4,0,0,3]
export const knife=guns.length
export const gear=[...guns,{name:'Knife',type:'Melee',mag:0,reload:1,spread:0,rate:.46,dmg:58,range:2.05}]
export const finishOf=p=>p.finishes?.[p.weapon]??p.skin

export const sights=['Reflex','2×','4×','6×']
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const maxPlayers=16
// Keep the original 140 m layout at eight. Each additional pair opens 15 m.
export function arenaSize(count){
 const n=clamp(Math.trunc(count)||2,2,maxPlayers)
 return Math.round(n<=8?50+15*(n-2):140+7.5*(n-8))
}
export function arena(id,count=8){
 const blocks=[],zones=[],pads=[],spawns=[],radius=arenaSize(count)/2
 // Use whole rings of cover. Scale each layout in XZ only so crates remain
 // vaultable and weapons, movement and player hitboxes keep their real sizes.
 const duel=radius<40,outer=radius>55,extended=radius>=85
 const scale=radius/(duel?25:!outer?47.5:extended?94:70)
 const spacing=duel||id===3?1:1.45,width=duel?.9:id===3?1:1.24
 function add(x,z,w,d,h,k='wall'){blocks.push({x,z,w,d,h,k,l:x-w/2,r:x+w/2,b:z-d/2,t:z+d/2})}
 function pair(x,z,w,d,h,k){
  for(let s of [1,-1])add(s*x*spacing,s*z*spacing,w*width,d*width,h,k)
 }
 // Long outside lanes alternate between solid cover and low obstacles.
 // Rotate in quarter turns and mirror the side entrances by location.
 if(outer)for(let i=0;i<4;i++){
  const u=[1,0,-1,0][i],v=[0,1,0,-1][i],flip=id%2?-1:1
  const point=(x,z)=>[u*x*flip-v*z,v*x*flip+u*z]
  const cover=(x,z,w,d,h,k)=>add(...point(x,z),i%2?d:w,i%2?w:d,h,k)
  cover(-57,57,9,9,7,'tower')
  cover(-39,55,4,13,4.3,'wall')
  cover(-23,61,12,4,3.8,'cargo')
  cover(-13,51,4,4,1.24,'case')
  cover(0,56,6,8,id===1?8:5,'tower')
  cover(15,61,4,5,1.28,'case')
  cover(24,51,14,4,3.7,'cargo')
  cover(38,60,5,9,3.9,'wall')
  cover(49,52,4,4,1.22,'case')
  if(id>=2)cover(-47,65,5,4,2.75,'case')
  spawns.push(point(-32,53),point(9,57),point(50,62))
  pads.push(point(-46,51),point(30,58))
  zones.push(point(10,50))
  if(extended){
   // A second set of crossing lanes, with alternating high and low cover
   // between the original perimeter and the new corner towers.
   cover(-82,82,9,9,7,'tower')
   cover(-68,75,5,12,3.9,'wall')
   cover(-54,85,14,4,3.5,'cargo')
   cover(-45,74,4,4,1.25,'case')
   cover(-31,81,6,10,5.2,'tower')
   cover(-17,73,11,4,3.7,'cargo')
   cover(-7,85,5,5,1.23,'case')
   cover(6,77,4,12,4,'wall')
   cover(20,86,13,4,3.3,'cargo')
   cover(29,74,4,4,1.26,'case')
   cover(43,80,7,8,6,'tower')
   cover(57,73,10,4,3.3,'cargo')
   cover(66,85,4,6,1.28,'case')
   cover(75,68,4,9,3.8,'wall')
   spawns.push(point(-74,87),point(-39,77),point(0,83),point(36,75),point(59,85))
   pads.push(point(-57,76),point(48,87))
  }
 }
 function finish(inner){
  const objectives=outer?[...inner,zones[0],zones[2],zones[1],zones[3]]:inner
  const layout=blocks.splice(0)
  for(let s of [-1,1]){
   add(0,s*(radius+.6),radius*2+2.4,1.2,5,'edge')
   add(s*(radius+.6),0,1.2,radius*2,5,'edge')
  }
  for(const a of layout)add(a.x*scale,a.z*scale,a.w*scale,a.d*scale,a.h,a.k)
  for(const list of [spawns,pads,objectives])for(const p of list){p[0]*=scale;p[1]*=scale}
  return {blocks,zones:objectives,spawns,pads,id,radius}
 }
 if(id===3){
  for(let i=0;i<4;i++){
   let a=i*Math.PI/2
   function sector(x,z,w,d,h,k){
    add(Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a)),i%2?d:w,i%2?w:d,h,k)
   }
   if(duel){
    sector(0,10,6,3,3.6,'wall');sector(6,6,3,3,1.25,'case')
    sector(10,16,4,4,1.26,'case');sector(18,10,6,3,3.5,'cargo')
    sector(-6,19,8,3,3.6,'cargo');sector(18,18,4,5,5,'tower')
    const point=(x,z)=>[Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a))]
    spawns.push(point(-13,21),point(5,21),point(21,0))
    pads.push(point(0,15))
    continue
   }
   sector(0,32,5,8,5,'tower');sector(9,36,8,3,3.3,'cargo');sector(-12,35,4,4,2.6,'case')
   sector(17,24,5,10,4.1,'wall');sector(25,33,4,4,1.2,'case')
   sector(33,35,6,7,6.5,'tower');sector(10,16,4,4,1.26,'case')
   sector(-7,23,10,3,3.6,'cargo');sector(0,10,6,3,3.6,'wall')
   sector(6,6,3,3,1.25,'case');sector(20,12,6,3,3.5,'cargo')
   sector(-22,32,3,6,3.1,'wall');sector(22,22,3,3,1.3,'case')
   for(let [x,z] of [[-42,42],[0,43],[23,42],[-25,41],[10,28]])spawns.push([Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a))])
   for(let [x,z] of [[0,19],[27,26]])pads.push([Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a))])
  }
  if(duel)return finish([[0,0],[-11,-10],[11,10]])
  return finish([[0,0],[-26,-23],[26,23],[25,-23],[-25,23]])
 }
 if(id===0){
  pair(-11,-13,5,9,5.6,'tower'); pair(7,-10,9,3,3.7,'cargo')
  pair(-6,-4,5,3,3.4,'cargo');pair(4,-3,2.5,2.5,1.22,'case')
  pair(17,-7,3.3,7,3.9,'wall');pair(-20,-7,3.4,3.4,1.18,'case')
  pair(1,-17.5,3,3,2.8,'case');pair(16,-16,4,4,2.65,'case')
  pair(-10,1,2.5,5,1.3,'case');pair(-15,-4,3,3,2.6,'case')
 }else if(id===1){
  pair(0,-10,6,4,6.9,'tower');pair(10,-9,4,13,4,'cargo')
  pair(-6,-2,3.2,6,3.1,'wall');pair(-5,-15,4,4,1.28,'case')
  pair(18,-10,5,4,3.4,'cargo');pair(13,2,4,3,1.2,'case')
  pair(5,-17,2.6,2.6,2.6,'case');pair(0,-5,2.3,2.3,1,'case')
  pair(-16,-16,4,4,3.2,'wall');pair(-17,-5,2.8,2.8,2.8,'case')
 }else{
  pair(-13,-12,10,4,3.2,'cargo');pair(-6,-10,3,8,5.5,'tower')
  pair(10,-9,5,6,4,'wall');pair(4,-14,4,4,1.2,'case')
  pair(7,0,2.6,7,3.1,'cargo');pair(1,-5,4,2.5,1.25,'case')
  pair(16,-4,5,2.8,2.6,'wall');pair(-18,-5,3,3,1.2,'case')
  pair(-1,-18,5,2.5,2.7,'wall');pair(16,-16,3.3,3.3,3,'case')
 }
 // Preserve the centre and stagger high cover and vaultable crates across
 // the former boundary. Each flank has multiple ways back into mid.
 if(!duel){
  if(id===0){
   pair(25,23,5,6,4.5,'tower');pair(-22,26,7,3,3.3,'cargo')
   pair(10,25,8,3,3.3,'cargo');pair(-7,28,3,4,2.6,'wall')
   pair(27,9,3,7,3.2,'wall');pair(24,-10,4,5,3.4,'cargo')
   pair(-15,22,3,3,1.2,'case');pair(28,-18,3,3,1.2,'case')
  }else if(id===1){
   pair(-24,23,5,7,6.2,'tower');pair(21,25,3,8,4,'wall')
   pair(-8,25,10,3,3.4,'cargo');pair(7,28,4,4,2.7,'case')
   pair(26,-5,4,10,3.4,'cargo');pair(28,14,5,3,3,'wall')
   pair(14,22,3,3,1.2,'case');pair(24,6,3,3,1.2,'case')
  }else{
   pair(23,25,9,3,3.2,'cargo');pair(-25,23,3,9,3.2,'cargo')
   pair(-12,26,4,5,5.5,'tower');pair(5,24,6,3,3.8,'wall')
   pair(25,8,3,8,3.6,'wall');pair(27,-10,5,4,3.1,'cargo')
   pair(-2,28,3,3,1.2,'case');pair(28,17,3,3,1.2,'case')
  }
 }
 for(let s of [-spacing,spacing]){
  for(let [x,z] of [[-20,20],[20,20],[-6,21],[8,21],[-21,3],[21,3],[0,15],[-17,28],[16,28],[28,2]]){
   if(duel&&Math.max(Math.abs(x),Math.abs(z))>21)continue
   if(!overlap(blocks,x*s,z*s,.65))spawns.push([x*s,z*s])
  }
  for(let [x,z] of [[20,0],[0,13.7],[-28,15]])if((!duel||x!==-28)&&!overlap(blocks,x*s,z*s,.65))pads.push([x*s,z*s])
 }
 return finish([[0,0],[-17*spacing,0],[17*spacing,0]])
}
export const inside=(a,x,z,r=0)=>x>a.l-r&&x<a.r+r&&z>a.b-r&&z<a.t+r
function overlap(blocks,x,z,r){return blocks.some(a=>inside(a,x,z,r))}
// Slab test against walls, cover, floor and player hitboxes.
function box(x,y,z,ix,iy,iz,l,r,b,t,lo,hi,limit){
 let a=(l-x)*ix,c=(r-x)*ix,d=(b-z)*iz,e=(t-z)*iz,f=(lo-y)*iy,g=(hi-y)*iy
 let near=Math.max(Math.min(a,c),Math.min(d,e),Math.min(f,g),0)
 return near<=Math.min(Math.max(a,c),Math.max(d,e),Math.max(f,g),limit)?near:limit
}
export function cast(world,x,y,z,u,v,w,limit=300,margin=0){
 if(v<0)limit=Math.min(limit,-y/v)
 const ix=1/(u||1e-9),iy=1/(v||1e-9),iz=1/(w||1e-9)
 for(let a of world.blocks)limit=box(x,y,z,ix,iy,iz,a.l-margin,a.r+margin,a.b-margin,a.t+margin,-2,a.h+margin,limit)
 return limit
}
export function sight(world,a,b,margin=0){
 let dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,dist=hypot(dx,dy,dz)||1
 return cast(world,a.x,a.y+1.5,a.z,dx/dist,dy/dist,dz/dist,dist,margin)>=dist-.001
}
export function ray(world,p,players,yaw,pitch){
 let u=sin(yaw)*cos(pitch),v=sin(pitch),w=-cos(yaw)*cos(pitch),x=p.x,y=p.y+1.55,z=p.z
 let length=cast(world,x,y,z,u,v,w),victim=null,head=false
 let ix=1/(u||1e-9),iy=1/(v||1e-9),iz=1/(w||1e-9)
 for(let t of players){
  if(t.id===p.id||t.hp<=0||t.team===p.team||t.shield>0)continue
  let body=box(x,y,z,ix,iy,iz,t.x-.395,t.x+.395,t.z-.395,t.z+.395,t.y,t.y+1.47,length)
  let top=box(x,y,z,ix,iy,iz,t.x-.26,t.x+.26,t.z-.26,t.z+.26,t.y+1.47,t.y+1.97,length)
  if(Math.min(top,body)<length){head=top<body;victim=t.id;length=Math.min(top,body)}
 }
 return {victim,head,length,end:[x+u*length,y+v*length,z+w*length]}
}
export const key={dash:1,jump:2,reload:4,swap:8,grenade:16,med:32,drink:64}
export const empty=()=>({x:0,z:0,yaw:0,pitch:0,fire:false,aim:false,act:0,seq:0})
// One speed sample per simulation tick. The host and guest both advance
// the integer phase, so network rounding cannot lengthen the launch.
const dashSpeed=[32,39,41,40,39,38,36,34,32,29,25,21,16,11]
export const dashCooldown=3.2
export function move(world,p,i){
 p.yaw=i.yaw;p.pitch=i.pitch;p.aim=i.aim&&p.weapon!==knife
 let x=i.x*cos(i.yaw)+i.z*sin(i.yaw),z=i.x*sin(i.yaw)-i.z*cos(i.yaw)
 const len=Math.max(1,hypot(x,z)),speed=(p.aim?3.55:7.6)*(p.weapon===knife?1.19:1)*(p.boost>0?1.33:1)*(p.use>0?.55:1)/len
 p.dash=p.dash<=dt+.00051?0:p.dash-dt
 if(i.act&key.dash&&!p.dash){
  p.dash=dashCooldown;p.burst=dashSpeed.length
  if(hypot(x,z)<.1){x=sin(i.yaw);z=-cos(i.yaw)}
  const s=dashSpeed[0]/hypot(x,z);p.vx=x*s;p.vz=z*s
 }else if(p.burst){
  p.burst--
  const j=dashSpeed.length-p.burst
  // Scale surviving components only. A wall cancels motion on its axis.
  const ratio=p.burst?dashSpeed[j]/dashSpeed[j-1]:0
  p.vx*=ratio;p.vz*=ratio
  if(!p.burst){p.vx=x*speed;p.vz=z*speed}
 }else{
  let drag=p.ground?.32:.115
  p.vx+=(x*speed-p.vx)*drag;p.vz+=(z*speed-p.vz)*drag
 }
 if(i.act&2&&p.ground)p.vy=8.65
 p.vy-=24*dt;p.y+=p.vy*dt
 let r=.38
 p.x+=p.vx*dt
 for(let a of world.blocks)if(p.y<a.h-.12&&inside(a,p.x,p.z,r)){
  p.x=p.vx>0?a.l-r:a.r+r;p.vx=0
 }
 p.z+=p.vz*dt
 for(let a of world.blocks)if(p.y<a.h-.12&&inside(a,p.x,p.z,r)){
  p.z=p.vz>0?a.b-r:a.t+r;p.vz=0
 }
 let floor=0
 for(let a of world.blocks)if(inside(a,p.x,p.z,r))floor=Math.max(floor,a.h)
 p.ground=p.y<=floor
 if(p.ground){p.y=floor;p.vy=0}
}
export const angle=n=>Math.atan2(sin(n),cos(n))
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function order(game){return [...game.players].sort((a,b)=>b.k-a.k||a.d-b.d||b.damage-a.damage)}


// Each row belongs to one model. Finish families share unlock thresholds.
export const paints=[
 ['#ff4c18','#22dcef','#b4f03a','#bc71ff','#ffb521','#8794a1'],
 ['#fd6852','#5ff9d8','#77f667','#ff6dba','#ffd878','#9cb1b8'],
 ['#d98648','#76bfff','#dada40','#d369ff','#f28f25','#92928d'],
 ['#e32b31','#43cbff','#89e7a5','#9c72fc','#ffd556','#afbbd3'],
 ['#ff6848','#99f3ff','#bbfb44','#d29eff','#ffc435','#849db1'],
 ['#ed5034','#379be7','#6bc855','#a677f2','#f5a946','#8392b3'],
 ['#f07720','#3ce8ca','#b2c961','#d965ec','#e19d38','#838c93'],
 ['#ef473e','#acfaff','#96ff99','#bb75eb','#fbc77f','#879eb8']
]
export const receiver=['#42484f','#cee3ef','#27332c','#4b336d','#40332c','#212632']
