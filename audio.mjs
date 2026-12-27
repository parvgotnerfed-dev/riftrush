// Original procedural sounds. No samples or remote audio.
import {family,cos,sin,hypot,clamp} from './arena.mjs?v=7'
export class Sound{
 constructor(opt){this.opt=opt;this.playing=false;this.beat=0}
 wake(){
  if(!window.AudioContext)return
  if(!this.ctx){
   const c=this.ctx=new AudioContext(),out=this.out=c.createGain(),comp=c.createDynamicsCompressor()
   out.connect(comp);comp.connect(c.destination);comp.threshold.value=-16;comp.ratio.value=6
   this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
   let a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   let echo=this.echo=c.createDelay(),g=c.createGain(),filter=c.createBiquadFilter()
   filter.frequency.value=1700;echo.delayTime.value=.115;g.gain.value=.23
   echo.connect(filter).connect(g).connect(out);g.connect(echo)
   this.next=c.currentTime+.12
   setInterval(()=>this.music(),50)
  }
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  this.volume()
 }
 volume(){if(this.ctx)this.out.gain.setTargetAtTime(this.opt.muted?0:this.opt.volume/100,this.ctx.currentTime,.018)}
 voice(type,hz,end,dur,gain,delay=0,pan=0,echo=false,attack=.003){
  const c=this.ctx;if(!c||gain<.0002||this.opt.muted)return
  let t=c.currentTime+delay,noise=type==='noise'||type==='band',s=noise?c.createBufferSource():c.createOscillator(),e=c.createGain(),f=s
  if(noise){
   s.buffer=this.noise;f=c.createBiquadFilter();f.type=type==='band'?'bandpass':'lowpass';f.Q.value=type==='band'?1.6:.7;s.connect(f)
  }else s.type=type
  f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(Math.max(14,end),t+dur*.78)
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(gain,t+attack);e.gain.exponentialRampToValueAtTime(.0001,t+dur)
  f.connect(e)
  let dest=e
  if(pan){dest=c.createStereoPanner();dest.pan.value=pan;e.connect(dest)}
  dest.connect(this.out);if(echo)dest.connect(this.echo)
  s.start(t,noise?Math.random()*.33:0);s.stop(t+dur+.025)
 }
 music(){
  if(!this.ctx||this.ctx.state!=='running')return
  let now=this.ctx.currentTime
  if(this.next<now)this.next=now+.02
  if(this.next>now+.17)return
  let b=this.beat++%64,wait=this.next-now;this.next+=.1485
  if(!this.opt.music||document.hidden)return
  let bass=[55,41.203,49,36.71][b>>4],vol=this.playing?.31:.82
  let note=(type,f,g,d,v,echo=false,atk)=>this.voice(type,f,g,d,vol*v,wait,0,echo,atk)
  if([0,3,6,10,12].includes(b%16))note('triangle',bass,bass,.52,.16,true)
  if(b%8===0||b%16===11)note('sine',144,36,.37,.25)
  if(b%4===2)note('noise',9500,1300,.082,.048)
  if(b%8===4){note('noise',3800,150,.24,.093,true);note('sine',198,73,.15,.07)}
  if(b%4===0&&!this.playing){
   let f=220*[2,1.5,1.19,1,1.5,1.19,1,.75,1,1.5,2,2.245,1.78,1.5,1.19,.75][b>>2]
   note('triangle',f,f,1.35,.081,true,.045);note('sine',f*2.005,f*2,1.1,.04,true,.082)
  }
 }
 play(k,x,z,w=0,me=null){
  if(!this.ctx||this.opt.muted)return
  let pan=0,m=1,distance=0
  if(me&&x!=null){
   let dx=x-me.x,dz=z-me.z,d=hypot(dx,dz)
   distance=d
   pan=clamp((dx*cos(me.yaw)+dz*sin(me.yaw))/(d||1),-.98,.98)
   m=.64/(1+(d/8)**1.85)
  }
  let s=(type,f,end,d,g,delay=0,echo=false)=>this.voice(type,f,end,d,g*m,delay,pan,echo)
  let n=(...a)=>s('noise',...a),t=(...a)=>s('sine',...a)
  if(k==='slash'){s('band',750,4700,.13,.49);n(3200,180,.22,.31,.036);return}
  if(this.opt.touch&&me){
   if(k==='step'){if(distance<11)n(610,90,.119,.4);return}
   if(k==='shot'&&distance>14){n(1800,98,.24,.87);return}
  }
  if(k==='shot'){
   // Initial crack, barrel report, reflections and nearby action noise.
   let kind=family[w],pitch=[1,1.08,1,.92,1,1.07,.85,1.18][w]*(.96+Math.random()*.08)
   let body=[150,206,104,96,178][kind]*pitch,tail=[.36,.24,.57,.78,.29][kind]/pitch
   let brightness=pitch/(1+distance*.055),power=[.88,.67,1,1,.78][kind]
   m*=power
   this.voice('noise',Math.min(14500,11800*brightness),980,.046,.79*m,0,pan,false,.0006)
   if(this.opt.touch&&me){n(body*7,85,tail,.95,.005);return}
   s('band',body*14,body*3,.108,.61,.003)
   n(body*7,85,tail,.97,.005)
   t(body,42,tail*.61,.41,.002)
   n(1420*brightness,170,tail*1.45,.34,.04+Math.random()*.023,true)
   if(!me){
    let cycle=w===2?.26:w===3?.39:.022+Math.random()*.015
    s('band',4300*pitch,1160,.058,.21,cycle)
    s('band',1650*pitch,570,.064,.17,cycle+(cycle>.2?.16:.019))
   }
  }else if(k==='blast'){
   m=Math.min(.96,m*2.25)
   n(8300,480,.135,.97);t(122,27,.7,.76)
   n(1300,55,1.38,1.22,.017,true);s('band',470,67,1.6,.63,.084,true)
   for(let j=0;j<5;j++)n(3200+Math.random()*3000,630,.1,.12,.16+j*.074+Math.random()*.05)
  }
  else if(k==='step'){n(630,80,.125,.34);n(3300,370,.099,.104,.023);t(125,44,.085,.127)}
  else if(k==='jump'||k==='toss'){n(640,2150,.25,.22);t(71,175,.2,.12)}
  else if(k==='dash'){n(4100,225,.49,.61,0,true);s('triangle',427,38,.41,.24)}
  else if(k==='reload'||k==='swap'||k==='ready'){n(7400,880,.11,.43);t(480,135,.074,.17);n(4500,360,.167,.29,.112);t(220,81,.09,.16,.128)}
  else if(k==='sip'){for(let i=0;i<3;i++){t(214,435,.14,.24,i*.17);n(1400,260,.21,.18,i*.17)}}
  else if(k==='wrap'){n(3900,240,.39,.17);n(3100,550,.31,.16,.45)}
  else if(k==='boost'){s('triangle',220,1100,.45,.2,0,true)}
  else if(k==='heal'){[520,780,1040].forEach((f,j)=>t(f,f,.23,.17,j*.065,true))}
  else if(k==='bounce'){t(1060,540,.145,.22);n(2700,440,.096,.28)}
  else if(k==='hit'){n(8600,2900,.079,.41);t(w?1720:920,w?2430:570,.085,.23)}
  else if(k==='hurt'){t(159,38,.27,.52);n(1500,140,.22,.36)}
  else if(k==='kill'){t(174,39,.46,.56);[550,825,1100].forEach((f,j)=>s('triangle',f,f,.34,.32,j*.047,true))}
  else if(k==='dead'){n(1600,96,.89,.53);s('triangle',230,29,.82,.48,0,true)}
  else if(k==='win'||k==='loss'){(k==='win'?[220,330,440,554,660,880]:[330,294,247,165]).forEach((f,j)=>s('triangle',f,f,1.07,.34,j*.14,true))}
  else if(k==='tick'||k==='go'){t(k==='go'?1080:600,k==='go'?1080:600,k==='go'?.52:.18,.26,0,true)}
  else if(k==='low'){t(75,44,.23,.31);t(70,40,.18,.23,.205)}
  else if(k==='hover'){t(780,520,.058,.068)}
  else {n(5700,320,.092,.23);t(646,249,.085,.13);t(1240,1260,.056,.052,.043)}
 }
}
