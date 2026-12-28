// Original procedural sounds. No samples or remote audio.
import {cos,sin,hypot,clamp} from './arena.mjs?v=12'
// Resonance, transient width, open-air decay, high-frequency energy, output,
// then the times of the mechanical return or manual cycling sounds.
const reports=[
 [139,.027,.46,.85,.95,[.023,.048]], // M4A1
 [176,.019,.29,.69,.75,[.015,.036]],
 [94,.059,.81,.58,1.16,[.265,.31,.47,.51]],
 [74,.049,1.45,1.06,1.35,[.34,.42,.69,.76]], // AWM
 [124,.032,.4,.58,.91,[.019,.064]],
 [159,.024,.52,1,.93,[.026,.054]],
 [105,.039,.59,.77,1.03,[.017,.038,.061]],
 [99,.04,.83,.95,1.15,[.037,.086]]
]
// Bake and reuse a single buffer per weapon. Short reflections overlap across
// a burst without creating a separate audio graph for every sound layer.
export function report(rate,id){
 const [hz,width,duration,air,,cycle]=reports[id]
 const a=new Float32Array(Math.ceil(rate*duration))
 let bass=0,mid=0,phase=0,peak=0
 const noise=()=>Math.random()*2-1
 for(let j=0;j<a.length;j++){
  const t=j/rate,n=noise()
  bass+=.047*(n-bass);mid+=.29*(n-mid)
  phase+=6.283*hz*(.67+1.82*Math.exp(-t/.009))/rate
  const snap=air*(n-mid)*Math.exp(-t/(width*.26))
  const body=(.45*sin(phase)+2.8*bass+1.08*mid)*Math.exp(-t/width)
  const rumble=(bass*1.42+mid*.18)*Math.exp(-5*t/duration)
  a[j]=Math.tanh(1.32*(snap+body+rumble))*Math.min(1,j/(rate*.00032))
 }
 // Band-limited reflections. Longer reports throw further, later echoes.
 for(let [at,gain] of [[.034,.27],[.086,.17],[.16,.13],[.29,.081],[.48,.047]]){
  let delay=Math.round(rate*(.021+duration*at)),low=0
  for(let j=delay;j<a.length;j++){
   low+=.26*(a[j-delay]-low)
   a[j]+=low*gain
  }
 }
 for(const [i,at] of cycle.entries()){
  const start=Math.round(rate*at),manual=at>.2
  let last=0
  for(let j=start;j<Math.min(a.length,start+rate*.072);j++){
   const t=(j-start)/rate,n=noise()
   const click=(n-last)*.39+sin(t*(i%2?7300:12300))*.19+sin(t*2520)*.37
   a[j]+=click*(manual?.5:.28)*Math.exp(-t/(manual?.012:.006))
   if(manual&&!(i%2))a[j]+=n*.12*sin(t*43)
   last=n
  }
 }
 for(let v of a)peak=Math.max(peak,Math.abs(v))
 for(let j=0;j<a.length;j++)a[j]*=.91/peak*Math.min(1,(a.length-j)/(.025*rate))
 return a
}
function sample(ctx,rate,data){
 const buffer=ctx.createBuffer(1,data.length,rate)
 buffer.getChannelData(0).set(data)
 return buffer
}
// Warm the bank off the render thread while the player is in the menu.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data:rate})=>{
  for(let id=0;id<reports.length;id++){
   const wave=report(rate,id)
   self.postMessage({id,wave},[wave.buffer])
  }
  self.close()
 }
}
export class Sound{
 constructor(opt){this.opt=opt;this.playing=false;this.beat=0;this.bank=[]}
 wake(){
  if(!window.AudioContext)return
  if(!this.ctx){
   const c=this.ctx=new AudioContext(),out=this.out=c.createGain(),comp=c.createDynamicsCompressor()
   out.connect(comp);comp.connect(c.destination);comp.threshold.value=-16;comp.ratio.value=6
   this.rate=Math.min(c.sampleRate,44100)
   try{
    const worker=new Worker(import.meta.url,{type:'module'})
    worker.onmessage=({data:{id,wave}})=>{this.bank[id]??=sample(c,this.rate,wave)}
    worker.onerror=()=>worker.terminate()
    worker.postMessage(this.rate)
   }catch{} // Without module workers, synthesize each sound on first use.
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
  }
  if(k==='shot'){
   if(!reports[w]||m<.004)return
   const ctx=this.ctx,src=ctx.createBufferSource(),level=ctx.createGain()
   src.buffer=this.bank[w]??=sample(ctx,this.rate,report(this.rate,w))
   src.playbackRate.value=.972+Math.random()*.056
   level.gain.value=m*reports[w][4]
   let end=src
   if(distance>4){
    let filter=ctx.createBiquadFilter()
    filter.frequency.value=13500/(1+distance*.17)
    end=end.connect(filter)
   }
   if(pan){let stereo=ctx.createStereoPanner();stereo.pan.value=pan;end=end.connect(stereo)}
   end.connect(level).connect(this.out)
   src.start()
  }else if(k==='blast'){
   m=Math.min(.96,m*2.25)
   n(8300,480,.135,.97);t(122,27,.7,.76)
   n(1300,55,1.38,1.22,.017,true);s('band',470,67,1.6,.63,.084,true)
   for(let j=0;j<5;j++)n(3200+Math.random()*3000,630,.1,.12,.16+j*.074+Math.random()*.05)
  }
  else if(k==='step'){n(630,80,.125,.34);n(3300,370,.099,.104,.023);t(125,44,.085,.127)}
  else if(k==='jump'||k==='toss'){n(640,2150,.25,.22);t(71,175,.2,.12)}
  else if(k==='dash'){
   // Launch, sweeping air and a soft foot plant as control returns.
   const side=me?pan:clamp(w,-1,1)*.68
   t(143,41,.17,.48);n(5800,670,.095,.33)
   this.voice('band',380,3300,.235,.54*m,0,side,false,.047)
   this.voice('noise',3650,155,.325,.47*m,.044,me?pan:-side*.48,false,.046)
   t(96,38,.14,.23,.209);n(1100,110,.163,.36,.216)
  }
  else if(k==='reload'||k==='swap'||k==='ready'){n(7400,880,.11,.43);t(480,135,.074,.17);n(4500,360,.167,.29,.112);t(220,81,.09,.16,.128)}
  else if(k==='sip'){
   // Tab snap, escaping gas and two short swallows at the top of the lift.
   n(8700,3200,.068,.37);t(1840,1280,.099,.14,.013)
   s('band',6700,3500,.29,.29,.038)
   for(const at of [.295,.461]){t(354,156,.112,.27,at);s('band',640,304,.15,.35,at+.014);t(139,301,.071,.13,at+.037)}
  }
  else if(k==='wrap'){
   n(6300,430,.133,.3)
   for(const at of [.21,.66,1.09]){s('band',860,4100,.24,.3,at);n(3240,630,.19,.26,at+.087)}
  }
  else if(k==='boost'){s('triangle',220,1100,.45,.2,0,true)}
  else if(k==='heal'){[520,780,1040].forEach((f,j)=>t(f,f,.23,.17,j*.065,true))}
  else if(k==='bounce'){t(1060,540,.145,.22);n(2700,440,.096,.28)}
  else if(k==='hit'){
   n(8600,2900,.079,.41);t(w?1720:920,w?2430:570,.085,.23)
   if(w){s('band',6750,2500,.088,.29);t(3150,2860,.155,.106,.021)}
  }
  else if(k==='hurt'){t(159,38,.27,.52);n(1500,140,.22,.36)}
  else if(k==='precision'||k==='kill'){
   const head=k==='precision'
   n(head?9200:5100,640,.089,.62);t(head?243:168,36,.36,.61)
   s('band',540,1770,.154,.44,.042)
   t(135,47,.22,.32,.098);n(3600,720,.075,.36,.11)
   if(head){
    // A sharp metal strike followed by a glassy descending ricochet.
    s('band',8100,1700,.15,.47,.036)
    t(2070,780,.177,.28,.057)
    for(const [f,g] of [[1250,.24],[1954,.155],[3042,.083]])t(f,f*.981,.58,g,.117,true)
    t(2740,2670,.175,.15,.164)
   }else{
    s('triangle',608,361,.18,.27,.058)
    t(897,834,.3,.21,.127,true)
   }
   // The authoritative kill event carries the streak including this kill.
   // Delay the accents enough to let a simultaneous headshot ring through.
   if(w>=2){
    const tier=Math.min(5,w),at=head?.26:.18,interval=.114-.009*tier
    const high=640+tier*107
    s('band',420,3100,.159,.25,at-.041)
    for(let i=0;i<tier;i++){
     const f=high*(.64+.36*i/(tier-1)),time=at+interval*i
     t(f*.74,f,.104,.26,time)
     n(5700,2100,.047,.21,time)
    }
    const end=at+interval*(tier-1)
    t(144,48,.285,.39,end);s('triangle',high,high*1.018,.365,.148,end,true)
    if(tier>=4)s('band',2970,230,.45,.24,end)
   }
  }
  else if(k==='dead'){n(1600,96,.89,.53);s('triangle',230,29,.82,.48,0,true)}
  else if(k==='win'||k==='loss'){(k==='win'?[220,330,440,554,660,880]:[330,294,247,165]).forEach((f,j)=>s('triangle',f,f,1.07,.34,j*.14,true))}
  else if(k==='tick'||k==='go'){t(k==='go'?1080:600,k==='go'?1080:600,k==='go'?.52:.18,.26,0,true)}
  else if(k==='low'){t(75,44,.23,.31);t(70,40,.18,.23,.205)}
  else if(k==='hover'){t(780,520,.058,.068)}
  else {n(5700,320,.092,.23);t(646,249,.085,.13);t(1240,1260,.056,.052,.043)}
 }
}
