import * as T from './engine.js'
import {builder,group} from './geometry.mjs?v=12'

// A fabric shell with rounded gussets. Rings shrink at the ends of the
// pouch, while a little slack along the long panels catches the light.
function shell(w,h,d,n=24){
 const geo=new T.SphereGeometry(1,n,12),p=geo.attributes.position
 const curve=x=>Math.sign(x)*Math.pow(Math.abs(x),.53)
 for(let i=0;i<p.count;i++){
  const x=curve(p.getX(i)),y=curve(p.getY(i)),z=curve(p.getZ(i))
  const crease=.028*Math.sin(x*11+y*3)*Math.abs(x)
  p.setXYZ(i,x*w,y*h,z*d*(1+crease))
 }
 geo.computeVertexNormals()
 return geo
}
export function aidStation(){
 const root=group(),pad=builder(group(root),0,false,true)
 pad.tube('#20313b',0,0,0,.8,.105,36,0,0,0,.86)
 pad.tube('#43ebcb',0,.06,0,.746,.027,36,0,0,0,.755,true)
 pad.tube('#182b31',0,.078,0,.66,.022,36)
 pad.tube('#28454b',0,.093,0,.55,.014,36)
 pad.finish()
 const bag=group(root,0,.64),b=builder(bag,0,false,true)
 const web='#19373b',zip='#a6b6ab',trim='#15b39e'
 b.put(shell(.48,.283,.215),'#12675e',0,0,0)
 b.put(shell(.487,.29,.029),web,0,0,0)
 b.put(shell(.49,.292,.009),zip,0,0,0)
 for(const s of [-1,1]){
  b.put(shell(.37,.211,.083),web,0,-.012,s*.157)
  b.put(shell(.36,.201,.087),trim,0,-.012,s*.162)
  b.put(shell(.35,.191,.085),'#188376',0,-.012,s*.171)
  b.tube(web,s*.411,0,0,.075,.32,12,0,0,0,.082)
  for(const y of [-.11,.11])b.tube('#385052',s*.412,y,0,.085,.039,12)
  b.put(shell(.039,.064,.052,12),web,s*.17,.26,0)
  b.put(shell(.038,.153,.012,12),web,s*.258,-.01,s*.228)
  b.put(shell(.034,.045,.015,12),zip,s*.258,.022,s*.237)
  b.put(shell(.023,.029,.014,12),web,s*.258,.022,s*.241)
  b.put(shell(.146,.146,.014),'#134840',0,-.01,s*.253)
  b.put(shell(.138,.138,.013),'#f2f5e4',0,-.01,s*.26)
  b.put(shell(.044,.111,.008),'#008778',0,-.01,s*.273)
  b.put(shell(.111,.044,.009),'#008778',0,-.01,s*.273)
  b.put(shell(.016,.057,.013,12),'#ffb651',s*.047,.265,s*.055,0,0,s*.46)
 }
 // An arched carry loop with a wrapped grip.
 for(let j=0;j<12;j++){
  const a=(j+.5)*Math.PI/12
  b.tube(j<2||j>9?web:'#29383c',.17*Math.cos(a),.278+.134*Math.sin(a),0,.026,.057,10,0,0,Math.atan2(.17*Math.sin(a),.134*Math.cos(a)))
 }
 b.finish()
 return root
}
