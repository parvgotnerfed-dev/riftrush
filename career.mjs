import {clamp,guns,skins} from './arena.mjs?v=12'

export const ranks=['Bronze','Silver','Gold','Platinum','Diamond','Master','Apex']
export const thresholds=[0,3,9,18,32,50]
export const rankIndex=p=>clamp(Math.floor(p.rating/100),0,ranks.length-1)
export const rankName=p=>p.rated?ranks[rankIndex(p)]:'Unranked'
export const unlocked=(p,w,j)=>p.mastery[w]>=thresholds[j]||j<=p.legacy
export const countSkins=p=>guns.reduce((sum,_,w)=>sum+skins.filter((_,j)=>unlocked(p,w,j)).length,0)

export function initCareer(p){
 // Carry forward the old global finishes and any previously earned XP tiers.
 if(!Array.isArray(p.mastery))p.legacy=p.matches||p.xp||p.skin?Math.min(5,Math.max(p.skin,1+Math.floor(p.xp/500))):0
 p.mastery=guns.map((_,w)=>p.mastery?.[w]||0)
 p.finishes=guns.map((_,w)=>p.finishes?.[w]??p.skin??0)
 p.rating??=0;p.rated??=0;p.peak??=0
}
export function award(p,g,runner,tally,privateRoom){
 const unlockedNow=[]
 for(let w=0;w<guns.length;w++){
  if(!tally[w])continue
  let before=p.mastery[w]
  p.mastery[w]+=tally[w]
  thresholds.forEach((n,j)=>{
   if(j>p.legacy&&before<n&&n<=p.mastery[w])unlockedNow.push(guns[w].name+' · '+skins[j])
  })
 }
 if(privateRoom)return {unlockedNow}
 const old=p.rating,diff=g.config.diff
 const win=g.winner===(g.team?runner.team:runner.id)
 const outcome=win?18:g.winner===-1?0:-12
 const contribution=clamp(runner.k*3-runner.d*2+runner.heads+Math.floor(runner.damage/300)+Math.floor((runner.hold||0)/180),-12,22)
 const points=outcome+contribution+diff*3-Math.floor(old/70)
 // Inactive teammates cannot farm rating from their squad's wins.
 const change=runner.damage||runner.hold?Math.round(points*(points>0?[.75,1,1.2,1.4][diff]:1)):-12
 p.rating=Math.max(0,old+change);p.rated++;p.peak=Math.max(p.peak,p.rating)
 return {unlockedNow,change:p.rating-old}
}
