import assert from 'node:assert/strict'
import {start,step,snapshot} from './match.mjs'
import {arena,key,empty,ray,guns,inside,rng,move} from './arena.mjs'
import {Room} from './rooms.mjs'
Math.random=rng(746521)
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
 p.hp=24;p.last=g.tick;[p.x,p.z]=g.world.pads[0];run(0,1);assert.equal(p.hp,72);assert(g.kits[0]>0)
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
  if(client.tick>=0)guest.predict(client.players[1],{...empty(),seq:i,x:1,yaw:i*.01})
  step(state,p=>p.id?host.command(p):empty());host.sync(state,state.events);state.events=[]
  if(i%3===0){for(let m of down)guest.receive(m);down=[]}
  guest.interpolate(1/60);assert(Number.isFinite(client.players[0].x))
  assert(client.players[1].ack>=acks);acks=client.players[1].ack
 }
 assert(acks>440)
 assert(Math.hypot(state.players[1].x-client.players[1].x,state.players[1].z-client.players[1].z)<.25)
 console.log('Input acknowledgement, prediction and interpolation passed in memory')
}
for(let map=0;map<4;map++){
 let world=arena(map)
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
 for(let [w,m] of [[0,7],[3,2],[4,4]]){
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
