import {maps,modes,levels,sights,skins,primaries,guns,family,colors,targets,rules,arena} from './arena.mjs?v=5'
const paths={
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
export function setup(c,host){
 let opt=(k,arr)=>'<select id="field-'+k+'" data-key="'+k+'">'+arr.map(([v,n])=>'<option value="'+v+'" '+(c[k]===v?'selected':'')+'>'+n+'</option>').join('')+'</select>'
 let teams=c.mode===1||c.mode===2
 let form=row('Play style','style',['Solo','Teams'],+teams,'style',(name,j)=>icon(j?'group':'rank')+name)
 form+='<label>Arena</label><div class="row maps">'+maps.map((v,j)=>'<button class="choice map '+(c.map===j?'selected':'')+'" data-do="map:'+j+'">'+thumbnail(j)+'<span>'+v+'</span></button>').join('')+'</div>'
 let field=(title,k,arr)=>'<div><label for="field-'+k+'">'+title+'</label>'+opt(k,arr)+'</div>'
 form+='<div class="grid">'+field('Rules','mode',(teams?[1,2]:[0,3]).map(j=>[j,modes[j]]))+field(host?'Bot fill':'Players','size',[...(host?[[0,'Off']]:[]),...[2,4,6,8].map(n=>[n,(host?'Fill to ':'')+(teams?n/2+' vs '+n/2:n+' total')])])+
  (host&&!c.size?'':field('Difficulty','diff',levels.map((v,j)=>[j,v])))+
  field('Target','length',targets[c.mode].map((n,j)=>[j,n+(c.mode===2?' sec':' pts')]))+'</div>'
 form+='<p class="brief">'+rules[c.mode]+'</p>'
 return panel(host?'Create room':'Play vs bots',form+actions(c.mode===3?'':btn('loadout','Loadout','alt','kit'),btn(host?'create':'start',host?'Create room':'Start match','primary','play')),true)
}
function gunIcon(w,color){
 let base=family[w],l=[155,124,162,183][base]
 return '<svg viewBox="0 0 216 75"><g fill="currentColor" transform="translate('+(190-l)/2+' 4)"><path d="M5 22h54l7-6h'+(l-65)+'v18H80l-20 7H34L8 55H2zm53 17h13l-7 25H48zM'+l+' 22h23v8h-23z"/><path fill="'+color+'" d="M50 21h21v12H50zm35 0h'+(l-95)+'v6H85z"/>'+(base===3?'<path d="M65 2h65v11H65zm25 9h8v10h-8z"/>':'<path d="M67 16V7h20v9h-5v-5H72v5z"/>')+(base===2?'<path d="M92 34h50v9H92z"/>':w===6?'<circle cx="92" cy="49" r="17"/>':'<path d="M80 32h16l6 30H86z"/>')+'</g></svg>'
}
export function loadout(person,slot){
 let current=person[slot],gun=guns[current],color=colors[person.skin],level=lv(person.xp)
 let slots='<div class="row slots">'+['kit','second'].map((k,j)=>btn('slot:'+k,'<small>Weapon '+(j+1)+'</small>'+guns[person[k]].name,'choice '+(slot===k?'selected':''))).join('')+'<div class="choice fixed"><small>3 · Pistol</small>'+guns[4].name+'</div></div>'
 return panel('Loadout',slots+'<div class="weapons">'+primaries.map(w=>'<button data-do="kit:'+w+'" class="choice gun '+(w===current?'selected':'')+'">'+gunIcon(w,color)+guns[w].name+'<small>'+guns[w].type+'</small></button>').join('')+'</div><p style="margin-top:14px">'+gun.name+' &nbsp; / &nbsp; '+gun.dmg+(gun.pellets>1?' × '+gun.pellets:'')+' damage &nbsp; · &nbsp; '+gun.mag+' rounds &nbsp; · &nbsp; '+gun.reload+'s reload &nbsp; · &nbsp; '+gun.range+'m optimal</p>'+
 row('Optic','optic',sights,person.optic,'',v=>v==='Reflex'&&family[current]===3?'Stock 4×':v)+
 '<label>Finish &nbsp; / &nbsp; '+skins[person.skin]+'</label><div class="row">'+colors.map((c,j)=>btn('skin:'+j,'<i style="display:block;background:'+c+'" class="swatch"></i>'+(j>level?'<small>LV '+j+'</small>':''),'choice '+(j>level?'locked':'')+(j===person.skin?'selected':''),'','aria-label="'+skins[j]+'"')).join('')+'</div>'+actions(btn('back','Done','primary')),true)
}
export function options(o,mobile){
 let slider=(k,title,min,max)=>'<div class="option"><div>'+title+' &nbsp; <b>'+o[k]+'</b></div><input aria-label="'+title+'" data-opt="'+k+'" type="range" min="'+min+'" max="'+max+'" value="'+o[k]+'"></div>'
 let toggle=(k,title)=>'<div class="option">'+title+btn('toggle:'+k,o[k]?'On':'Off','choice '+(o[k]?'selected':''))+'</div>'
 let tools=actions(btn('help','Controls','alt','help'),btn('full','Fullscreen','alt','full'),btn('volume',o.muted?'Unmute':'Mute','alt',o.muted?'mute':'volume'))
 return panel('Settings',tools+slider('volume','Master volume',0,100)+toggle('music','Soundtrack')+slider('sens','Look sensitivity',15,200)+slider('fov','Field of view',60,100)+toggle('motion','Camera motion')+toggle('auto','Adaptive resolution')+toggle('fps','Performance counter')+toggle('touch','Touch controls')+(mobile?toggle('assist','Touch aim assist')+toggle('vibrate','Haptics'):'')+actions(btn('back','Done','primary')))
}
export function help(mobile){
 let list=mobile?[['Move / look','Left stick / drag right'],['Shoot','Hold fire and drag to aim'],['Scope','Tap crosshair'],['Medkit / drink','Cross / can'],['Weapon bar','Switch gun / reload / frag'],['Dash / jump','Double chevron / up arrow']]:[['Move / jump','WASD / Space'],['Shoot / scope','Left / right mouse'],['Dash / throw frag','Shift / Q'],['Reload / swap','R / 1, 2, 3 or wheel'],['Medkit / boost drink','E / F'],['Scoreboard / menu','Tab / Esc']]
 return panel('Field manual',list.map(([a,b])=>'<div class="option">'+a+'<b>'+b+'</b></div>').join('')+'<p style="margin-top:16px">A medkit restores 65 HP. A boost lasts nine seconds and gives speed and healing. Firing cancels either action. Green pickups restore 48 HP and return after ten seconds.</p><p style="margin-top:10px">Enemies appear on radar when close or firing. Cyan rings mean spawn protection. Jump onto low crates to change your angle. Carry two weapons and a USP .45. Arsenal switches guns on each elimination and disables frags.</p>'+actions(btn('back','Got it','primary')))
}
