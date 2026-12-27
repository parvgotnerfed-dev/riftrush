// Rasterize the actual 3D models once per pose when WebGL is unavailable.
import {finishOf} from './arena.mjs?v=8'
import {weapon,runner,pose,prop,useHands} from './models.mjs?v=9'
import {Group,Vector3,Color} from './engine.js'
const lamp=new Vector3(-1,2,1).normalize()
function raster(g,w,h,f,originX,originY){
 let el=document.createElement('canvas');el.width=w;el.height=h
 let ctx=el.getContext('2d'),im=ctx.createImageData(w,h),depth=new Float32Array(w*h),rgb=new Color()
 g.updateMatrixWorld(true)
 g.traverseVisible(m=>{
  if(!m.isMesh||!m.geometry.attributes.color)return
  let geo=m.geometry.clone().applyMatrix4(m.matrixWorld),{position:pos,normal:n,color:col}=geo.attributes
  function project(i){
   let inv=-1/pos.getZ(i)
   return [originX+pos.getX(i)*inv*f,originY-pos.getY(i)*inv*f,inv]
  }
  for(let i=0;i<pos.count;i+=3){
   let [x,y,z]=project(i),[a,b,u]=project(i+1),[c,d,v]=project(i+2)
   if(z<0||u<0||v<0)continue
   let k=(b-d)*(x-c)+(c-a)*(y-d)
   if(k>=-.0001)continue
   let light=m.material.isMeshBasicMaterial?1:.39+.76*Math.max(0,new Vector3().fromBufferAttribute(n,i).dot(lamp))
   rgb.fromBufferAttribute(col,i).multiplyScalar(light).convertLinearToSRGB()
   let l=Math.max(0,Math.floor(Math.min(x,a,c))),r=Math.min(w-1,Math.ceil(Math.max(x,a,c))),bot=Math.min(h-1,Math.ceil(Math.max(y,b,d)))
   for(let j=Math.max(0,Math.floor(Math.min(y,b,d)));j<=bot;j++)for(let t=l;t<=r;t++){
    let A=((b-d)*(t-c)+(c-a)*(j-d))/k,B=((d-y)*(t-c)+(x-c)*(j-d))/k,C=1-A-B
    if(A<0||B<0||C<0)continue
    let val=z*A+u*B+v*C,index=j*w+t
    if(depth[index]>=val)continue
    depth[index]=val
    let o=index*4;im.data[o]=255*rgb.r;im.data[o+1]=255*rgb.g;im.data[o+2]=255*rgb.b;im.data[o+3]=255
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
  let g=weapon(p.weapon,finishOf(p))
  g.position.set(aim?0:.176,aim?-g.userData.sight:-.196,p.weapon===4?-.436:-.332)
  g.rotation.set(aim?0:.034,aim?0:.125,aim?0:-.026)
  let f=500/Math.tan(32*Math.PI/180)
  let el=raster(g,925,592,f,260,58)
  let muzzle=g.localToWorld(new Vector3(0,0,g.userData.end))
  return {el,x:-muzzle.x*f/muzzle.z,y:muzzle.y*f/muzzle.z}
 })
}
function figure(color,character,angle,portrait,blade,action=''){
 const av=runner(new Group(),color,character)
 const p={x:0,y:portrait?-1.56:-1,z:portrait?-4:-10,yaw:angle,pitch:0,ground:true,vx:0,vz:0,hp:100,weapon:blade?8:0,skin:0,
  use:action==='sip'?.39:action==='wrap'?.75:0,item:action==='sip'?2:1}
 pose(av,p,0,0,{toss:action==='toss'?.34:0})
 av.shadow.visible=false
 if(portrait)return raster(av.root,112,112,585,56,56)
 av.legs[0].thigh.rotation.x=.29;av.legs[1].thigh.rotation.x=-.29
 return raster(av.root,170,192,920,85,96)
}
export function armor(color,angle,blade,character,action){
 return cached([color,angle,blade,character,action].join('/'),()=>figure(color,character,angle*Math.PI/2,false,blade,action))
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
 for(const el of sheet.querySelectorAll('[data-portrait]')){
  const c=+el.dataset.portrait
  const pic=cached('portrait'+c,()=>figure(c?'#f58548':'#3be6d9',c,Math.PI-.35,true,false))
  el.getContext('2d').drawImage(pic,0,0)
 }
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
