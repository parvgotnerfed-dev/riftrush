import {dashMotion,sideways} from './camera.mjs?v=12'
import {dashCooldown,gear as guns,knife,sight,dist,sin,cos,order,clamp,modes,family,hypot,angle} from './arena.mjs?v=12'
const white='#fff8ed',orange='#ff642b',cyan='#55e1ff',mint='#55ffc6',dark='#101b29d9'
export function board(g,id){
 return '<table><tr><th>Runner</th><th>K</th><th>D</th><th>HS</th><th>Damage</th></tr>'+order(g).map(q=>'<tr class="'+(q.id===id?'you':'')+'"><td>'+(g.team?'<span style="color:'+(q.team?'#09acff':orange)+'">◆ </span>':'')+q.name+(q.bot?' · CPU':'')+'</td><td>'+q.k+'</td><td>'+q.d+'</td><td>'+q.heads+'</td><td>'+q.damage+'</td></tr>').join('')+'</table>'
}
// A separate, short-lived ribbon leaves the sight picture open during a streak.
function elimination(c,hud,x,y,s,motion){
 const t=1.46-hud.medal,gold=hud.finalHead,accent=gold?'#ffcb55':'#ff6035'
 const edge=gold?'#fff2af':'#ffb490',ink='#111721'
 const open=motion?1-(1-clamp(t/.19,0,1))**3:1,fade=clamp(hud.medal/.24,0,1)
 function path(color,...pts){
  c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fill()
 }
 function ring(r,color,width){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 c.save();c.translate(x-81*s,y);c.scale(s,s);c.globalAlpha=fade
 c.save();c.scale(open,1)
 path('#080f1bee',-2,-20,202,-20,184,20,-2,20)
 path(accent,0,18,185,18,181,22,0,22)
 path(edge,187,17,204,-20,209,-20,192,17)
 if(open>.52){
  c.textAlign='left';c.textBaseline='middle';c.fillStyle=accent;c.font='800 12px UI,sans-serif'
  c.fillText(gold?'HEADSHOT':'ELIMINATION',36,-8)
  if(hud.bonus){c.fillStyle='#fff3dc';c.fillText(hud.bonus,122,-8,62)}
  c.fillStyle=white;c.font='800 21px Display,sans-serif'
  c.fillText(hud.victim.toUpperCase(),36,8,137)
 }
 c.restore()
 if(motion&&t<.48){
  const f=t/.48
  c.save();c.globalAlpha=1-f
  ring(21+34*f,edge,2*(1-f))
  for(let i=0;i<(gold?18:12);i++){
   c.rotate(2.4);c.fillStyle=i%3?accent:white
   c.fillRect(20+f*(29+i%5*6),-1,(1-f)*(7+i%4*3),2)
  }
  c.restore()
 }
 const k=motion?1+.36*Math.exp(-t*9)*sin(t*29):1
 c.scale(k,k)
 for(const d of [-1,1]){
  c.save();c.scale(d,1)
  path(accent,16,-12,47,-21,31,-4,17,1)
  path(edge,17,0,37,-5,25,7,17,9)
  c.restore()
 }
 path(ink,0,-30,25,-17,25,10,0,32,-25,10,-25,-17)
 ring(22,accent,2.6)
 if(gold){
  c.save();c.rotate((1-open)*1.8)
  for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.fillStyle=edge;c.fillRect(18,-1.4,12,2.8)}
  c.restore()
 }
 // Skull, angular eye sockets and jaw.
 path(white,-14,0,-13,-9,-7,-14,7,-14,13,-9,14,0,12,6,8,7,7,14,-7,14,-8,7,-12,6)
 for(let d of [-1,1]){
  c.save();c.scale(d,1);path(ink,2,0,11,-4,10,2,6,4,3,3)
  c.fillStyle=ink;c.fillRect(2,10,1.8,5);c.restore()
 }
 path(ink,0,3,2.5,8,-2.5,8)
 if(gold){
  c.save();c.translate(0,-8);ring(3,'#b76a15',1.6)
  c.fillStyle='#c95819';c.fillRect(-1,-9,2,18);c.fillRect(-8,-1,16,2);c.restore()
 }
 c.restore()
}
// Tapered gusts flow past the outside of the sight picture. Use the
// simulation clock so the wind and the actual burst always stop together.
function slipstream(c,w,h,p,strength){
 const side=sideways(p),age=dashCooldown-p.dash
 const forward=(p.vx*sin(p.yaw)-p.vz*cos(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
 c.save()
 c.translate(w*(.5+.13*side),h*.48)
 c.scale(w,h)
 const mist=c.createRadialGradient(0,0,.14,0,0,.65)
 mist.addColorStop(0,'#87dfff00');mist.addColorStop(.51,'#87dbff1a');mist.addColorStop(1,'#cdffffb0')
 c.globalAlpha=strength*.86;c.fillStyle=mist;c.fillRect(-1,-1,2,2)
 for(let j=0;j<62;j++){
  const a=j*2.39996,u=cos(a),v=sin(a)
  const wind=(j*.713+age*(2.7+j%4*.46))%1
  const t=forward<-.25?1-wind:wind
  const length=.065+.041*(j%5)
  const start=.26+t*.38,finish=start+length
  const width=(j%6===0?.009:.0015+(j%3)*.0008)
  const bend=.024*sin(3*a+age*19)
  const x=start*u-side*t*.2,y=start*v
  const ex=finish*u-side*(t*.2+length*.74),ey=finish*v
  const cx=(x+ex)*.5-v*bend,cy=(y+ey)*.5+u*bend
  c.globalAlpha=strength*(j%6===0?.20:.64)*sin(wind*Math.PI)
  c.fillStyle=j%3?'#f4feff':'#80dcff'
  c.beginPath();c.moveTo(x,y)
  c.quadraticCurveTo(cx-v*width,cy+u*width,ex,ey)
  c.quadraticCurveTo(cx+v*width,cy-u*width,x,y)
  c.fill()
 }
 c.restore()
}
function desktop(c,p,gun,arsenal,w,h,s){
 const glass='#08121fe3',line='#dbeaff40',dim='#c3ced9'
 function box(x,y,width,height,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,width,height,r);c.fill()
 }
 function label(str,x,y,size,col=white,align='center',big=false,max=160){
  c.font='800 '+size+'px '+(big?'Display':'UI')+',sans-serif'
  c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,max)
 }
 function stroke(color,width=1){
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 function icon(id,x,y,accent,key,count,wait=0,duration=1){
  c.save();c.translate(x,y)
  c.beginPath();c.arc(0,0,22,0,2*Math.PI);c.fillStyle=glass;c.fill();stroke(line,1.5)
  const color=wait||count===0?'#758194':accent
  c.beginPath();c.arc(0,0,21,-Math.PI/2,-Math.PI/2+2*Math.PI*(1-wait/duration));stroke(wait?accent:color+'a0',2)
  if(wait){
   label(Math.ceil(wait)+'s',0,0,17,white)
  }else if(id==='kit'){
   c.beginPath();c.roundRect(-4,-11,8,7,2);stroke(color,2)
   box(-11,-8,22,17,3,color);box(-1.5,-5,3,11,0,glass);box(-5.5,-1,11,3,0,glass)
  }else if(id==='speed'){
   for(const dx of [-10,-1]){
    c.beginPath();c.moveTo(dx,-8);c.lineTo(dx+8,0);c.lineTo(dx,8);stroke(color,4)
   }
  }else if(id==='drink'){
   c.save();c.rotate(.31)
   box(-7,-9,14,20,3,color);box(-6,-12,12,2,1,color)
   c.fillStyle=glass;c.beginPath();c.moveTo(2,-7);c.lineTo(-4,2);c.lineTo(0,2)
   c.lineTo(-2,8);c.lineTo(5,-1);c.lineTo(1,-1);c.fill();c.restore()
  }else{
   c.save();c.rotate(.54)
   c.beginPath();c.arc(-6,-9,3.2,0,Math.PI*2);stroke(color,1.6)
   box(-8,-6,16,18,6,color);box(-4,-10,10,3,1,color)
   c.beginPath();c.moveTo(5,-9);c.lineTo(11,-1);stroke(color,2.6)
   box(-1,-6,2,18,0,glass);box(-8,2,16,2,0,glass);c.restore()
  }
  if(count!=null){
   box(9,-24,18,16,7,'#1f2b3a');label(count,18,-16,12,count?white:dim)
  }
  const width=key.length>1?36:18
  box(-width/2,15,width,16,4,'#e7edf3');label(key,0,23,11,'#101c2a')
  c.restore()
 }
 c.save();c.scale(s,s);c.lineCap='round';c.lineJoin='round'
 const right=w/s-22,bottom=h/s-22,mid=h/s*.5
 const hp=p.hp<=30?'#ff594e':p.hp<=55?'#ffbc52':mint
 const width=Math.min(258,Math.floor(w/s*.34))
 c.save();c.translate(22,bottom-66)
 box(0,0,width,66,13,glass);stroke(line)
 box(14,19,20,7,1,hp);box(20.5,12.5,7,20,1,hp)
 label(p.hp,43,25,38,white,'left',true)
 label('HP',102,25,12,dim,'left')
 if(p.boost||p.shield)label(p.boost?'BOOST  '+Math.ceil(p.boost)+'s':'SHIELD',width-13,24,12,p.boost?mint:cyan,'right')
 box(13,43,width-26,11,4,'#485563')
 if(p.hp)box(13,43,(width-26)*p.hp/100,11,4,hp)
 for(let i=1;i<4;i++)box(12+(width-26)*i/4,43,2,11,0,'#08121f99')
 c.restore()
 const spacing=Math.min(68,h/s*.134)
 icon('kit',right-24,mid-spacing,mint,'E',p.med)
 icon('speed',right-24,mid,cyan,'CTRL',null,p.dash,dashCooldown)
 icon('drink',right-24,mid+spacing,'#ffca66','F',p.drink)
 c.translate(right,bottom)
 box(-228,-66,228,66,13,glass);stroke(line)
 label(gun.name.toUpperCase(),-213,-41,23,white,'left',true,112)
 if(p.weapon!==knife){
  label(p.mag,-50,-36,38,p.mag<gun.mag*.24?orange:white,'right',true)
  label('/ '+gun.mag,-13,-32,14,dim,'right')
 }
 label(p.reload?'RELOADING':arsenal?'ARSENAL':p.weapon===5?'BURST':gun.type.toUpperCase(),-213,-19,11,p.reload?orange:dim,'left')
 if(!arsenal){
  for(let j=0;j<4;j++)box(-90+19*j,-12,16,3,1,p.slot===j?white:'#53606d')
  icon('frag',-265,-37,white,'Q',null,p.grenade,12)
 }
 c.restore()
}
export class Hud{
 constructor(canvas){this.el=canvas;this.c=canvas.getContext('2d');this.reset()}
 reset(){this.feed=[];this.pops=[];this.time=0;this.flash=0;this.confirm=0;this.medal=0;this.recovery=0;this.precision=0;this.dir=0;this.attacks=[]}
 event(e,g,p){
  let [k,a,b,n,head]=e,get=id=>g.players.find(q=>q.id===id),q=get(a),r=get(b)
  if(a===p.id&&(k==='heal'||k==='boost')){this.recovery=.64;this.healed=k==='heal'}
  if(k==='hit'&&p.id===b&&q){this.flash=.37;this.attacks.push({a:Math.atan2(q.x-p.x,p.z-q.z),time:this.time})}
  if(k==='hit'&&p.id===a){this.confirm=.2;this.head=head;if(head)this.precision=.43;this.pops.push({n,head,t:this.time,x:42+Math.random()*25})}
  if(k==='kill'&&q&&r){
   this.feed.unshift({q,r,w:guns[n]?.name||'Frag',t:this.time,head})
   if(p.id===a){this.medal=1.46;this.finalHead=head;this.victim=r.name;this.bonus=(e[5]>=2?e[5]+'× STREAK':'')}
  }
 }
 draw(g,p,cam,view,dt,mobile,info){
  const c=this.c,w=innerWidth,h=innerHeight,x=w/2,y=h/2,dpr=Math.min(mobile?1:2,devicePixelRatio)
  if(this.el.width!==Math.round(w*dpr)||this.el.height!==Math.round(h*dpr)){this.el.width=Math.round(w*dpr);this.el.height=Math.round(h*dpr)}
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  this.time+=dt;this.recovery-=dt;this.flash-=dt;this.confirm-=dt;this.medal-=dt;this.precision-=dt
  let s=clamp(Math.min(w/1220,h/740),.73,1.28),portrait=w<h
  const rect=(a,b,u,v,col)=>{c.fillStyle=col;c.fillRect(a,b,u,v)}
  const text=(str,a,b,size,color=white,align='center',big=false)=>{
   c.font='700 '+size*s+'px '+(big?'Display':'UI')+',sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
   if(!mobile){c.shadowColor='#07101add';c.shadowBlur=3}
   else if(!big){c.lineWidth=2;c.strokeStyle='#08132290';c.strokeText(str,a,b)}
   c.fillText(str,a,b);c.shadowBlur=0
  }
  const circle=(a,b,r,col,l=1,fill=false)=>{
   c.beginPath();c.arc(a,b,r,0,2*Math.PI);c.lineWidth=l;c.strokeStyle=col;c.fillStyle=col;fill?c.fill():c.stroke()
  }
  const rush=dashMotion(p,view.motion)
  if(rush)slipstream(c,w,h,p,rush)
  let scope=cam.aim&&!cam.use&&!cam.reload&&(cam.optic>=2||family[cam.weapon]===3)&&view.zoom>.8
  if(scope){
   let r=Math.min(h*.454,w*.472)
   c.beginPath();c.rect(0,0,w,h);c.arc(x,y,r,0,Math.PI*2,true);c.fillStyle='#060c15f7';c.fill('evenodd')
   circle(x,y,r-5,'#0009',3)
   for(let i=-1;i<=1;i+=2){rect(x+i*8,y,r*i-8*i,1.4,'#111');rect(x,y+i*8,1.4,i*(r-8),'#111')}
   for(let i=1;i<8;i++)rect(x-6,y+i*r*.096,12,1.5,'#181818')
  }
  for(let q of g.players){
   if(!q.hp||q.id===cam.id)continue
   let pt=view.project(q.x,q.y+2.22,q.z)
   if(!pt||!sight(g.world,cam,q))continue
   let ally=q.team===p.team,u=pt[0],v=pt[1],sz=clamp(16/dist(cam,q),.57,1.12)*s
   if(scope&&hypot(u-x,v-y)>h*.42)continue
   let col=q.shield>0?cyan:ally?mint:'#ff4e31'
   rect(u-32*sz,v-2,64*sz,5,dark);rect(u-31*sz,v-1,.62*sz*q.hp,3,col)
   if(dist(cam,q)<31||ally)text(q.name,u,v-12*s,13,ally?mint:white)
  }
  if(p.hp&&g.tick>=0){
   c.save()
   if(!cam.aim&&!p.use){
    let gap=(6+p.heat*6+guns[p.weapon].spread*46+(p.ground?0:7))*s
    for(let j=0;j<4;j++){
     c.save();c.translate(x,y);c.rotate(j*Math.PI/2)
     rect(gap-1,-2,10*s,4,'#0b112297');rect(gap,-1,8*s,2,white);c.restore()
    }
   }
   if(!p.use){circle(x,y,2.65,'#0c1221',1,true);circle(x,y,1.85,cam.aim?'#ff3414':white,1,true)}
   if(this.precision>0){
    const v=1-this.precision/.43
    c.save();c.globalAlpha=(1-v)*.96;c.translate(x,y)
    for(let j=0;j<8;j++){
     c.rotate(Math.PI/4);rect(16+v*20,-1,j%2?7:3,2,'#ffce66')
    }
    c.restore()
   }
   if(this.confirm>0){
    for(let j=0;j<4;j++){c.save();c.translate(x,y);c.rotate(j*Math.PI/2+.785);rect(8+this.confirm*25,-1.5,10,3,this.head?'#ffbd39':white);c.restore()}
   }
   this.pops=this.pops.filter(a=>this.time-a.t<.48)
   for(let a of this.pops)text(a.n,x+a.x*s,y-(24+82*(this.time-a.t))*s,24,a.head?'#ffda6c':white,'center',true)
   c.restore()
   if(this.medal>0)elimination(c,this,x,y+Math.min((p.use||p.reload?115:97)*s,h*.285),s,view.motion!==false)
  }
  if(this.flash>0||p.hp<29&&p.hp){
   let f=c.createRadialGradient(x,y,h*.18,x,y,w*.55)
   f.addColorStop(0,'#a3000000');f.addColorStop(1,'rgba(236,28,15,'+Math.max(this.flash*1.9,.23+.1*sin(this.time*7))+')')
   rect(0,0,w,h,f)
  }
  this.attacks=this.attacks.filter(a=>this.time-a.time<.78)
  for(let a of this.attacks){
   let b=angle(a.a-p.yaw)-Math.PI/2;c.beginPath();c.arc(x,y,91*s,b-.31,b+.31);c.strokeStyle='#ff3719';c.lineWidth=5;c.stroke()
  }
  const size=mobile?.radar??(portrait?108:132)*s,l=mobile?.l??16*s,t=mobile?.y??16*s,scale=size/(g.world.radius*2)
  c.save();c.translate(l+size/2,t+size/2)
  if(this.radarWorld!==g.world||size!==this.radarSize){
   this.radarWorld=g.world;this.radarSize=size
   const map=this.radar=document.createElement('canvas')
   map.width=map.height=Math.ceil(size*dpr)
   const ctx=map.getContext('2d')
   ctx.fillStyle='#0b1424bc';ctx.fillRect(0,0,map.width,map.height)
   ctx.translate(map.width/2,map.height/2);ctx.scale(scale*dpr,scale*dpr)
   for(let a of g.world.blocks){ctx.fillStyle=a.h>1.5?'#afc1cf99':'#748aa78a';ctx.fillRect(a.l,a.b,a.w,a.d)}
  }
  if(!mobile){
   c.beginPath();c.roundRect(-size/2,-size/2,size,size,12*s);c.clip()
  }
  c.drawImage(this.radar,-size/2,-size/2,size,size)
  if(g.config.mode===2){
   let [u,v]=g.world.zones[g.zone];circle(u*scale,v*scale,Math.max(6,3.6*scale),'#ffe685',2)
  }
  g.world.pads.forEach(([a,b],i)=>{if(!g.kits[i]){rect(a*scale-2,b*scale-.7,4,1.4,mint);rect(a*scale-.7,b*scale-2,1.4,4,mint)}})
  for(let q of g.players){
   if(q.id===cam.id||!q.hp)continue
   if(q.team===p.team||g.tick-q.fired<65||dist(cam,q)<9)circle(q.x*scale,q.z*scale,3,q.team===p.team?cyan:'#ff562f',1,true)
  }
  c.translate(cam.x*scale,cam.z*scale);c.rotate(cam.yaw)
  c.fillStyle=white;c.beginPath();c.moveTo(0,-8);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.fill();c.restore()
  if(info)text(info,l,t+size+(mobile&&mobile.pause[1]>t?60:15),12,white,'left')
  let remaining=Math.max(0,Math.ceil((g.limit-Math.max(g.tick,0))/60)),time=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')
  const scores=g.team?g.score:[p.k,order(g).find(q=>q.id!==p.id)?.k||0]
  c.save()
  if(!mobile){
   c.beginPath();c.roundRect(x-112*s,t,224*s,47*s,12*s);c.clip()
  }
  rect(x-112*s,t,224*s,47*s,dark);rect(x-112*s,t,57*s,47*s,g.team?orange:'#1985c3');rect(x+55*s,t,57*s,47*s,g.team?'#1985c3':'#de4e26')
  text(scores[0],x-84*s,t+27*s,34,white,'center',true);text(scores[1],x+84*s,t+27*s,34,white,'center',true)
  text(time,x,t+20*s,25,remaining<21?orange:white,'center',true)
  text('GOAL  '+g.goal,x,t+35*s,10)
  c.restore()
  text(g.config.mode===2?(g.owner===-2?'CONTESTED':g.owner===-1?'CAPTURE':g.owner===p.team?'HOLD':'RETAKE')+'  •  '+(30-Math.floor(Math.max(g.tick,0)/60)%30)+'s':modes[g.config.mode].toUpperCase(),x,t+62*s,13)
  if(g.config.mode===2){
   let [u,v]=g.world.zones[g.zone],pt=view.project(u,2.6,v),d=hypot(cam.x-u,cam.z-v)
   if(d>4){
    let a=angle(Math.atan2(u-cam.x,cam.z-v)-cam.yaw)
    let edge=mobile?mobile.actions[0]-30:w-32
    let px=pt?clamp(pt[0],30,edge):a<0?32:edge
    text((!pt&&a<0?'◀ ':'')+'◆ '+Math.round(d)+'m'+(!pt&&a>=0?' ▶':''),px,pt?clamp(pt[1]-17,85,h-60):y,16,'#ffe985')
   }
  }
  this.feed=this.feed.filter(e=>this.time-e.t<4).slice(0,mobile?2:4)
  if(mobile&&!portrait&&h>=340)this.feed.forEach((e,i)=>{
   const yy=t+size+(info?32:14)+i*17
   if(yy+8<mobile.pad[1])text(e.q.name+'  ›  '+e.r.name,l,yy,14,e.q.id===p.id?mint:e.r.id===p.id?'#ff976b':white,'left')
  })
  if(!mobile&&!portrait)this.feed.forEach((e,i)=>{
   let yy=65+i*27*s,xx=w-17*s
   rect(xx-230*s,yy-11*s,230*s,23*s,'#0a1324b0')
   text(e.q.name+'   '+e.w.toUpperCase()+(e.head?' ✦ ':'  ›  ')+e.r.name,xx-8*s,yy,12,e.q.id===p.id?mint:e.r.id===p.id?'#ff976b':white,'right')
  })
  let gun=guns[p.weapon]
  if(mobile){
   let base=mobile.base
   rect(l,base-60*s,185*s,60*s,dark)
   text('+',l+20*s,base-30*s,32,mint,'center',true);text(p.hp,l+39*s,base-31*s,38,white,'left',true)
   text(p.boost?'BOOST '+Math.ceil(p.boost)+'s':p.shield?'SHIELD':'HP',l+170*s,base-32*s,13,p.boost?mint:white,'right')
   rect(l+12*s,base-15*s,160*s,6*s,'#566577');rect(l+12*s,base-15*s,p.hp*1.6*s,6*s,p.hp>30?mint:orange)
  }else desktop(c,p,gun,g.config.mode===3,w,h,s)
  if(p.hp&&p.use){
   const med=p.item===1,ratio=1-p.use/(med?1.5:.78),col=med?mint:cyan
   c.save();c.translate(x,y);c.scale(s,s)
   circle(0,0,27,'#0b1829b9',1,true)
   circle(0,0,24,'#afc4ce40',3)
   c.lineCap='round';c.strokeStyle=col;c.lineWidth=3
   c.beginPath();c.arc(0,0,24,-Math.PI/2,ratio*Math.PI*2-Math.PI/2);c.stroke()
   if(med){rect(-10,-3,20,6,col);rect(-3,-10,6,20,col)}
   else{
    c.fillStyle=col;c.beginPath();c.moveTo(3,-14);c.lineTo(-10,3);c.lineTo(-1,3)
    c.lineTo(-4,14);c.lineTo(10,-3);c.lineTo(1,-3);c.fill()
   }
   rect(-73,33,146,23,dark)
   text((med?'BANDAGING':'DRINKING')+'   '+p.use.toFixed(1)+'s',0,45,12/s,col)
   c.restore()
  }else if(p.hp&&p.reload){
   text('RELOADING',x,y+50*s,13)
   rect(x-47*s,y+64*s,94*s,3,dark);rect(x-47*s,y+64*s,94*s*(1-p.reload/gun.reload),3,white)
  }
  if(p.hp&&this.recovery>0&&view.motion!==false){
   const a=this.recovery/.64,col=this.healed?mint:cyan
   c.save();c.globalAlpha=a*.41
   const wash=c.createLinearGradient(0,h*.68,0,h)
   wash.addColorStop(0,col+'00');wash.addColorStop(1,col);rect(0,h*.68,w,h*.32,wash)
   for(let i=0;i<14;i++){
    const mx=w*(i+.5)/14,my=h*(1-(1-a)*(.15+(i%4)*.047))
    if(this.healed){rect(mx-5,my-1.5,10,3,col);rect(mx-1.5,my-5,3,10,col)}
    else rect(mx,my,2,15+i%3*8,col)
   }
   c.restore()
  }
  if(g.tick<35){
   let countdown=Math.ceil(-g.tick/60)
   text(countdown>0?countdown:'GO',x,y-41*s,88,white,'center',true)
   if(countdown>0)text(mobile?'DRAG TO AIM  /  LEFT STICK TO MOVE':'WASD   MOVE     •     CTRL   SPEED     •     SHIFT / RMB   SCOPE     •     V   VIEW',x,y+54*s,15)
  }
  if(!p.hp){
   rect(0,0,w,h,'#0d16284d');rect(0,h*.62,w,85*s,dark)
   text('ELIMINATED BY '+(g.players.find(q=>q.id===p.killer)?.name||'RIVAL'),x,h*.62+26*s,29,white,'center',true)
   text('RESPAWN IN '+Math.ceil(p.dead)+'   /   WATCHING '+cam.name.toUpperCase(),x,h*.62+58*s,14,orange)
  }
 }
}
