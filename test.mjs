import assert from 'node:assert/strict'
import {arena,key,empty,ray,guns,inside,rng,move} from './arena.mjs'
import {Room} from './rooms.mjs'
Math.random=rng(746521)
const {start,step,snapshot}=await import('./match.mjs')
const config={map:0,mode:0,length:0,diff:1,size:2}
const humans=[0,1].map(id=>({id,kit:0,skin:0,name:'P'+id,optic:1}))
for(let w=0;w<guns.length;w++){
 let g=start(config,humans),[p,q]=g.players
 g.tick=1
 Object.assign(p,{x:0,y:0,z:2,shield:0,weapon:w,mag:guns[w].mag})
 Object.assign(q,{x:0,y:0,z:-2,shield:0})
 assert(ray(g.world,p,g.players,0,0).head)
 step(g,u=>({...empty(),fire:u===p}))
 assert(q.hp<100,'weapon '+w)
 assert.equal(p.mag,guns[w].mag-1)
 for(let i=0;i<400;i++)step(g,u=>({...empty(),act:u===p?key.reload:0}))
 assert.equal(p.mag,guns[w].mag)
}
console.log('All weapon damage, magazine, head hitbox and reload checks passed')
{
 let g=start(config,humans),p=g.players[0];g.tick=0;p.hp=23;p.last=0
 function run(act,n){for(let i=0;i<n;i++)step(g,u=>({...empty(),act:u===p&&i===0?act:0}))}
 run(key.med,93);assert.equal(p.hp,88);assert.equal(p.med,0)
 run(key.drink,64);assert(p.boost>8);assert.equal(p.drink,0)
 run(key.dash,3);assert(p.burst>0);run(key.jump,3);assert(p.y>0)
 run(0,585);assert.equal(p.boost,0)
 // A dash in the duel layout may already have collected this pickup.
 g.kits[0]=0;p.hp=24;p.last=g.tick;[p.x,p.z]=g.world.pads[0];run(0,1);assert.equal(p.hp,72);assert(g.kits[0]>0)
 run(key.grenade,95);assert(g.events.some(e=>e[0]==='blast'))
 console.log('Medkit, boost, dash, jump, pickups and grenades passed')
}
{
 let host=Object.create(Room.prototype),guest=Object.create(Room.prototype)
 let state=start(config,humans),client=Object.assign(start(config,humans),structuredClone(snapshot(state)))
 let q=[],down=[],acks=0
 Object.assign(host,{game:state,round:1,links:new Map([[1,{queue:q,c:{open:true,send:m=>down.push(structuredClone(m))}}]])})
 Object.assign(guest,{id:1,game:client,pending:[],batch:[],round:1,active:true,cb:{events(){},end(){}},frames:[],clock:-180,server:{open:true,send:m=>{if(m.t==='input')q.push(...structuredClone(m.batch))}}})
 for(let i=1;i<=450;i++){
  if(client.tick>=0)guest.predict(client.players[1],{...empty(),seq:i,x:1,yaw:i*.01,act:i===425?key.dash:0})
  step(state,p=>p.id?host.command(p):empty());host.sync(state,state.events);state.events=[]
  if(i%3===0){for(let m of down)guest.receive(m);down=[]}
  guest.interpolate(1/60);assert(Number.isFinite(client.players[0].x))
  assert(client.players[1].ack>=acks);acks=client.players[1].ack
 }
 assert(client.players[1].dash>2.5)
 assert(acks>440)
 assert(Math.hypot(state.players[1].x-client.players[1].x,state.players[1].z-client.players[1].z)<.25)
 console.log('Input acknowledgement, prediction and interpolation passed in memory')
}
{
 const {dashMotion}=await import('./camera.mjs')
 const world={blocks:[]}
 const fresh=()=>({x:0,y:0,z:0,ground:true,hp:100,weapon:0,dash:0,burst:0,vx:0,vy:0,vz:0})
 for(const [x,z] of [[0,0],[1,0],[-1,1],[0,-1],[.25,.15]]){
  const p=fresh()
  move(world,p,{...empty(),x,z,act:key.dash})
  assert(dashMotion(p,true)>0&&!dashMotion(p,false))
  for(let i=1;i<14;i++)move(world,p,{...empty(),yaw:2,act:key.dash})
  const d=Math.hypot(p.x,p.z)
  assert(d>7&&d<7.4)
  assert(Math.abs(p.x/d-x/(Math.hypot(x,z)||1))<1e-6)
  assert(Math.abs(p.z/d+(z||(!x?1:0))/(Math.hypot(x,z)||1))<1e-6)
  for(let i=14;i<192;i++)move(world,p,{...empty(),act:key.dash})
  assert(!p.burst&&!dashMotion(p,true))
  move(world,p,{...empty(),act:key.dash});assert(p.burst)
 }
 const p=fresh(),wall={blocks:[{l:2,r:3.2,b:-20,t:20,h:4}]}
 for(let i=0;i<14;i++)move(wall,p,{...empty(),x:1,z:1,act:key.dash})
 assert(Math.abs(p.x-1.62)<.001&&p.z<-4.9)
 console.log('Dash distance, direction, cooldown, motion preference and wall slide passed')
}
// Check every headcount, including odd private rooms. Flood the walkable
// floor at half-metre intervals so no marker is cut off by a ring of cover.
for(let map=0;map<4;map++){
 let previous=0
 for(let count=2;count<=16;count++){
  const w=arena(map,count),r=w.radius
  assert(r>previous);previous=r
  if(count%2===0)assert.equal(2*r,[50,80,110,140,155,170,185,200][count/2-1])
  assert.equal(w.blocks.filter(a=>a.k==='edge').length,4)
  assert(w.spawns.length>=count&&w.zones.length>=3&&w.pads.length>=2)
  const n=4*r+1,cells=new Uint8Array(n*n),queue=new Int32Array(n*n)
  const ix=x=>Math.round((x+r)*2)
  for(const a of w.blocks){
   if(a.k!=='edge')assert(Math.max(Math.abs(a.x)+a.w/2,Math.abs(a.z)+a.d/2)<r-.5)
   for(let j=Math.max(0,ix(a.b)-1);j<=Math.min(n-1,ix(a.t)+1);j++){
    for(let i=Math.max(0,ix(a.l)-1);i<=Math.min(n-1,ix(a.r)+1);i++)
     if(inside(a,i*.5-r,j*.5-r,.38))cells[j*n+i]=1
   }
  }
  let end=0
  const visit=k=>{if(cells[k]===0){cells[k]=2;queue[end++]=k}}
  visit(ix(0)*n+ix(0))
  for(let i=0;i<end;i++){
   const k=queue[i];visit(k+1);visit(k-1);visit(k+n);visit(k-n)
  }
  for(const [x,z] of [...w.spawns,...w.zones,...w.pads]){
   assert(!w.blocks.some(a=>inside(a,x,z,.65)),[map,count,x,z].join(','))
   assert.equal(cells[ix(z)*n+ix(x)],2,[map,count,x,z].join(','))
  }
 }
}
console.log('All 60 arena sizes and layouts have reachable spawns, pickups and objectives')
{
 const {matchRules,setup}=await import('./ui.mjs')
 const c={...config,mode:1,size:16},g=start(c,humans)
 assert.equal(g.players.length,16);assert.equal(g.world.radius,100)
 assert.equal(g.players.filter(p=>p.team===0).length,8)
 assert.equal(g.players.filter(p=>p.bot).length,14)
 assert(g.players.every(p=>p.name&&guns[p.kit]))
 assert.equal(new Set(g.players.map(p=>p.x+','+p.z)).size,16)
 assert(matchRules(c,true).includes('8 v 8'))
 assert(setup(c,false).includes('200 × 200 m'))
 const small=start({...c,size:2},humans)
 assert.equal(small.world.radius,25);assert.notEqual(g.nav,small.nav)
 const larger=start({...c,size:4},Array.from({length:12},(_,id)=>({...humans[0],id})))
 assert.equal(larger.world.radius,85);assert(larger.players.every(p=>!p.bot))
 const bots=start({...c,map:3,size:16},[])
 bots.tick=0
 for(let i=0;i<600;i++){step(bots);bots.events=[]}
 assert(bots.players.some(p=>p.damage>0))
 assert(bots.players.every(p=>Math.max(Math.abs(p.x),Math.abs(p.z))<100))
 console.log('Duel, team fill, roster priority and 16-bot simulation passed')
}
for(let map=0;map<4;map++){
 let world=arena(map)
 assert.equal(world.radius,70)
 for(let [x,z] of [...world.pads,...world.spawns,...world.zones])assert(!world.blocks.some(a=>inside(a,x,z,.38)),[map,x,z].join(','))
 for(let mode=0;mode<4;mode++){
  let g=start({...config,map,mode,size:8},[])
  for(let j=0;j<9500&&!g.over;j++){
   step(g);g.events=[]
   for(let p of g.players){
    assert(Math.abs(p.x)<world.radius&&Math.abs(p.z)<world.radius)
    assert(p.hp>=0&&p.hp<=100&&p.mag>=0&&p.mag<=guns[p.weapon].mag)
   }
  }
  assert(g.over)
  assert(g.players.some(p=>p.k>0))
  console.log('Arena',map,'mode',mode,'finished after',Math.ceil(g.tick/60),'seconds')
 }
}
{
 let g=start({...config,size:0},[{...humans[0],second:3},humans[1]])
 assert.equal(g.players.length,2)
 assert(g.players.every(p=>!p.bot))
 let [p]=g.players
 g.tick=0
 let swap=slot=>step(g,q=>q===p?{...empty(),act:key.swap,slot}:empty())
 p.mag=7;p.reload=1
 swap(2);assert.equal(p.weapon,3);assert.equal(p.reload,0)
 p.mag=2;swap(3);assert.equal(p.weapon,4);p.mag=4
 for(let [w,m] of [[8,0],[0,7],[3,2],[4,4]]){
  swap();assert.equal(p.weapon,w);assert.equal(p.mag,m)
 }
 p.hp=0;p.dead=.01;step(g,empty)
 assert.equal(p.weapon,0);assert.equal(p.mag,guns[0].mag)
 swap(2);assert.equal(p.mag,guns[3].mag)
 let a=start({...config,mode:3},humans);a.tick=0
 step(a,()=>({...empty(),act:key.swap,slot:3}))
 assert.equal(a.players[0].weapon,0)
 console.log('Human-only room, three magazines, respawn and Arsenal restrictions passed')
}

{
 const {layout}=await import('./mobile.mjs')
 const sizes=[[568,320],[640,360],[667,375],[720,320],[736,414],[780,360],[812,375],[844,390],[915,412],[932,430],[1024,768],[1180,820],[1280,720],[360,640],[375,667],[390,844],[430,932],[768,1024],[320,568],[480,320],[896,320],[800,290],[720,280],[640,280],[560,350],[480,375],[480,480],[400,400]]
 let checked=0
 for(let [w,h] of sizes)for(let inset of [false,true]){
  if(inset&&w<740&&w>h)continue
  const m=layout(w,h,inset?(w<=h?{top:47,bottom:34}:{left:47,right:47,bottom:21}):{})
  const {l,y,base,radar,unit,gap}=m,s=Math.max(.73,Math.min(1.28,w/1220,h/740))
  const rects={map:[l,y,radar,radar],clock:[w/2-112*s,y,224*s,47*s],health:[l,base-60*s,185*s,60*s]}
  for(let k of ['pause','pad','weapons','actions','fire','jump'])rects[k]=m[k]
  assert(unit>=44&&m.fire[2]>=84&&m.actions[2]===2*unit+gap)
  for(let [k,[x,y,a,b]] of Object.entries(rects)){
   assert(x>=0&&y>=0&&x+a<=w&&y+b<=h,k+' off screen at '+w+'x'+h)
   for(let [j,[X,Y,A,B]] of Object.entries(rects)){
    if(k===j)continue
    assert(x+a<=X||X+A<=x||y+b<=Y||Y+B<=y,k+' overlaps '+j+' at '+w+'x'+h)
   }
  }
  checked++
 }
 console.log(checked,'touch layouts including display cutouts passed')
}

{
 const {knife,gear,ladder,weapons}=await import('./arena.mjs')
 assert.equal(guns.length,8)
 assert.equal(new Set(ladder).size,8)
 assert.deepEqual(weapons({kit:12,second:9}),{kit:0,second:2})
 let g=start(config,humans),[p,q]=g.players;g.tick=0
 Object.assign(p,{x:0,z:1,shield:0})
 Object.assign(q,{x:0,z:-.5,shield:0})
 const command=(act=0,fire=false)=>step(g,u=>u===p?{...empty(),act,slot:4,fire,aim:true}:empty())
 command(key.swap)
 for(let j=0;j<16;j++)command()
 command(key.reload,true)
 assert.equal(p.weapon,knife);assert.equal(p.reload,0);assert(!p.aim)
 assert.equal(q.hp,100-gear[knife].dmg)
 for(let j=0;j<30;j++)command(0,true)
 assert.equal(p.k,1);assert.equal(q.hp,0)
 assert(g.events.some(e=>e[0]==='kill'&&e[3]===knife))
 let a={...p,weapon:0},b={...p}
 for(let j=0;j<10;j++)for(let r of [a,b])move(g.world,r,{...empty(),x:1})
 assert(b.x>a.x*1.18)
 for(let [x,z,wall] of [[0,-2,false],[0,2,false],[0,-.6,true]]){
  Object.assign(q,{x,z,hp:100,shield:0});p.cool=0
  if(wall)g.world.blocks.push({l:-1,r:1,b:-.15,t:.15,h:4})
  command(0,true);assert.equal(q.hp,100)
 }
 console.log('Knife movement, direction, damage, cover, range and cooldown passed')
}
{
 for(let diff=0;diff<4;diff++){
  let g=start({...config,diff,size:8},humans.slice(0,1)),[p,...bots]=g.players
  g.tick=0;Object.assign(p,{x:0,z:0,shield:0})
  for(let b of bots){
   Object.assign(b,{x:0,z:1.2,yaw:0,shield:0,team:1,weapon:2,mag:7})
   Object.assign(g.brains.get(b.id),{target:0,think:5,react:0,err:0})
  }
  step(g,empty)
  assert(p.hp>=100-[38,58,80,92][diff]&&p.hp<100)
  if(!diff){
   for(let j=0;j<53;j++)step(g,empty)
   assert(p.hp>=62)
  }
 }
 console.log('Simultaneous point-blank bot shotgun limits passed')
}
{
 const {award,initCareer,unlocked,countSkins,rankName}=await import('./career.mjs')
 const p={skin:0,xp:0};initCareer(p)
 assert.equal(countSkins(p),8);assert.equal(rankName(p),'Unranked')
 const g=start(config,humans),q=g.players[0];g.winner=0
 Object.assign(q,{k:8,d:1,heads:3,damage:810})
 const tally=[3,0,0,0,0,0,0,0]
 award(p,g,q,tally,true);assert.equal(p.rated,0)
 assert(unlocked(p,0,1));assert(!unlocked(p,1,1))
 for(let j=0;j<5;j++)assert(award(p,g,q,tally,false).change>0)
 assert.notEqual(rankName(p),'Bronze')
 g.winner=1;Object.assign(q,{k:0,d:8,heads:0,damage:10})
 assert(award(p,g,q,tally,false).change<0)
 award(p,g,q,guns.map(()=>50),true);assert.equal(countSkins(p),48)
 let legacy={skin:3,xp:1050};initCareer(legacy)
 assert(legacy.finishes.every(v=>v===3));assert.equal(countSkins(legacy),32)
 console.log('Bot ranking, private room exclusion, migration and all 48 skins passed')
}

{
 const {paints}=await import('./arena.mjs')
 // Importing the renderer preloads its cloud texture. No DOM in Node.
 globalThis.Image??=class {}
 const {weapon}=await import('./view.mjs')
 assert.equal(new Set(paints.flat()).size,48)
 for(let w=0;w<=8;w++)for(let j=0;j<(w===8?1:6);j++){
  const model=weapon(w,j)
  assert(Number.isFinite(model.userData.end))
  model.traverse(part=>{if(part.isMesh)assert(part.geometry.attributes.position.array.every(Number.isFinite))})
 }
 console.log('All gun finishes and knife geometry passed')
}

{
 const {gestures}=await import('./camera.mjs')
 const g=start(config,[{...humans[0],character:1},humans[1]]),[p]=g.players
 assert(!('character' in snapshot(g).players[0]))
 g.tick=1
 step(g,u=>({...empty(),act:u===p?key.grenade:0}))
 assert(gestures(p).toss>0&&p.windup>0&&!g.bombs.length)
 for(let j=0;j<10;j++)step(g,empty)
 assert.equal(g.bombs.length,1)
 assert.equal(p.windup,0)
 console.log('Legacy profile cleanup and grenade release timing passed')
}
{
 const {runner,pose,weapon,animateFinish}=await import('./models.mjs')
 {
  const av=runner(null,'#cd5623'),p=start(config,humans).players[0]
  for(const patch of [{},{swap:1},{toss:.36},{item:1},{item:2},{head:true}]){
   p.use=patch.item?.38:0;p.item=patch.item||0
   if(patch.head){p.hp=0;p.dead=2.1}
   pose(av,p,1,.016,patch);av.root.updateMatrixWorld(true)
   av.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
  }
  assert(av.rig.rotation.x<-1.4)
 }
 for(let id=0;id<guns.length;id++){
  const m=weapon(id,2),{uniforms,stripe}=m.userData.inlay
  animateFinish(m,1)
  const before=stripe.material.color.clone()
  animateFinish(m,1.5)
  assert.equal(uniforms.clockTime.value,1.5);assert(!before.equals(stripe.material.color))
  animateFinish(m,2,true);const still=stripe.material.color.clone()
  animateFinish(m,4,true)
  assert.equal(uniforms.clockTime.value,0);assert(still.equals(stripe.material.color))
 }
 console.log('Remote model, props, death pose and animated weapon finishes passed')
}
{
 const {report}=await import('./audio.mjs')
 const shots=guns.map((_,i)=>report(44100,i))
 assert.equal(new Set(shots.map(a=>a.length)).size,8)
 for(let a of shots){
  assert(a.every(n=>Number.isFinite(n)&&Math.abs(n)<.92))
  assert(a.some(n=>Math.abs(n)>.8))
 }
 assert(shots[3].length>shots[0].length*3)
 assert(shots[3].slice(30000,34500).some(n=>Math.abs(n)>.08))
 console.log('Eight firing sounds, level limits and delayed AWM bolt cycle passed')
}

{
 const {runner,pose,prop,useHands}=await import('./models.mjs')
 const {gestures}=await import('./camera.mjs')
 {
  const av=runner(null,'#309bca'),p=start(config,humans).players[0]
  for(const weapon of guns.keys()){
   const points=[]
   for(const pitch of [-.8,0,.9]){
    Object.assign(p,{weapon,pitch,sinceShot:pitch===0?0:.33})
    pose(av,p,1,.016,gestures(p));av.root.updateMatrixWorld(true)
    const model=av.models.get(av.lastKey)
    for(const j of [0,1]){
     const arm=av.arms[j],palm=arm.support?.visible?arm.support:arm.palm
     const point=model.worldToLocal(palm.getWorldPosition(palm.position.clone()))
     if(points[j])assert(point.distanceTo(points[j])<.00001)
     else points[j]=point
    }
   }
  }
  for(const item of [1,2]){
   const name=item===1?'wrap':'sip',tool=prop(name)
   for(let i=0;i<40;i++){
    p.item=item;p.use=(1-i/40)*(item===1?1.5:.78)
    pose(av,p,i/40,.025,gestures(p));useHands(tool,p)
    assert(av.tools[name].visible)
    assert(!av.models.get(av.lastKey).visible)
    for(const obj of [av.root,tool]){
     obj.updateMatrixWorld(true)
     obj.traverseVisible(m=>assert(m.matrixWorld.elements.every(Number.isFinite)))
    }
    if(item===1&&i===24)assert(av.wrap.visible)
   }
   p.item=p.use=0
   pose(av,p,1,.025,gestures(p))
   assert(!av.tools[name].visible&&!av.wrap.visible&&av.models.get(av.lastKey).visible)
  }
 }
 console.log('Grip contact through pitch and recoil, both item timelines and return to weapon passed')
}
{
 const {Sound}=await import('./audio.mjs')
 const sound=new Sound({touch:true}),log=[]
 sound.ctx={};sound.voice=(...args)=>log.push(args)
 const play=k=>{log.length=0;sound.play(k);return log.slice()}
 const kill=play('kill'),head=play('precision')
 assert(kill.length&&head.length);assert.notDeepEqual(kill,head)
 for(const [k,d] of [['sip',.78],['wrap',1.5]]){
  const voices=play(k);assert(voices.length>2)
  assert(voices.every(v=>v[5]+v[3]<=d))
 }
 sound.opt.muted=true;assert.equal(play('precision').length,0)
 console.log('Separate kill cues, timed item sounds and mute passed')
}

{
 const {runner,pose}=await import('./models.mjs')
 const {cadence}=await import('./camera.mjs')
 const {Vector3}=await import('./engine.js')
 const av=runner(null,'#ed4'),p=start(config,humans).players[0]
 Object.assign(p,{yaw:0,pitch:0,ground:true,x:0,y:0,z:0})
 let ranges=[]
 for(const speed of [2,6.45]){
  p.vz=-speed;p.vx=0
  const knee=[],heel=[],height=[]
  av.phase=0
  for(let i=0;i<120;i++){
   pose(av,p,i/120,1/(120*cadence(speed)))
   av.root.updateMatrixWorld(true)
   const {shin,foot}=av.legs[0]
   height.push(shin.getWorldPosition(new Vector3()).y)
   knee.push(-shin.rotation.x)
   heel.push(foot.localToWorld(new Vector3(0,-.094,.05)).y)
   assert(foot.localToWorld(new Vector3(0,-.094,-.16)).y>-.015)
  }
  assert(Math.min(...heel)<.012)
  assert(Math.min(...heel)>-.015)
  ranges.push({flex:Math.max(...knee),heel:Math.max(...heel),rise:Math.max(...height)-Math.min(...height)})
 }
 const [walk,run]=ranges
 assert(walk.flex>.7&&walk.flex<1.25&&run.flex>1.35&&run.flex<1.9)
 assert(run.heel>walk.heel+.1&&run.heel<.35)
 assert(walk.rise<.12&&run.rise>walk.rise+.04&&run.rise<.21)
 for(const direction of [-1,1]){
  p.vx=direction*6;p.vz=0
  for(let i=0;i<60;i++){
   pose(av,p,i/60,1/60)
   const [left,right]=av.legs.map(leg=>leg.foot.getWorldPosition(new Vector3()).x)
   assert(left<right)
  }
 }
 console.log('Knee flexion, foot clearance, walk/run separation and strafing passed')
}
{
 const {Sound}=await import('./audio.mjs')
 const sound=new Sound({touch:true});sound.ctx={}
 function cues(k,streak){
  const events=[]
  sound.voice=(...args)=>events.push(args)
  sound.play(k,null,null,streak)
  return events
 }
 for(const k of ['kill','precision']){
  const base=cues(k,1)
  for(let i=2;i<=5;i++){
   const sequence=cues(k,i)
   assert.deepEqual(sequence.slice(0,base.length),base)
   assert(sequence.length>cues(k,i-1).length)
   assert(sequence.every(v=>v[5]<.7&&v[4]>0))
  }
  assert.deepEqual(cues(k,6),cues(k,5))
 }
 console.log('Streak tiers, headshot layering and maximum cue length passed')
}
