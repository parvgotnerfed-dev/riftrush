import {coatGun} from './finishes.mjs?v=13'
export {animateFinish} from './finishes.mjs?v=13'
import {cadence} from './camera.mjs?v=12'
import * as T from './engine.js'
import {group,mesh,flat,builder} from './geometry.mjs?v=12'
import {paints,receiver,knife,finishOf,clamp,sin,cos,hypot,guns} from './arena.mjs?v=12'
const black='#17191b',steel='#43494c',silver='#9ca4a7',rubber='#232426',edge='#62696a',cloth='#323633'
const half=Math.PI/2
// Scaled cylinders and oval sections keep the silhouette round without a texture atlas.
function shapes(parent){
 const b=builder(parent,0,false,true)
 function oval(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  b.put(new T.SphereGeometry(1,10,7).scale(w/2,h/2,d/2),c,x,y,z,rx,ry,rz)
 }
 function taper(c,x,y,z,w,h,d,ratio=1,rx=0,rz=0){
  b.put(new T.CylinderGeometry(.5,ratio*.5,1,10).scale(w,h,d),c,x,y,z,rx,0,rz)
 }
 function rail(c,x,y,z,w,h,d,rx=0,ry=0){
  b.put(new T.CylinderGeometry(.53,.53,1,8,1,false,Math.PI/8).scale(w,d,h),c,x,y,z,half+rx,ry)
 }
 return {...b,oval,taper,rail}
}
function blade(){
 const g=group(),{box,tube,put,finish,rail,oval}=shapes(g)
 const palm=hand(g,false)
 palm.position.set(-.009,-.061,-.08)
 palm.rotation.x=-.33
 const cuff=shapes(group(g))
 contour(cuff,cloth,[[0,.09,.086],[.5,.076,.078],[.69,.068,.072],[.78,.07,.073],[.85,.057,.065],[1,.044,.051]],16,.026)
 cuff.taper(glove,0,.85,0,.129,.15,.138)
 cuff.taper('#945b36',0,.85,0,.13,.026,.139)
 connect(cuff.finish(),vec(.23,-.29,.24),vec(.012,-.074,-.046))
 tube(black,0,-.056,-.077,.032,.259,10,-.33)
 oval(silver,0,.063,-.116,.143,.023,.066,-.33)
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

// All models face -Z. The origin is just behind the grip, level with the bore.
export function weapon(id,skin=0,arms=true){
 if(id===knife)return blade()
 const g=group(),{box,tube,rail,oval,finish}=shapes(g)
 const pistol=id===4,smg=id===1,pump=id===2,bolt=id===3,belt=id===6,scope=bolt||id===7
 const steelBlue='#363d40',trim=paints[id][skin],metal=skin?receiver[skin]:['#393f40','#252b2c','#343536','#555941','#383d43','#34373a','#4a5141','#484943'][id]
 const fore=[.48,.35,.47,.56,.178,.59,.54,.51][id],end=[.64,.42,.65,.91,.192,.75,.73,.74][id]
 const width=pistol?.046:belt?.096:bolt?.081:.071,top=pistol?.027:.046,side=width/2
 const cylinder=(c,z,r,d,y=0,x=0)=>tube(c,x,y,z,r,d,14,half)
 // The receiver, rear cap and opening for the bolt.
 rail(metal,0,0,-(pistol?.088:.117),width,pistol?.055:.098,pistol?.18:.246)
 box(black,0,-.047,-.119,width*.9,.032,.17)
 rail(black,0,0,.001,width*1.01,top*1.96,.019)
 if(!pistol)cylinder(steelBlue,-.124,.031,.239,.021)
 for(const s of [-1,1]){
  box(black,s*side,.007,-.147,.005,.027,.095)
  box(edge,s*(side+.002),.012,-.146,.004,.012,.081)
  box(steel,s*(side+.003),-.004,-.148,.006,.005,.097)
  for(let j of [.027,.074,.207])if(!pistol||j<.1)tube(black,s*side,-.019,-j,.005,.006,8,0,0,half)
  for(let j=0;j<6;j++)box(black,s*side,pistol?.002:.02,-.015-j*.006,.003,pistol?.035:.023,.003,.14)
 }
 // Grip, trigger guard and controls.
 const grip=pistol?-.044:-.082
 rail(rubber,0,-.101,grip,.054,.063,.136,-half-.23)
 for(let j=0;j<7;j++)box(steelBlue,0,-.084-.011*j,grip+.0025*j,.056,.003,.058,-.23)
 box(black,0,-.104,grip-.047,.022,.008,.066)
 box(black,0,-.081,grip-.076,.022,.052,.008)
 box(edge,0,-.077,grip-.043,.008,.028,.008,.3)
 if(!arms&&!pistol){
  if(pump||bolt||id===5||id===7){
   rail(pump?'#634334':metal,0,-.036,.135,.072,.094,.298,-.09)
   rail(steelBlue,0,-.005,.16,.071,.047,.17)
  }else{
   cylinder(black,.11,.023,.25)
   rail(metal,0,-.008,.205,.072,.061,.145)
   box(steelBlue,0,-.06,.194,.05,.035,.15,-.52)
  }
  rail(black,0,-.052,.285,.077,.163,.026)
 }
 if(pistol){
  box(black,0,.015,-.082,.045,.021,.147)
  cylinder(black,-.173,.015,.04)
  box(steel,0,.03,-.014,.048,.013,.016)
  for(let s of [-1,1]){
   box(black,s*.018,.041,-.014,.011,.018,.015)
   box('#eee9d0',s*.018,.043,-.005,.005,.005,.003)
  }
  box(black,0,.036,-.158,.007,.02,.014)
  box(trim,0,.04,-.15,.004,.008,.003)
 }else{
  const span=fore-.212
  cylinder(steelBlue,-(end+.19)/2,.018,end-.19)
  cylinder(black,-end+.026,bolt?.031:.024,.065)
  cylinder(steel,-end+.058,bolt?.032:.025,.009)
  for(let j=0;j<3;j++)cylinder(rubber,-end+j*.012,.025,.005)
  if(pump){
   cylinder(steel,-.413,.024,.406,.015)
   cylinder(black,-.377,.021,.344,-.036)
   rail('#684836',0,-.034,-.37,.079,.069,.198)
   for(let j=0;j<13;j++)rail('#382b26',0,-.035,-.294-.012*j,.081,.071,.004)
   tube('#b28f5b',0,.046,-.58,.005,.019,8)
  }else{
   rail(metal,0,bolt?-.021:0,-.212-span/2,width*.97,bolt?.069:.089,span)
   if(!bolt){
    rail(black,0,.032,-.212-span/2,width,.026,span)
    for(let j=0;j<Math.floor(span/.024);j++)for(let s of [-1,1]){
     const z=-.227-j*.024
     rail(black,s*side*.96,.009,z,.006,.014,.018)
     box(edge,s*side*.96,-.016,z,.004,.003,.017)
    }
   }
   if(id===0||id===5||smg){
    box(black,0,.044,-fore,.026,.074,.025)
    for(let s of [-1,1])box(steelBlue,s*.009,.078,-fore,.006,.027,.018,0,0,s*.19)
    box(silver,0,.082,-fore,.004,.016,.005)
   }
   if(belt){
    box('#454c34',0,-.129,-.19,.159,.13,.14)
    box('#252b22',0,-.088,-.19,.164,.018,.145)
    for(let j=0;j<7;j++){
     const x=-.044-.012*j,y=.023-j*j*.00135
     cylinder('#ac8950',-.16,.007,.072,y,x);cylinder('#5c5043',-.157,.008,.016,y,x)
    }
   }else{
    const mw=smg?.034:bolt?.071:.055,depth=smg?.046:.079
    for(let j=0;j<(scope?2:4);j++){
     let z=-.189-.004*j*j
     rail(j===3?black:steelBlue,0,-.071-j*.039,z,mw,.05,depth,j*.15)
     for(let s of [-1,1])box(black,s*mw*.5,-.071-j*.039,z,.003,.045,.009,j*.15)
    }
   }
  }
  // Serrated rail and optic mount.
  const railLen=scope||pump||id===5?.219:fore-.015
  box(black,0,.052,-railLen/2-.01,.039,.012,railLen)
  for(let j=0;j<railLen/.014;j++)rail(j%4?steelBlue:edge,0,.061,-.012-j*.014,.045,.01,.008)
  if(scope){
   const radius=bolt?.055:.043
   for(let z of [-.089,-.267]){
    box(black,0,.087,z,.047,.052,.046)
    cylinder(black,z,.042,.037,.127)
    for(let s of [-1,1])box(edge,.038*s,.127,z,.009,.012,.035)
   }
   cylinder(steelBlue,-.184,.033,.378,.127)
   cylinder(black,-.349,radius+.009,.123,.127)
   cylinder(black,-.034,radius,.105,.127)
   for(let j=0;j<7;j++)cylinder(j===3?edge:steel,-.061+j*.008,radius+.002,.003,.127)
   cylinder(steel,.019,radius+.002,.012,.127)
   cylinder(black,.026,radius*.94,.007,.127)
   cylinder('#13242b',.03,radius*.82,.004,.127)
   oval('#36505a',-.011,.139,.033,.045,.024,.002,0,0,.4)
   tube(rubber,0,.168,-.165,.031,.062,16)
   for(let j=0;j<4;j++)tube(edge,0,.187-j*.006,-.165,.032,.002,16)
   if(bolt){
    box(steel,.062,.001,-.04,.088,.014,.018,0,0,-.38)
    oval(black,.105,-.016,-.04,.044,.044,.044)
   }
  }else if(id===5){
   box(steelBlue,0,.113,-.106,.035,.018,.19)
   for(let z of [-.018,-.194])box(black,0,.087,z,.035,.062,.035)
   for(let s of [-1,1])box(black,s*.018,.129,-.021,.009,.031,.027)
  }else if(!pump){
   rail(steelBlue,0,.072,-.095,.079,.031,.081)
   for(let s of [-1,1]){
    box(black,s*.038,.111,-.087,.009,.056,.044)
    box(steel,s*.029,.141,-.087,.009,.031,.044,0,0,s*.76)
    box(edge,s*.038,.115,-.063,.005,.041,.002)
    tube(black,s*.041,.074,-.089,.011,.015,10,0,0,half)
   }
   rail(black,0,.151,-.087,.043,.009,.045)
   box(black,0,.081,-.045,.057,.014,.016)
   for(let j=-1;j<2;j++)box(j===0?'#a4c187':edge,j*.012,.081,-.036,.006,.005,.002)
  }
 }
 // Continue the finish over the rear cap, optic frame and slide.
 rail(metal,0,0,.008,width*1.018,top*1.99,.009)
 if(scope){
  const r=bolt?.055:.043
  cylinder(metal,-.019,r+.001,.041,.127)
  cylinder(metal,.021,r+.0026,.009,.127)
  cylinder(metal,-.343,r+.0097,.086,.127)
 }else if(!pistol&&!pump&&id!==5){
  for(let s of [-1,1])rail(metal,s*.038,.108,-.085,.012,.058,.05)
  rail(metal,0,.152,-.087,.045,.009,.047)
 }else if(pistol)rail(metal,0,.024,-.092,.037,.008,.122)
 // Fine inlays follow the contours of the housing.
 for(let s of [-1,1]){
  const n=pistol?9:20
  for(let j=0;j<n;j++){
   const z=-.016-j*(pistol?.016:.0107)
   const pattern=[0,j%3*.0015,sin(j*1.1)*.004,sin(j*.48)*.009,j%4*.002,(j%2)*.005][skin]
   box(trim,s*(side+.001),-.012+pattern,z,.003,skin===0?.003:.007,pistol?.014:.01,.18,0,0,true)
  }
  box(trim,s*width*.28,.011,.013,.009,.003,.002,0,0,0,true)
 }
 if(scope)tube(trim,0,.127,.014,bolt?.056:.044,.004,16,half,0,0,bolt?.056:.044,true)
 if(!pistol)for(let j=0;j<9;j++)box(trim,-.015+.0037*j,.067,-.02,.0027,.002,.007,0,0,0,true)
 if(arms)firstPersonGrip(g,id)
 g.userData.end=-end-.006;g.userData.sight=pistol?.044:pump?.069:id===5?.143:.115
 finish()
 coatGun(g,skin,trim,metal)
 return g
}

// Cross sections are in metres, from bottom to top. A shared ring of normals
// gives a continuous contour across each fold, including on mobile.
function contour(b,c,rows,n=12,fold=0){
 const positions=[],indices=[]
 rows.forEach(([y,w,d,z=0,x=0],j)=>{
  for(let k=0;k<n;k++){
   const a=k*Math.PI*2/n,r=1+fold*sin(a*3+j*1.7)
   positions.push(x+w*r*sin(a),y+fold*.087*cos(a*2+j),z+d*r*cos(a))
   if(j){
    const i=(j-1)*n+k,l=(j-1)*n+(k+1)%n
    indices.push(i,l,i+n,l,l+n,i+n)
   }
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(positions),3))
 g.setIndex(indices);g.computeVertexNormals();b.put(g,c,0,0,0)
}
const vec=(...args)=>new T.Vector3(...args),up=vec(0,1,0),dir=vec()
const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
const glove='#25292b',pad='#424649',bandage='#f2e6cc'
const foreGrip=[.336,.286,.36,.347,.045,.357,.352,.346]
function grips(id){
 const pistol=id===4
 return [pistol?[-.039,-.123,-.046]:[-.014,id===2?-.083:-.061,-foreGrip[id]],
  [.017,-.111,pistol?-.038:-.077]]
}
// The palm is centred on a contact point. Finger pads curl back over the
// opposite face of the grip. The trigger finger sits inside the guard.
function hand(parent,left,cradle=false){
 const m=group(parent),b=shapes(m),s=left?-1:1
 b.oval(glove,s*.015,0,.01,.073,.099,.089)
 b.oval(pad,s*.044,.002,.015,.021,.074,.062)
 for(let i=0;i<4;i++){
  const y=.031-i*.021,z=-.031+i*.002
  if(cradle){
   b.oval(glove,.006,-.014,.035-i*.023,.092,.047,.028)
   b.oval(pad,.052,.009,.035-i*.023,.027,.066,.023,0,0,-.22)
  }else{
   b.oval(i===0?pad:glove,-s*.011,y,z,.079,.024,.033,0,-s*.21)
   b.oval(pad,s*.019,y,z+.009,.041,.022,.034)
   if(i===0&&!left)b.oval(glove,.009,.034,-.052,.023,.021,.055,.08)
  }
 }
 b.oval(glove,-s*(cradle?-.032:.046),.029,.022,.036,.039,.097,-.33,-s*.35)
 b.rail(black,s*.022,-.012,.058,.075,.073,.047,.13)
 return b.finish()
}
function connect(m,start,end){
 dir.subVectors(end,start)
 m.position.copy(start);m.scale.y=dir.length()
 m.quaternion.setFromUnitVectors(up,dir.normalize())
}
function sleeve(parent,suit,vest,color,s){
 const upper=group(parent),lower=group(parent),a=shapes(upper),b=shapes(lower)
 a.taper(suit,0,.47,0,.12,1.1,.139,1.24)
 b.taper(suit,0,.43,0,.102,1,.112,1.19)
 a.taper(vest,0,.402,0,.15,.13,.153)
 a.taper(color,0,.403,0,.152,.087,.155)
 b.taper(vest,0,.854,0,.094,.133,.097,1.08)
 b.taper(glove,0,.947,0,.081,.175,.092,1.09)
 b.taper(black,0,.897,0,.096,.037,.1)
 return {upper:a.finish(),lower:b.finish(),palm:hand(parent,s<0),support:s<0?hand(parent,true,true):null}
}
// Analytic two-link solve. The elbow pole is projected off the shoulder-to-
// wrist axis, so both arms stay attached as the weapon rotates and recoils.
const axis=vec(),pole=vec(),joint=vec(),wrist=vec()
function reach(arm,s,origin,target,rotation,cradle,elbow){
 const palm=cradle?arm.support:arm.palm
 arm.palm.visible=!cradle
 if(arm.support)arm.support.visible=cradle
 palm.position.copy(target);palm.quaternion.copy(rotation)
 wrist.set(s*.022,-.014,.052).applyQuaternion(rotation).add(target)
 axis.subVectors(wrist,origin)
 const length=Math.max(.001,axis.length())
 axis.divideScalar(length)
 pole.set(s*.54,-1,.24);pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const along=length*.5+.0087/length
 joint.copy(origin).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(.0004,.31**2-along**2)))
 if(elbow)joint.copy(elbow)
 connect(arm.upper,origin,joint);connect(arm.lower,joint,wrist)
}
// One anonymous, colour-coded target model for other participants only.
const cream='#b1bdc5'
export function runner(scene,color){
 const root=group(scene),rig=group(root),body=group(rig,0,.95,0),head=group(body,0,.701,-.058)
 const b=shapes(body),helmet=shapes(head),pants='#303946',w=.195
 contour(b,'#354354',[[0,.16,.11],[.105,.168,.12],[.24,.161,.114],[.37,.194,.143],[.49,.217,.132],[.538,.177,.102],[.57,.084,.082]],16)
 b.taper(black,0,.58,-.033,.13,.16,.14)
 for(const side of [-1,1]){
  b.rail(steel,0,.344,.126*side,.299,.25,.054)
  b.rail(color,0,.39,.156*side,.271,.078,.012)
  b.rail(black,side*.127,.49,0,.06,.134,.269)
  b.oval(color,side*.194,.475,0,.134,.152,.192)
 }
 b.finish()
 helmet.oval('#243040',0,0,0,.275,.332,.31)
 helmet.oval('#49596b',0,.069,.012,.295,.226,.324)
 helmet.oval('#0a101b',0,.021,-.082,.293,.144,.21)
 helmet.oval(color,0,.025,-.119,.257,.069,.145)
 helmet.oval('#d1f8ff',0,.04,-.183,.11,.009,.013)
 helmet.rail(color,0,.041,.168,.149,.038,.014)
 for(const side of [-1,1])helmet.oval(black,.137*side,-.009,.012,.052,.109,.097)
 helmet.finish()
 const hips=group(rig),belt=group(hips),legs=[],arms=[],waist=shapes(belt)
 waist.oval(pants,0,0,0,.364,.263,.228)
 waist.taper(black,0,.077,0,.36,.067,.25)
 waist.rail(steel,0,.077,-.123,.072,.049,.02)
 waist.finish()
 for(let s of [-1,1]){
  const thigh=group(hips,.088*s,.95),shin=group(thigh,0,-.455),l=shapes(shin),leg=shapes(thigh)
  contour(leg,pants,[[-.46,.066,.073],[-.361,.072,.081],[-.19,.085,.096],[-.06,.091,.107],[.041,.082,.095]],12,.026)
  leg.oval(steel,0,-.43,-.052,.134,.159,.089)
  leg.finish()
  contour(l,pants,[[-.398,.054,.055],[-.284,.053,.057],[-.142,.071,.08,.016],[0,.064,.073],[.039,.06,.069]],12,.022)
  l.taper('#20232c',0,-.375,0,.092,.08,.105)
  const shoe=shapes(group(shin,0,-.408))
  const suede='#262c34'
  contour(shoe,suede,[[-.079,.061,.126,-.055],[-.062,.064,.139,-.06],[-.038,.063,.136,-.058],[-.024,.061,.11,-.036],[.002,.058,.084,-.016],[.022,.057,.062,.002],[.037,.054,.058,.007],[.039,.049,.052,.007]],18)
  contour(shoe,cream,[[-.09,.054,.131,-.06],[-.082,.067,.143,-.06],[-.064,.068,.147,-.059],[-.057,.066,.142,-.059]],18)
  for(let j=0;j<8;j++){
   const width=[.077,.115,.108,.091,.104,.122,.115,.078][j]
   shoe.rail(j===1||j===6?cloth:'#41414a',0,-.086,.05-.031*j,width,.016,.027)
  }
  shoe.rail(cloth,0,.007,.061,.082,.034,.017)
  for(let j of [-1,1])shoe.box(cream,.06*j,-.032,-.049,.006,.014,.086,-.24)
  for(let i=0;i<4;i++)shoe.rail(cream,0,.021-i*.013,-.058-i*.024,.066,.005,.009)
  l.finish();legs.push({thigh,shin,foot:shoe.finish()})
  arms.push(sleeve(rig,cloth,black,color,s))
 }
 const ring=mesh(root,new T.RingGeometry(.5,.56,28),flat('#9ffaff',{side:T.DoubleSide}),0,.02,0)
 ring.rotation.x=-half
 const shadow=mesh(root,new T.CircleGeometry(.4,16),flat('#191931',{transparent:true,opacity:.36,depthWrite:false}),0,.016,0)
 shadow.rotation.x=-half
 return {root,rig,body,head,hips,belt,legs,arms,ring,shadow,tools:{},models:new Map(),phase:0,w}
}
function firstPersonGrip(g,id){
 const [left,right]=grips(id)
 for(const s of [-1,1]){
  const grip=vec(...(s===1?right:left))
  const palm=hand(g,s<0,s<0&&id!==4)
  palm.position.copy(grip)
  const b=shapes(group(g))
  contour(b,cloth,[[0,.073,.082],[.32,.072,.079],[.46,.064,.068],[.53,.071,.073],[.61,.055,.066],[.67,.061,.064],[.79,.049,.051],[.99,.04,.045]],16,.046)
  b.taper(glove,0,.87,0,.051*2,.25,.109,1.17)
  b.taper(steel,0,.789,0,.122,.056,.123)
  for(let j=0;j<3;j++)b.taper(black,0,.808+j*.018,0,.119,.009,.123)
  connect(b.finish(),vec(s*.233,-.307,id===4?.281:.059),grip.add(vec(s*.022,-.013,.046)))
 }
}
function gauze(lower){
 const b=shapes(group(lower))
 for(let i=0;i<9;i++){
  const y=(i-4)*.03,r=.067-i*.00084
  b.tube(i%2?'#e0d3b9':bandage,0,y,0,r,.047,26,0,0,(i%2?1:-1)*.048,r+.0014)
  b.tube('#c9b99f',0,y-.018,0,r+.001,.004,26,0,0,(i%2?1:-1)*.048)
 }
 for(let i=0;i<3;i++)b.tube('#9c403c',0,.058+i*.012,0,.063,.007,26,0,0,.04)
 return b.finish()
}
function object(kind){
 const m=group(),b=shapes(m)
 if(kind==='wrap'){
  b.tube(bandage,0,0,0,.039,.071,32,half)
  for(let i=0;i<6;i++)b.tube(i%2?'#e7d6b9':'#d6c4a8',0,0,0,.038-i*.004,.072+i*.00033,32,half)
  b.tube('#78614c',0,0,0,.015,.075,28,half)
  b.tube('#342d25',0,0,0,.012,.076,28,half)
  for(const z of [-.026,.026])b.tube('#a44538',0,0,z,.0395,.003,32,half)
 }else if(kind==='sip'){
  b.tube('#195a8d',0,0,0,.038,.141,24)
  for(let s of [-1,1]){
   b.tube('#2496b6',0,s*.063,0,.0385,.011,24)
   b.tube(silver,0,s*.073,0,.035,.011,24,0,0,0,.038)
   b.tube('#e2e9eb',0,s*.079,0,.036,.003,24)
  }
  for(let j=0;j<10;j++){
   let a=j*Math.PI/5
   b.box(j%2?'#91ffea':'#54ccdc',.038*sin(a),.03,.038*cos(a),.013,.046,.002,0,a,-.44)
  }
  b.oval(black,0,.081,.017,.026,.003,.018)
  b.rail(steel,0,.082,-.006,.017,.003,.024)
  b.oval('#a3afb6',0,-.081,0,.057,.003,.057)
 }else{
  b.oval('#536045',0,0,0,.095,.132,.095)
  for(let j=-1;j<=1;j++)b.tube('#394131',0,j*.021,0,.047-Math.abs(j)*.002,.005,12)
  b.tube(steel,0,.066,0,.024,.039,10)
  b.box(silver,.019,.084,0,.081,.008,.023)
  b.box(steel,.055,.029,0,.009,.113,.024,0,0,.08)
 }
 return b.finish()
}
export function prop(kind){
 const g=group(),item=object(kind)
 g.add(item)
 if(kind==='toss'){
  const palm=hand(g,true)
  palm.position.set(-.022,-.021,0)
  const b=shapes(group(g))
  b.taper(cloth,0,.5,0,.099,1,.118,1.32)
  connect(b.finish(),vec(-.24,-.31,.23),vec(-.035,-.032,.034))
 }else{
  const arms=[-1,1].map(s=>sleeve(g,cloth,glove,steel,s))
  g.userData.action={arms,item,wrap:kind==='wrap'?gauze(arms[0].lower):null}
  usePose(g.userData.action,kind,.52)
 }
 return g
}
const fpShoulders=[vec(-.235,-.292,.014),vec(.235,-.292,.014)],foreElbow=vec(),offElbow=vec()
const neutral=new T.Quaternion(),offset=vec(),leftTarget=vec(),rightTarget=vec()
function usePose({arms,item,wrap},kind,u,av,origins){
 const sip=kind==='sip',fp=!av
 const lift=smooth(.015,.34,u)*(1-smooth(.743,.997,u))
 const work=smooth(.16,.85,u),angle=work*Math.PI*4
 const L=leftTarget,R=rightTarget
 const shoulders=origins||fpShoulders
 if(sip){
  L.set(-.22,1.078,-.289)
  item.rotation.set(lift*(1.59+.15*sin(u*15)),.05,-.32*lift)
  if(fp){
   L.set(-.14,-.49,-.33)
   item.position.set(.203-lift*.134,-.428+lift*.299,-.414+lift*.18)
  }else{
   // Work from the lip contact point back to the centre of the can.
   item.position.set(.19,1.085,-.275)
   offset.set(0,-.057,-.113).applyQuaternion(av.head.quaternion).add(av.head.position)
    .applyQuaternion(av.body.quaternion).add(av.body.position)
   offset.sub(R.set(0,.079,.017).applyQuaternion(item.quaternion))
   item.position.lerp(offset,lift)
  }
  R.set(.041,.008,-.018).applyQuaternion(item.quaternion).add(item.position)
 }else{
  if(fp)L.set(.085,-.421+lift*.335,-.443)
  else L.set(.063,1.053+lift*.202,-.387)
 }
 reach(arms[0],-1,shoulders[0],L,neutral,false,!sip&&fp?foreElbow.set(-.323,L.y-.14,-.351):null)
 if(!sip){
  // Follow the animated forearm as the roll winds towards the wrist.
  const lower=arms[0].lower,amount=smooth(.16,.75,u)
  wrap.visible=amount>.002
  wrap.scale.y=Math.max(.01,amount)
  wrap.position.y=.381+.134*amount
  offset.set(.11*cos(angle),(.38+.25*work)*lower.scale.y,.111*sin(angle)).applyQuaternion(lower.quaternion).add(lower.position)
  item.position.copy(offset)
  item.rotation.set(-.23,.32,-angle)
  R.set(.038+.021*cos(angle),-.015,.02*sin(angle)).add(item.position)
 }
 reach(arms[1],1,shoulders[1],R,sip?item.quaternion:neutral,false,fp?offElbow.set(sip?.399:.34,R.y-.22,sip?-.183:-.237):null)
}
export function useProgress(p){
 return clamp(1-p.use/(p.item===1?1.5:.78),0,1)
}
export function useHands(tool,p){
 usePose(tool.userData.action,p.item===1?'wrap':'sip',useProgress(p))
}
function heldGun(parent,id,skin){
 const g=group(parent),{box,rail,tube,finish}=shapes(g)
 if(id===knife){
  rail(black,0,0,0,.043,.04,.144)
  rail(silver,0,.01,-.14,.014,.048,.187)
 }else{
  const end=[.64,.42,.65,.91,.19,.75,.73,.74][id]
  rail(steel,0,0,-end*.38,.084,.095,end*.76)
  rail(black,0,.01,-end*.83,.036,.036,end*.35)
  if(id!==4){
   rail(rubber,0,0,.114,.083,.099,.24)
   box(black,0,-.099,-.176,.064,.12,.078)
   rail(paints[id][skin],0,.025,-.095,.088,.013,.165)
  }
  if(id===3||id===7)rail(black,0,.096,-.115,.089,.09,.33)
 }
 return finish()
}
export function gait(speed,phase){
 const run=smooth(2.2,5.9,speed),weight=smooth(.08,1.45,speed)
 const stance=.59-.343*run
 const swing=cos(phase*2-stance*Math.PI*2)
 const height=.924+weight*(-.014-run*.012+swing*(.012-.036*run))
 const span=Math.min(.744,stance*speed/(cadence(speed)||1))
 return {run,weight,stance,height,span}
}
// The planted foot moves back at ground speed. Roll through the ball of
// the foot, draw the heel up behind the hips, then extend to land.
function footPath(cycle,g){
 const {run,stance,span}=g,front=span*.46,rear=front-span
 const heel=.14-.085*run,toe=.275+.14*run
 if(cycle<stance){
  const f=cycle/stance
  return [front-span*f,0,heel*(1-smooth(0,.24,f))-toe*smooth(.61,1,f)]
 }
 const u=(cycle-stance)/(1-stance)
 const recovery=smooth(.08,.9,u),drive=sin(Math.PI*u)
 const along=rear+span*recovery-drive*(.08+run*.107)*cos(Math.PI*u)
 const lift=drive*(.049+run*(.092+.063*cos(Math.PI*u)))
 const tilt=-toe-(.123+run*.191)*sin(Math.PI*clamp(u/.58,0,1))+(toe+heel)*smooth(.32,.82,u)
 return [along,lift,tilt]
}
// Solve the knee by the cosine rule in a plane running through hip and
// ankle. Both segment lengths and the height of the shoe sole are fixed.
function plant({thigh,shin,foot},side,hipY,x,z,ankleY,tilt){
 const down=hipY-ankleY,drop=hypot(x,down)
 const d=clamp(hypot(drop,z),.06,.86299)
 const a=.455,b=.408
 const flex=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
 const spread=Math.atan2(x,down),swing=Math.atan2(z,drop)+Math.atan2(b*sin(flex),a+b*cos(flex))
 thigh.position.y=hipY
 thigh.rotation.set(swing,0,spread,'ZXY')
 shin.rotation.x=-flex
 foot.rotation.set(tilt+flex-swing,-side*.084,-spread,'XZY')
}
function legsInMotion(av,p,cycle,step,forward,lateral,fall,buckling){
 const {weight}=step
 const hipY=av.body.position.y-.006
 av.belt.position.y=hipY
 av.belt.rotation.y=-.08*weight*cos(2*Math.PI*cycle)
 for(let j=0;j<2;j++){
  const side=j?1:-1,leg=av.legs[j]
  const [along,lift,roll]=footPath((cycle+.5*j)%1,step)
  const tilt=roll*weight*(forward*.81+.19)
  const toeclearance=(tilt<0?.19:.077)*Math.abs(sin(tilt))+.094*cos(tilt)
  const offset=.039*side+clamp(along*lateral*.71*side,-.055,.257)*side
  const stride=along*forward-.099*side*(1-weight)
  if(p.ground&&p.hp){
   plant(leg,side,hipY,offset,stride,toeclearance+lift*weight,tilt)
  }else{
   const {thigh,shin,foot}=leg
   thigh.position.y=hipY
   thigh.rotation.set(p.hp?.69+side*.42:.19+.57*buckling,0,side*(.135+fall*.18),'ZXY')
   shin.rotation.x=p.hp?-1.28+side*.19:-.34-.94*buckling
   foot.rotation.set(.08-thigh.rotation.x*.24,-side*.11,0)
  }
 }
}
const origins=[vec(),vec()],mount=vec()
export function pose(av,p,t,dt,fx={},motion=true){
 const {rig,body,head,arms}=av
 const speed=p.hp&&p.ground?hypot(p.vx,p.vz):0
 av.phase=(av.phase+dt*cadence(speed)*Math.PI*2)%(2*Math.PI)
 const phase=av.phase,step=gait(speed,phase),stride=step.weight,drive=stride*step.run
 const age=p.hp?0:clamp(2.65-p.dead,0,.9),hs=fx.head
 const fall=smooth(.038,hs?.53:.67,age),buckling=sin(fall*Math.PI)
 const slump=hs?.12:.35,shock=sin(Math.PI*smooth(0,.255,age))
 av.root.position.set(p.x,p.y,p.z);av.root.rotation.y=-p.yaw
 rig.rotation.set(fall*(hs?-1.54:1.49),fall*(hs?.13:-.28),fall*(hs?.12:.39))
 rig.position.y=.198*fall-.112*buckling
 av.ring.visible=p.shield>0&&!fall;av.shadow.position.y=.018-p.y
 const action=!p.hp?'':fx.toss?'toss':p.use?p.item===1?'wrap':'sip':''
 const use=!!(p.hp&&p.use&&!fx.toss),u=use?useProgress(p):0
 const lift=use?smooth(0,.32,u)*(1-smooth(.75,1,u)):0
 // Turn the upper silhouette into view without swinging the player's camera.
 rig.rotation.y-=lift*.97
 av.hips.rotation.y=lift*.97
 const drink=action==='sip'?lift:0,heal=action==='wrap'?lift:0
 const kick=fx.kick||0,slash=fx.slash||0
 const breath=motion?sin(t*2.78)*.005:0
 const pitch=clamp(p.pitch,-.91,.96)*(1-fall)*(1-lift)
 body.position.y=step.height-.032*(p.burst?1:0)-slump*buckling+breath-.055*heal
 body.position.x=.027*stride*cos(phase-1.1)
 body.rotation.set(-.069-.052*stride-.089*drive-.133*heal+.13*drink-(hs?-.23:.61)*shock,
  -.47+.23*lift+cos(phase)*stride*(.081+.061*drive)+.39*slash,-.046*stride*sin(phase)+.085*heal)
 head.rotation.set(.07+.15*drive+pitch*.71+(hs?.48:-.22)*shock+.39*drink-.32*heal,.37-.26*lift,-.069)
 const forward=(p.vx*sin(p.yaw)-p.vz*cos(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 const lateral=(p.vx*cos(p.yaw)+p.vz*sin(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 legsInMotion(av,p,phase/(Math.PI*2),step,forward,lateral,fall,buckling)
 for(let j=0;j<2;j++)origins[j].set((j?1:-1)*av.w,.476,-.018).applyQuaternion(body.quaternion).add(body.position)
 for(const m of Object.values(av.tools))m.visible=false
 if(av.wrap)av.wrap.visible=false
 const key=p.weapon*10+(finishOf(p)??0)
 if(av.lastKey==null||!(p.drawTime>.115))av.lastKey=key
 const id=Math.floor(av.lastKey/10),blade=id===knife,pistol=id===4
 if(!av.models.has(av.lastKey))av.models.set(av.lastKey,heldGun(rig,id,av.lastKey%10))
 const rifle=av.models.get(av.lastKey)
 for(const m of av.models.values())m.visible=m===rifle&&!action
 if(use){
  const item=av.tools[action]??=object(action)
  if(!item.parent)rig.add(item)
  item.visible=true
  if(action==='wrap')av.wrap??=gauze(arms[0].lower)
  usePose({arms,item,wrap:av.wrap},action,u,av,origins)
  return
 }
 const reload=p.reload&&!blade?sin(Math.PI*p.reload/guns[id].reload):0
 const dip=Math.max(fx.swap||0,fall,p.burst?.41:!p.aim&&p.sinceShot>.25?drive*.24:0)
 // Pivot on the buttstock rather than the magazine. Hand targets are local
 // to the displayed weapon, even during the first half of a switch.
 rifle.rotation.set(pitch+.116*kick-.96*dip+.21*reload-.23*shock,slash*.92+.34*dip,-reload*.75-slash*.9-.04)
 mount.copy(origins[1]);mount.x=.123-.017*stride*sin(phase)-.206*slash
 mount.y+=.074+.017*kick-.081*reload-.097*dip;mount.z-=.104
 rifle.position.set(0,0,pistol?-.441:blade?-.348:-.287+.044*kick).applyQuaternion(rifle.quaternion).add(mount)
 const [left,right]=blade?[[-.32,-.257,.06],[0,0,0]]:grips(id)
 const targets=[leftTarget.set(...left),rightTarget.set(...right)]
 for(let j=0;j<2;j++){
  const target=targets[j]
  if(!j&&reload)target.lerp(offset.set(-.046,-.344,-.179),reload)
  target.applyQuaternion(rifle.quaternion).add(rifle.position)
  if(!j&&blade)target.set(-.241,1.167,-.279)
  if(action==='toss'){
   const a=fx.toss
   if(j){
    const item=av.tools.toss??=object('toss')
    if(!item.parent)rig.add(item)
    item.visible=a<.45
    target.set(.237,1.234+.547*sin(a*Math.PI),.151-.726*a)
    item.position.copy(target)
   }else target.set(-.27,1.23,-.365)
  }
  reach(arms[j],j?1:-1,origins[j],target,action?neutral:rifle.quaternion,!j&&!action&&!blade&&!pistol)
 }
}
