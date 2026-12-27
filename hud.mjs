import {gear as guns,knife,sight,dist,sin,cos,order,clamp,modes,family,hypot,angle} from './arena.mjs?v=8'
const white='#fff8ed',orange='#ff642b',cyan='#55e1ff',mint='#55ffc6',dark='#101b29d9'
export function board(g,id){
 return '<table><tr><th>Runner</th><th>K</th><th>D</th><th>HS</th><th>Damage</th></tr>'+order(g).map(q=>'<tr class="'+(q.id===id?'you':'')+'"><td>'+(g.team?'<span style="color:'+(q.team?'#09acff':orange)+'">◆ </span>':'')+q.name+(q.bot?' · CPU':'')+'</td><td>'+q.k+'</td><td>'+q.d+'</td><td>'+q.heads+'</td><td>'+q.damage+'</td></tr>').join('')+'</table>'
}
export class Hud{
 constructor(canvas){this.el=canvas;this.c=canvas.getContext('2d');this.reset()}
 reset(){this.feed=[];this.pops=[];this.time=0;this.flash=0;this.confirm=0;this.medal=0;this.precision=0;this.dir=0;this.attacks=[]}
 event(e,g,p){
  let [k,a,b,n,head]=e,get=id=>g.players.find(q=>q.id===id),q=get(a),r=get(b)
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
  this.time+=dt;this.flash-=dt;this.confirm-=dt;this.medal-=dt;this.precision-=dt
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
  let scope=cam.aim&&!cam.reload&&(cam.optic>=2||family[cam.weapon]===3)&&view.zoom>.8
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
   const [aimX,aimY]=view.reticle||[x,y]
   c.save();c.translate(aimX-x,aimY-y)
   if(!cam.aim){
    let gap=(6+p.heat*6+guns[p.weapon].spread*46+(p.ground?0:7))*s
    for(let j=0;j<4;j++){
     c.save();c.translate(x,y);c.rotate(j*Math.PI/2)
     rect(gap-1,-2,10*s,4,'#0b112297');rect(gap,-1,8*s,2,white);c.restore()
    }
   }
   circle(x,y,2.65,'#0c1221',1,true);circle(x,y,1.85,cam.aim?'#ff3414':white,1,true)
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
   if(this.medal>0){
    const t=1.46-this.medal,f=clamp(t/.17,0,1),exit=clamp(this.medal/.25,0,1)
    const gold=this.finalHead,col=gold?'#ffcd68':'#ff7948'
    c.save();c.globalAlpha=exit*clamp(t/.065,0,1)
    c.translate(x,y+Math.min(98*s,h*.235)+12*(1-f)**2);c.scale(s,s)
    rect(-121*f,-21,242*f,42,'#081422df')
    rect(-121*f,19,242*f,2,col)
    if(f>.48){
     c.save();c.translate(-93,0);c.rotate((1-f)*.85)
     circle(0,0,13,col,2)
     if(gold){
      circle(0,0,6,col,1.6);circle(0,0,2,col,1,true)
      for(let j=0;j<4;j++){c.rotate(Math.PI/2);rect(9,-1,8,2,col)}
     }else{
      c.rotate(Math.PI/4);rect(-7,-1.5,14,3,col);rect(-1.5,-7,3,14,col)
     }
     c.restore()
     text((gold?'HEADSHOT':'ELIMINATION')+'  '+this.bonus,-66,-8,12/s,col,'left')
     text(this.victim.toUpperCase(),-66,7,21/s,white,'left',true)
    }
    c.restore()
   }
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
  const size=mobile?.radar??(portrait?108:158)*s,l=mobile?.l??16*s,t=mobile?.y??16*s,scale=size/(g.world.radius*2)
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
  c.drawImage(this.radar,-size/2,-size/2,size,size)
  if(g.config.mode===2){
   let [u,v]=g.world.zones[g.zone];circle(u*scale,v*scale,Math.max(6,3.6*scale),'#ffe685',2)
  }
  g.world.pads.forEach(([a,b],i)=>{if(!g.kits[i]){rect(a*scale-3,b*scale-1,6,2,mint);rect(a*scale-1,b*scale-3,2,6,mint)}})
  for(let q of g.players){
   if(q.id===cam.id||!q.hp)continue
   if(q.team===p.team||g.tick-q.fired<65||dist(cam,q)<9)circle(q.x*scale,q.z*scale,3,q.team===p.team?cyan:'#ff562f',1,true)
  }
  c.translate(cam.x*scale,cam.z*scale);c.rotate(cam.yaw)
  c.fillStyle=white;c.beginPath();c.moveTo(0,-8);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.fill();c.restore()
  if(info)text(info,l,t+size+(mobile&&mobile.pause[1]>t?60:15),12,white,'left')
  let remaining=Math.max(0,Math.ceil((g.limit-Math.max(g.tick,0))/60)),time=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')
  const scores=g.team?g.score:[p.k,order(g).find(q=>q.id!==p.id)?.k||0]
  rect(x-112*s,t,224*s,47*s,dark);rect(x-112*s,t,57*s,47*s,g.team?orange:'#1985c3');rect(x+55*s,t,57*s,47*s,g.team?'#1985c3':'#de4e26')
  text(scores[0],x-84*s,t+27*s,34,white,'center',true);text(scores[1],x+84*s,t+27*s,34,white,'center',true)
  text(time,x,t+20*s,25,remaining<21?orange:white,'center',true)
  text('GOAL  '+g.goal,x,t+35*s,10)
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
  let base=mobile?.base??h-27*s
  rect(l,base-60*s,185*s,60*s,dark)
  text('+',l+20*s,base-30*s,32,mint,'center',true);text(p.hp,l+39*s,base-31*s,38,white,'left',true)
  text(p.boost?'BOOST '+Math.ceil(p.boost)+'s':p.shield?'SHIELD':'HP',l+170*s,base-32*s,13,p.boost?mint:white,'right')
  rect(l+12*s,base-15*s,160*s,6*s,'#566577');rect(l+12*s,base-15*s,p.hp*1.6*s,6*s,p.hp>30?mint:orange)
  let gun=guns[p.weapon]
  if(!mobile){
   rect(w-l-187*s,base-60*s,187*s,60*s,dark)
   text(gun.name.toUpperCase(),w-l-174*s,base-36*s,gun.name.length>7?20:23,white,'left',true)
   text(p.reload?'RELOADING':g.config.mode===3?'ARSENAL':(p.slot+1)+' / 4    '+(p.weapon===5?'BURST':gun.type.toUpperCase()),w-l-174*s,base-17*s,10,p.reload?orange:white,'left')
   if(p.weapon!==knife)text(p.mag,w-l-48*s,base-29*s,37,p.mag<gun.mag*.24?orange:white,'right',true)
   if(p.weapon!==knife)text('/ '+gun.mag,w-l-11*s,base-26*s,14,white,'right')
   if(g.config.mode!==3)[p.kit,p.second,4,knife].forEach((id,j)=>{
    let left=w-l-(251-j*63)*s
    rect(left,base-85*s,61*s,22*s,p.slot===j?'#bf421a':dark)
    text((j+1)+' '+guns[id].name,left+30*s,base-74*s,10)
   })
   let skills=['CTRL  '+(p.dash?Math.ceil(p.dash)+'s':'SPEED'),'Q  '+(p.grenade?Math.ceil(p.grenade)+'s':'FRAG'),'E  MED ×'+p.med,'F  BOOST ×'+p.drink]
   if(g.config.mode===3)skills.splice(1,1)
   skills.forEach((str,i)=>{
    let pos=x+(i-skills.length/2)*110*s;rect(pos+2,base-37*s,106*s,37*s,dark);text(str,pos+55*s,base-18*s,13)
   })
  }
  if(p.use||p.reload){
   let f=p.use?p.use/(p.item===1?1.5:.78):p.reload/gun.reload
   text(p.use?(p.item===1?'BANDAGING':'DRINKING'):'RELOADING',x,y+50*s,13)
   rect(x-47*s,y+64*s,94*s,3,dark);rect(x-47*s,y+64*s,94*s*(1-f),3,white)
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
