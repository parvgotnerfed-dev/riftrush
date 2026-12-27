import * as T from './engine.js'
const {mergeGeometries}=T,TAU=Math.PI*2
function group(parent,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g}
function mesh(parent,geometry,material,x=0,y=0,z=0){
 let o=new T.Mesh(geometry,material);o.position.set(x,y,z);parent.add(o);return o
}
function flat(color,extra){return new T.MeshBasicMaterial({color,...extra})}
// Batch each rigid part into one draw call, with face colours baked into the mesh.
function builder(parent,cell=0,night=false,smooth=false){
 // Keep nearby static geometry together so Three can discard whole off-camera
 // sections. A single rigid model (e.g. a weapon) still uses one batch per material.
 const buckets=new Map()
 function put(geo,c,x,y,z,rx=0,ry=0,rz=0,glow=false){
  if(geo.index)geo=geo.toNonIndexed()
  geo.rotateX(rx);geo.rotateZ(rz);geo.rotateY(ry);geo.translate(x,y,z)
  let shade=new T.Color(c),a=new Float32Array(geo.attributes.position.count*3)
  // Mobile scenery is rigid. Bake sunlight into vertex colors once, including
  // the emissive details in the same draw call as the surrounding surfaces.
  if(cell){
   const n=geo.attributes.normal
   for(let i=0,j=0;j<n.count;j++,i+=3){
    const y=n.getY(j),sun=Math.max(0,(-.58*n.getX(j)+y-.37*n.getZ(j))*.824)
    const k=glow?1:.53+.102*y+.72*sun
    a[i]=shade.r*k*(night&&!glow?.81:1)
    a[i+1]=shade.g*k*.97
    a[i+2]=shade.b*k*(night&&!glow?1.14:.92)
   }
   geo.deleteAttribute('normal');glow=true
  }else for(let i=0;i<a.length;i+=3)shade.toArray(a,i)
  geo.setAttribute('color',new T.BufferAttribute(a,3));geo.deleteAttribute('uv')
  let key=0
  if(cell){
   // Group the distant skyline by direction to keep draw calls bounded.
   key=x*x+z*z>4*cell*cell?1000+Math.floor(Math.atan2(x,z)*8/TAU)
    :Math.floor(x/cell)*100+Math.floor(z/cell)
  }
  if(!buckets.has(key))buckets.set(key,[[],[]])
  buckets.get(key)[glow?1:0].push(geo)
 }
 function box(c,x,y,z,w,h,d,...a){put(new T.BoxGeometry(w,h,d),c,x,y,z,...a)}
 function tube(c,x,y,z,r,h,n=10,rx=0,ry=0,rz=0,r2=r,glow=false){put(new T.CylinderGeometry(r,r2,h,n,1,false),c,x,y,z,rx,ry,rz,glow)}
 function finish(){
  let lit,bright
  for(let [parts,glows] of buckets.values()){
   if(parts.length)mesh(parent,mergeGeometries(parts),lit??=new T.MeshLambertMaterial({vertexColors:true,flatShading:!smooth}))
   if(glows.length)mesh(parent,mergeGeometries(glows),bright??=flat('white',{vertexColors:true}))
  }
  return parent
 }
 return {box,tube,put,finish}
}

export {group,mesh,flat,builder}
