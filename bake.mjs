// Rasterize the actual 3D models once per pose when WebGL is unavailable.
import {finishOf} from './arena.mjs?v=7'
import {weapon,runner} from './view.mjs?v=7'
import {Group,Vector3,Color} from './engine.js'
const lamp=new Vector3(-1,2,1).normalize()
function raster(g,w,h,f,originX,originY){
 let el=document.createElement('canvas');el.width=w;el.height=h
 let ctx=el.getContext('2d'),im=ctx.createImageData(w,h),depth=new Float32Array(w*h),rgb=new Color()
 g.updateMatrixWorld(true)
 g.traverse(m=>{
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
  if(cache.size>40)cache.delete(cache.keys().next().value)
  cache.set(k,fn())
 }
 return cache.get(k)
}
export function rifle(p,aim){
 return cached(p.weapon+'-'+finishOf(p)+'-'+aim,()=>{
  let g=weapon(p.weapon,finishOf(p))
  g.position.set(aim?0:.226,aim?-.155:-.227,aim?-.347:-.402)
  g.rotation.set(aim?0:.034,aim?0:.125,aim?0:-.026)
  let f=500/Math.tan(32*Math.PI/180)
  let el=raster(g,925,592,f,260,58)
  let muzzle=g.localToWorld(new Vector3(0,0,g.userData.end))
  return {el,x:-muzzle.x*f/muzzle.z,y:muzzle.y*f/muzzle.z}
 })
}
export function armor(color,pose,knife=false){
 return cached(color+pose+knife,()=>{
  let av=runner(new Group(),color)
  av.body.remove(knife?av.rifle:av.melee)
  av.root.position.set(0,-1,-10);av.root.rotation.y=pose*Math.PI/2
  av.legs[0].rotation.x=.29;av.legs[1].rotation.x=-.29
  return raster(av.root,170,192,920,85,96)
 })
}
