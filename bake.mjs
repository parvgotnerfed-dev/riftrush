import {aidStation} from './supplies.mjs?v=13'
// Rasterize the actual 3D models once per pose when WebGL is unavailable.
import {finishOf} from './arena.mjs?v=12'
import {weapon,runner,pose,prop,useHands} from './models.mjs?v=13'
import {Group,Vector3} from './engine.js'
function raster(g,w,h,f,originX,originY){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const ctx=el.getContext('2d'),im=ctx.createImageData(w,h),depth=new Float32Array(w*h)
 g.updateMatrixWorld(true)
 g.traverseVisible(m=>{
  if(!m.isMesh||!m.geometry.attributes.color)return
  const geo=m.geometry.clone().applyMatrix4(m.matrixWorld)
  const {position:pos,normal:n,color:col}=geo.attributes
  const lit=!m.material.isMeshBasicMaterial
  const px=new Float32Array(pos.count),py=new Float32Array(pos.count)
  const inv=new Float32Array(pos.count),light=new Float32Array(pos.count)
  for(let i=0;i<pos.count;i++){
   const z=inv[i]=-1/pos.getZ(i)
   px[i]=originX+pos.getX(i)*z*f;py[i]=originY-pos.getY(i)*z*f
   const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
   const key=Math.max(0,-.53*nx+.755*ny+.39*nz)
   const rim=Math.max(0,.78*nx+.58*ny-.33*nz)
   light[i]=lit?.48+.16*ny+.75*key+.54*rim:1
  }
  for(let i=0;i<pos.count;i+=3){
   const e=i+1,k=i+2,x=px[i],y=py[i],a=px[e],b=py[e],c=px[k],d=py[k]
   if(inv[i]<=0||inv[e]<=0||inv[k]<=0)continue
   const area=(b-d)*(x-c)+(c-a)*(y-d)
   if(area>=-.0001)continue
   const l=Math.max(0,Math.ceil(Math.min(x,a,c))),r=Math.min(w-1,Math.floor(Math.max(x,a,c)))
   const top=Math.max(0,Math.ceil(Math.min(y,b,d))),bottom=Math.min(h-1,Math.floor(Math.max(y,b,d)))
   if(l>r||top>bottom)continue
   const cr=Math.sqrt(col.getX(i)),cg=Math.sqrt(col.getY(i)),cb=Math.sqrt(col.getZ(i))
   for(let j=top;j<=bottom;j++)for(let t=l;t<=r;t++){
    const A=((b-d)*(t-c)+(c-a)*(j-d))/area,B=((d-y)*(t-c)+(x-c)*(j-d))/area,C=1-A-B
    if(A<0||B<0||C<0)continue
    const val=inv[i]*A+inv[e]*B+inv[k]*C,index=j*w+t
    if(depth[index]>=val)continue
    depth[index]=val
    const lum=Math.sqrt(A*light[i]+B*light[e]+C*light[k]),o=index*4
    im.data[o]=255*cr*lum;im.data[o+1]=255*cg*lum;im.data[o+2]=255*cb*lum;im.data[o+3]=255
   }
  }
 })
 ctx.putImageData(im,0,0);return el
}
const cache=new Map()
function cached(k,fn){
 if(!cache.has(k)){
  if(cache.size>72)cache.delete(cache.keys().next().value)
  cache.set(k,fn())
 }
 return cache.get(k)
}
export function rifle(p,aim){
 return cached(p.weapon+'-'+finishOf(p)+'-'+aim,()=>{
  let g=weapon(p.weapon,finishOf(p),true)
  g.position.set(aim?0:.176,aim?-g.userData.sight:-.196,p.weapon===4?-.436:-.332)
  g.rotation.set(aim?0:.034,aim?0:.125,aim?0:-.026)
  let f=500/Math.tan(32*Math.PI/180)
  let el=raster(g,925,592,f,260,58)
  let muzzle=g.localToWorld(new Vector3(0,0,g.userData.end))
  return {el,x:-muzzle.x*f/muzzle.z,y:muzzle.y*f/muzzle.z}
 })
}
// Reuse a rig across bakes. Legs are independent of gun and team colour,
// so an entire lobby can share the same lower-body animation frames.
const cast=new Map(),steps=new Map()
function actor(key,color){
 if(!cast.has(key)){
  if(cast.size>=16)cast.delete(cast.keys().next().value)
  cast.set(key,runner(new Group(),color))
 }
 return cast.get(key)
}
export function strideFrame(p,phase,side){
 const speed=Math.hypot(p.vx,p.vz),moving=p.hp&&p.ground&&speed>.44
 const frames=10,frame=moving?Math.round(phase*frames)%frames:0
 const gait=!p.hp?0:!p.ground?-1:!moving?0:speed<4.5?1:2
 const angle=Math.atan2(p.vx,-p.vz)-p.yaw
 const direction=moving?Math.round(angle*4/Math.PI)&7:0
 const key=[side,gait,direction,frame].join('/')
 if(steps.has(key)){
  const entry=steps.get(key);steps.delete(key);steps.set(key,entry);return entry
 }
 const av=actor('legs','#ffffff')
 const yaw=side*Math.PI/2,a=yaw+direction*Math.PI/4,v=gait===2?6.45:gait===1?2.55:0
 av.phase=frame*2*Math.PI/frames
 pose(av,{x:0,y:-1,z:-10,yaw,pitch:0,ground:gait!==-1,hp:100,weapon:0,skin:0,
  vx:Math.sin(a)*v,vz:-Math.cos(a)*v},0,0)
 av.root.updateMatrixWorld(true)
 const frameData={legs:raster(av.hips,144,108,920,72,8),hip:av.body.position.y,run:gait===2}
 if(steps.size>=216)steps.delete(steps.keys().next().value)
 steps.set(key,frameData)
 return frameData
}
export function torso(p,color,side,action,run){
 const weapon=p.weapon
 return cached(['shirt',color,side,weapon,action,run].join('/'),()=>{
  const av=actor(color,color)
  const yaw=side*Math.PI/2
  av.phase=0
  pose(av,{x:0,y:0,z:-10,yaw,pitch:0,ground:true,hp:100,weapon,skin:0,
   vx:0,vz:run?-6:0,sinceShot:2,use:action==='sip'?.39:action==='wrap'?.75:0,
   item:action==='sip'?2:1},0,0,{toss:action==='toss'?.34:0})
  av.hips.visible=av.shadow.visible=false
  av.root.position.y=-av.body.position.y
  return raster(av.root,208,124,920,104,100)
 })
}
const tools={}
export function itemSprite(kind,progress=0){
 // Cache a small set of frames for devices without a WebGL context.
 if(kind!=='toss'){
  const frame=Math.round(progress*12)
  return cached(kind+frame,()=>{
   const m=tools[kind]??=prop(kind),med=kind==='wrap'
   useHands(m,{item:med?1:2,use:(med?1.5:.78)*(1-frame/12)})
   return raster(m,480,224,316,240,22)
  })
 }
 return cached(kind,()=>{
  const m=prop(kind)
  m.position.set(0,0,-.46)
  m.rotation.set(-.18,-.28,.07)
  return raster(m,560,640,720,355,175)
 })
}
export function previews(sheet,person){
 for(const el of sheet.querySelectorAll('[data-model]')){
  const id=+el.dataset.model,skin=person.finishes[id]||0
  const pic=cached('model'+id+'-'+skin,()=>{
   const g=weapon(id,skin,false),end=-g.userData.end,rear=id===4?.03:.30
   g.rotation.set(0,-Math.PI/2+.13,.08)
   g.position.set((rear-end)/2,id===4?.064:.031,-4)
   return raster(g,300,96,4*Math.min(265/(end+rear),id===4?393:209),150,48)
  })
  el.getContext('2d').drawImage(pic,0,0)
 }
}

export function aidSprite(){
 return cached('aid',()=>{
  const bag=aidStation().children[1]
  bag.position.set(0,0,-3);bag.rotation.set(.13,-.24,0)
  return raster(bag,262,192,720,131,108)
 })
}
