import {dt,knife,gear,weapons,ladder,family,sin,cos,hypot,clamp,arena,maxPlayers,guns,targets,empty,cast,sight,ray,move,angle,dist,order,inside} from './arena.mjs?v=17'
const random=Math.random, pick=a=>a[Math.floor(random()*a.length)]
const botNames=['Juno','Knox','Mako','Silva','Kite','Rei','Dune','Rook','Echo','Kuro','Nyx','Atlas','Nova','Pax','Ember','Zane']
const graphs=[]
function graph(world){
 const cached=graphs[world.id]
 if(cached?.radius===world.radius)return cached.navigate
 let nodes=[]
 for(let a of world.blocks)for(let x of [a.l-.68,a.r+.68])for(let z of [a.b-.68,a.t+.68]){
  if(Math.abs(x)<world.radius-.5&&Math.abs(z)<world.radius-.5&&!world.blocks.some(b=>inside(b,x,z,.5)))nodes.push({x,z,y:-.95})
 }
 // Navigation rays are all horizontal at the same height. Test just the
 // expanded XZ footprints and stop as soon as cover obstructs the segment.
 const obstacles=world.blocks.filter(o=>o.h+.46>=.55)
 function direct(a,b,margin=.4){
  const dx=b.x-a.x,dz=b.z-a.z
  const left=Math.min(a.x,b.x)-margin,right=Math.max(a.x,b.x)+margin
  const bottom=Math.min(a.z,b.z)-margin,top=Math.max(a.z,b.z)+margin
  const len=hypot(dx,dz)||1,limit=len-.001
  const ix=1/(dx/len||1e-9),iz=1/(dz/len||1e-9)
  for(let o of obstacles){
   if(o.h+margin<.55||o.r<left||o.l>right||o.t<bottom||o.b>top)continue
   const x1=(o.l-margin-a.x)*ix,x2=(o.r+margin-a.x)*ix
   const z1=(o.b-margin-a.z)*iz,z2=(o.t+margin-a.z)*iz
   const near=Math.max(0,Math.min(x1,x2),Math.min(z1,z2))
   if(near<limit&&near<=Math.min(Math.max(x1,x2),Math.max(z1,z2)))return false
  }
  return true
 }
 // Build visibility edges once and search only the part of the graph
 // needed for each route. No cubic all-pairs pass when starting a match.
 const edges=nodes.map(()=>[])
 for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
  const a=nodes[i],b=nodes[j]
  // A* can chain neighbouring corners. Long unobstructed stretches
  // are skipped by the direct visibility check when following a route.
  if((a.x-b.x)**2+(a.z-b.z)**2<=32**2&&direct(a,b,.46)){
   const length=dist(a,b)
   edges[i].push([j,length]);edges[j].push([i,length])
  }
 }
 const routes=new Map()
 function route(from,to){
  const key=from*nodes.length+to
  if(routes.has(key))return routes.get(key)
  const cost=new Float64Array(nodes.length).fill(Infinity),prev=new Int32Array(nodes.length)
  const open=new Set([from]),estimate=new Float64Array(nodes.length)
  cost[from]=0
  while(open.size){
   let best=Infinity,i
   for(const k of open)if(estimate[k]<best){i=k;best=estimate[k]}
   if(i===to){
    const path=[]
    while(i!==from){path.push(nodes[i]);i=prev[i]}
    if(routes.size>=1024)routes.delete(routes.keys().next().value)
    routes.set(key,path)
    return path
   }
   open.delete(i)
   for(const [k,len] of edges[i]){
    const d=cost[i]+len
    if(d>=cost[k])continue
    cost[k]=d;prev[k]=i;estimate[k]=d+dist(nodes[k],nodes[to]);open.add(k)
   }
  }
  return []
 }
 function closest(a){
  let best=Infinity,m=-1
  for(let i=0;i<nodes.length;i++){
   const n=nodes[i],d=(a.x-n.x)**2+(a.z-n.z)**2
   if(d<best&&direct(a,n)){m=i;best=d}
  }
  return m
 }
 const navigate=(a,b)=>{
  if(direct(a,b))return b
  let i=closest(a),j=closest(b)
  if(i<0||j<0)return b
  for(const node of route(i,j))if(direct(a,node))return node
  return nodes[i]
 }
 graphs[world.id]={radius:world.radius,navigate}
 return navigate
}
export function start(config,roster,state=null){
 const n=Math.min(maxPlayers,Math.max(roster.length,Math.trunc(config.size)||0))
 const world=arena(config.map,n),team=config.mode===1||config.mode===2
 const game={world,config,team,tick:-180,goal:targets[config.mode][config.length],limit:[150,240,360][config.length]*60,
  score:[0,0],zone:0,owner:-1,players:[],events:[],bombs:[],kits:world.pads.map(()=>0),over:false,winner:-1,
  nav:null,brains:new Map(),history:[]}
 // Guests use the host's exact initial positions and never simulate bots.
 if(state)return Object.assign(game,state)
 if(config.size)game.nav=graph(world)
 for(let j=0;j<n;j++){
  let human=roster[j],kit=human?.kit??[0,1,2,0,3,1,0,2,5,6,1,7,3,2,5,0][j]
  let p={id:human?.id??(10000+j),name:human?.name??botNames[j],bot:!human,team:team?j%2:j,
   finishes:human?.finishes,...weapons({kit,second:human?.second}),optic:human?.optic??0,skin:human?.skin??j%6,hold:0,k:0,d:0,streak:0,best:0,heads:0,damage:0,shots:0,hits:0,life:0,ack:0}
  spawn(game,p);game.players.push(p)
 }
 return game
}
function spawn(g,p){
 let best=-Infinity,loc
 const target=Math.min(39,g.world.radius*1.16)
 for(let [x,z] of g.world.spawns){
  const m={x,z,y:0}
  let nearest=Infinity,ally=Infinity,exposed=false
  for(let q of g.players)if(q.hp>0&&q.id!==p.id){
   const d=dist(m,q)
   if(q.team===p.team)ally=Math.min(ally,d)
   else{
    nearest=Math.min(nearest,d)
    if(d<55&&sight(g.world,m,q))exposed=true
   }
  }
  // Prefer cover one short run from a fight, even in two-player rooms.
  let score=Number.isFinite(nearest)?-Math.abs(nearest-target):-Math.abs(hypot(x,z)-Math.min(32,g.world.radius*.77))
  score-=Math.max(0,21-nearest)*3+Math.max(0,11-ally)*5+(exposed?16:0)
  // Spread starting positions across the larger maps. Respawns favour
  // getting back into combat, even after someone has left the room.
  if(g.tick<0&&g.world.radius>=85){
   const offset=Math.max(Math.abs(x),Math.abs(z))/g.world.radius
   score+=offset*16+Math.min(ally,33)*.6
  }
  score+=random()*9
  if(g.team&&Math.sign(z)!==(p.team?-1:1))score-=g.tick<0?150:12
  if(score>best){loc=m;best=score}
 }
 let w=g.config.mode===3?ladder[p.k%ladder.length]:p.kit
 Object.assign(p,loc,{yaw:Math.atan2(-loc.x,loc.z),pitch:0,vx:0,vy:0,vz:0,ground:true,aim:false,hp:100,
  weapon:w,slot:0,mag:guns[w].mag,ammo:[guns[w].mag,guns[p.second].mag,guns[4].mag],life:p.life+1,shield:g.tick<0?.65:1.6,
  dash:0,burst:0,cool:0,reload:0,grenade:0,boost:0,med:1,drink:1,use:0,item:0,rounds:0,dead:0,killer:-1,last:-1000,fired:-1000,heat:0,headFall:false,drawTime:0,sinceShot:2,windup:0,botWindow:-1000,botDamage:0})
 g.brains.set(p.id,{think:0,goal:null,side:1,switch:0,target:-1,react:0,err:0,vertical:0})
}
// A bot commits to a short volley, then has to settle its aim again.
// Timings are simulation ticks, independent of the device's frame rate.
const skill=[
 {reaction:65,volley:11,rest:54,spread:.108,close:.66,turn:.048,speed:.58},
 {reaction:42,volley:17,rest:32,spread:.070,close:.48,turn:.070,speed:.74},
 {reaction:24,volley:26,rest:17,spread:.046,close:.32,turn:.098,speed:.86},
 {reaction:14,volley:36,rest:9,spread:.025,close:.16,turn:.148,speed:.98}
]
function think(g,p){
 let b=g.brains.get(p.id),i=empty(),diff=g.config.diff,level=skill[diff]
 let target=g.players.find(q=>q.hp>0&&q.id===b.target)
 if(--b.think<=0||!target&&b.target>=0){
  b.think=5+Math.floor(random()*4)
  let enemies=g.players.filter(q=>q.hp>0&&q.team!==p.team).sort((a,c)=>dist(p,a)-dist(p,c))
  target=enemies.find(q=>!q.shield&&dist(p,q)<(p.weapon===3?66:p.weapon===2?19:39)&&sight(g.world,p,q))
  if(b.target!==target?.id){
   b.react=g.tick+level.reaction+random()*12
   b.until=0
  }
  b.target=target?.id??-1
  let jitter=target?Math.hypot(level.spread,level.close/Math.max(2,dist(p,target))):0
  b.err=(random()*2-1)*jitter;b.vertical=(random()*2-1)*jitter*.7
  let dest=enemies[0]||{x:0,z:0}
  if(g.config.mode===2&&(p.id%3||g.owner!==p.team)){
   let [x,z]=g.world.zones[g.zone];dest={x,z}
  }
  if(p.hp<37){
   let med=g.world.pads.map(([x,z],k)=>({x,z,k})).filter(o=>!g.kits[o.k]&&dist(o,p)<14).sort((a,c)=>dist(p,a)-dist(p,c))[0]
   if(med)dest=med
  }
  b.goal=g.nav(p,dest)
  if(hypot(p.vx,p.vz)<.4&&dist(p,dest)>3&&random()<.45)i.act|=2
 }
 if(--b.switch<=0){b.switch=28+random()*48;b.side=random()<.5?-1:1}
 let goal=b.goal||p,dx=goal.x-p.x,dz=goal.z-p.z
 if(!target&&diff&&p.drink&&random()<.004)i.act|=64
 let yaw=Math.atan2(dx,-dz),pitch=0,speed=level.speed
 if(target){
  let d=dist(p,target)
  yaw=Math.atan2(target.x-p.x,p.z-target.z)+b.err
  pitch=Math.atan2(target.y-p.y-[.57,.48,.34,.23][diff],Math.max(.1,d))+b.vertical
  if(b.until&&g.tick>=b.until){
   b.until=0;b.react=g.tick+level.rest*(.8+random()*.4)
  }
  if(g.tick>=b.react&&Math.abs(angle(yaw-p.yaw))<.12&&!p.reload&&!p.use){
   if(!b.until)b.until=g.tick+level.volley
   i.fire=true
  }
  i.aim=d>13&&p.weapon!==2
  if(g.config.mode!==2||g.owner===p.team&&d<7){
   let approach=clamp((d-(p.weapon===2?3:p.weapon===3?16:9))*.26,-.68,1)
   dx=sin(yaw)*approach+cos(yaw)*b.side*.74;dz=-cos(yaw)*approach+sin(yaw)*b.side*.74
  }
  if(diff&&p.hp<43&&p.med&&!p.use&&random()<.015)i.act|=32
  if(diff>=2&&d>7&&d<18&&random()<.001*(diff-1)&&!p.grenade)i.act|=16
  if(diff>=2&&p.hp<64&&random()<.006*(diff-1)&&!p.dash)i.act|=1
 }else{
  if(p.mag<guns[p.weapon].mag*.48)i.act|=4
  if(hypot(dx,dz)>12)speed=Math.max(speed,.95)
 }
 let turn=level.turn
 i.yaw=p.yaw+clamp(angle(yaw-p.yaw),-turn,turn);i.pitch=p.pitch+(pitch-p.pitch)*.25
 let f=speed/Math.max(1,hypot(dx,dz))
 i.x=(dx*cos(i.yaw)+dz*sin(i.yaw))*f;i.z=(dx*sin(i.yaw)-dz*cos(i.yaw))*f
 return i
}
function hurt(g,p,q,n,head,weapon){
 if(!q||q.hp<=0||q.shield>0||p.team===q.team||g.over)return
 // Limit the entire incoming volley, including overlapping bots and all pellets.
 // One budget per life and victim. Human shots always keep their full damage.
 if(p.bot&&!q.bot){
  const diff=g.config.diff
  if(g.tick-q.botWindow>=[54,39,24,16][diff]){q.botWindow=g.tick;q.botDamage=0}
  n=Math.min(Math.round(n*[.68,.83,.95,1][diff]),[30,47,68,84][diff],
   [38,58,80,92][diff]-q.botDamage)
  if(n<=0)return
  q.botDamage+=n
 }
 let value=Math.min(q.hp,Math.round(n))
 q.hp-=value;q.last=g.tick;p.damage+=value;p.hits++
 g.events.push(['hit',p.id,q.id,value,head,q.hp])
 if(q.hp)return
 p.k++;p.streak++;p.best=Math.max(p.best,p.streak);if(head)p.heads++
 q.headFall=head;q.streak=0;q.d++;q.dead=2.65;q.killer=p.id
 if(g.config.mode===1)g.score[p.team]++
 if(g.config.mode===3){p.drawTime=.23;p.rounds=0;p.weapon=ladder[p.k%ladder.length];p.mag=guns[p.weapon].mag;p.reload=0;p.cool=.29;p.heat=0}
 g.events.push(['kill',p.id,q.id,weapon,head,p.streak])
 if((!g.team&&p.k>=g.goal)||(g.config.mode===1&&g.score[p.team]>=g.goal)){
  g.over=true;g.winner=g.team?p.team:p.id
 }
}
function slash(g,p,i){
 const blade=gear[knife]
 p.shield=0;p.fired=g.tick;p.sinceShot=0;p.cool=blade.rate;p.shots++
 g.events.push(['slash',p.id])
 // Sweep a short forward arc. Resolve one visible opponent against cover.
 let best=blade.range,victim
 const past=g.history[g.history.length-1-Math.min(12,i.rewind||0)]||g.players
 for(let q of past){
  if(!q.hp||p.team===q.team||q.shield)continue
  let x=q.x-p.x,z=q.z-p.z,y=q.y-p.y,d=hypot(x,z),r=hypot(d,y)
  if(r>best||Math.abs(y)>1.45||Math.abs(angle(Math.atan2(x,-z)-p.yaw))>.88||
    Math.abs(Math.atan2(y,Math.max(.5,d))-p.pitch)>.98||!sight(g.world,p,q))continue
  best=r;victim=q
 }
 if(victim){
  let target=g.players.find(q=>q.id===victim.id&&q.life===victim.life)
  if(target&&sight(g.world,p,target))hurt(g,p,target,blade.dmg,false,knife)
 }
}
function shoot(g,p,i){
 let w=p.weapon,a=guns[w],spread=a.spread*(i.aim?(family[w]===3?.04:family[w]===2?.81:.43):1)*(1+p.heat*.9+(!p.ground?.6:0))
 let rewind=Math.min(12,Math.max(0,i.rewind||0))
 let past=g.history[g.history.length-1-rewind]||g.players
 let impacts=[],damage=new Map()
 p.mag--;p.cool+=a.rate;p.shield=0;p.fired=g.tick;p.sinceShot=0;p.shots+=a.pellets
 p.heat=Math.min(1,p.heat+.28)
 for(let j=0;j<a.pellets;j++){
  let r=Math.sqrt(random())*spread,t=random()*Math.PI*2
  let h=ray(g.world,p,past,p.yaw+r*cos(t),p.pitch+r*sin(t))
  if(j<5)impacts.push(h.end.map(v=>+v.toFixed(2)))
  if(h.victim!=null){
   let falloff=clamp(1-(h.length-a.range)*.029,family[w]===2?.18:.65,1)
   let o=damage.get(h.victim)||{n:0,head:false,count:0}
   o.n+=a.dmg*(h.head?a.multi:1)*falloff;o.head||=h.head;o.count++;damage.set(h.victim,o)
  }
 }
 g.events.push(['shot',p.id,w,impacts])
 for(let [id,h] of damage){
  let q=g.players.find(q=>q.id===id)
  if(q&&past.find(o=>o.id===id)?.life===q.life){p.hits+=h.count-1;hurt(g,p,q,h.n,h.head,w)}
 }
}
function bomblets(g){
 for(let b of g.bombs){
  b.vy-=16*dt
  for(let axis of ['x','z','y']){
   let v='v'+axis,old=b[axis];b[axis]+=b[v]*dt
   if(b.y<.12||g.world.blocks.some(a=>b.y<a.h+.1&&inside(a,b.x,b.z,.1))){
    b[axis]=old;b[v]*=-.53
    if(axis==='y'){b.vx*=.82;b.vz*=.82}
    if(Math.abs(b[v])>1.6)g.events.push(['bounce',b.x,b.z])
   }
  }
  if(--b.fuse<=0){
   let owner=g.players.find(p=>p.id===b.id)
   g.events.push(['blast',b.x,b.y,b.z])
   if(owner)for(let q of g.players){
    let x=q.x-b.x,y=q.y+1-b.y,z=q.z-b.z,d=hypot(x,y,z)||.001
    if(d<6&&cast(g.world,b.x,b.y,b.z,x/d,y/d,z/d,d)>=d-.01)hurt(g,owner,q,Math.min(125,160-26*d),false,-1)
   }
  }
 }
 g.bombs=g.bombs.filter(b=>b.fuse>0)
}
export function step(g,get){
 if(g.over||++g.tick<0)return
 const frame=g.history.length===16?g.history.shift():[]
 frame.length=g.players.length
 for(let j=0;j<frame.length;j++){
  const p=g.players[j],o=frame[j]??={}
  o.id=p.id;o.x=p.x;o.y=p.y;o.z=p.z;o.hp=p.hp;o.shield=p.shield;o.team=p.team;o.life=p.life
 }
 g.history.push(frame)
 g.kits=g.kits.map(n=>Math.max(0,n-1))
 for(let p of g.players){
  if(g.over)break
  let i=p.bot?null:get(p)
  if(i)p.ack=i.seq
  if(!p.hp){if((p.dead-=dt)<=0)spawn(g,p);continue}
  if(p.bot){
   if(p.weapon===knife){p.slot=0;p.weapon=p.kit;p.mag=p.ammo[0]}
   i=think(g,p)
  }
  if(i){
   let dash=p.dash,jump=p.ground
   move(g.world,p,i)
   if(p.dash>dash)g.events.push(['dash',p.id])
   if(jump&&!p.ground&&p.vy>0)g.events.push(['jump',p.id])
  }else i={...empty(),yaw:p.yaw,pitch:p.pitch}
  p.shield=Math.max(0,p.shield-dt);p.grenade=Math.max(0,p.grenade-dt)
  p.drawTime=Math.max(0,p.drawTime-dt);p.sinceShot=Math.min(2,p.sinceShot+dt)
  p.cool=Math.max(-.01,p.cool-dt);p.heat=Math.max(0,p.heat-dt*1.38)
  if(p.hp<100&&g.tick-p.last>390&&g.tick%4===0)p.hp++
  g.world.pads.forEach(([x,z],k)=>{
   if(!g.kits[k]&&p.hp<100&&hypot(x-p.x,z-p.z)<1.22){p.hp=Math.min(100,p.hp+48);g.kits[k]=600;g.events.push(['heal',p.id])}
  })
  p.boost=Math.max(0,p.boost-dt)
  if(p.boost>0&&g.tick%15===0)p.hp=Math.min(100,p.hp+2)
  if(p.use>0){
   p.use=Math.max(0,p.use-dt)
   if(i.fire){p.use=0;p.item=0}
   else if(!p.use){
    if(p.item===1){p.hp=Math.min(p.hp+65,100);p.med--}
    else {p.drink--;p.boost=9}
    g.events.push([p.item===1?'heal':'boost',p.id]);p.item=0
   }
  }
  if(!p.use&&(i.act&16)&&!p.grenade&&g.config.mode!==3){
   p.grenade=12;p.shield=0;p.windup=11;p.rounds=0;p.reload=0;p.cool=Math.max(.36,p.cool)
   g.events.push(['toss',p.id])
  }
  if(p.windup){
   if(!--p.windup)g.bombs.push({id:p.id,x:p.x,y:p.y+1.45,z:p.z,vx:sin(p.yaw)*cos(p.pitch)*17,vy:4.2+sin(p.pitch)*17,vz:-cos(p.yaw)*cos(p.pitch)*17,fuse:80})
   continue
  }
  if(!p.use&&!i.fire){
   if(i.act&32&&p.med&&p.hp<100){p.use=1.5;p.item=1}
   else if(i.act&64&&p.drink&&!p.boost){p.use=.78;p.item=2}
   if(p.use){g.events.push([p.item===1?'wrap':'sip',p.id]);p.rounds=0;p.reload=0}
  }
  if(p.use)continue
  if(i.act&8&&g.config.mode!==3){
   let next=i.slot>=1&&i.slot<=4?i.slot-1:(p.slot+1)%4
   if(next!==p.slot){
    if(p.weapon!==knife)p.ammo[p.slot]=p.mag
    p.drawTime=.23;p.slot=next
    p.weapon=[p.kit,p.second,4,knife][next]
    p.mag=p.ammo[next]??0;if(p.weapon===knife)p.aim=false
    p.rounds=0;p.reload=0;p.heat=0;p.cool=Math.max(.23,p.cool)
    g.events.push(['swap',p.id])
   }
  }
  if(p.weapon===knife){
   if(i.fire&&p.cool<=0)slash(g,p,i)
   continue
  }
  let a=guns[p.weapon]
  if(p.reload>0){
   p.reload=Math.max(0,p.reload-dt)
   if(!p.reload){p.mag=a.mag;g.events.push(['ready',p.id])}
  }else if((i.act&4||!p.mag)&&p.mag<a.mag&&p.cool<=0){
   p.reload=a.reload;g.events.push(['reload',p.id])
  }else if((i.fire||p.rounds)&&p.cool<=0&&p.mag){
   let burst=p.weapon===5
   if(burst&&!p.rounds)p.rounds=3
   shoot(g,p,i)
   if(burst&&p.weapon===5&&(--p.rounds===0||!p.mag)){p.cool=.32;p.rounds=0}
  }
 }
 bomblets(g)
 if(g.config.mode===2){
  g.zone=Math.floor(g.tick/1800)%g.world.zones.length
  let [x,z]=g.world.zones[g.zone],s=new Set(g.players.filter(p=>p.hp&&hypot(p.x-x,p.z-z)<3.6).map(p=>p.team))
  g.owner=s.size===2?-2:s.size?[...s][0]:-1
  if(g.owner>=0)for(let p of g.players)if(p.team===g.owner&&p.hp&&hypot(p.x-x,p.z-z)<3.6)p.hold++
  if(g.owner>=0&&g.tick%60===59&&++g.score[g.owner]>=g.goal){g.winner=g.owner;g.over=true}
 }
 if(g.tick>=g.limit&&!g.over){
  let [a,b]=order(g)
  g.winner=g.team?(g.score[0]===g.score[1]?-1:g.score[0]>g.score[1]?0:1):(!b||a.k>b.k||a.d<b.d||a.damage>b.damage?a.id:-1)
  g.over=true
 }
}
export function snapshot(g){
 const {tick,score,zone,owner,players,bombs,kits,over,winner}=g
 return {tick,score,zone,owner,players,bombs,kits,over,winner}
}
