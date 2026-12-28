import {panorama} from './terrain.mjs?v=15'
import {sprite} from './effects.mjs?v=12'
// Lightweight CPU renderer for machines without WebGL 2.
import {family,clamp,cos,sin,hypot,colors,dist,sight} from './arena.mjs?v=12'
import {dashMotion,sideways,gestures,cadence} from './camera.mjs?v=12'
import {rifle,torso,strideFrame,itemSprite,aidSprite} from './bake.mjs?v=13'
import {gear as guns,knife} from './arena.mjs?v=12'
const skyMap=new Image()
skyMap.src=new URL('./clouds.webp',import.meta.url).href
const weather=[]
function clouds(night){
 if(!skyMap.naturalWidth)return
 const id=+night
 if(weather[id])return weather[id]
 const el=document.createElement('canvas');el.width=1536;el.height=416
 const c=el.getContext('2d')
 c.drawImage(skyMap,0,0,1536,416)
 const img=c.getImageData(0,0,1536,416),a=img.data
 for(let i=0;i<a.length;i+=4){
  const shade=Math.min(255,a[i+1]*255/Math.max(1,a[i]))
  a[i+3]=(a[i]+a[i+2]*.28)*Math.min(1,Math.max(0,(381-Math.floor(i/6144))*.027))
  a[i]=night?31+.13*shade:116+.55*shade
  a[i+1]=night?27+.12*shade:147+.42*shade
  a[i+2]=night?55+.19*shade:180+.32*shade
 }
 c.putImageData(img,0,0)
 return weather[id]=el
}
export class Lite{
 constructor(el){this.el=el;this.c=el.getContext('2d');this.scale=1}
 setup(g){this.backdrop=g.world.id===1?null:panorama(g.world.id);this.cycles=new Map();this.zoom=0;this.kick=0;this.traces=[];this.t=0;this.blasts=[]}
 event(e,players,id){
  const [k,a,b,c]=e,p=players.find(o=>o.id===a)
  if(k==='slash'&&a===id)this.kick=.13
  if(k==='blast')this.blasts.push({x:a,y:b,z:c,t:1})
  if(k==='shot'&&p)this.traces.push({x:p.x,y:p.y+1.25,z:p.z,end:c[0],t:.11,own:a===id})
 }
 shot(){this.kick=.11}
 draw(g,p,id,dt,opt){
  this.motion=opt.motion
  const w=innerWidth,h=innerHeight,c=this.c,x=w*.5,y=h*.5,night=g.world.id===1,snow=g.world.id===2
  if(this.el.width!==w||this.el.height!==h){this.el.width=w;this.el.height=h}
  const fx=gestures(p)
  this.zoom=p.aim&&!p.use&&!p.reload&&!fx.swap&&!fx.toss?1:0;this.kick-=dt;this.t+=dt
  let fov=this.zoom?(p.optic?[0,43,25,16][p.optic]:family[p.weapon]===3?24:opt.fov-17):opt.fov
  const rush=dashMotion(p,opt.motion),bank=sideways(p)*rush
  fov+=14*rush
  let f=y/Math.tan(fov*Math.PI/360),s=sin(p.yaw),d=cos(p.yaw),tilt=sin(p.pitch),a=cos(p.pitch)
  const eye={x:p.x,y:p.y+1.55-rush*.058,z:p.z}
  function local(X,Y,Z){
   X-=eye.x;Y-=eye.y;Z-=eye.z
   let u=X*d+Z*s,v=X*s-Z*d
   return [u,Y*a-v*tilt,v*a+Y*tilt]
  }
  this.project=(...args)=>{let [u,v,z]=local(...args);return z>.04?[x+u*f/z,y-v*f/z]:null}
  function poly(pts,col,line=false){
   let vs=pts.map(v=>local(...v)),prev=vs.at(-1),n=0;c.beginPath()
   function add([u,v,z]){let X=x+u*f/z,Y=y-v*f/z;if(n++)c.lineTo(X,Y);else c.moveTo(X,Y)}
   for(let v of vs){
    let h=.045,front=v[2]>h,last=prev[2]>h
    if(last!==front){let k=(h-prev[2])/(v[2]-prev[2]);add([prev[0]+k*(v[0]-prev[0]),prev[1]+k*(v[1]-prev[1]),h])}
    if(front)add(v)
    prev=v
   }
   if(!n)return
   if(line){c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
  }
  let horizon=y+f*tilt/a,gradient=c.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,night?'#111032':'#448bc8');gradient.addColorStop(.65,night?'#c57baa':'#fff4dd')
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  const layer=clouds(night)
  if(layer){
   const size=Math.PI*2*f,scroll=((p.yaw/(2*Math.PI)+.75+(opt.motion?this.t*.00056:0))%1+1)%1
   for(let i=-1;i<2;i++)c.drawImage(layer,x+(i-scroll)*size,horizon-size*.25,size,size*.265)
  }
  const sun=this.project(eye.x-74,eye.y+48,eye.z-47)
  if(sun){
   const [sx,sy]=sun,r=f*(night?.031:.016)
   const halo=c.createRadialGradient(sx,sy,0,sx,sy,r*9)
   halo.addColorStop(0,night?'#bce2ff99':'#fff5d9fa');halo.addColorStop(1,'#fff4c600')
   c.fillStyle=halo;c.fillRect(sx-r*9,sy-r*9,r*18,r*18)
   c.fillStyle='#fffdf2';c.beginPath();c.arc(sx,sy,r,0,Math.PI*2);c.fill()
  }
  c.fillStyle=night?'#3c4358':snow?'#d9e7ef':'#c6b6a3';c.fillRect(0,horizon,w,h-horizon)
  let R=g.world.radius
  if(this.backdrop){
   const size=Math.PI*2*f,scroll=((p.yaw/(2*Math.PI))%1+1)%1
   const height=size*this.backdrop.height/this.backdrop.width
   for(let j=-Math.ceil(w/(2*size));j<=Math.ceil(w/(2*size));j++)
    c.drawImage(this.backdrop,x+(j-scroll)*size,horizon-height+size/256,size,height)
  }
  // Distant observation towers
  for(let j=0;j<64;j++){
   let th=j*Math.PI/32,H=(.15+cos(j*34)*.08+.17*(j%3))*R
   let X=sin(th)*R*1.67,Z=cos(th)*R*1.67
   let pt=this.project(X,0,Z),peak=this.project(X,night?H:H*.76,Z)
   if((night||j%5===0)&&pt&&peak&&pt[0]>-w&&pt[0]<2*w){
    let [i,b]=peak,K=Math.min(h*.4,pt[1]-b),W=K*.21
    rect(i-W*.5,b,W,K,'#34415a');rect(i-W,b,2*W,K*.16,'#1f2a42')
    rect(i-W,b+K*.085,2*W,K*.035,night?'#fb56c6':'#ff6435');rect(i,b-K*.35,2,K*.35,'#24324c')
    rect(i,b-K*.35,3,3,'#ff672c')
    if(night)for(let n=0;n<7;n++)rect(i-W*.4,b+K*(.23+n*.1),W*.8,2,'#ec41a4')
   }
  }
  for(let b of g.world.blocks){
   let X=b.h*.58,Z=b.h*.37
   poly([[b.l,0,b.b],[b.r,0,b.b],[b.r+X,0,b.b+Z],[b.r+X,0,b.t+Z],[b.l+X,0,b.t+Z],[b.l,0,b.t]],'#171f464f')
  }
  for(let sign of [-1,1]){
   let r=sign*(R-2)
   poly([[-R,0,r],[R,0,r],[R,0,r+.15],[-R,0,r+.15]],'#fff3d0')
   poly([[r,0,-R],[r,0,R],[r+.15,0,R],[r+.15,0,-R]],'#fff3d0')
  }
  for(let j=-R;j<=R;j+=3){
   poly([[j,0,-R],[j,0,R]],'#131e342f',true);poly([[-R,0,j],[R,0,j]],'#131e342f',true)
  }
  if(g.config.mode===2){
   let [X,Z]=g.world.zones[g.zone]
   poly(Array.from({length:32},(_,j)=>[X+cos(j*.19635)*3.6,.03,Z+sin(j*.19635)*3.6]),'#ffda6d77')
  }
  for(let b of [...g.world.blocks].sort((m,n)=>(n.k==='edge'?999:dist(eye,n))-(m.k==='edge'?999:dist(eye,m)))){
   let {l,r,t,b:z,h:H,k}=b,trim=(b.x+b.z>0?'#ff5821':'#2c93aa')
   if(local(b.x,1,b.z)[2]<-Math.max(b.w,b.d)-H)continue
   let col=k==='case'?'#33445a':k==='cargo'?trim:night?'#667898':'#efdfc2'
   function side(A,B,X,Z,shade){
    let block=(lo,hi,color)=>poly([[A,lo,B],[X,lo,Z],[X,hi,Z],[A,hi,B]],color)
    block(0,H,col);block(H*.62,H*.78,k==='cargo'?'#fcf4db':trim)
    block(0,.18,'#35485c');block(H-.12,H,'#293345')
    function strip(u,v,y1,y2,color){
     let a=A+u*(X-A),b=B+u*(Z-B),d=A+v*(X-A),e=B+v*(Z-B)
     poly([[a,y1,b],[d,y1,e],[d,y2,e],[a,y2,b]],color)
    }
    let count=k==='edge'?16:k==='cargo'?12:2
    for(let i=0;i<count;i++){
     let j=k==='case'?.14+i*.7:i/count
     strip(j,j+.096/count,0,H,'#101a2b99');strip(j,j+.036/count,0,H,'#e0ffff76')
    }
    if(k==='case'){
     block(.18,.23,'#95a6bc');block(H-.21,H-.17,'#a9bed7')
     strip(.175,.825,H*.22,H*.53,'#24304a')
     for(let i=0;i<3;i++){let j=.45+i*.047;strip(j,j+.023,H*.34,H*.43,'#ffefa7')}
    }else if(k==='edge'||k==='tower'){
     block(H-.4,H-.16,'#1c283c')
     for(let i=0;i<count;i++)strip((i+.13)/count,(i+.89)/count,H-.31,H-.23,night?'#00e8ff':'#c4f9ff')
     strip(.42,.58,0,H*.63,'#192334')
     for(let j=0;j<10;j++)strip(.425,.575,j*H*.061,j*H*.061+.04,'#516078')
    }
    if(shade)block(0,H,'#15173943')
    for(let j=0;j<=1;j+=.25)poly([[A+j*(X-A),0,B+j*(Z-B)],[A+j*(X-A),H,B+j*(Z-B)]],'#12183277',true)
   }
   if(eye.x<l)side(l,z,l,t,false);if(eye.x>r)side(r,z,r,t,false)
   if(eye.z<z)side(l,z,r,z,true);if(eye.z>t)side(l,t,r,t,true)
   if(eye.y>H)poly([[l,H,z],[r,H,z],[r,H,t],[l,H,t]],'#88949f')
  }
  function rect(X,Y,W,H,col){c.fillStyle=col;c.fillRect(X,Y,W,H)}
  for(let q of [...g.players].sort((a,b)=>dist(p,b)-dist(p,a))){
   let pos=this.project(q.x,q.y+1,q.z)
   if(!pos||(!q.hp&&q.dead<1.74)||q.id===p.id||!sight(g.world,p,q))continue
   let [X,Y]=pos,r=f/Math.max(.4,local(q.x,q.y+1,q.z)[2]),col=g.team?(q.team?'#389ffc':'#f45224'):colors[q.skin]
   let phase=this.cycles.get(q.id)||0
   if(q.hp&&q.ground)phase=(phase+dt*cadence(hypot(q.vx,q.vz)))%1
   this.cycles.set(q.id,phase)
   let pose=((Math.round((Math.atan2(q.x-eye.x,eye.z-q.z)-q.yaw)/1.570796))%4+4)%4
   let action=gestures(q).toss?'toss':q.use?q.item===1?'wrap':'sip':''
   const {legs,hip,run}=strideFrame(q,phase,pose)
   const upper=torso(q,col,pose,action,run),scale=r/92
   c.beginPath();c.ellipse(X,Y+r,.51*r,.13*r,0,0,Math.PI*2);c.fillStyle='#101a3655';c.fill()
   if(q.shield){c.strokeStyle='#8cffff';c.lineWidth=2;c.stroke()}
   c.save()
   if(!q.hp){
    const fall=clamp((2.65-q.dead)/.59,0,1)
    c.translate(X,Y+r);c.rotate((q.headFall?-1:1)*fall*1.54);c.translate(-X,-Y-r)
    c.globalAlpha=clamp((q.dead-1.74)*4,0,1)
   }
   c.drawImage(legs,X-72*scale,Y-8*scale,144*scale,108*scale)
   c.drawImage(upper,X-104*scale,Y+(1-hip)*r-100*scale,208*scale,124*scale)
   c.restore()
  }
  for(let [j,[X,Z]] of g.world.pads.entries()){
   let pos=this.project(X,.75,Z)
   if(!g.kits[j]&&pos&&sight(g.world,p,{x:X,y:0,z:Z})){
    let [u,v]=pos,r=.36*f/(hypot(X-p.x,Z-p.z)||.1)
    c.drawImage(aidSprite(),u-r*1.5,v-r*1.23,r*3,r*2.2)
   }
  }
  for(let b of g.bombs){let pos=this.project(b.x,b.y,b.z);if(pos){let r=clamp(.38*f/(dist(p,b)||.1),6,45);rect(pos[0]-r/2,pos[1]-r/2,r,r,'#343e32');rect(pos[0]-r/2,pos[1]-r/8,r,r/4,b.fuse%12<6?'#ff491d':'#ffe78d')}}
  this.traces=this.traces.filter(t=>(t.t-=dt)>0)
  for(let q of this.traces){let A=q.own?[x+h*.18,h*.77]:this.project(q.x,q.y,q.z),B=this.project(...q.end)
   if(A&&B){c.beginPath();c.moveTo(...A);c.lineTo(...B);c.strokeStyle='#ffe598';c.stroke()}
  }
  this.blasts=this.blasts.filter(b=>(b.t-=dt)>0)
  for(let b of this.blasts){
   let pt=this.project(b.x,b.y,b.z);if(!pt)continue
   let age=1-b.t,r=f*(1+Math.sqrt(age)*2.8)/Math.max(.5,dist(p,b))
   for(let [type,opacity] of [['smoke',b.t*.76],['fire',1-age*2.5],['flash',1-age*7]]){
    if(opacity<=0)continue
    c.globalAlpha=opacity;c.drawImage(sprite(type),pt[0]-r,pt[1]-r*(1+age),2*r,2*r)
   }
   c.globalAlpha=1
  }
  if(p.use&&!fx.toss){
   const progress=1-p.use/(p.item===1?1.5:.78)
   const hands=itemSprite(p.item===1?'wrap':'sip',progress)
   c.save();c.globalAlpha=1-rush*.79;c.drawImage(hands,x-h*.60,y-h*.055,h*1.2,h*.56);c.restore()
   return
  }
  if(!this.zoom||p.optic<2&&family[p.weapon]!==3){
   let gun=rifle(p,this.zoom),kick=Math.max(this.kick,0)*7,rl=Math.max(fx.swap,sin(fx.toss*Math.PI),sin(Math.PI*p.reload/guns[p.weapon].reload))
   let bob=opt.motion&&!this.zoom?Math.min(1,hypot(p.vx,p.vz)*.2)*sin(this.t*13):0
   c.save();c.translate(x+bob*h*.012-bank*h*.06,y+h*(rush*.08+rl*.24-kick*.035+Math.abs(bob)*.01));c.scale(h*.001,h*.001);c.rotate(-rl*.46+rush*.14-bank*.09+(p.weapon===knife?kick*.8:0))
   if(this.kick>.048&&p.weapon!==knife){
    let r=[84,66,110,125,55][family[p.weapon]]
    c.drawImage(sprite('flash'),gun.x-r,gun.y-r,r*2,r*2)
   }
   c.globalAlpha=1-rush*.79;c.drawImage(gun.el,-260,-58)
   if(opt.motion&&p.weapon!==knife){
    // Reuse a narrow strip of the baked sprite for a moving metallic highlight.
    const left=250+(this.t*.44%1)*440
    c.globalCompositeOperation='lighter'
    for(let j=0;j<5;j++){
     const u=left+6*j
     c.globalAlpha=(1-rush*.79)*.055*(3-Math.abs(j-2))
     c.drawImage(gun.el,u,60,6,390,u-260,2,6,390)
    }
   }
   c.restore()
   if(p.windup){
    const u=fx.toss/.42,item=itemSprite('toss')
    c.save();c.translate(x-h*(.19-.09*u),y+h*(.47-u*.6))
    c.scale(h*.001,h*.001);c.rotate(.15*u)
    c.globalAlpha=1-rush*.79;c.drawImage(item,-355,-175);c.restore()
   }
  }
 }
}
