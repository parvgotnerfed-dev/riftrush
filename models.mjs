import * as T from './engine.js'
import {group,mesh,flat,builder} from './geometry.mjs?v=9'
import {paints,receiver,knife,finishOf,clamp,sin,cos,hypot,guns} from './arena.mjs?v=8'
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
 // Inlaid anodized strips. Animate only this small batch of vertices.
 for(let s of [-1,1]){
  const n=pistol?9:20
  for(let j=0;j<n;j++){
   const z=-.016-j*(pistol?.016:.0107)
   const pattern=[0,j%3*.0015,sin(j*1.1)*.004,sin(j*.48)*.009,j%4*.002,(j%2)*.005][skin]
   box(trim,s*(side+.001),-.012+pattern,z,.003,skin===0?.003:.007,pistol?.014:.01,.18,0,0,true)
  }
  box(trim,s*width*.28,.011,.012,.009,.003,.002,0,0,0,true)
 }
 if(scope)tube(trim,0,.127,.014,bolt?.056:.044,.004,16,half,0,0,bolt?.056:.044,true)
 if(!pistol)for(let j=0;j<9;j++)box(trim,-.015+.0037*j,.067,-.02,.0027,.002,.007,0,0,0,true)
 if(arms)firstPersonGrip(g,id)
 g.userData.end=-end-.006;g.userData.sight=pistol?.044:pump?.069:id===5?.143:.115
 finish()
 const paint=g.children.find(m=>m.material?.isMeshBasicMaterial)
 if(paint)g.userData.inlay={paint,base:new T.Color(trim),skin}
 return g
}
export function animateFinish(model,t,reduced=false){
 const strip=model.userData.inlay
 if(!strip)return
 const {paint,base,skin}=strip,attr=paint.geometry.attributes,frame=Math.floor(t*25)
 if(strip.frame===frame||reduced&&strip.still)return
 strip.still=reduced
 strip.frame=frame
 const color=attr.color,position=attr.position
 for(let j=0;j<color.count;j++){
  const z=position.getZ(j),phase=t*[2.1,2.8,4.2,1.7,2.4,3.3][skin]+z*(20+skin*3)
  const intensity=reduced?.7:.35+.95*Math.pow(.5+.5*sin(phase),4)
  const shine=reduced?0:Math.pow(.5+.5*cos(phase+1.2),14)*.22
  color.setXYZ(j,base.r*intensity+shine,base.g*intensity+shine,base.b*intensity+shine)
 }
 color.needsUpdate=true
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
 const a=shapes(group(parent)),b=shapes(group(parent))
 a.oval(suit,0,.075,0,.167,.51,.177)
 contour(a,suit,[[0,.071,.082],[.26,.085,.088],[.51,.076,.08],[.58,.067,.068],[.62,.076,.08],[.67,.074,.08],[.74,.063,.066],[.85,.072,.07],[1,.054,.057]],12,.05)
 a.taper(vest,0,.43,0,.168,.19,.178,.98)
 a.taper(color,0,.434,0,.17,.092,.18,.99)
 a.oval(vest,0,.97,0,.136,.38,.136)
 b.oval(vest,0,.018,0,.119,.37,.128)
 contour(b,suit,[[0,.058,.056],[.19,.071,.073],[.34,.068,.07],[.41,.06,.063],[.46,.067,.068],[.55,.057,.061],[.75,.05,.049],[.88,.046,.048]],12,.055)
 b.taper(glove,0,.86,0,.099,.32,.103,1.08)
 b.taper(pad,0,.74,0,.111,.084,.114)
 b.taper(black,0,.77,0,.113,.019,.116)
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
function headgear(head,mask,ava,suit,vest,web,detail){
 const h=shapes(head),hair=ava?'#482920':'#27201f'
 contour(h,ava?'#bc805f':'#965f45',[[-.124,.051,.06,-.05],[-.09,.079,.091,-.03],[-.028,.098,.112,-.013],[.044,.099,.118,-.008],[.111,.083,.096],[.136,0,0]],16)
 h.oval(ava?'#c18262':'#955c43',0,-.027,-.126,.034,.055,.039,-.27)
 h.oval('#633d34',0,-.066,-.126,.047,.013,.014)
 const face=shapes(mask)
 contour(face,black,[[-.136,.055,.067,-.04],[-.105,.083,.102,-.033],[-.064,.097,.123,-.027],[-.022,.104,.132,-.021],[.002,.102,.126,-.015]],16)
 face.oval(vest,0,-.061,-.138,.123,.092,.052)
 for(let j=0;j<4;j++)face.box(black,0,-.036-j*.013,-.163,.067-j*.006,.005,.005)
 face.finish()
 h.oval(black,0,.022,-.112,.234,.087,.082)
 for(let s of [-1,1]){
  h.oval(ava?'#24617a':'#995323',s*.052,.02,-.129,.116,.067,.059,0,-s*.39)
  h.oval(ava?'#83dfe8':'#ffbe74',s*.054,.032,-.154,.079,.01,.006,0,-s*.37,-s*.05)
  h.oval(black,s*.108,.002,0,.064,.149,.114)
  h.oval(vest,s*.126,.003,0,.053,.123,.101)
  h.oval(web,s*.144,.004,.001,.017,.074,.06)
  h.rail(black,s*.124,.052,-.008,.015,.114,.021,.15)
 }
 h.box(steel,.098,-.047,-.079,.009,.009,.176,.37,.37)
 h.oval(black,.056,-.08,-.164,.046,.024,.025)
 if(ava){
  h.oval(hair,0,.069,.033,.228,.207,.227)
  h.taper(vest,0,.063,.003,.238,.039,.283)
  h.oval('#37211b',0,.122,.126,.12,.105,.114)
  h.taper('#957352',0,.093,.154,.086,.031,.084)
  if(detail)for(let i=-4;i<=4;i++)h.oval(i%2?'#683729':'#573225',i*.022,.101-.002*i*i,.054,.041,.136-.004*i*i,.202-.004*i*i,-.18,0,i*.128)
 }else{
  contour(h,suit,[[.046,.14,.159],[.096,.14,.16],[.139,.12,.138],[.162,.085,.108],[.179,.043,.056],[.181,0,0]],18)
  h.taper(vest,0,.057,0,.29,.029,.329)
  h.rail(black,0,.086,-.156,.073,.071,.027)
  h.rail(web,0,.092,-.17,.046,.04,.012)
  h.rail(vest,0,.093,.15,.102,.062,.034)
  for(let s of [-1,1]){
   h.rail(vest,s*.135,.077,0,.02,.05,.156)
   h.rail(web,s*.06,.16,0,.023,.016,.155)
   h.box(black,s*.06,.16,.081,.026,.019,.012)
  }
 }
 h.finish()
 if(!ava)return
 const tail=shapes(group(head,0,.091,.153))
 contour(tail,hair,[[-.295,.003,.005,.077],[-.253,.025,.021,.068],[-.17,.042,.036,.066],[-.077,.047,.044,.043],[-.031,.038,.033,.021],[.004,.031,.027]],12,.09)
 for(let i=-2;i<=2;i++)tail.oval(i%2?'#703e2b':'#543021',i*.015,-.141,.088-i*i*.004,.023,.208,.028,-.16,0,i*.061)
 return tail.finish()
}
export function runner(scene,color,character=0,detailed=false){
 const ava=character===0,root=group(scene),rig=group(root),body=group(rig,0,.95,0),head=group(body,0,.701,-.058)
 const suit=ava?'#455868':'#706854',vest=ava?'#202d3a':'#343b33',web=ava?'#627585':'#908568'
 const b=shapes(body),w=ava?.197:.224
 contour(b,suit,[[-.09,.126,.101],[-.02,.188,.138],[.081,.161,.114],[.154,.149,.11],[.184,.163,.123],[.22,.157,.115],[.388,w,.143],[.482,w+.012,.129],[.521,w,.121],[.558,.132,.098],[.578,.07,.074]],16,.035)
 contour(b,vest,[[.179,.161,.143],[.21,.17,.148],[.337,w+.003,.175],[.454,w,.163],[.494,w-.034,.14]],16)
 b.taper(black,0,.581,-.034,.132,.168,.143,1.3,-.17)
 b.taper(vest,0,.532,-.025,.227,.069,.225,1.25)
 b.taper(black,0,.094,0,.382,.066,.292)
 b.rail(web,0,.09,-.149,.079,.046,.015)
 for(let s of [-1,1]){
  b.rail(vest,s*.181,.085,.018,.087,.138,.135)
  b.rail(suit,s*.19,.114,.018,.084,.044,.14)
  b.rail(vest,s*.122,.498,0,.077,.105,.279,-.011)
  for(let z of [-1,1]){
   b.box(web,s*.135,.452,.133*z,.055,.194,.025,-z*.27,0,s*.19)
   b.rail(black,s*.135,.441,.142*z,.065,.051,.032,-z*.25)
  }
  b.rail(suit,s*.148,.34,.137,.05,.261,.063)
  b.rail(color,s*.151,.407,.173,.048,.063,.012)
 }
 // Ballistic plate, compression straps, rescue loop, radio, mag carriers.
 b.rail(black,0,.336,.16,.272,.324,.077,-.045)
 b.rail(vest,0,.332,.198,.249,.287,.04)
 b.rail(suit,0,.374,.224,.214,.104,.024)
 b.rail(black,0,.383,.238,.173,.055,.009)
 b.box(color,0,.383,.244,.114,.014,.005)
 for(let i=-1;i<=1;i++){
  b.rail(vest,i*.09,.29,-.169,.084,.161,.062)
  b.rail(suit,i*.09,.337,-.192,.082,.057,.033)
  b.box(web,i*.09,.306,-.211,.018,.036,.006)
  b.rail(web,0,.256+i*.034,.222,.224,.018,.012)
 }
 if(detailed){
  for(let i=-2;i<=2;i++)b.rail(vest,i*.044,.255,.229,.009,.103,.007)
  b.rail(black,-.168,.384,.153,.061,.149,.087)
  b.tube(black,-.172,.54,.176,.004,.21,6,-.13)
  for(let s of [-1,1]){
   b.rail(web,s*.049,.482,.186,.026,.081,.027,-.29)
   b.rail(black,s*.055,.09,.141,.023,.082,.023)
   b.rail(suit,s*.106,.081,.14,.073,.09,.057)
  }
  b.box(web,0,.517,.197,.111,.019,.024)
 }
 b.finish()
 const mask=group(head),tail=headgear(head,mask,ava,suit,vest,web,detailed)
 const hips=group(rig),legs=[],arms=[]
 for(let s of [-1,1]){
  const thigh=group(hips,.103*s,.95),shin=group(thigh,0,-.455),a=shapes(thigh),l=shapes(shin)
  contour(a,suit,[[-.468,.07,.072],[-.39,.078,.085,-.008],[-.355,.087,.087],[-.32,.08,.091],[-.225,.096,.109],[-.098,.103,.126,.013],[-.034,.108,.131,.011],[.026,.095,.112],[.061,.061,.079],[.071,0,0]],12,.043)
  a.taper(vest,0,-.268,0,.194,.033,.213)
  a.rail(vest,s*.087,-.21,.01,.064,.173,.146,.09)
  a.rail(web,s*.093,-.165,.008,.064,.042,.149,.09)
  a.oval(suit,0,-.444,0,.156,.156,.162)
  a.finish()
  contour(l,suit,[[-.361,.059,.068],[-.294,.071,.076],[-.278,.066,.066],[-.245,.077,.079,.015],[-.205,.072,.075,.019],[-.141,.08,.084,.019],[-.079,.073,.078,.009],[.014,.071,.073]],12,.052)
  l.oval(vest,0,-.018,-.066,.144,.193,.091)
  l.oval(steel,0,-.026,-.091,.121,.132,.061)
  l.taper(vest,0,-.075,.005,.155,.027,.181)
  const boot=shapes(group(shin,0,-.408))
  boot.taper(glove,0,.06,0,.137,.151,.162,.96)
  boot.oval(glove,0,-.021,-.058,.144,.137,.271)
  boot.rail(black,0,-.069,-.051,.146,.043,.271)
  for(let i=0;i<3;i++)boot.rail(pad,0,.08-i*.026,-.079,.096,.011,.013)
  l.finish();legs.push({thigh,shin,foot:boot.finish()})
  arms.push(sleeve(rig,suit,vest,color,s))
 }
 const ring=mesh(root,new T.RingGeometry(.5,.56,28),flat('#9ffaff',{side:T.DoubleSide}),0,.02,0)
 ring.rotation.x=-half
 const shadow=mesh(root,new T.CircleGeometry(.4,16),flat('#191931',{transparent:true,opacity:.36,depthWrite:false}),0,.016,0)
 shadow.rotation.x=-half
 return {root,rig,body,head,mask,tail,hips,legs,arms,ring,shadow,detailed,tools:{},models:new Map(),phase:0,w}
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
 for(let i=0;i<5;i++)b.taper(i%2?'#cec6ae':bandage,0,(i-2)*.052,0,.149-i*.002,.077,.151-i*.002,1.012,0,(i%2?1:-1)*.044)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  for(let j of [0,1])b.box('#c33831',.074*sin(a),0,.074*cos(a),j?.011:.039,j?.14:.039,.006,0,a)
 }
 return b.finish()
}
function object(kind){
 const m=group(),b=shapes(m)
 if(kind==='wrap'){
  b.tube(bandage,0,0,0,.039,.071,16,half)
  b.tube('#b1a58a',0,0,0,.026,.073,16,half)
  b.tube('#564a3a',0,0,0,.014,.075,16,half)
  b.box('#d74434',0,0,.039,.033,.009,.003)
  b.box('#d74434',0,0,.039,.009,.033,.003)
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
   offset.set(0,-.067,-.134).applyQuaternion(av.head.quaternion).add(av.head.position)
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
function heldGun(parent,detailed,id,skin){
 if(detailed&&id!==knife){
  let model=weapon(id,skin,false)
  parent.add(model)
  return model
 }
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
const origins=[vec(),vec()],mount=vec()
export function pose(av,p,t,dt,fx={},motion=true){
 const {rig,body,head,legs,arms}=av
 const speed=p.hp?clamp(hypot(p.vx,p.vz)/6,0,1):0,stride=p.ground?speed:0
 av.phase+=dt*(8+stride*6)*(p.burst?1.4:1)
 const phase=av.phase,bob=Math.abs(sin(phase))*stride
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
 av.mask.position.y=-.108*drink
 av.mask.scale.y=1-.4*drink
 const kick=fx.kick||0,slash=fx.slash||0
 const breath=motion?sin(t*2.78)*.005:0
 const pitch=clamp(p.pitch,-.91,.96)*(1-fall)*(1-lift)
 body.position.y=.95-bob*.037-.055*(p.burst?1:0)-slump*buckling+breath-.055*heal
 body.rotation.set(-.088-.117*stride-.133*heal+.13*drink-(hs?-.23:.61)*shock,
  -.47+.23*lift+cos(phase)*stride*.062+.39*slash,-.046*stride*sin(phase)+.085*heal)
 head.rotation.set(.085+pitch*.71+(hs?.48:-.22)*shock+.39*drink-.32*heal,.37-.26*lift,-.069)
 if(av.tail)av.tail.rotation.set(-.16-.35*stride+.17*stride*sin(phase*2)+.17*drink,0,.09*sin(phase)*stride+.04*sin(t*2.8))
 const forward=(p.vx*sin(p.yaw)-p.vz*cos(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 const lateral=(p.vx*cos(p.yaw)+p.vz*sin(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 for(let j=0;j<2;j++){
  const {thigh,shin,foot}=legs[j],s=j?1:-1,step=sin(phase+Math.PI*j),bend=clamp(-cos(phase+Math.PI*j),0,1)*stride
  thigh.position.y=body.position.y-.009
  thigh.rotation.x=.155-.133*s+step*.65*stride*forward+bend*.43+(!p.ground?.44*j:0)+.57*buckling+.19*heal
  thigh.rotation.z=s*.103+step*.39*lateral*stride+fall*s*.16
  shin.rotation.x=-.293-bend*.98-(!p.ground?.64:0)-.94*buckling-.35*heal
  foot.rotation.set(-thigh.rotation.x-shin.rotation.x-bend*.57,-s*.128,-thigh.rotation.z*.82)
  origins[j].set(s*av.w,.476,-.018).applyQuaternion(body.quaternion).add(body.position)
 }
 for(const m of Object.values(av.tools))m.visible=false
 if(av.wrap)av.wrap.visible=false
 const key=p.weapon*10+(finishOf(p)??0)
 if(av.lastKey==null||!(p.drawTime>.115))av.lastKey=key
 const id=Math.floor(av.lastKey/10),blade=id===knife,pistol=id===4
 if(!av.models.has(av.lastKey))av.models.set(av.lastKey,heldGun(rig,av.detailed,id,av.lastKey%10))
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
 const dip=Math.max(fx.swap||0,fall,p.burst?.41:0)
 // Pivot on the buttstock rather than the magazine. Hand targets are local
 // to the displayed weapon, even during the first half of a switch.
 rifle.rotation.set(pitch+.116*kick-.96*dip+.21*reload-.23*shock,slash*.92+.34*dip,-reload*.75-slash*.9-.04)
 mount.copy(origins[1]);mount.x=.123-.017*stride*sin(phase)-.206*slash
 mount.y+=.074+.017*kick-.081*reload-.097*dip;mount.z-=.104
 rifle.position.set(0,0,pistol?-.441:blade?-.348:-.287+.044*kick).applyQuaternion(rifle.quaternion).add(mount)
 if(av.detailed)animateFinish(rifle,t,!motion)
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
