import {clamp,gear as guns,knife} from './arena.mjs?v=8'
import {icon} from './ui.mjs?v=8'

// Shared screen geometry for the canvas HUD and the touch targets (CSS pixels).
export function layout(w,h,{left=0,right=0,top=0,bottom=0}={}){
 const portrait=w<=h,short=Math.min(w,h),gap=clamp(Math.round(short*.017),5,10)
 const unit=clamp(Math.round(short*.122),44,62),fire=clamp(Math.round(short*.265),84,132)
 const x=w-Math.max(12,right),y=Math.max(10,top),l=Math.max(12,left),base=h-Math.max(10,bottom)
 const radar=Math.min(w/2-l-86,clamp(Math.round(short*(portrait?.18:.23)),56,110))
 const pad=clamp(Math.round(short*.29),90,162)
 const gunWidth=unit*2+2*gap+Math.max(86,unit*2-2)
 const stacked=x-gunWidth<w/2+88
 const gunY=stacked?y+56:y
 const mid=Math.max(gunY+unit+gap*2,Math.min(Math.round(h*.47-unit-gap/2),base-fire-6-2*unit-2*gap))
 const fireY=Math.min(base-fire-6,Math.max(mid+2*unit+2*gap,Math.round(h*.75-fire/2)))
 const fireX=x-fire-unit-gap*2-(fireY<mid+2*unit+gap*2?unit:0)
 return {radar,l,y,base,unit,gap,portrait,
  pause:portrait||l+radar+50>w/2-84?[l,y+radar+gap,40,40]:[l+radar+gap,y,40,40],
  pad:[Math.min(l+w*.045,w*.28-pad/2),base-56-pad-Math.max(0,(h-400)*.09),pad,pad],
  weapons:[x-gunWidth,gunY,gunWidth,unit],
  actions:[x-unit*2-gap,mid,unit*2+gap,unit*2+gap],
  fire:[fireX,fireY,fire,fire],
  jump:[x-unit,Math.max(mid+2*unit+gap*2,fireY+(fire-unit)/2),unit,unit]}
}
const names={swap:'Switch weapon',reload:'Reload',grenade:'Throw grenade',aim:'Scope',dash:'Speed',med:'Medkit',drink:'Boost drink',fire:'Fire',jump:'Jump'}
export function mountTouch(root,pause,arsenal){
 const css=getComputedStyle(root),insets={}
 for(let k of ['left','right','top','bottom'])insets[k]=parseFloat(css.getPropertyValue('padding-'+k))||0
 const m=layout(innerWidth,innerHeight,insets)
 root.style.setProperty('--gap',m.gap+'px')
 root.style.setProperty('--unit',m.unit+'px')
 const button=k=>'<button class="'+k+'" data-t="'+k+'" aria-label="'+names[k]+'">'+icon(k)+'<small></small></button>'
 const ammo='<span class="ammo"><b></b><span></span></span>'
 root.innerHTML='<div class="pad" data-t="pad"><i id="knob"></i></div>'+
  '<div class="weaponsBar" role="group" aria-label="Weapons">'+
  (arsenal?ammo:'<button class="swap" data-t="swap" aria-label="Switch weapon">'+icon('swap')+ammo+'</button>')+
  button('reload')+(arsenal?'':button('grenade'))+'</div>'+
  '<div class="utilities" role="group" aria-label="Actions">'+['aim','med','dash','drink'].map(button).join('')+'</div>'+
  button('fire')+button('jump')
 function place(el,[x,y,w,h]){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 }
 const [pad,weapons,actions,fire,jump]=root.children
 place(pad,m.pad);place(pause,m.pause);place(actions,m.actions);place(fire,m.fire);place(jump,m.jump)
 if(arsenal){m.weapons[0]+=m.unit+m.gap;m.weapons[2]-=m.unit+m.gap}
 place(weapons,m.weapons)
 const chooser=document.createElement('div')
 chooser.className='chooser';chooser.hidden=true;root.append(chooser)
 const swap=root.querySelector('.swap'),reload=root.querySelector('.reload'),aim=root.querySelector('.aim'),trigger=root.querySelector('.fire')
 const width=Math.min(m.weapons[2],innerWidth-24)
 Object.assign(chooser.style,{width:width+'px',left:m.weapons[0]+'px',top:m.weapons[1]+'px'})
 m.close=()=>{if(!chooser.hidden){chooser.hidden=true;weapons.style.visibility='';swap?.setAttribute('aria-expanded','false')}}
 m.toggle=p=>{
  if(!chooser.hidden)return m.close()
  chooser.innerHTML=[p.kit,p.second,4,knife].map((w,j)=>'<button class="'+(p.slot===j?'equipped':'')+'" data-t="equip'+(j+1)+'">'+(w===knife?icon('knife'):'')+guns[w].name+'</button>').join('')
  weapons.style.visibility='hidden';chooser.hidden=false;swap.setAttribute('aria-expanded','true')
 }
 let last=-1
 const labels=['med','drink','dash','grenade'].map(k=>[k,root.querySelector('.'+k+' small')])
 const name=root.querySelector('.ammo b'),count=root.querySelector('.ammo span')
 const set=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value}
 m.refresh=p=>{
  const gun=guns[p.weapon]
  if(!p.hp)m.close()
  if(last!==p.weapon){
   last=p.weapon
   const blade=last===knife
   reload.disabled=aim.disabled=blade
   trigger.innerHTML=icon(blade?'knife':'fire')
   trigger.setAttribute('aria-label',blade?'Slash':'Fire')
   set(name,gun.name)
  }
  set(count,last===knife?'MELEE':p.reload?'RELOAD':p.mag+' / '+gun.mag)
  count.classList.toggle('low',!!p.reload||p.mag<gun.mag*.24)
  for(let [k,el] of labels)set(el,k==='med'||k==='drink'?String(p[k]):p[k]?Math.ceil(p[k])+'s':'')
 }
 return m
}
