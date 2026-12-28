import * as T from './engine.js'

// Object-space lacquer. Keep the sights, glass, fasteners and hands clear.
// All six patterns share one program, including in the loadout viewer.
const lacquer=`
uniform float clockTime, finishId, impulse, charge;
uniform vec3 accent, secondary;
varying vec3 localPoint;
varying float enamel;
float lineAt(float x,float w){
 return 1.-smoothstep(w*.25,w+fwidth(x)*.5,abs(x));
}
vec3 finishLight(vec3 surface,vec3 N,vec3 V){
 vec3 p=localPoint;
 float x=-p.z*9.+p.x*3.6, y=p.y*32.+p.x*8.;
 float t=clockTime;
 float phase=x-.82*t;
 float rim=pow(1.-abs(clamp(dot(N,V),-1.,1.)),3.);
 float glint=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.53,.83,.31)))),14.);
 float line=0., fill=0., blend=0.;
 if(finishId<.5){
   // Signal: nested chevrons chase an amber sweep.
   float q=fract(x*2.8-abs(y)*.94-.66*t);
   float beam=pow(.5+.5*cos(phase*2.7),4.);
   line=lineAt(q-.46,.10)*(.36+beam);
   fill=smoothstep(.55,.62,q)*(1.-smoothstep(.81,.85,q))*.34+.27*beam;
   blend=beam;
 }else if(finishId<1.5){
   // Icebreaker: shifting light travels across fixed crystal facets.
   vec2 a=vec2(x*3.9+y*1.2,y*2.);
   vec2 b=fract(a);
   float v=b.x+b.y-1.;
   float cell=dot(floor(a),vec2(5.13,2.37))+step(0.,v)*2.;
   float shine=.5+.5*sin(cell+t*1.6);
   line=(lineAt(v,.064)+lineAt(b.y-.045,.051))*(.25+shine);
   fill=.12+.65*shine*shine;
   blend=shine;
 }else if(finishId<2.5){
   // Volt: forked electric arcs, with a slower travelling crest.
   float a=1.3*t+x*4.;
   float bolt=y-.32*sin(a)-.125*sin(5.*a)-.055*sin(a*13.);
   line=lineAt(bolt,.134)+.63*lineAt(bolt+.42*sin(x*8.-t*3.),.064);
   fill=.14+.42*exp(-2.*abs(bolt));
   blend=.5+.5*cos(x*7.-t*5.);
 }else if(finishId<3.5){
   // Orchid: interference ribbons shift from violet to rose.
   float a=sin(3.4*x+y*2.-1.6*t)+sin(y*3.-x*1.6+t);
   line=lineAt(a,.15)+.55*lineAt(a-.46,.12);
   fill=.32+.32*cos(a*2.);
   blend=.5+.5*sin(x*3.+y+t);
 }else if(finishId<4.5){
   // Gold rush: molten veins and a polished reflection.
   float vein=sin(x*7.+y*4.+1.1*sin(4.*x-y*6.+t)+.46*cos(y*11.+x));
   float shine=pow(.5+.5*cos(phase*3.+y),10.);
   line=lineAt(vein,.22)*.85+shine*.84;
   fill=.32+.18*vein;
   blend=shine;
 }else{
   // Carbon: alternating warp and weft under a moving blue highlight.
   vec2 a=vec2(x*10.+y*4.,x*10.-y*4.);
   float weave=mod(floor(a.x)+floor(a.y),2.);
   float thread=mix(fract(a.x),fract(a.y),weave);
   float scan=pow(.5+.5*sin(phase*3.6+y*1.1),9.);
   fill=.04+.32*sin(3.14159*thread)*(.25+scan);
   line=.14*weave+scan*.76;
   blend=scan;
 }
 vec3 dye=mix(accent,secondary,blend);
 float wave=impulse*(.4+.6*cos(x*4.+impulse*6.))+charge*(.4+.6*sin(x*3.+charge*13.));
 vec3 coat=surface*(.52+.24*fill)+dye*(fill+.6*line+wave*.52)
    +vec3(.98,.96,.92)*(glint*.45+.08*rim+line*.12+wave*.09);
 return mix(surface*(.89+rim*.27)+vec3(.16*glint),coat,enamel);
}
`
export function coatGun(g,skin,trim,metal){
 const uniforms={
  clockTime:{value:0},finishId:{value:skin},charge:{value:0},impulse:{value:0},
  accent:{value:new T.Color(trim)},
  secondary:{value:new T.Color(['#ffb328','#2e83ef','#edffba','#fb409c','#fff6af','#5ddfff'][skin])}
 }
 const shell=g.children.find(m=>m.material?.isMeshLambertMaterial)
 const rgb=shell.geometry.attributes.color,mask=new Float32Array(rgb.count)
 const colors=[metal,'#363d40','#684836','#43494c','#454c34',trim].map(c=>new T.Color(c))
 for(let i=0;i<rgb.count;i++){
  const j=colors.findIndex(c=>Math.abs(rgb.getX(i)-c.r)+Math.abs(rgb.getY(i)-c.g)+Math.abs(rgb.getZ(i)-c.b)<.0001)
  mask[i]=j<0?0:j===3?.54:1
 }
 shell.geometry.setAttribute('coat',new T.BufferAttribute(mask,1))
 shell.material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='attribute float coat; varying float enamel; varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;enamel=coat;')
  s.fragmentShader=lacquer+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=finishLight(outgoingLight,normal,normalize(vViewPosition));\n#include <opaque_fragment>')
 }
 const stripe=g.children.find(m=>m.material?.isMeshBasicMaterial)
 g.userData.inlay={uniforms,stripe}
}
export function animateFinish(model,t,reduced=false,shot=0,kill=0){
 const effect=model.userData.inlay
 if(!effect)return
 const {uniforms:u,stripe}=effect
 u.clockTime.value=reduced?0:t
 u.impulse.value=reduced?0:Math.min(1,shot)
 u.charge.value=reduced?0:kill
 stripe.material.color.setScalar(reduced?.9:.8+.32*Math.sin(t*3)+.55*shot+kill)
}
