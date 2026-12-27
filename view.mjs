import {sprite} from './effects.mjs?v=7'
import * as T from './engine.js'
const {mergeGeometries}=T
import {paints,receiver,knife,finishOf,family,colors,rng,guns,sin,cos,clamp,hypot} from './arena.mjs?v=7'
const TAU=Math.PI*2,V=(...a)=>new T.Vector3(...a)
const palettes=[
 {sky:'#4596d9',haze:'#ffe9c7',fog:'#f4d4b8',floor:'#c6b7a1',line:'#f8eee2',body:'#eadcca',dark:'#425365',trim:'#ff5724',alt:'#248ca2',rock:'#b46b4b',shadow:'#474969'},
 {sky:'#110f36',haze:'#da65ae',fog:'#644582',floor:'#47516a',line:'#a7c4d9',body:'#7487a1',dark:'#24283f',trim:'#fb2970',alt:'#26e6ec',rock:'#282c51',shadow:'#171534'},
 {sky:'#598dc3',haze:'#d1f6ff',fog:'#e0efff',floor:'#dae7eb',line:'#8298ae',body:'#c5d8ea',dark:'#364661',trim:'#ffc12d',alt:'#3268b7',rock:'#97b1c8',shadow:'#596d9a'}
]
const black='#141b28',steel='#3d4b5d',silver='#8794a1',ivory='#f4ebd7',light='#9afbff'
function group(parent,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g}
function mesh(parent,geometry,material,x=0,y=0,z=0){
 let o=new T.Mesh(geometry,material);o.position.set(x,y,z);parent.add(o);return o
}
function flat(color,extra){return new T.MeshBasicMaterial({color,...extra})}
function tex(size,h,draw){
 let el=document.createElement('canvas');el.width=size;el.height=h
 draw(el.getContext('2d'),size,h);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function plane(parent,map,w,h,x,y,z,yaw=0,alpha=false){
 let m=mesh(parent,new T.PlaneGeometry(w,h),flat('white',{map,transparent:alpha,depthWrite:!alpha}),x,y,z)
 m.rotation.y=yaw;return m
}
// Batch each rigid part into one draw call, with face colours baked into the mesh.
function builder(parent,cell=0,night=false){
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
   if(parts.length)mesh(parent,mergeGeometries(parts),lit??=new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
   if(glows.length)mesh(parent,mergeGeometries(glows),bright??=flat('white',{vertexColors:true}))
  }
  return parent
 }
 return {box,tube,put,finish}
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
   c.rotate(Math.PI/2);c.fillStyle=pal.line;c.fillRect(-22,21.5,44,.095)
   c.fillRect(-10,7.5,20,.08);c.fillRect(-6,18,12,.095)
   c.fillStyle=pal.trim;c.fillRect(-22,21.7,44,.2)
   for(let x=-22;x<22;x+=.7){c.fillStyle=pal.line;c.fillRect(x,22.2,.06,.34)}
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
function scenery(scene,world,mobile){
 let m=world.id,R=world.radius,p=palettes[m%3],night=m===1,ice=m===2,rnd=rng(789+m),{box,tube,put,finish}=builder(scene,mobile?R*.9:0,night)
 scene.fog=new T.FogExp2(p.fog,m===3?.009:night?.023:.018)
 scene.background=new T.Color(p.haze)
 let sky=tex(16,512,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#162449');g.addColorStop(.29,p.sky);g.addColorStop(.51,p.haze);g.addColorStop(1,p.haze);c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 mesh(scene,new T.SphereGeometry(118,mobile?24:40,mobile?16:32),flat('white',{side:T.BackSide,map:sky,fog:false,depthWrite:false})).renderOrder=-5
 let sun=mesh(scene,new T.CircleGeometry(night?10:7,48),flat(night?'#ffeaff':'#fff7cf',{fog:false}),-66,38,-65)
 sun.lookAt(0,0,0)
 const floor=plane(scene,deck(world,p,mobile),R*2,R*2,0,0,0);floor.rotation.x=-Math.PI/2
 for(let i=0;i<92;i+=mobile?3:1){
  let a=TAU*i/92,d=R*1.55+5+rnd()*24,x=sin(a)*d,z=cos(a)*d,h=6+rnd()*24,r=4+rnd()*9
  if(night){
   box(p.rock,x,h/2,z,r,h,r)
   for(let j=0;j<8;j+=mobile?3:1)box(j%3?p.alt:p.trim,x,h*rnd(),z-Math.sign(z)*(r/2+.02),r*.84,.12,.12,0,0,0,true)
   box(p.dark,x,h,z,.17,7,.17)
  }else{
   let geo=new T.CylinderGeometry(ice?.05:r*.47,r,h,6,mobile?1:3),pts=geo.attributes.position
   for(let j=0;j<pts.count;j++){let yy=pts.getY(j);pts.setX(j,pts.getX(j)+yy*.18);pts.setY(j,yy+1.6*sin(pts.getX(j)*.65)*cos(pts.getZ(j)))}
   geo.computeVertexNormals();put(geo,i%3?p.rock:ice?'#6987a6':'#8e5141',x,h/2-3,z,0,a)
   if(ice)tube('#f1ffff',x+h*.079,h*.8-2,z,.05,h*.4,6,0,a,0,r*.35)
  }
 }
 if(!night)for(let j=0;j<42;j+=mobile?3:1){
  let a=rnd()*TAU;box('#fffbeb',sin(a)*72,12+rnd()*24,cos(a)*72,6+rnd()*28,.26+rnd()*.7,2,0,a,0,true)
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
  for(let j=-21;j<=21;j+=6){
   let x=u*R+v*j,z=v*R-u*j
   box(p.dark,x,2.38,z,.32,4.8,.43,0,a)
   box(p.body,x+u*2,3,z+v*2,4,5+rnd()*4,2,0,a)
   if(!mobile&&j%3===0)box(night?col:light,x-u*.27,3.82,z-v*.27,2.7,.095,.1,0,a,0,true)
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
 let idx=0
 for(let a of world.blocks){
  let {x,z,w,d,h,k}=a,col=(x+z>0?p.trim:p.alt),body=k==='cargo'?col:k==='case'?p.dark:p.body
  box(body,x,h/2,z,w,h,d)
  box(p.dark,x,.17,z,w+.05,.34,d+.05)
  box(steel,x,h-.1,z,w+.08,.22,d+.08)
  if(k==='edge'){box(col,x,1,z,w+.02,.55,d+.02);continue}
  if(!mobile)for(let j of [-1,1])for(let l of [-1,1]){
   box(steel,x+j*(w/2-.085),h/2,z+l*(d/2-.085),.235,h+.035,.235)
   box(silver,x+j*(w/2-.085),h-.26,z+l*(d/2-.085),.245,.14,.245)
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
 return p
}

// The weapon and hands live in a separate depth pass so walls cannot clip through them.
function blade(){
 const g=group(),{box,tube,put,finish}=builder(g)
 box(steel,.115,-.14,.077,.153,.164,.39,-.41,.45)
 box(black,.018,-.075,-.055,.14,.144,.18,-.25)
 box('#ff6938',.1,-.126,.07,.17,.177,.044,-.41,.45)
 for(let j=0;j<4;j++)box(steel,-.035,-.12+j*.032,-.099,.068,.028,.109)
 tube(black,0,-.056,-.077,.032,.259,10,-.33)
 box(silver,0,.063,-.116,.143,.019,.066,-.33)
 // Faceted spear point with a bright edge and dark fuller.
 const geo=new T.CylinderGeometry(.001,.046,.323,4)
 geo.scale(1,1,.28)
 put(geo,'#c5d9e9',0,.213,-.168,-.33)
 box('#354255',0,.141,-.132,.008,.146,.008,-.33)
 for(let j=0;j<4;j++)box('#7b8996',.04-.003*j,.07+j*.017,-.119-j*.006,.012,.008,.016,-.33)
 box('#ff713d',0,.065,-.095,.082,.022,.028,-.33)
 g.userData.end=-.24
 return finish()
}
export function weapon(w,skin,arms=true){
 if(w===knife)return blade()
 const id=w;w=family[w]
 const g=group(),{box,tube,finish}=builder(g),trim=paints[id][skin],sniper=w===3,pistol=w===4,shotgun=w===2,smg=w===1
 let len=[.61,.46,.56,.78,.32,.69,.72,.66][id],body=receiver[skin]
 let barrel=(c,z,r,l,y=0,x=0)=>tube(c,x,y,z,r,l,12,Math.PI/2)
 box(black,0,0,-len/2,.137,.15,len)
 box(body,0,.021,-len*.45,.15,.115,len*.88)
 box(steel,0,-.065,-len*.55,.139,.064,len*.84)
 box(black,0,.005,-.025,.148,.15,.084)
 box(trim,0,.028,-.082,.157,.117,.058)
 box(black,0,-.128,-.121,.085,.18,.081,-.25)
 box(steel,0,.084,-len/2,.089,.028,len*.9)
 for(let i=0;i<len*22;i++)box(black,0,.101,-.046-i*.04,.095,.014,.017)
 if(!pistol&&!shotgun&&id!==6){
  box(steel,0,-.158,-.257,.09,.235,.105,.19)
  box(black,0,-.243,-.275,.098,.074,.112,.19)
  box(trim,0,-.207,-.27,.093,.034,.11,.19)
 }
 if(!pistol){
  box(black,0,-.055,.092,.113,.14,.191)
  box(steel,0,-.047,.181,.121,.135,.069)
 }
 for(let s of [-1,1]){
  box(trim,s*.077,.002,-len*.64,.01,.032,len*.5)
  for(let i=0;i<(smg?3:5);i++)box(steel,s*.077,.05,-len*.82+i*.037,.01,.034,.018,-.32)
  box(black,s*.076,.028,-len*.33,.015,.034,.079)
  box('#6ffbff',s*.086,.028,-len*.33,.004,.011,.054,0,0,0,true)
  for(let i=0;i<3;i++)box(trim,s*.077,.009,-.094-i*.024,.012,.093,.013,-.31)
 }
 let end=len+(sniper?.29:pistol?.04:.16)
 barrel(steel,-(len+end)*.5,.044,end-len+.06)
 barrel(black,-end,.057,.114);barrel(trim,-end+.044,.059,.022)
 if(shotgun){
  barrel(steel,-.57,.053,.36,-.087)
  box(trim,0,-.093,-.48,.152,.115,.186)
  for(let i=0;i<6;i++)box(black,0,-.113,-.412-i*.027,.165,.081,.012)
 }else if(sniper){
  barrel(steel,-.48,.073,.33);barrel(black,-.29,.076,.045)
  barrel(black,-.23,.096,.34,.195);barrel(trim,-.08,.103,.033,.195)
  barrel('#233848',-.047,.095,.04,.195);barrel('#3f879e',-.023,.075,.014,.195)
  box(black,0,.108,-.226,.075,.075,.211);tube(black,0,.295,-.21,.044,.04,10)
 }else{
  let h=pistol?.122:.202
  for(let s of [-1,1])box(black,.061*s,(h+.09)*.5,-.134,.018,h-.073,.069)
  box(black,0,h+.005,-.134,.132,.018,.069)
  for(let s of [-1,1])box('#ff622e',s*.061,h-.04,-.098,.009,.018,.005,0,0,0,true)
 }
 if(!pistol){
  box(black,0,.018,.02,.119,.079,.014)
  for(let j=0;j<5;j++)box(j===0?trim:light,(j-2)*.017,.023,.029,.009,.029,.005,0,0,0,true)
 }
 if(id===6){
  box(steel,0,-.17,-.26,.211,.19,.18)
  box(trim,0,-.17,-.26,.213,.038,.185)
  for(let j=0;j<6;j++)barrel('#b59351',-.218,.014,.13,.062,-.084-j*.022)
 }
 if(id===5){
  box(black,0,.184,-.23,.064,.028,.26)
  box(steel,0,.14,-.35,.065,.085,.025)
 }
 if(pistol)box(body,0,.06,-.155,.142,.07,.305)
 // Six finishes per receiver. Vary the pattern along the rail by model.
 for(let j=0;j<3+skin;j++){
  const z=-.114-(j+.25)*(len-.16)/(3+skin)
  const paint=skin===5?(j%2?trim:'#1b2230'):j%3===1?body:trim
  box(paint,0,.086,z,.146,.009,.013+id*.001,0,skin===3?.24:0)
  for(let side of [-1,1])box(paint,side*.08,.023,z,.009,.086,.012,skin*.15-.56)
 }
 if(id===7)barrel(black,-end,.072,.35)
 for(let sign of [-1,1]){
  box(steel,sign*.062,.068,-.044,.019,.029,.09,0,0,sign*.7)
  box(silver,sign*.062,.03,.02,.008,.008,.006)
  box(steel,sign*.062,-.012,.02,.008,.008,.006)
 }
 if(arms){
  if(!pistol){
   let z=smg?-.36:-.443
   box(black,-.185,-.251,z+.227,.135,.16,.54,-.54,-.41)
   box(body,-.19,-.25,z+.225,.15,.17,.26,-.54,-.41)
   box(trim,-.159,-.194,z+.141,.159,.18,.061,-.54,-.41)
   box(steel,-.081,-.115,z,.151,.16,.179,-.18)
   for(let j=0;j<4;j++)box(black,-.107,-.066,z+.058-j*.04,.064,.119,.035,.08,0,-.2)
   box(steel,-.115,-.006,z+.06,.054,.063,.131,-.34)
  }
  box(black,.049,-.143,-.08,.147,.137,.18)
  box(steel,.119,-.18,.089,.162,.183,.375,-.39,.37)
  box(trim,.112,-.17,.057,.18,.191,.062,-.39,.37)
  box(body,.146,-.209,.167,.19,.201,.175,-.39,.37)
 }
 g.userData.end=-end-(id===7?.18:.06)
 return finish()
}
export function runner(scene,color){
 const root=group(scene),body=group(root,0,1.02,0)
 let {box,tube,finish}=builder(body)
 box(black,0,.133,0,.529,.69,.36)
 box(steel,0,.183,.173,.455,.61,.235)
 box(color,0,.285,-.055,.61,.344,.415,-.14)
 box(black,0,.39,-.245,.352,.16,.083)
 box(light,0,.385,-.291,.224,.05,.018,0,0,0,true)
 box(steel,0,-.035,0,.56,.15,.438)
 tube(black,0,.626,0,.237,.43,8);tube(ivory,0,.777,.009,.237,.192,8,0,0,0,.268)
 box(black,0,.683,-.14,.471,.154,.204)
 box('#ff4620',0,.696,-.245,.417,.071,.022,0,0,0,true)
 box(color,0,.46,0,.538,.12,.479)
 box(color,-.26,.383,.38,.152,.125,.649,.32,-.23)
 for(let s of [-1,1]){
  box(color,.353*s,.292,-.018,.202,.268,.365,.38,0,.18*s)
  box(black,.322*s,.164,-.213,.159,.193,.359,-.36,-s*.38)
  box(ivory,.326*s,.312,.006,.225,.133,.35)
  box(steel,s*.233,.656,.03,.065,.215,.173)
  box(black,s*.184,.003,-.201,.103,.223,.118)
 }
 let held=builder(group(body)),bladeHand=builder(group(body))
 bladeHand.box(silver,.29,.33,-.56,.045,.07,.41,-.51)
 bladeHand.box(black,.29,.22,-.385,.068,.082,.185)
 const melee=bladeHand.finish()
 held.box(black,.124,.24,-.458,.137,.174,.703)
 held.box(steel,.124,.287,-.56,.14,.138,.472)
 held.tube(black,.124,.287,-.899,.059,.23,8,Math.PI/2)
 held.box(color,.124,.295,-.632,.151,.092,.16)
 const rifle=held.finish()
 finish()
 let legs=[-1,1].map(s=>{
  let g=group(root,.169*s,.888,0),b=builder(g)
  b.box(steel,0,-.195,0,.227,.432,.246)
  b.box(black,0,-.536,0,.207,.532,.221)
  b.box(color,0,-.441,-.089,.22,.205,.168)
  b.box(ivory,0,-.641,-.052,.215,.15,.165)
  b.box(black,0,-.79,-.044,.24,.18,.362);return b.finish()
 })
 let ring=mesh(root,new T.RingGeometry(.5,.56,32),flat('#9ffaff',{side:T.DoubleSide}),0,.02,0)
 ring.rotation.x=-Math.PI/2
 let shadow=mesh(root,new T.CircleGeometry(.57,12),flat('#191931',{transparent:true,opacity:.36,depthWrite:false}),0,.016,0)
 shadow.rotation.x=-Math.PI/2
 return {root,body,legs,ring,shadow,rifle,melee}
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
  this.camera=new T.PerspectiveCamera(74,1,.042,160)
  this.handCam=new T.PerspectiveCamera(64,1,.027,6)
  this.hands=new T.Scene()
  this.hands.add(new T.HemisphereLight('#ffffff','#b4afc4',1.88))
  let l=new T.DirectionalLight('#fff0cc',2.38);l.position.set(-1,2,1);this.hands.add(l)
  this.flareMap=new T.CanvasTexture(sprite('flash'));this.flareMap.colorSpace=T.SRGBColorSpace
  this.flash=mesh(this.hands,new T.PlaneGeometry(),flat('white',{map:this.flareMap,transparent:true,depthWrite:false}))
  this.glow=new T.PointLight('#ff9a40',0,1.6);this.hands.add(this.glow)
 }
 setup(g,opt={}){
  this.mobile=!!opt.touch
  if(this.scene)dispose(this.scene)
  this.scene=new T.Scene();this.avatars=new Map();this.fx=[];this.t=0;this.recoil=0;this.zoom=0;this.shake=0;this.walk=0;this.lean=0
  this.slashTime=0;this.flashTime=this.throwTime=this.swapTime=0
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
  scenery(this.scene,world,this.mobile)
  this.kits=world.pads.map(([x,z])=>{
   let base=group(this.scene,x,.06,z)
   let pad=builder(group(base))
   pad.tube('#214053',0,0,0,.84,.12,10)
   pad.tube('#36f7c9',0,.082,0,.74,.05,10)
   pad.finish()

   let kit=group(base,0,.69,0),b=builder(kit)
   b.box('#efffff',0,0,0,.76,.61,.36);b.box('#19ac94',0,0,0,.49,.14,.39);b.box('#19ac94',0,0,0,.14,.48,.39)
   b.finish();return base
  })
  this.ring=mesh(this.scene,new T.CylinderGeometry(3.6,3.6,.36,56,1,true),flat('#ffec94',{transparent:true,opacity:.65,side:T.DoubleSide}))
  this.ring.visible=g.config.mode===2
  this.orbs=Array.from({length:8},()=>{
   let o=mesh(this.scene,new T.IcosahedronGeometry(.155,1),new T.MeshLambertMaterial({color:'#474939'}))
   mesh(o,new T.CylinderGeometry(.064,.081,.08,8),flat('#232a36'),0,.15,0)
   mesh(o,new T.CylinderGeometry(.158,.158,.052,12),flat('#ff5514'))
   return o
  })
  let arr=new Float32Array((this.mobile?72:650)*3)
  for(let j=0;j<arr.length;j++)arr[j]=(Math.random()-.5)*(j%3===1?19:52)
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
 shot(w){this.flashTime=.055;this.flashSize=[.32,.235,.44,.49,.21][family[w]]*(.82+Math.random()*.34)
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
  if(k==='kill'&&q)this.burst(q.x,q.y+1,q.z,'#ff4f28',32,9)
  if(k==='toss'&&a===id)this.throwTime=.37
  if(k==='swap'&&a===id)this.swapTime=.225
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
  const w=innerWidth,h=innerHeight
  const ratio=Math.min(devicePixelRatio,opt.touch?1:1.65,Math.sqrt((opt.touch?410000:2350000)/(w*h)))*this.scale
  let cam=this.camera,t=this.t+=dt
  if(this.w!==w||this.h!==h||this.ratio!==ratio){
   this.w=w;this.h=h;this.ratio=ratio;this.r.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
   cam.aspect=this.handCam.aspect=w/h;this.handCam.updateProjectionMatrix()
  }
  const aim=p.aim&&!p.reload&&!p.use&&p.hp>0,scope=(p.optic>=2||family[p.weapon]===3)&&aim
  this.zoom+=((aim?1:0)-this.zoom)*(1-Math.exp(-dt*19))
  const speed=Math.min(1,hypot(p.vx,p.vz)/6.4),motion=opt.motion?1:0
  let a=p.yaw,pitch=p.pitch,shake=this.shake*motion
  this.walk+=dt*speed*13;this.lean+=((p.vx*cos(a)+p.vz*sin(a))*.003-this.lean)*Math.min(1,dt*9)
  let bob=sin(this.walk)*speed*motion*(p.ground?1:0)
  cam.position.set(p.x,p.y+1.55+bob*.033,p.z)
  cam.rotation.set(pitch+this.recoil*.017*motion+(Math.random()-.5)*shake*.22,-a,-this.lean*motion,'YXZ')
  cam.fov=opt.fov-this.zoom*(p.optic?opt.fov-[0,43,25,16][p.optic]:family[p.weapon]===3?opt.fov-24:17)+(p.burst?9:0)*motion
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.shake=Math.max(0,this.shake-dt)
  this.recoil*=Math.exp(-dt*13);this.throwTime=Math.max(0,this.throwTime-dt);this.swapTime=Math.max(0,this.swapTime-dt)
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
   if(q.id===p.id||!q.hp)continue
   if(this.mobile){
    const dx=q.x-p.x,dz=q.z-p.z
    if(dx*sin(a)-dz*cos(a)<-1.6&&Math.abs(pitch)<.55)continue
   }
   if(!this.avatars.has(q.id))this.avatars.set(q.id,runner(this.scene,g.team?(q.team?'#00aeff':'#ff581d'):colors[q.skin]))
   let av=this.avatars.get(q.id),step=sin(t*13+q.id)*Math.min(1,hypot(q.vx,q.vz)/6)
   av.melee.visible=q.weapon===knife;av.rifle.visible=!av.melee.visible
   av.root.visible=true;av.root.position.set(q.x,q.y,q.z);av.root.rotation.y=-q.yaw
   av.legs[0].rotation.x=step*.62;av.legs[1].rotation.x=-step*.62;av.body.position.y=1.02+Math.abs(step)*.047
   av.body.rotation.x=q.pitch*.68;av.ring.visible=q.shield>0;av.shadow.position.y=.018-q.y
  }
  this.kits.forEach((k,j)=>{k.visible=!g.kits[j];k.children[1].rotation.y=t*1.7;k.children[1].position.y=.72+sin(t*3.2)*.12})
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
  if(scope&&this.zoom>.87)return
  const skin=finishOf(p)
  let key=p.weapon*10+skin
  if(!this.weaponCache.has(key)){let gun=weapon(p.weapon,skin);this.weaponCache.set(key,gun);this.hands.add(gun)}
  for(let [j,m] of this.weaponCache)m.visible=j===key
  let gun=this.weaponCache.get(key),f=this.zoom,rl=p.use?1:p.weapon===knife?0:sin(Math.PI*p.reload/guns[p.weapon].reload),rec=this.recoil
  rl=Math.max(rl,sin(Math.PI*this.throwTime/.37),this.swapTime/.225)
  gun.position.set((.226+bob*.012)*(1-f)-rl*.085,-.227+f*.072+Math.abs(bob)*.012-rl*.125+rec*.022,-.402+rec*.068+f*.055)
  gun.rotation.set(.034+rec*.084+rl*.4-.034*f,.125*(1-f)+rl*.55,-.026*(1-f)-rl*.94+this.lean)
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
