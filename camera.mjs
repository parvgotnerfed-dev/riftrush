import {cast,ray,sin,cos,hypot,clamp,knife} from './arena.mjs?v=8'

// A padded cast prevents the shoulder camera crossing a corner. Pull in
// immediately, ease back out, and switch to eye level in a tight space.
export function shoulder(g,p,state,dt,enabled){
 if(!enabled||p.aim&&!p.use||!p.hp){state.boom=0;return null}
 const s=sin(p.yaw),c=cos(p.yaw),v=sin(p.pitch),h=cos(p.pitch)
 const back=2.26*h+.43*v,dx=.6*c-back*s,dy=.43*h-2.26*v,dz=.6*s+back*c
 const length=hypot(dx,dy,dz),eye=p.y+1.55
 const available=cast(g.world,p.x,eye,p.z,dx/length,dy/length,dz/length,length,.17)
 const safe=Math.max(0,Math.min(available-.055,dy<0?(eye-.16)*length/-dy:length))
 state.boom=Math.min(safe,(state.boom??length)+dt*11)
 const f=clamp(state.boom/length,0,1)
 if(state.boom<.87)return null
 const target=ray(g.world,p,g.players,p.yaw,p.pitch).end
 return {x:p.x+dx*f,y:eye+dy*f,z:p.z+dz*f,target}
}

export function gestures(p){
 const age=12-p.grenade
 return {
  toss:age>=0&&age<.4?Math.max(.001,age/.4):0,
  swap:p.drawTime>0?sin(Math.PI*p.drawTime/.23):0,
  kick:p.weapon!==knife?clamp(1-p.sinceShot/.12,0,1):0,
  slash:p.weapon===knife&&p.sinceShot<.34?sin(Math.PI*p.sinceShot/.34):0,
  head:!!p.headFall
 }
}
