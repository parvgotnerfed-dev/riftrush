import {rng,clamp} from './arena.mjs?v=12'

// Periodic, multi-scale relief. Sample the same ridge at both ends of
// the panorama, bending the erosion channels as they reach the foothills.
const turn=Math.PI*2
function field(seed){
 const rand=rng(seed)
 const values=Float32Array.from({length:2048},()=>rand()*2-1)
 return (x,f,offset)=>{
  const u=x*f,base=Math.floor(u),k=u-base
  const a=values[offset+((base%f)+f)%f],b=values[offset+(((base+1)%f)+f)%f]
  return a+(b-a)*k*k*(3-2*k)
 }
}
function range(id,layer){
 const noise=field(3851+id*101+layer*317),ice=id===2
 const elevation=(ice?[22,46,66]:id===3?[17,34,53]:[18,31,46])[layer]
 return (x,t)=>{
  const k=x+.017*noise(x,9,0)+.009*(1-t)*noise(x,29,40)+.002*Math.sin(turn*(13*x+t))
  const broad=noise(k,8+layer*3,110)
  const crags=1-Math.abs(noise(k,31,141))
  const notches=noise(k,71,210)*.11+noise(k,167,350)*.052+noise(k,359,600)*.026
  let crest=.85+.34*broad+.34*(crags-.45)+notches
  if(!ice&&id!==3)crest=crest*.58+.42*Math.min(1.09,crest*1.22)
  const ribs=.18*noise(k,47,995)+.10*noise(k,107,1100)+.04*noise(k,229,1250)
  const shelf=t*(1-t)*4
  const rise=ice?t*(.68+.32*t):t*t*(.62+.38*t)
  const y=elevation*(crest*rise+shelf*(.16+ribs)+.025*noise(k+.001*t,303,1540)*t)-3
  const r=[106,141,177][layer]+[31,34,36][layer]*t+4*noise(x,12,1860)+2*noise(x,35,1920)
  return [r,y]
 }
}

// One indexed surface with baked light and atmospheric perspective.
// Keep the nearest foothills beyond all four corners even at 200 m.
export function mountains(T,scene,id,mobile,radius){
 const offset=Math.max(0,(radius-70)*Math.SQRT2)
 const ice=id===2,n=mobile?368:768,rows=mobile?8:15
 const count=n*(rows+1),xyz=new Float32Array(9*count),rgb=new Float32Array(xyz.length)
 const indices=new Uint16Array(n*rows*18)
 let p=0,q=0
 for(let layer=0;layer<3;layer++){
  const sample=range(id,layer)
  for(let i=0;i<n;i++){
   const x=i/n,a=x*turn
   for(let j=0;j<=rows;j++){
    const [r,y]=sample(x,j/rows)
    const v=p/3,b=layer*count+((i+1)%n)*(rows+1)+j
    xyz[p++]=(r+offset)*Math.sin(a);xyz[p++]=y;xyz[p++]=(r+offset)*Math.cos(a)
    if(j===rows)continue
    indices[q++]=v;indices[q++]=v+1;indices[q++]=b
    indices[q++]=b;indices[q++]=v+1;indices[q++]=b+1
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setIndex(new T.BufferAttribute(indices,1));geo.computeVertexNormals()
 const normals=geo.attributes.normal.array
 const shadow=new T.Color(ice?'#3f546e':id===3?'#664856':'#82493e')
 const sun=new T.Color(ice?'#abbec9':id===3?'#d79968':'#e8a267')
 const haze=new T.Color(ice?'#c4e0fb':'#efcdb9')
 const snow=new T.Color('#faffff'),tint=new T.Color()
 for(let j=0;j<xyz.length;j+=3){
  const layer=Math.floor(j/(3*count)),x=xyz[j],y=xyz[j+1],z=xyz[j+2]
  const ny=normals[j+1],light=clamp(.92*ny-.78*normals[j]-.5*normals[j+2],0,1)
  const vein=Math.sin(.48*x+.39*z+1.8*y)+.48*Math.sin(z*1.5-x*.85+y*2.4)
  tint.copy(shadow).lerp(sun,light*.83+.08)
  if(ice){
   const cover=clamp((y-16-layer*4+vein*3)*.12+ny*1.9-1.35,0,1)
   tint.lerp(snow,cover*(.46+.54*light))
  }else tint.multiplyScalar(1+vein*.062)
  tint.lerp(haze,.08+.21*layer+.16*clamp(1-y/23,0,1))
  tint.toArray(rgb,j)
 }
 geo.setAttribute('color',new T.BufferAttribute(rgb,3))
 const material=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
 // Fine strata are fixed to the rock, so they don't slide when strafing.
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 ridgePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridgePoint=position;')
  s.fragmentShader='varying vec3 ridgePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 rock=ridgePoint;
   float strata=rock.y*.97+.47*sin(rock.x*.19+rock.z*.1)+.26*sin(rock.z*.42-rock.x*.7);
   float grit=sin(rock.x*3.3+rock.z*2.7+strata)*sin(rock.z*4.1-rock.x*1.7+strata*2.);
   float detail=1.-smoothstep(.27,1.2,length(fwidth(rock)));
   diffuseColor.rgb*=1.+detail*(.026*sin(strata*4.+grit)+.065*grit);
  `)
 }
 scene.add(new T.Mesh(geo,material))
}

// Bake a continuous backdrop once on software-rendered devices.
export function panorama(id){
 const el=document.createElement('canvas'),w=el.width=3072,h=el.height=336
 const c=el.getContext('2d'),ice=id===2
 for(let layer=2;layer>=0;layer--){
  const sample=range(id,layer)
  const shades=(ice?['#6b85a1','#8ea6c1','#b7cde2']:['#a36956','#c68e72','#dfb99e'])
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,ice?'#fff':'#ffddab')
  grad.addColorStop(.64,shades[layer]);grad.addColorStop(1,ice?'#c2d6e2':'#ebba95')
  for(let i=0;i<w;i++){
   const [r,y]=sample(.5-i/w,1)
   const top=h-12-(y-1.6)*w/(turn*r)
   c.fillStyle=grad;c.fillRect(i,top,1,h-top)
   if(ice&&y>25){
    c.fillStyle='#f4fcffb0';c.fillRect(i,top,1,(y-25)*.9+3*Math.sin(.2*i))
   }
  }
 }
 return el
}
