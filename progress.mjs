import {ranks,rankIndex} from './career.mjs?v=12'
import {lv} from './ui.mjs?v=13'

const metals=['#eea37c','#cadff5','#ffd269','#85f4df','#85d8ff','#d8a3ff','#ff8170']
const ease=t=>t*t*(3-2*t)
const portion=t=>Math.max(0,Math.min(1,t))

// Each rank earns another facet or pair of wings.
function insignia(i){
 const wings=Array.from({length:Math.min(3,i)},(_,k)=>
  '<path transform="translate(0 '+k*9+')" d="M22 32L1 19l7 14 16 9m54-10 21-13-7 14-16 9" fill="currentColor" opacity="'+(1-k*.21)+'"/>').join('')
 return '<svg viewBox="0 0 100 96" aria-hidden="true">'+wings+
 '<path fill="currentColor" d="M50 3L83 21 77 64 50 90 23 64 17 21Z"/>'+
 '<path fill="#fff" opacity=".6" d="M50 3L17 21 50 34 83 21Z"/>'+
 '<path fill="#131f39" opacity=".48" d="M50 34L83 21 77 64 50 90Z"/>'+
 '<path fill="#101a30" d="M50 12L76 26 71 60 50 79 29 60 24 26Z"/>'+
 '<path fill="currentColor" d="M50 19L67 39 50 60 33 39ZM32 49L50 65 68 49 67 57 50 73 33 57Z"/>'+
 '<path fill="#fff" opacity=".72" d="M50 19L33 39H50Z"/>'+
 '<path fill="#182c49" opacity=".44" d="M50 39H67L50 60Z"/>'+
 (i>3?'<path fill="#fff" d="M50 0L54 9 64 10 56 16 59 26 50 20 41 26 44 16 36 10 46 9Z"/>':'')+'</svg>'
}

export function summary(rated,delta){
 return '<section id="progression">'+(rated?
  '<div class="standing"><div class="crest"></div><div class="ladder">'+
  '<div class="rpTitle"><strong></strong><span class="total"></span><b class="'+(delta<0?'loss':'')+'">'+(delta>0?'+':'')+delta+' RP</b></div>'+
  '<div class="track"><i></i></div><div class="caption"><span class="shift"></span><span class="target"></span></div></div></div>':'')+
  '<div class="experience"><b></b><div class="track"><i></i></div><span></span></div></section>'
}

// Work from a snapshot. Saving and rematching never depend on animation time.
export function animateResult(root,person,delta,xp,motion){
 const last=ranks.length-1,ranked=delta!=null
 const end=person.rating,start=end-(delta||0),tier=rankIndex(person),old=rankIndex({rating:start})
 const crossing=ranked&&tier!==old,up=tier>old
 const boundary=Math.max(old,tier)*100
 const first=ranked&&person.rated===1
 const total=person.xp,prior=total-xp
 const get=s=>root.querySelector(s)
 const level=get('.experience b'),xpFill=get('.experience i'),counter=get('.experience span')
 const medal=get('.crest'),name=get('.rpTitle strong'),rp=get('.total'),bar=get('.standing i'),target=get('.target'),shift=get('.shift')
 let shown=-1,shownLevel=0
 function renderRank(i,value){
  if(i!==shown){
   const reveal=shown>=0
   shown=i
   root.style.setProperty('--metal',metals[i])
   medal.innerHTML=insignia(i)
   name.textContent=ranks[i]
   shift.textContent=crossing&&i===tier?ranks[old]+' → '+ranks[tier]:first?'Rank placed':''
   if(reveal)root.classList.add(up?'promoted':'demoted')
  }
  const full=i===last
  rp.textContent=Math.round(value)+' RP'
  bar.style.transform='scaleX('+(full?1:portion((value-i*100)/100))+')'
  target.textContent=full?'Highest rank':((i+1)*100-Math.round(value))+' RP to '+ranks[i+1]
 }
 const duration=crossing?2200:1500
 function draw(ms){
  const t=portion((ms-180)/1190)
  const amount=Math.floor(prior+xp*ease(t))
  const num=lv(amount),progress=amount%500
  if(num!==shownLevel){
   shownLevel=num
   const gained=num-lv(prior)
   level.textContent='Level '+num+(gained>0?'  ↑'+gained:'')
   if(gained>0&&motion)level.classList.add('levelUp')
  }
  xpFill.style.transform='scaleX('+progress/500+')'
  counter.textContent=progress+' / 500 XP'
  if(!ranked)return
  if(!crossing)renderRank(tier,start+delta*ease(t))
  else if(ms<990)renderRank(old,start+(boundary-start)*ease(portion((ms-180)/670)))
  else renderRank(tier,boundary+(end-boundary)*ease(portion((ms-1250)/860)))
 }
 if(!motion){draw(duration);return}
 draw(0)
 const then=performance.now()
 function frame(now){
  if(!root.isConnected)return
  draw(now-then)
  if(now-then<duration)requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
