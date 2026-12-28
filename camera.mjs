import {sin,cos,hypot,clamp,knife,dashCooldown} from './arena.mjs?v=12'

// Decay over the final part of the burst. Leave scoped aim undisturbed.
export function dashMotion(p,motion){
 const age=dashCooldown-p.dash
 if(!motion||!p.hp||age>=.32||p.aim)return 0
 const u=clamp((age-.055)/.265,0,1)
 const power=1-u*u*(3-2*u)
 return power*Math.min(1,(age+.016)/.046)
}
export function sideways(p){
 return (p.vx*cos(p.yaw)+p.vz*sin(p.yaw))/Math.max(1,hypot(p.vx,p.vz))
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

// Cycle frequency in strides per second. Each leg goes through one stance
// and one swing per cycle. Keep contact short when the player sprints.
export function cadence(speed){
 return speed<.12?0:Math.min(2.65,.84+speed*.183)
}
