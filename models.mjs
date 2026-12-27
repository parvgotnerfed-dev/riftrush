import * as T from './engine.js'
import {group,mesh,flat,builder} from './geometry.mjs?v=8'
import {paints,receiver,knife,finishOf,clamp,sin,cos,hypot,guns} from './arena.mjs?v=8'
const black='#17191b',steel='#43494c',silver='#9ca4a7',rubber='#232426',edge='#62696a',cloth='#323633'
const half=Math.PI/2
// Scaled cylinders and oval sections keep the silhouette round without a texture atlas.
function shapes(parent){
 const b=builder(parent)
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
 if(arms){
  const glove='#282c2c',fabric='#4a4b43',z=pistol?-.105:pump?-.36:smg?-.296:-.33
  if(!pistol){
   rail(fabric,-.145,-.198,z+.172,.105,.112,.452,.56,-.57)
   rail(black,-.088,-.122,z+.069,.111,.112,.051,.56,-.57)
   oval(glove,-.032,-.067,z,.131,.097,.132)
   for(let j=0;j<4;j++)oval(steelBlue,-.049,-.037,z+.044-j*.028,.035,.074,.027,-.15)
   oval(cloth,-.056,-.007,z+.027,.042,.045,.104,-.25)
  }
  oval(glove,.014,-.097,-.032,.11,.117,.134)
  rail(fabric,.064,-.153,.081,.108,.116,.226,.38,.46)
  rail(black,.034,-.123,.026,.119,.119,.041,.38,.46)
  oval(glove,-.024,-.071,-.041,.034,.05,.113,.12)
 }
 g.userData.end=-end-.006;g.userData.sight=pistol?.044:pump?.069:id===5?.143:.115
 finish()
 const paint=g.children.find(m=>m.material.isMeshBasicMaterial)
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

// Hand-held items are shared by both camera perspectives.
export function prop(kind,forearm=true){
 const g=group(),{box,tube,oval,rail,finish}=shapes(g)
 if(kind==='toss'){
  oval('#536045',0,0,0,.095,.132,.095)
  for(let j=-1;j<=1;j++)tube('#394131',0,j*.021,0,.047-Math.abs(j)*.002,.005,12)
  tube(steel,0,.066,0,.024,.039,10)
  box(silver,.019,.084,0,.081,.008,.023)
  box(steel,.055,.029,0,.009,.113,.024,0,0,.08)
 }else if(kind==='sip'){
  tube('#265478',0,0,0,.037,.14,16)
  for(let j of [-1,1])tube(silver,0,j*.07,0,.036,.009,16)
  tube('#afded9',0,.022,0,.0375,.028,16)
  for(let j=-1;j<=1;j++)box('#f5e3c5',0,j*.015,.037,.035,.006,.002,0,0,.5)
 }else{
  rail('#4b6557',0,0,0,.158,.12,.077)
  box('#e2dac8',0,0,.041,.069,.019,.004)
  box('#e2dac8',0,0,.041,.02,.067,.004)
  for(let s of [-1,1])box('#222f27',.058*s,0,.041,.012,.119,.007)
 }
 oval('#292d2c',-.025,-.054,.014,.111,.084,.111)
 for(let j=0;j<4;j++)oval('#383e3a',-.047,-.046+.018*j,.038,.052,.018,.045)
 if(forearm)rail(cloth,-.098,-.143,.089,.105,.114,.347,.73,-.69)
 return finish()
}
const up=new T.Vector3(0,1,0),dir=new T.Vector3()
function connect(b,x,y,z,X,Y,Z){
 dir.set(X-x,Y-y,Z-z)
 b.position.set((X+x)/2,(Y+y)/2,(Z+z)/2)
 b.scale.y=dir.length()
 b.quaternion.setFromUnitVectors(up,dir.normalize())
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
export function runner(scene,color,character=0,detailed=false){
 const ava=character===0,root=group(scene),rig=group(root),body=group(rig,0,.95,0),head=group(body,0,.716,0)
 const suit=ava?'#384d50':'#5c594a',vest=ava?'#1c2a31':'#35392e',webbing=ava?'#536165':'#80765b'
 const skin=ava?'#b77956':'#966146',hair=ava?'#48291e':'#292420'
 const b=shapes(body)
 b.taper(suit,0,.292,0,ava?.453:.508,.5,.287,.74,-.08)
 b.oval(vest,0,.065,0,.401,.264,.28)
 b.taper(vest,0,.348,0,.465,.344,.336,.85,-.09)
 b.taper(black,0,.095,0,.376,.073,.301,1)
 b.taper(skin,0,.607,-.044,.133,.162,.139)
 b.oval(vest,0,.527,-.03,.369,.141,.313)
 for(let s of [-1,1]){
  b.rail(webbing,.146*s,.463,-.02,.07,.169,.338,-.19)
  b.rail(vest,.172*s,.088,.013,.11,.157,.13)
  b.box(color,.185*s,.425,-.04,.025,.055,.325)
 }
 b.rail(vest,0,.329,.166,.304,.38,.143,-.094)
 b.rail(suit,0,.303,.235,.256,.252,.05,-.09)
 b.box(color,0,.428,.264,.166,.028,.009)
 for(let j=0;j<3;j++){
  b.rail(vest,(j-1)*.099,.258,-.171,.087,.183,.067)
  b.box(webbing,0,.228+j*.053,.266,.23,.016,.012)
 }
 if(detailed){
  for(let s of [-1,1])for(let j=0;j<3;j++)b.box(black,s*.055,.216+j*.054,.275,.009,.027,.009)
  b.rail(black,-.16,.409,.183,.068,.18,.088)
  b.tube(steel,-.16,.61,.183,.006,.29,6)
  b.box('#b1b8a0',.098,.082,.177,.079,.035,.01)
 }
 b.finish()
 const h=shapes(head)
 // Fitted balaclava, tinted protective lenses, headset and boom mic.
 h.oval(skin,0,.003,-.051,.255,.324,.275)
 h.oval('#242a2a',0,-.067,-.11,.241,.183,.212)
 h.rail('#394240',0,-.06,-.18,.139,.084,.092)
 h.oval(black,0,.022,-.143,.303,.117,.163)
 for(let s of [-1,1]){
  h.oval(ava?'#41616b':'#806444',s*.063,.025,-.194,.144,.081,.083,0,-s*.31)
  h.box(ava?'#8ab3b8':'#c9ae74',s*.062,.039,-.233,.076,.006,.004,0,-s*.27)
  h.taper(black,.138*s,0,-.025,.065,.145,.128)
  h.taper(suit,.156*s,.001,-.026,.049,.11,.103)
 }
 h.box(steel,.116,-.059,-.125,.01,.01,.231,.36,.29)
 h.oval(black,.077,-.096,-.226,.053,.03,.027)
 if(ava){
  h.oval(hair,0,.072,.013,.294,.252,.307)
  h.taper('#18272a',0,.095,-.016,.307,.049,.322,1)
  h.oval('#633829',0,.148,.114,.162,.139,.157)
  h.taper(hair,0,.026,.175,.11,.237,.109,.74,-.46)
  h.taper('#81442c',0,-.13,.223,.084,.135,.081,.38,-.09)
  h.box('#5ec1bb',0,.113,.163,.109,.027,.052)
 }else{
  h.oval('#575a49',0,.113,-.023,.354,.249,.395)
  h.taper(vest,0,.073,-.028,.354,.054,.39,.99)
  h.box(steel,0,.128,-.21,.085,.076,.036)
  h.rail(vest,0,.113,.163,.16,.092,.051)
  for(let s of [-1,1])h.rail(webbing,.099*s,.191,-.03,.025,.039,.225)
 }
 h.finish()
 let legs=[],arms=[]
 for(let s of [-1,1]){
  const thigh=group(rig,.112*s,.95),shin=group(thigh,0,-.45),a=shapes(thigh),l=shapes(shin)
  a.taper(suit,0,-.228,0,.205,.478,.232,.73)
  a.rail(vest,.073*s,-.198,.017,.103,.161,.164)
  a.taper(vest,0,-.314,0,.171,.044,.192)
  a.finish()
  l.taper(suit,0,-.19,.008,.153,.382,.168,.73)
  l.oval(vest,0,-.028,-.067,.145,.177,.107)
  l.taper(black,0,-.35,0,.133,.169,.152)
  l.rail(rubber,0,-.426,-.048,.15,.126,.278)
  l.rail(black,0,-.482,-.046,.153,.036,.282)
  l.finish();legs.push({thigh,shin})
  const upper=shapes(group(body)),lower=shapes(group(body))
  upper.taper(suit,0,0,0,.139,1.04,.157,1.12)
  upper.taper(color,0,-.23,0,.168,.135,.183)
  lower.taper(suit,0,-.082,0,.111,.894,.117,1.24)
  lower.taper(black,0,.236,0,.123,.108,.131)
  lower.oval(rubber,0,.462,0,.109,.374,.128)
  arms.push({upper:upper.finish(),lower:lower.finish()})
 }
 const ring=mesh(root,new T.RingGeometry(.5,.56,28),flat('#9ffaff',{side:T.DoubleSide}),0,.02,0)
 ring.rotation.x=-half
 const shadow=mesh(root,new T.CircleGeometry(.47,12),flat('#191931',{transparent:true,opacity:.36,depthWrite:false}),0,.016,0)
 shadow.rotation.x=-half
 return {root,rig,body,head,legs,arms,ring,shadow,detailed,tools:{},models:new Map(),phase:0}
}
export function pose(av,p,t,dt,fx={},motion=true){
 const {rig,body,head,legs,arms}=av
 const speed=p.hp?clamp(hypot(p.vx,p.vz)/6,0,1):0,stride=(p.ground?speed:0),weaponId=p.weapon
 av.phase+=dt*(9+stride*5)*(p.burst?1.42:1)
 const phase=av.phase,bob=Math.abs(sin(phase))*stride
 const fallen=p.hp?0:clamp((2.65-p.dead)/.59,0,1),fall=fallen*fallen*(3-2*fallen)
 av.root.position.set(p.x,p.y,p.z);av.root.rotation.y=-p.yaw
 rig.rotation.x=fall*(fx.head?-1.53:1.39);rig.rotation.z=fall*(fx.head?.14:.53)
 rig.position.y=.19*fall
 av.ring.visible=p.shield>0&&!fall;av.shadow.position.y=.018-p.y
 body.position.y=.95-bob*.046-.08*(p.burst?1:0)
 body.rotation.set(-.055-.093*stride+fall*(fx.head?.08:.19),cos(phase)*stride*.064,-.05*stride*sin(phase))
 head.rotation.set(p.pitch*.67+(fx.head?fall*.46:0),-.085,.028)
 const forward=(p.vx*sin(p.yaw)-p.vz*cos(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 const lateral=(p.vx*cos(p.yaw)+p.vz*sin(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 for(let j=0;j<2;j++){
  const {thigh,shin}=legs[j],step=sin(phase+Math.PI*j),bend=clamp(-cos(phase+Math.PI*j),0,1)*stride
  thigh.rotation.x=.116+step*.57*stride*forward+bend*.44+(!p.ground?.42*j:0)+fall*.19
  thigh.rotation.z=(j?1:-1)*.064+step*.39*lateral*stride
  shin.rotation.x=-.21-bend*.91-(!p.ground?.64:0)-fall*.37
 }
 let skin=finishOf(p)??0,key=weaponId*10+skin
 if(!av.models.has(key))av.models.set(key,heldGun(body,av.detailed,weaponId,skin))
 if(av.lastKey!=null&&p.drawTime>.115)key=av.lastKey
 else av.lastKey=key
 const rifle=av.models.get(key)
 for(const m of av.models.values())m.visible=m===rifle
 const use=p.hp&&p.use>0,throwing=p.hp&&fx.toss>0,blade=weaponId===knife
 const u=use?sin(Math.PI*p.use/(p.item===1?1.5:.78)):0
 const reload=p.reload?sin(Math.PI*p.reload/guns[weaponId].reload):0
 const dip=Math.max(use?u:0,fx.swap||0,throwing?1:0,fall)
 const pitch=clamp(p.pitch*.88,-.93,.98)
 const recoil=fx.kick||0,slash=fx.slash||0
 const x=.132-.21*slash,y=.44+.2*sin(pitch)-dip*.29-.105*reload,z=-.294+.049*recoil
 rifle.position.set(x,y,z)
 rifle.rotation.set(pitch+.12+.13*recoil-1.32*dip+.23*reload,slash*.92+dip*.21,-reload*.73-slash*.9)
 if(av.detailed)animateFinish(rifle,t,!motion)
 let action=throwing?'toss':use?p.item===1?'wrap':'sip':''
 for(let m of Object.values(av.tools))m.visible=false
 let hand=[x,y-.085,z-.049],support=[-.045,y-.102+.29*sin(pitch),z-.26*cos(pitch)]
 if(blade){support=[-.213,.186,-.29];hand=[x,y,z]}
 if(weaponId===4)support=[.055,y-.116,z-.109]
 if(reload) support=[.033,.32-reload*.26,-.43]
 if(action){
  let item=av.tools[action]
  if(!item){item=av.tools[action]=prop(action,false);body.add(item);item.scale.setScalar(.82)}
  const a=fx.toss||0
  if(throwing)hand=[.26,.36+.52*sin(a*Math.PI),.12-.79*a]
  else if(action==='sip')hand=[.17-.135*u,.26+.39*u,-.383+.079*u]
  else {hand=[.117,.26+u*.092,-.367];support=[-.038,.275+u*.076,-.37]}
  item.visible=!throwing||a<.45
  item.position.set(...hand);item.rotation.set(action==='sip'?u*1.47:0,.12,.05)
  rifle.visible=!throwing&&u<.42
 }
 for(let j=0;j<2;j++){
  const {upper,lower}=arms[j],s=j?1:-1,[X,Y,Z]=j?hand:support
  const elbowX=s*(.26+.075*stride),elbowY=.19+.36*(Y-.33),elbowZ=Z*.43-.016
  connect(upper,s*.227,.476,-.049,elbowX,elbowY,elbowZ)
  connect(lower,elbowX,elbowY,elbowZ,X,Y,Z)
 }
}
