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
export function arena(id){
 const blocks=[],zones=[[0,0],[-17,0],[17,0]],pads=[],spawns=[]
 function add(x,z,w,d,h,k='wall'){blocks.push({x,z,w,d,h,k,l:x-w/2,r:x+w/2,b:z-d/2,t:z+d/2})}
 function pair(...args){add(...args);args[0]*=-1;args[1]*=-1;add(...args)}
 if(id===3){
  pair(0,-48.6,98.4,1.2,5,'edge');pair(48.6,0,1.2,96,5,'edge')
  for(let i=0;i<4;i++){
   let a=i*Math.PI/2
   function sector(x,z,w,d,h,k){
    add(Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a)),i%2?d:w,i%2?w:d,h,k)
   }
   sector(0,32,5,8,5,'tower');sector(9,36,8,3,3.3,'cargo');sector(-12,35,4,4,2.6,'case')
   sector(17,24,5,10,4.1,'wall');sector(25,33,4,4,1.2,'case')
   sector(33,35,6,7,6.5,'tower');sector(10,16,4,4,1.26,'case')
   sector(-7,22,10,3,3.6,'cargo');sector(0,10,6,3,3.6,'wall')
   sector(6,6,3,3,1.25,'case');sector(20,12,6,3,3.5,'cargo')
   sector(-22,32,3,6,3.1,'wall');sector(22,22,3,3,1.3,'case')
   for(let [x,z] of [[-42,42],[0,43],[23,42],[-25,41],[10,28]])spawns.push([Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a))])
   for(let [x,z] of [[0,19],[27,26]])pads.push([Math.round(x*cos(a)-z*sin(a)),Math.round(z*cos(a)+x*sin(a))])
  }
  return {blocks,zones:[[0,0],[-26,-23],[26,23],[25,-23],[-25,23]],spawns,pads,id,radius:48}
 }
 pair(0,-24.6,50.4,1.2,4.5,'edge');pair(24.6,0,1.2,48,4.5,'edge')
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
 for(let s of [-1,1]){
  for(let [x,z] of [[-21,21],[21,21],[-6,21],[8,21],[-21,3],[21,3],[0,15]])if(!overlap(blocks,x*s,z*s,.6))spawns.push([x*s,z*s])
  for(let [x,z] of [[20,0],[0,13.7]])if(!overlap(blocks,x*s,z*s,.4))pads.push([x*s,z*s])
 }
 return {blocks,zones,spawns,pads,id,radius:24}
}
export const inside=(a,x,z,r=0)=>x>a.l-r&&x<a.r+r&&z>a.b-r&&z<a.t+r
function overlap(blocks,x,z,r){return blocks.some(a=>inside(a,x,z,r))}
// Slab test against walls, cover, floor and player hitboxes.
function box(x,y,z,ix,iy,iz,l,r,b,t,lo,hi,limit){
 let a=(l-x)*ix,c=(r-x)*ix,d=(b-z)*iz,e=(t-z)*iz,f=(lo-y)*iy,g=(hi-y)*iy
 let near=Math.max(Math.min(a,c),Math.min(d,e),Math.min(f,g),0)
 return near<=Math.min(Math.max(a,c),Math.max(d,e),Math.max(f,g),limit)?near:limit
}
export function cast(world,x,y,z,u,v,w,limit=150,margin=0){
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
export function move(world,p,i){
 p.yaw=i.yaw;p.pitch=i.pitch;p.aim=i.aim&&p.weapon!==knife
 let x=i.x*cos(i.yaw)+i.z*sin(i.yaw),z=i.x*sin(i.yaw)-i.z*cos(i.yaw)
 const len=Math.max(1,hypot(x,z)),speed=(p.aim?3.55:world.id===3?7.6:6.45)*(p.weapon===knife?1.19:1)*(p.boost>0?1.33:1)*(p.use>0?.55:1)/len
 p.dash=Math.max(0,p.dash-dt);p.burst=Math.max(0,p.burst-dt)
 if(i.act&1&&!p.dash){
  p.dash=3.2;p.burst=.145
  if(hypot(x,z)<.1){x=sin(i.yaw);z=-cos(i.yaw)}
  let s=26/hypot(x,z);p.vx=x*s;p.vz=z*s
 }
 if(!p.burst){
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
