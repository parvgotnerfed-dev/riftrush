import * as T from './engine.js'
import {mesh,flat} from './geometry.mjs?v=12'

// The sky atlas stores optical coverage, sunlit density and high cloud
// separately. Re-light the same volume for each location in one draw.
const atlas=new Image()
atlas.src=new URL('./clouds.webp',import.meta.url).href
export function atmosphere(scene,id){
 const night=id===1,ice=id===2
 const texture=new T.CanvasTexture(atlas)
 texture.anisotropy=1
 if(!atlas.complete)atlas.addEventListener('load',()=>{texture.needsUpdate=true},{once:true})
 const mat=flat('white',{map:texture,side:T.BackSide,fog:false,depthWrite:false})
 const wind={value:0}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wind,night:{value:+night},ice:{value:+ice},sunDir:{value:new T.Vector3(-.74,.48,-.47).normalize()}})
  s.vertexShader='varying vec3 ray;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nray = position;')
  s.fragmentShader=`
  uniform vec3 sunDir;
  uniform float wind,night,ice;
  varying vec3 ray;
  float hash21(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  `+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 dir=normalize(ray);
   float elev=max(0.,dir.y);
   float d=length(dir-sunDir);
   float haze=exp(-4.1*elev);
   vec3 high=mix(vec3(.026,.178,.44),vec3(.065,.18,.35),ice);
   vec3 low=mix(vec3(1.,.85,.64),vec3(.79,.91,1.),ice);
   vec3 sky=mix(high,low,haze)+vec3(.0,.08,.15)*sin(3.14*elev);
   vec2 uv=vMapUv;
   vec3 texel=textureGrad(map,vec2(fract(uv.x+wind),uv.y),dFdx(uv),dFdy(uv)).rgb;
   float cover=smoothstep(.045,.18,elev)*(1.-smoothstep(.90,1.,elev));
   cover*=.18+.82*smoothstep(.035,.23,d);
   float opacity=clamp(texel.r*cover,0.,1.);
   float halo=exp(-5.*d);
   vec3 light=vec3(1.,.81,.49);
   vec3 shade=vec3(.235,.32,.42);
   vec3 lit=vec3(.65,.59,.49);
   float disc=1.-smoothstep(.013,.016,d);
   if(night>.5){
    sky=mix(vec3(.004,.006,.034),vec3(.26,.074,.27),haze);
    vec2 p=uv*vec2(1150.,305.);
    float h=hash21(floor(p));
    sky+=step(.987,h)*(1.-smoothstep(.0,.32,length(fract(p)-.5)))*cover*vec3(.48,.6,.89);
    light=vec3(.46,.69,1.);
    shade=vec3(.025,.019,.067);
    lit=vec3(.072,.068,.128);
    disc=(1.-smoothstep(.029,.031,d))*(.78+.16*hash21(floor(uv*1300.)));
   }
   sky+=light*(halo*.22+exp(-19.*d)*.23+exp(-70.*d)*.63)*(1.-night*.75);
   sky+=light*disc*(2.6-1.21*night);
   sky+=texel.b*vec3(.44,.45,.49)*cover*(1.-night*.91);
   vec3 cloud=shade*opacity+texel.g*cover*(lit+light*halo*(.52-night*.3));
   diffuseColor.rgb=sky*(1.-opacity)+cloud;
  `)
 }
 const dome=mesh(scene,new T.SphereGeometry(292,72,28,0,Math.PI*2,0,Math.PI*.53),mat)
 dome.renderOrder=-5
 let elapsed=0
 return (cam,dt,motion)=>{
  dome.position.copy(cam.position);dome.updateMatrix()
  if(motion)elapsed+=dt
  wind.value=(elapsed*.00056)%1
 }
}
