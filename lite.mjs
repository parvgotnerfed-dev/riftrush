// Lightweight CPU renderer for machines without WebGL 2.
import {family,clamp,cos,sin,hypot,colors,dist,sight} from './arena.mjs'
export class Lite{
 constructor(el){this.el=el;this.c=el.getContext('2d');this.scale=1}
 setup(){this.zoom=0;this.kick=0;this.traces=[]}
 event(e,players,id){
  const [k,a,b,c]=e,p=players.find(o=>o.id===a)
  if(k==='shot'&&p)this.traces.push({x:p.x,y:p.y+1.25,z:p.z,end:c[0],t:.11,own:a===id})
 }
 shot(){this.kick=.11}
 draw(g,p,id,dt,opt){
  const w=innerWidth,h=innerHeight,c=this.c,x=w*.5,y=h*.5,night=g.world.id===1,snow=g.world.id===2
  if(this.el.width!==w||this.el.height!==h){this.el.width=w;this.el.height=h}
  this.zoom=p.aim&&!p.reload?1:0;this.kick-=dt
  let fov=this.zoom?(p.optic?[0,43,25,16][p.optic]:family[p.weapon]===3?24:opt.fov-17):opt.fov
  let f=y/Math.tan(fov*Math.PI/360),s=sin(p.yaw),d=cos(p.yaw),tilt=sin(p.pitch),a=cos(p.pitch)
  function local(X,Y,Z){
   X-=p.x;Y-=p.y+1.55;Z-=p.z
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
  c.fillStyle=night?'#3c4358':snow?'#d9e7ef':'#c6b6a3';c.fillRect(0,horizon,w,h-horizon)
  let R=g.world.radius
  for(let j=-R;j<=R;j+=3){
   poly([[j,0,-R],[j,0,R]],'#131e342f',true);poly([[-R,0,j],[R,0,j]],'#131e342f',true)
  }
  if(g.config.mode===2){
   let [X,Z]=g.world.zones[g.zone]
   poly(Array.from({length:32},(_,j)=>[X+cos(j*.19635)*3.6,.03,Z+sin(j*.19635)*3.6]),'#ffda6d77')
  }
  for(let b of [...g.world.blocks].sort((m,n)=>(n.k==='edge'?999:dist(p,n))-(m.k==='edge'?999:dist(p,m)))){
   let {l,r,t,b:z,h:H,k}=b,trim=(b.x+b.z>0?'#ff5821':'#2c93aa')
   if(k==='edge'&&Math.abs(b.x)>R&&Math.abs(p.x)>R)continue
   let col=k==='case'?'#33445a':k==='cargo'?trim:night?'#667898':'#efdfc2'
   function side(A,B,X,Z,shade){
    let block=(lo,hi,color)=>poly([[A,lo,B],[X,lo,Z],[X,hi,Z],[A,hi,B]],color)
    block(0,H,col);block(H*.62,H*.78,k==='cargo'?'#fcf4db':trim)
    block(0,.18,'#35485c');block(H-.12,H,'#293345')
    if(shade)block(0,H,'#15173952')
    for(let j=0;j<=1;j+=.25)poly([[A+j*(X-A),0,B+j*(Z-B)],[A+j*(X-A),H,B+j*(Z-B)]],'#12183277',true)
   }
   if(p.x<l)side(l,z,l,t,false);if(p.x>r)side(r,z,r,t,false)
   if(p.z<z)side(l,z,r,z,true);if(p.z>t)side(l,t,r,t,true)
   if(p.y+1.55>H)poly([[l,H,z],[r,H,z],[r,H,t],[l,H,t]],'#88949f')
  }
  function rect(X,Y,W,H,col){c.fillStyle=col;c.fillRect(X,Y,W,H)}
  for(let q of [...g.players].sort((a,b)=>dist(p,b)-dist(p,a))){
   let pos=this.project(q.x,q.y+1,q.z)
   if(!pos||!q.hp||q.id===p.id||!sight(g.world,p,q))continue
   let [X,Y]=pos,r=f/Math.max(.4,dist(p,q)),col=g.team?(q.team?'#389ffc':'#f45224'):colors[q.skin]
   rect(X-.32*r,Y-.48*r,.64*r,.94*r,'#1c2331');rect(X-.4*r,Y-.41*r,.8*r,.54*r,col)
   rect(X-.218*r,Y-.91*r,.436*r,.45*r,'#273446');rect(X-.21*r,Y-.74*r,.42*r,.1*r,'#ff6835')
   for(let j of [-1,1])rect(X+(j*.17-.12)*r,Y+.34*r,.24*r,.66*r,'#242c3c')
  }
  for(let [j,[X,Z]] of g.world.pads.entries()){
   let pos=this.project(X,.75,Z)
   if(!g.kits[j]&&pos&&sight(g.world,p,{x:X,y:0,z:Z})){
    let [u,v]=pos,r=.36*f/(hypot(X-p.x,Z-p.z)||.1)
    rect(u-r,v-r,2*r,2*r,'#29bb9e');rect(u-.24*r,v-r,.48*r,2*r,'white');rect(u-r,v-.24*r,2*r,.48*r,'white')
   }
  }
  for(let b of g.bombs){let pos=this.project(b.x,b.y,b.z);if(pos)rect(...pos,12,12,'#ff3000')}
  this.traces=this.traces.filter(t=>(t.t-=dt)>0)
  for(let q of this.traces){let A=q.own?[x+h*.18,h*.77]:this.project(q.x,q.y,q.z),B=this.project(...q.end)
   if(A&&B){c.beginPath();c.moveTo(...A);c.lineTo(...B);c.strokeStyle='#ffe598';c.stroke()}
  }
  if(!this.zoom){
   c.save();c.translate(x+h*.16,h*.71+Math.max(this.kick,0)*h*.33+(p.reload||p.use?h*.14:0));c.scale(h*.001,h*.001)
   c.transform(1,0,.52,1,0,0)
   rect(-49,0,124,340,'#1c2534');rect(-54,32,144,89,'#faf0da');rect(-42,68,124,28,colors[p.skin]);rect(-20,115,86,200,'#455469')
   for(let i=0;i<9;i++)rect(-31,138+i*14,98,6,'#222638')
   rect(-25,17,98,40,'#192333');rect(-10,27,65,6,'#45ecd9')
   if(this.kick>.046)rect(-11,-55,24,52,'#ffce5e')
   c.restore()
  }
 }
}
