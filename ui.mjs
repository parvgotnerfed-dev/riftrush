import {rankName,ranks,rankIndex,unlocked,thresholds,countSkins} from './career.mjs?v=7'
import {maps,modes,levels,sights,skins,primaries,guns,family,paints,receiver,targets,rules,arena} from './arena.mjs?v=7'
const paths={
 knife:'M3 21l6-6m-3-3 6 6m-4-4L20 2q1 8-9 15',
 play:'M6 3v18l15-9z',next:'m9 5 7 7-7 7',edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 group:'M16 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 10a4 4 0 1 0 0-8 4 4 0 1 0 0 8M16 3a4 4 0 0 1 0 7m2 4q4 0 4 6',
 kit:'M2 9h20v11H2zM7 9V5h10v4M2 13h20M9 12v3h6v-3',
 cup:'M6 3h12v6q0 6-6 6T6 9zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10',
 rank:'M3 5l9 5 9-5v4l-9 5-9-5zM3 12l9 5 9-5 0 4-9 5-9-5z',
 volume:'M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q6 7 0 14',mute:'M2 9h4l6-5v16l-6-5H2zM16 9l6 6m0-6-6 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .3-1 2m0 3v.2',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
 close:'M5 5l14 14M5 19 19 5',pause:'M7 5v14M17 5v14',
 aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6M12 12v.2',
 fire:'M3 15l10-10q4-4 9-3 0 5-3 8L9 21zm8-8 6 6M2 18l4 4',
 jump:'M5 12l7-7 7 7m-7-7v16',dash:'m4 5 7 7-7 7m9-14 7 7-7 7',
 reload:'M20 10a8 8 0 1 0 0 5m0-11v6h-6',grenade:'M7 7h8l3 4v7l-3 4H7l-3-4v-7zM8 7V3h8l5 8M4 12h14M4 17h14M11 7v15',
 med:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',drink:'M7 3h10l1 4v14H6V7zM6 7h12m-5 2-3 5h4l-3 5',swap:'M2 8h18l-4-4M22 16H4l4 4'
}
export const icon=n=>'<svg viewBox="0 0 24 24" fill="'+(['play','rank'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
export function btn(action,label,cls='alt',sym='',attrs=''){
 return '<button data-do="'+action+'" class="'+cls+'" '+attrs+'>'+(sym?icon(sym):'')+(label?'<span>'+label+'</span>':'')+(cls.includes('big')?icon('next'):'')+'</button>'
}
export function panel(title,content,wide=false,back='back'){
 return '<div class="panel '+(wide?'wide':'')+'"><div class="top"><h2>'+title+'</h2>'+(back?btn(back,'','close','close','aria-label="Back"'):'')+'</div>'+content+'</div>'
}
export const actions=(...list)=>'<div class="actions">'+list.join('')+'</div>'
export const lv=x=>1+Math.floor(x/500)
export const row=(title,key,values,selected,cls='',render=v=>v)=>'<label>'+title+'</label><div class="row">'+values.map((v,j)=>btn(key+':'+j,render(v,j),'choice '+cls+(j===selected?' selected':''))).join('')+'</div>'
function thumbnail(map){
 const w=arena(map),r=w.radius,c=[['#f1cb9a','#bc6135','#f3451c'],['#493d71','#8579bf','#ff589d'],['#bedbed','#6e99bb','#225ad3'],['#d2bb97','#85765d','#c34025']][map]
 return '<svg viewBox="0 0 100 55" preserveAspectRatio="xMidYMid slice"><rect width="100" height="55" fill="'+c[0]+'"/><g transform="translate(55 28) rotate(-27) scale('+(43/r)+')">'+w.blocks.map(a=>'<rect x="'+(a.l+1)+'" y="'+(a.b+1)+'" width="'+a.w+'" height="'+a.d+'" fill="#18263955"/><rect x="'+a.l+'" y="'+a.b+'" width="'+a.w+'" height="'+a.d+'" fill="'+(a.h<2?c[2]:c[1])+'"/>').join('')+'</g></svg>'
}
const picker=(key,values,selected)=>'<div class="segment">'+values.map(([v,label])=>btn(key+':'+v,label,'pick '+(v===selected?'chosen':''),'','aria-pressed="'+(v===selected)+'"')).join('')+'</div>'
const arenaCards=maps.map((_,j)=>thumbnail(j))
const teamMode=c=>c.mode===1||c.mode===2
const sizeText=(c,n)=>!n?'Off':teamMode(c)?n/2+' v '+n/2:n+' players'
const targetText=(c,n)=>n+(c.mode===2?' sec':' pts')
export function setup(c,host){
 const match=picker('mode',[0,3,1,2].map(j=>[j,'<small>'+(j===1||j===2?'Teams':'Solo')+'</small>'+modes[j]]),c.mode)
 const previews=maps.map((v,j)=>'<button class="choice map '+(c.map===j?'selected':'')+'" aria-pressed="'+(c.map===j)+'" data-do="map:'+j+'">'+arenaCards[j]+'<span>'+v+'</span></button>').join('')
 const diff=host&&!c.size?'':'<div class="difficulty"><label>Bot difficulty</label>'+picker('diff',levels.map((v,j)=>[j,v]),c.diff)+'</div>'
 const summary=(host?'Bot fill · ':'')+sizeText(c,c.size)+' &nbsp; / &nbsp; '+targetText(c,targets[c.mode][c.length])
 const form='<div class="setup"><div class="modes">'+match+'<p class="brief">'+rules[c.mode]+'</p></div><div class="arenas"><label>Arena</label><div class="row maps">'+previews+'</div></div><div class="matchline">'+diff+btn('rules',summary,'summary','settings')+'</div></div>'
 return panel(host?'Create room':'Play vs bots',form+actions(c.mode===3?'':btn('loadout','Loadout','alt','kit'),btn(host?'create':'start',host?'Create room':'Start match','primary','play')),true)
}
export function matchRules(c,host){
 const sizes=[...(host?[0]:[]),2,4,6,8].map(n=>[n,sizeText(c,n)])
 return panel('Match settings','<p>'+modes[c.mode]+' · '+maps[c.map]+'</p><label>'+(host?'Bot fill':'Players')+'</label>'+picker('size',sizes,c.size)+
 (host?'<p class="brief">Friends take priority. Bots fill the remaining spots up to your chosen total.</p>':'')+
 '<label>Target</label>'+picker('length',targets[c.mode].map((n,j)=>[j,targetText(c,n)]),c.length)+actions(btn('back','Done','primary')))
}
export function rankCard(p,change){
 const j=rankIndex(p),next=ranks[j+1]
 return '<section class="ranking"><div>'+icon('rank')+'<strong>'+rankName(p)+'</strong><b>'+p.rating+' RP'+(change==null?'':' &nbsp; ('+(change>0?'+':'')+change+')')+'</b></div>'+
 '<progress max="100" value="'+(next?p.rating%100:100)+'"></progress><p>'+(!p.rated?'Finish a bot match to get ranked.':next?(100-p.rating%100)+' RP to '+next:'Highest rank reached')+' · '+p.rated+' rated matches · Peak '+p.peak+' RP</p></section>'
}
function gunIcon(w,color){
 if(w===4)return '<svg viewBox="0 0 216 75"><path fill="currentColor" d="M60 9h98v21H96L83 67H55l12-38H60z"/><path fill="'+color+'" d="M74 14h74v8H74z"/></svg>'
 let base=family[w],l=[151,124,162,183,0,174,166,157][w]
 return '<svg viewBox="0 0 216 75"><g fill="currentColor" transform="translate('+(190-l)/2+' 4)"><path d="M5 22h54l7-6h'+(l-65)+'v18H80l-20 7H34L8 55H2zm53 17h13l-7 25H48zM'+l+' 22h23v8h-23z"/><path fill="'+color+'" d="M50 21h21v12H50zm35 0h'+(l-95)+'v6H85z"/>'+(base===3?'<path d="M65 2h65v11H65zm25 9h8v10h-8z"/>':'<path d="M67 16V7h20v9h-5v-5H72v5z"/>')+(base===2?'<path d="M92 34h50v9H92z"/>':w===6?'<circle cx="92" cy="49" r="17"/>':'<path d="M80 32h16l6 30H86z"/>')+'</g></svg>'
}
export function loadout(person,slot){
 const sidearm=slot==='pistol',w=sidearm?4:person[slot],gun=guns[w],selected=person.finishes[w]
 const slots='<div class="row slots">'+['kit','second','pistol'].map((k,j)=>btn('slot:'+k,'<small>'+(j===2?'3 · Pistol':'Weapon '+(j+1))+'</small>'+guns[j===2?4:person[k]].name,'choice '+(slot===k?'selected':''))).join('')+'</div>'
 const grid='<div class="weapons '+(sidearm?'sidearm':'')+'">'+(sidearm?[4]:primaries).map(id=>'<button data-do="kit:'+id+'" class="choice gun '+(id===w?'selected':'')+'">'+gunIcon(id,paints[id][person.finishes[id]])+guns[id].name+'<small>'+guns[id].type+'</small></button>').join('')+(sidearm?'':'<div class="choice gun bladeInfo">'+icon('knife')+'Knife<small>Slot 4 · +19% speed</small></div>')+'</div>'
 const stats='<p class="brief">'+gun.name+' &nbsp; / &nbsp; '+gun.dmg+(gun.pellets>1?' × '+gun.pellets:'')+' damage · '+gun.mag+' rounds · '+gun.reload+'s reload · '+gun.range+'m optimal</p>'
 const finishes='<label>'+gun.name+' · '+person.mastery[w]+' mastery &nbsp; / &nbsp; '+countSkins(person)+' of 48 skins</label><div class="finishes">'+paints[w].map((c,j)=>{
  const lock=!unlocked(person,w,j)
  return btn('skin:'+j,'<i class="paint" style="--base:'+receiver[j]+';--paint:'+c+';--tilt:'+(40+15*j+w)+'deg"></i>'+skins[j]+'<small>'+(lock?thresholds[j]+' mastery':j===selected?'Equipped':'Available')+'</small>','choice '+(lock?'locked ':'')+(j===selected?'selected':''),'','aria-pressed="'+(j===selected)+'"')
 }).join('')+'</div><p class="brief">Earn 1 mastery per elimination with this gun, plus 1 for a headshot. Finish the match to keep it.</p>'
 return panel('Loadout',slots+grid+stats+row('Optic','optic',sights,person.optic,'',v=>v==='Reflex'&&family[w]===3?'Stock 4×':v)+finishes+actions(btn('back','Done','primary')),true)
}
export function options(o,mobile){
 let slider=(k,title,min,max)=>'<div class="option"><div>'+title+' &nbsp; <b>'+o[k]+'</b></div><input aria-label="'+title+'" data-opt="'+k+'" type="range" min="'+min+'" max="'+max+'" value="'+o[k]+'"></div>'
 let toggle=(k,title)=>'<div class="option">'+title+btn('toggle:'+k,o[k]?'On':'Off','choice '+(o[k]?'selected':''))+'</div>'
 let tools=actions(btn('help','Controls','alt','help'),btn('full','Fullscreen','alt','full'),btn('volume',o.muted?'Unmute':'Mute','alt',o.muted?'mute':'volume'))
 return panel('Settings',tools+slider('volume','Master volume',0,100)+toggle('music','Soundtrack')+slider('sens','Look sensitivity',15,200)+slider('fov','Field of view',60,100)+toggle('motion','Camera motion')+toggle('auto','Adaptive resolution')+toggle('fps','Performance counter')+toggle('touch','Touch controls')+(mobile?toggle('assist','Touch aim assist')+toggle('vibrate','Haptics'):'')+actions(btn('back','Done','primary')))
}
export function help(mobile){
 let list=mobile?[['Move / look','Left stick / drag right'],['Shoot','Hold fire and drag to aim'],['Scope','Tap crosshair'],['Medkit / drink','Cross / can'],['Weapon bar','Tap gun to pick a gun or knife'],['Dash / jump','Double chevron / up arrow']]:[['Move / jump','WASD / Space'],['Shoot / scope','Left / right mouse'],['Dash / throw frag','Shift / Q'],['Reload / swap','R / 1–4 or wheel'],['Medkit / boost drink','E / F'],['Scoreboard / menu','Tab / Esc']]
 return panel('Field manual',list.map(([a,b])=>'<div class="option">'+a+'<b>'+b+'</b></div>').join('')+'<p style="margin-top:16px">A medkit restores 65 HP. A boost lasts nine seconds and gives speed and healing. Firing cancels either action. Green pickups restore 48 HP and return after ten seconds.</p><p style="margin-top:10px">Enemies appear on radar when close or firing. Cyan rings mean spawn protection. Jump onto low crates to change your angle. Slot 4 equips the knife. Run faster and hold fire to slash within 2 m. Arsenal switches guns on each elimination and disables the knife and frags.</p>'+actions(btn('back','Got it','primary')))
}
