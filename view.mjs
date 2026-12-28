import {atmosphere} from './atmosphere.mjs?v=13'
import {aidStation} from './supplies.mjs?v=13'
import {sprite} from './effects.mjs?v=12'
import * as T from './engine.js'
import {group,mesh,flat,builder} from './geometry.mjs?v=12'
import {weapon,runner,pose,animateFinish,prop,useHands,useProgress} from './models.mjs?v=13'
export {weapon,runner}
import {dashMotion,sideways,gestures} from './camera.mjs?v=12'
import {sight,knife,finishOf,family,colors,rng,guns,sin,cos,clamp,hypot} from './arena.mjs?v=12'
const TAU=Math.PI*2,V=(...a)=>new T.Vector3(...a)
const palettes=[
 {sky:'#4596d9',haze:'#ffe9c7',fog:'#f4d4b8',floor:'#c6b7a1',line:'#f8eee2',body:'#eadcca',dark:'#425365',trim:'#ff5724',alt:'#248ca2',rock:'#b46b4b',shadow:'#474969'},
 {sky:'#110f36',haze:'#da65ae',fog:'#644582',floor:'#47516a',line:'#a7c4d9',body:'#7487a1',dark:'#24283f',trim:'#fb2970',alt:'#26e6ec',rock:'#282c51',shadow:'#171534'},
 {sky:'#598dc3',haze:'#d1f6ff',fog:'#e0efff',floor:'#dae7eb',line:'#8298ae',body:'#c5d8ea',dark:'#364661',trim:'#ffc12d',alt:'#3268b7',rock:'#97b1c8',shadow:'#596d9a'}
]
const black='#141b28',steel='#3d4b5d',silver='#8794a1',ivory='#f4ebd7',light='#9afbff'
function tex(size,h,draw){
 let el=document.createElement('canvas');el.width=size;el.height=h
 draw(el.getContext('2d'),size,h);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function plane(parent,map,w,h,x,y,z,yaw=0,alpha=false){
 let m=mesh(parent,new T.PlaneGeometry(w,h),flat('white',{map,transparent:alpha,depthWrite:!alpha}),x,y,z)
 m.rotation.y=yaw;return m
}
function deck(world,pal,mobile){
 const size=mobile?1024:2048
 return tex(size,size,(c,w,h)=>{
  const rnd=rng(9852),R=world.radius,s=w/(2*R)
  c.scale(s,s);c.translate(R,R)
  c.fillStyle=pal.floor;c.fillRect(-R,-R,R*2,R*2)
  for(let x=-R;x<R;x+=3)for(let z=-R;z<R;z+=3){
   c.fillStyle='rgba(35,45,63,'+rnd()*.09+')';c.fillRect(x,z,3,3)
   c.lineWidth=.022;c.strokeStyle='#20263842';c.strokeRect(x,z,3,3)
   c.strokeStyle='#ffffff55';c.strokeRect(x+.035,z+.035,2.93,2.93)
   for(let a of [.15,2.85])for(let b of [.15,2.85]){c.fillStyle='#28283452';c.fillRect(x+a,z+b,.045,.045)}
  }
  for(let k=0;k<(mobile?5000:16000);k++){
   c.fillStyle=rnd()<.5?'#030e1c12':'#ffffff1e';c.fillRect(rnd()*2*R-R,rnd()*2*R-R,.02+rnd()*.065,.016+rnd()*.06)
  }
  for(let i=0;i<4;i++){
   c.rotate(Math.PI/2)
   for(let lane of [22,46,R-2]){
    c.fillStyle=pal.line;c.fillRect(-lane,lane-.5,lane*2,.13)
    c.fillStyle=pal.trim;c.fillRect(-lane,lane-.3,lane*2,.22)
    for(let x=-lane;x<lane;x+=1)c.fillRect(x,lane+.22,.1,.4)
   }
   c.fillStyle=pal.line
   c.fillRect(-10,7.5,20,.08);c.fillRect(-6,18,12,.095)
   for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(-.8,12+j*.6);c.lineTo(0,11.6+j*.6);c.lineTo(.8,12+j*.6)
    c.lineWidth=.22;c.strokeStyle=pal.line;c.stroke()
   }
  }
  for(let a of world.blocks){
   c.fillStyle='#171a26';c.shadowColor='#101321ae';c.shadowBlur=mobile?14:29;c.fillRect(a.l-.02,a.b-.02,a.w+.04,a.d+.04);c.shadowBlur=0
  }
  c.beginPath()
  for(let a of world.blocks){
   let x=a.h*.58,z=a.h*.37
   c.moveTo(a.l,a.b);c.lineTo(a.r,a.b);c.lineTo(a.r+x,a.b+z);c.lineTo(a.r+x,a.t+z);c.lineTo(a.l+x,a.t+z);c.lineTo(a.l,a.t);c.closePath()
  }
  c.globalAlpha=.42;c.fillStyle=pal.shadow;c.fill()
 })
}
// Overlapping ridgelines with erosion gullies, strata and a snow line.
function ridges(put,ice,mobile,id){
 const n=mobile?220:416,rows=mobile?7:12
 const rnd=rng(379+id)
 for(let layer=0;layer<2;layer++){
  let pts=[]
  for(let i=0;i<n;i++){
   const a=i*TAU/n,k=a+layer*3.2+id
   const skyline=sin(7*k)+.67*cos(13*k)+.44*sin(21*k)+.23*sin(49*k)+.14*cos(95*k)
   const h=18+layer*14+(ice?12:7)*skyline+rnd()*3
   for(let j=0;j<=rows;j++){
    const t=j/rows,step=ice?t:Math.pow(t,1.8)
    const r=111+layer*38+step*26+4*sin(k*25+1.8*t)+3*cos(k*11-.3*t)+rnd()*1.6
    pts.push([sin(a)*r,t*h-3+rnd()*1.55,cos(a)*r])
   }
  }
  const stone=[[],[],[],[]]
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
   const a=i*(rows+1)+j,b=((i+1)%n)*(rows+1)+j
   const zone=ice&&pts[a+1][1]>18+layer*9+3*sin(i*.39)?3:j===rows-2?1:j===rows-4?2:0
   stone[zone].push(...pts[a],...pts[a+1],...pts[b],...pts[b],...pts[a+1],...pts[b+1])
  }
  stone.forEach((vertices,i)=>{
   if(!vertices.length)return
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices),3))
   geo.computeVertexNormals()
   put(geo,(ice?['#60788f','#71889c','#4d6378','#f5ffff']:['#99573e','#ab6647','#804333'])[i],0,0,0)
  })
 }
}
function scenery(scene,world,mobile){
 let m=world.id,R=world.radius,p=palettes[m%3],night=m===1,ice=m===2,rnd=rng(789+m),{box,tube,put,finish}=builder(scene,mobile?R*.9:0,night)
 scene.fog=new T.FogExp2(p.fog,night?.008:.0065)
 scene.background=new T.Color(p.haze)
 const sky=atmosphere(scene,m)
 const floor=plane(scene,deck(world,p,mobile),R*2,R*2,0,0,0);floor.rotation.x=-Math.PI/2
 if(!night)ridges(put,ice,mobile,m)
 else for(let i=0;i<92;i+=mobile?3:1){
  let a=TAU*i/92,d=R*1.55+5+rnd()*24,x=sin(a)*d,z=cos(a)*d,h=6+rnd()*24,r=4+rnd()*9
   box(p.rock,x,h/2,z,r,h,r)
   for(let j=0;j<8;j+=mobile?3:1)box(j%3?p.alt:p.trim,x,h*rnd(),z-Math.sign(z)*(r/2+.02),r*.84,.12,.12,0,0,0,true)
   box(p.dark,x,h,z,.17,7,.17)

 }
 let signs=new Map()
 function sign(label,col,x,y,z,ang,w,h){
  if(mobile&&label.length>3&&!label.includes("/"))return
  let key=label+col
  if(!signs.has(key))signs.set(key,tex(mobile?256:512,mobile?128:256,(c,w,h)=>{
   c.fillStyle=col;c.fillRect(0,0,w,h);c.fillStyle='#ffffff';c.textAlign='center';c.font='bold '+h*.6+'px Display, sans-serif'
   c.fillText(label,w/2,h*.703,w*.86)
   c.fillRect(w*.055,h*.1,w*.19,h*.024);c.fillRect(w*.75,h*.88,w*.19,h*.024)
  }))
  plane(scene,signs.get(key),w,h,x,y,z,ang)
 }
 for(let i=0;i<4;i++){
  let a=TAU*i/4,u=sin(a),v=cos(a),col=i%2?p.alt:p.trim
  for(let j=-63;j<=63;j+=9){
   let x=u*R+v*j,z=v*R-u*j
   box(p.dark,x,2.38,z,.32,4.8,.43,0,a)
   box(p.body,x+u*2,3,z+v*2,4,5+rnd()*4,2,0,a)
   if(!mobile&&j%2===0)box(night?col:light,x-u*.27,3.82,z-v*.27,2.7,.095,.1,0,a,0,true)
  }
  let x=u*(R-.2),z=v*(R-.2)
  box(p.dark,x,1.9,z,6.8,3.8,.25,0,a)
  if(!mobile)for(let j=0;j<11;j++)box(steel,x-u*.15,.19+j*.28,z-v*.15,5.7,.24,.09,0,a)
  sign(['A  /  01','B  /  02','C  /  03','D  /  04'][i],col,x-u*.24,3.93,z-v*.24,a+Math.PI,4.5,1.62)
  let xx=(R+5)*u+13*v,zz=v*(R+5)-u*13
  tube(p.dark,xx,6,zz,1.45,14,8);tube(col,xx,10.4,zz,2.9,2,8);tube(p.dark,xx,11.6,zz,3.2,.3,8)
  tube(black,xx,15,zz,.09,11);tube('#ff4422',xx,20.5,zz,.14,.44,8,0,0,0,.14,true)
  for(let k=0;k<4;k++)box(p.body,xx+v*k*.65,13.4,zz-u*k*.65,.08,6-k*.8,.08)
  const steps=mobile?0:18
  for(let j of [-1,1])for(let k=0;k<steps;k++){
   let at=t=>V((R+4)*u+v*(13+(j*20-13)*t),14-6*t-2.2*sin(t*Math.PI),v*(R+4)-u*(13+(j*20-13)*t))
   let b=at(k/steps),e=at((k+1)/steps),dir=e.clone().sub(b),c=b.add(e).multiplyScalar(.5)
   put(new T.CylinderGeometry(.035,.035,dir.length(),4).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize())),black,c.x,c.y,c.z)
  }
 }
 // Ease the exposed ends of cover without changing collision boundaries.
 function cover(c,x,y,z,w,h,d,r){
  const geo=new T.CylinderGeometry(1,1,h,16,1,false,Math.PI/16)
  const v=geo.attributes.position
  for(let i=0;i<v.count;i++){
   const u=v.getX(i),a=v.getZ(i)
   v.setX(i,Math.sign(u)*(w*.5-r)+u*r)
   v.setZ(i,Math.sign(a)*(d*.5-r)+a*r)
  }
  geo.computeVertexNormals();put(geo,c,x,y,z)
 }
 let idx=0
 for(let a of world.blocks){
  let {x,z,w,d,h,k}=a,col=(x+z>0?p.trim:p.alt),body=k==='cargo'?col:k==='case'?p.dark:p.body
  const edge=k==='edge'?box:cover
  edge(body,x,h/2,z,w,h,d,k==='edge'?0:.14)
  edge(p.dark,x,.17,z,w+.05,.34,d+.05,k==='edge'?0:.17)
  edge(steel,x,h-.1,z,w+.08,.22,d+.08,k==='edge'?0:.18)
  if(k==='edge'){box(col,x,1,z,w+.02,.55,d+.02);continue}
  if(!mobile)for(let j of [-1,1])for(let l of [-1,1]){
   tube(steel,x+j*(w/2-.085),h/2,z+l*(d/2-.085),.147,h+.035,10)
   tube(silver,x+j*(w/2-.085),h-.26,z+l*(d/2-.085),.156,.14,10)
  }
  for(let i=0;i<4;i++){
   let ang=i*TAU/4,u=sin(ang),v=cos(ang),len=i%2?d:w,wide=i%2?w:d
   let sx=x+u*wide*.5,sz=z+v*wide*.5
   function detail(color,dx,y,ww,hh,deep=.04,glow=false,rz=0){
    box(color,sx+u*deep*.38+v*dx,y,sz+v*deep*.38-u*dx,ww,hh,deep,0,ang,rz,glow)
   }
   if(mobile){
    if(k==='cargo'){
     detail(ivory,0,h-.48,len-.3,.15,.15)
     for(let j=-len/2+.6;j<len/2-.3;j+=1.5)detail(p.dark,j,h*.45,.075,h-.9,.1)
    }else if(k==='case'){
     detail(col,0,h*.63,len-.42,.15,.09)
    }else{
     detail(col,0,h*.66,len-.25,h*.33)
     detail(night?col:light,0,h-.37,len-.78,.088,.08,true)
    }
   }else if(k==='cargo'){
    for(let j=-len/2+.45;j<len/2-.35;j+=mobile?.9:.45)detail(col,j,h*.5,.14,h-.47,.102)
    detail(ivory,0,h-.48,len-.3,.15,.15)
    if(len>4&&(!mobile||i<2))sign('R // '+(idx+10),p.dark,sx+u*.12,h*.53,sz+v*.12,ang,2.55,1.16)
   }else if(k==='case'){
    detail(black,0,h*.5,len-.42,h-.39)
    detail(steel,0,h*.5,len-.56,h-.55,.08)
    detail(col,0,h*.68,len-.55,.14,.11,night)
    for(let j of [-1,1])detail(silver,j*len*.32,h*.5,.144,h-.12,.17)
    for(let j=-1;j<=1;j++)detail(ivory,j*.17,h*.47,.078,.21,.14,false,-.42)
   }else{
    detail(col,0,h*.66,len-.25,h*.33)
    detail(black,0,h-.38,len-.32,.28)
    detail(night?col:light,0,h-.37,len-.78,.088,.08,true)
    detail(p.dark,0,.47,len-.25,.18)
    if(!mobile)for(let j=-len*.5+1;j<len*.5-.2;j+=1.1)detail('#66727f',j,h*.5,.026,h-.17)
    if((k==='tower'||len>4)&&(!mobile||i<2))sign((x>0?'S':'N')+'–0'+(idx%8+1),col,sx+u*.07,h*.66,sz+v*.07,ang,2.3,1.25)
   }
  }
  if(k==='tower'){
   box(p.dark,x,h+.55,z,2.5,1.1,2);tube(steel,x,h+2.7,z,.086,5.7)
   box(col,x+.8,h+4.8,z,1.7,.79,.06);tube('#fff5ad',x,h+5.65,z,.128,.24,6,0,0,0,.128,true)
  }
  idx++
 }
 finish()
 if(mobile)scene.traverse(o=>{
  if(o.isMesh){o.updateMatrix();o.matrixAutoUpdate=false}
  if(o.material?.map)o.material.map.anisotropy=1
 })
 scene.add(new T.HemisphereLight(night?'#eadfff':'#fffaff',night?'#9c83cb':'#ddcebf',night?1.62:1.98))
 let sunLight=new T.DirectionalLight(night?'#a6d9ff':'#fff1d6',night?2.3:2.18);sunLight.position.set(-.58,1,-.37);scene.add(sunLight)
 return sky
}

function dispose(root){
 let seen=new Set()
 root.traverse(m=>{
  for(let obj of [m.geometry,m.material?.map,m.material])if(obj&&!seen.has(obj)){obj.dispose();seen.add(obj)}
 })
}
export class View{
 constructor(canvas){
  this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  this.r.autoClear=false;this.scale=1;this.w=0;this.weaponCache=new Map()
  this.camera=new T.PerspectiveCamera(74,1,.042,320)
  this.handCam=new T.PerspectiveCamera(64,1,.027,6)
  this.hands=new T.Scene()
  this.hands.add(new T.HemisphereLight('#ffffff','#b4afc4',1.88))
  let l=new T.DirectionalLight('#fff0cc',2.38);l.position.set(-1,2,1);this.hands.add(l)
  this.tools={}
  for(let k of ['toss','wrap','sip']){
   const item=this.tools[k]=prop(k);item.visible=false;this.hands.add(item)
  }
  this.flareMap=new T.CanvasTexture(sprite('flash'));this.flareMap.colorSpace=T.SRGBColorSpace
  this.flash=mesh(this.hands,new T.PlaneGeometry(),flat('white',{map:this.flareMap,transparent:true,depthWrite:false}))
  this.glow=new T.PointLight('#ff9a40',0,1.6);this.hands.add(this.glow)
 }
 setup(g,opt={}){
  this.mobile=!!opt.touch;this.lastKey=null
  if(this.scene)dispose(this.scene)
  this.scene=new T.Scene();this.avatars=new Map();this.fx=[];this.t=0;this.recoil=0;this.zoom=0;this.shake=0;this.walk=0;this.lean=0
  this.slashTime=0;this.flashTime=0;this.charge=0
  this.flame=new T.PointLight('#ff8431',0,10)
  if(!this.mobile)this.scene.add(this.flame)
  this.sprites={}
  for(let kind of ['flash','fire','smoke']){
   let map=new T.CanvasTexture(sprite(kind));map.colorSpace=T.SRGBColorSpace
   let geo=new T.PlaneGeometry()
   this.sprites[kind]=Array.from({length:this.mobile?6:kind==='flash'?10:18},()=>{
    let o=mesh(this.scene,geo,flat('white',{map,transparent:true,depthWrite:false}))
    o.visible=false;return o
   })
  }
  const world=g.world
  this.sky=scenery(this.scene,world,this.mobile)
  const station=aidStation()
  this.kits=world.pads.map(([x,z])=>{
   const base=station.clone()
   base.position.set(x,.06,z);this.scene.add(base)
   return base
  })
  this.ring=mesh(this.scene,new T.CylinderGeometry(3.6,3.6,.36,56,1,true),flat('#ffec94',{transparent:true,opacity:.65,side:T.DoubleSide}))
  this.ring.visible=g.config.mode===2
  this.orbs=Array.from({length:8},()=>{
   let o=mesh(this.scene,new T.SphereGeometry(.155,16,12),new T.MeshLambertMaterial({color:'#474939'}))
   mesh(o,new T.CylinderGeometry(.064,.081,.08,8),flat('#232a36'),0,.15,0)
   mesh(o,new T.CylinderGeometry(.158,.158,.052,12),flat('#ff5514'))
   return o
  })
  let arr=new Float32Array((this.mobile?72:650)*3)
  for(let j=0;j<arr.length;j++)arr[j]=(Math.random()-.5)*(j%3===1?19:world.radius*2)
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(arr,3))
  this.dust=new T.Points(geo,new T.PointsMaterial({size:world.id===2?.068:.041,color:world.id===2?'white':'#ffe588',transparent:true,opacity:.8}))
  if(!this.mobile||world.id===2)this.scene.add(this.dust)
  const cube=new T.BoxGeometry()
  this.pool=Array.from({length:this.mobile?19:145},()=>{let o=mesh(this.scene,cube,flat('white',{transparent:true,depthWrite:false}));o.visible=false;return o})
  this.index=0
 }
 particle(c,x,y,z,s,life,vx,vy,vz,end){
  let o=this.pool[this.index++%this.pool.length]
  o.visible=true;o.material.color.set(c);o.position.set(x,y,z);o.rotation.set(0,0,0)
  o.scale.set(s,s,s);o.userData={life,max:life,vx,vy,vz,line:!!end}
  if(end){let dest=V(...end);o.scale.z=o.position.distanceTo(dest);o.lookAt(dest);o.position.lerp(dest,.5)}
 }
 burst(x,y,z,color,n=16,force=6){
  if(this.mobile)n=Math.ceil(n*.32)
  for(let j=0;j<n;j++)this.particle(j%3?color:'#ffeca3',x,y,z,.035+Math.random()*.096,.2+Math.random()*.41,(Math.random()-.5)*force,Math.random()*force*.8,(Math.random()-.5)*force)
 }
 puff(kind,x,y,z,size,time,drift=0){
  const pool=this.sprites[kind],o=pool.find(o=>!o.visible)||pool.shift()
  if(o.visible)pool.push(o)
  o.visible=true;o.position.set(x,y,z)
  o.userData={size,time,age:0,spin:Math.random()*TAU,dx:drift*(Math.random()-.5),dz:drift*(Math.random()-.5)}
 }
 shot(w){this.flashTime=.055;this.flashSize=[.21,.16,.31,.37,.16][family[w]]*(.82+Math.random()*.34)
  this.flash.rotation.z=Math.random()*TAU;this.recoil=[.62,.46,1.45,1.8,.95][family[w]]}
 event(e,players,id){
  let [k,a,b,c]=e,p=players.find(o=>o.id===a),q=players.find(o=>o.id===b)
  if(k==='slash'&&a===id)this.slashTime=.34
  if(k==='shot'&&p){
   let right=sin(p.yaw),forward=-cos(p.yaw)
   if(a!==id)this.puff('flash',p.x+right*.92-forward*.22,p.y+1.32+sin(p.pitch)*.92,p.z+forward*.92+right*.22,.76,.07)
   for(let j=0;j<(this.mobile?Math.min(2,c.length):c.length);j++){
    const end=c[j]
    this.particle(a===id?'#fff3a2':'#ff8545',p.x+right*.82-forward*.22,p.y+1.32+sin(p.pitch)*.82,p.z+forward*.82+right*.22,.011,.055,0,0,0,end)
    if(!this.mobile||a===id&&j===0)this.burst(...end,'#ffac53',3,3)
   }
  }
  if(k==='kill'&&q){
   if(a===id)this.charge=1
   const head=e[4],y=q.y+(head?1.71:1.19)
   this.burst(q.x,y,q.z,head?'#ffcf59':'#fa7840',head?23:15,head?5:3)
   if(head)this.puff('flash',q.x,y,q.z,.57,.105)
  }
  if(k==='blast'){
   this.flame.position.set(a,b+.45,c);this.flame.intensity=58
   this.puff('flash',a,b+.18,c,6,.15)
   for(let j=0;j<7;j+=this.mobile?2:1){
    let x=a+sin(2.4*j)*j*.18,z=c+cos(2.4*j)*j*.18
    this.puff('fire',x,b+.33+j*.13,z,3.8-j*.27,.29+Math.random()*.13,3)
    this.puff('smoke',x,b+.45+j*.1,z,4.5,1.06+Math.random()*.36,2)
   }
   this.burst(a,b,c,'#ff8124',30,17)
   let me=players.find(q=>q.id===id),d=me?hypot(a-me.x,c-me.z):0
   this.shake=Math.max(this.shake,.24*clamp(1-d/20,0,1))
  }
  if(k==='hit'&&b===id)this.shake=.115
 }
 draw(g,p,id,dt,opt,look){
  this.motion=opt.motion
  const w=innerWidth,h=innerHeight
  const ratio=Math.min(devicePixelRatio,opt.touch?1:1.65,Math.sqrt((opt.touch?410000:2350000)/(w*h)))*this.scale
  let cam=this.camera,t=this.t+=dt
  if(this.w!==w||this.h!==h||this.ratio!==ratio){
   this.w=w;this.h=h;this.ratio=ratio;this.r.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
   cam.aspect=this.handCam.aspect=w/h;this.handCam.updateProjectionMatrix()
  }
  const act=gestures(p)
  const aim=p.aim&&!act.toss&&!act.swap&&!p.reload&&!p.use&&p.hp>0,scope=(p.optic>=2||family[p.weapon]===3)&&aim
  this.zoom+=((aim?1:0)-this.zoom)*(1-Math.exp(-dt*19))
  const speed=Math.min(1,hypot(p.vx,p.vz)/6.4),motion=opt.motion?1:0
  let a=p.yaw,pitch=p.pitch,shake=this.shake*motion
  const rush=dashMotion(p,opt.motion),side=sideways(p),bank=side*rush
  this.walk+=dt*speed*13
  this.lean+=((side*speed*.018+bank*.056)*motion*(1-this.zoom)-this.lean)*(1-Math.exp(-dt*19))
  let bob=sin(this.walk)*speed*motion*(p.ground?1:0)*(1-rush)
  cam.position.set(p.x,p.y+1.55+bob*.022-rush*.058,p.z)
  cam.rotation.set(pitch+this.recoil*.017*motion+(Math.random()-.5)*shake*.22,-a,-this.lean*motion,'YXZ')
  cam.fov=opt.fov-this.zoom*(p.optic?opt.fov-[0,43,25,16][p.optic]:family[p.weapon]===3?opt.fov-24:17)+rush*14*(1-this.zoom)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.shake=Math.max(0,this.shake-dt)
  this.recoil*=Math.exp(-dt*13)
  this.flame.intensity*=Math.exp(-dt*15)
  for(let kind in this.sprites)for(let o of this.sprites[kind])if(o.visible){
   const u=o.userData,f=u.age/u.time,smoke=kind==='smoke'
   if(f>=1){o.visible=false;continue}
   o.quaternion.copy(cam.quaternion);o.rotateZ(u.spin+f*.64)
   o.scale.setScalar(u.size*(kind==='flash'?1:.43+Math.sqrt(f)*.82))
   o.material.opacity=smoke?Math.min(f*3,.56)*(1-f):1-f
   o.position.x+=u.dx*dt;o.position.z+=u.dz*dt;o.position.y+=smoke?dt*1.4:dt*.55;u.age+=dt
  }
  for(let av of this.avatars.values())av.root.visible=false
  for(let q of g.players){
   if(q.id===p.id||!q.hp&&q.dead<1.74)continue
   const dx=q.x-cam.position.x,dz=q.z-cam.position.z
   if(dx*sin(a)-dz*cos(a)<-1.65&&Math.abs(pitch)<.55)continue
   if(this.mobile&&dx*dx+dz*dz>36&&!sight(g.world,p,q)&&
    !sight(g.world,{x:cam.position.x,y:cam.position.y-1.5,z:cam.position.z},{x:q.x,y:q.y+.32,z:q.z}))continue
   if(!this.avatars.has(q.id))this.avatars.set(q.id,runner(this.scene,g.team?(q.team?'#00aeff':'#ff581d'):colors[q.skin]))
   const av=this.avatars.get(q.id)
   av.root.visible=true
   pose(av,q,t,dt,gestures(q),opt.motion)
  }
  this.sky(cam,dt,opt.motion)
  this.kits.forEach((k,j)=>{k.visible=!g.kits[j];k.children[1].rotation.y=opt.motion?t*.66:0;k.children[1].position.y=.64+(opt.motion?sin(t*2.1)*.058:0)})
  this.orbs.forEach((o,j)=>{let b=g.bombs[j];o.visible=!!b;if(b){o.position.set(b.x,b.y,b.z);o.rotation.x=b.fuse*.21;o.children[1].material.color.set(b.fuse%12<6?'#ff370a':'#ffed79')}})
  let [x,z]=g.world.zones[g.zone];this.ring.position.set(x,.18,z);this.ring.material.color.set(['#ff581d','#22dcff'][g.owner]||'#ffec94')
  this.dust.position.y=5-(t%8);this.dust.rotation.y=t*.017
  for(let o of this.pool)if(o.visible){
   let u=o.userData;u.life-=dt;o.material.opacity=clamp(u.life/u.max,0,1)
   if(u.life<=0){o.visible=false;continue}
   if(!u.line){u.vy-=14*dt;o.position.x+=u.vx*dt;o.position.z+=u.vz*dt;o.position.y+=u.vy*dt;o.rotation.x+=dt*7;o.rotation.z+=dt*11}
  }
  this.r.clear();this.r.render(this.scene,cam)
  let flash=this.flashTime/.055;this.flashTime=Math.max(0,this.flashTime-dt)
  if(scope&&this.zoom>.87){this.lastKey=null;return}
  const skin=finishOf(p)
  let key=p.weapon*10+skin
  if(!this.weaponCache.has(key)){let gun=weapon(p.weapon,skin);this.weaponCache.set(key,gun);this.hands.add(gun)}
  // Lower the outgoing weapon, switch models off screen, then raise the new one.
  if(this.lastKey!==null&&p.drawTime>.115)key=this.lastKey
  else this.lastKey=key
  for(let [j,m] of this.weaponCache)m.visible=j===key
  const gun=this.weaponCache.get(key),f=this.zoom,rec=this.recoil
  this.charge=Math.max(0,this.charge-dt*.87)
  animateFinish(gun,t,!opt.motion,rec,this.charge)
  const reload=p.reload?sin(Math.PI*p.reload/guns[p.weapon].reload):0
  const use=p.use?Math.min(1,Math.min(useProgress(p),1-useProgress(p))*7):0
  const dip=Math.max(use,act.swap,act.toss?sin(act.toss*Math.PI):0),sprint=rush*(1-f)
  const rl=Math.max(reload,dip)
  const lift=p.weapon===knife?.226:.196,depth=p.weapon===knife?.402:p.weapon===4?.436:.332
  gun.position.set((.176+bob*.009)*(1-f)+rl*.048-bank*.05,-lift*(1-f)-(gun.userData.sight||.1)*f+Math.abs(bob)*.009-dip*.365-reload*.046+rec*.017-sprint*.063,-depth+rec*.045+f*.04+sprint*.045)
  gun.rotation.set(.07*(1-f)+rec*.085+reload*.38-dip*.65,.16*(1-f)+rl*.49+sprint*.23,-.045*(1-f)-rl*.83+this.lean-sprint*.18)
  for(const item of Object.values(this.tools))item.visible=false
  if(p.use||act.toss){
   const kind=act.toss?'toss':p.item===1?'wrap':'sip',item=this.tools[kind]
   item.visible=kind!=='toss'||!!p.windup
   if(act.toss){
    const u=clamp(act.toss/.42,0,1)
    item.position.set(-.19+.12*u,-.26+.36*u,-.36-.35*u*u)
    item.rotation.set(.28+u,.14,-.32)
   }else{
    useHands(item,p)
    gun.visible=use<.97
   }
  }
  if(p.weapon===knife){
   let swing=sin(Math.PI*this.slashTime/.34)
   gun.position.x-=swing*.36;gun.position.z-=swing*.2
   gun.rotation.y+=swing*.9;gun.rotation.z+=swing*1.22-.32
  }
  this.slashTime=Math.max(0,this.slashTime-dt)
  this.flash.visible=flash>0&&p.weapon!==knife
  this.glow.intensity=flash*1.45
  if(this.flash.visible){
   this.flash.position.copy(gun.localToWorld(V(0,0,gun.userData.end-.018)))
   this.glow.position.copy(this.flash.position);this.glow.position.y+=.08
   this.flash.scale.setScalar(this.flashSize*(.7+.3*flash)*(1-.3*f))
   this.flash.material.opacity=Math.sqrt(flash)
  }
  this.r.clearDepth();this.r.render(this.hands,this.handCam)
 }
 project(x,y,z){
  let p=V(x,y,z).project(this.camera)
  if(p.z>1||p.z<0||Math.abs(p.x)>1.2||Math.abs(p.y)>1.2)return null
  return [(p.x+1)*this.w/2,(1-p.y)*this.h/2]
 }
}
