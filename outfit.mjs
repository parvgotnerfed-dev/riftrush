// One sRGB material atlas, sampled by both the GPU and the software renderer.
// The rig still works with plain vertex colours if the image is unavailable.
import * as T from './engine.js'
let clothMap,rgba
if(typeof Image!=='undefined'){
 const img=new Image()
 img.src=new URL('./wardrobe.webp',import.meta.url).href
 try{
  await img.decode()
  clothMap=new T.CanvasTexture(img)
  clothMap.flipY=false
  clothMap.colorSpace=T.SRGBColorSpace
 }catch{}
}
export function pixels(map){
 if(!map||map!==clothMap)return
 if(!rgba){
  const canvas=document.createElement('canvas'),img=map.image
  canvas.width=img.width;canvas.height=img.height
  const c=canvas.getContext('2d')
  c.drawImage(img,0,0)
  rgba=c.getImageData(0,0,img.width,img.height)
 }
 return rgba
}
// Cross sections follow the cut of each garment. A ring holds a physical
// profile, its print area in the atlas and a local occlusion multiplier.
function fabric(parent,base,rows,n,tint,kind){
 const pos=[],tex=[],color=[],tri=[]
 const shade=new T.Color(clothMap?tint:base)
 rows.forEach(([y,w,d,z,v,cx,span,ao=1],j)=>{
  for(let i=0;i<n;i++){
   const angle=2*Math.PI*i/n,s=Math.sin(angle),c=Math.cos(angle)
   const ripple=Math.sin(angle*3+j*1.64)+.41*Math.cos(angle*7-j*.81)
   const r=1+(kind==='sleeve'?.032:.019)*ripple
   const seam=kind==='jacket'?Math.pow(Math.abs(c),6):0
   const height=y+(kind==='sleeve'?.018:.004)*Math.cos(angle*2-j*.9)
   pos.push(w*s*r,height,z+d*c*r)
   // Reserve the emblem and rear pockets for back-facing panels.
   let u=cx+span*s,t=v
   if(c<0&&kind==='jacket'&&cx<340&&v<158)t=172+(158-v)*.77
   if(c<0&&kind==='thigh'&&v<466)t=485+(466-v)*.42
   if(c<0&&kind==='waist'){u=cx+32+s*23;t=472+(v-372)*.44}
   tex.push(u/768,t/768)
   const k=ao*(.87+.13*Math.abs(c)+.035*ripple+.05*seam)
   color.push(shade.r*k,shade.g*k,shade.b*k)
   if(j){
    const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
    tri.push(a,b,a+n,b,b+n,a+n)
   }
  }
 })
 const geometry=new T.BufferGeometry()
 for(const [key,data,size] of [['position',pos,3],['uv',tex,2],['color',color,3]])
  geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(data),size))
 geometry.setIndex(tri)
 geometry.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:clothMap||null})
 const obj=new T.Mesh(geometry.toNonIndexed(),mat)
 parent.add(obj)
 return obj
}
export function jacket(body,ava,cloth){
 const w=ava?.18:.211,hem=ava?.095:-.016
 const rows=[
  [hem-.004,w*.84,.117,0,ava?328:348,.82],
  [hem+.006,w*.92,.128,0,ava?325:343],
  [hem+.05,w*.93,.13,0,ava?298:322],
  [hem+.067,w,.139,.001,ava?282:309],
  [hem+.087,w*1.012,.143,-.002,ava?264:299],
  [.218,w*.946,.127,.005,236,.85],
  [.249,w*.93,.13,.007,223],
  [.266,w*.946,.131,.004,211],
  [.284,w*.958,.134,.003,201,.89],
  [.326,w*.98,.151,-.008,172],
  [.377,w*1.04,.156,-.008,146],
  [.415,w*1.096,.149,0,124],
  [.455,w*1.144,.138,.003,103],
  [.493,w*1.12,.127,0,82],
  [.514,w*1.045,.114,-.005,72],
  [.536,w*.83,.104,-.013,58,.93],
  [.558,w*.56,.09,-.026,43,.8],
  [.569,.069,.067,-.029,35,.59],
  [.57,.01,.018,-.029,35,.51]
 ]
 return fabric(body,cloth,rows.map(([y,w,d,z,v,ao])=>[y,w,d,z,v,ava?195:574,
   v<65?49:v<96?71:v>249?77:ava?75:86,ao]),32,ava?'#ffe4ff':'#ffdfdf','jacket')
}
export function sleeves(upper,lower,ava,cloth){
 const points=ava?[[64,103,12],[120,87,13],[185,72,20],[241,55,21],[295,50,17],[326,47,16]]:
 [[65,484,12],[120,452,18],[185,438,24],[241,429,24],[295,426,21],[326,425,18]]
 function profile([y,r,v,ao]){
  let i=1
  while(i<points.length-1&&v>points[i][0])i++
  const [a,x,u]=points[i-1],[b,z,w]=points[i],f=(v-a)/(b-a)
  return [y,r,r*1.02,0,v,x+(z-x)*f,u+(w-u)*f,ao]
 }
 for(const [parent,rows] of [
  [upper,[[-.244,.005,66,.78],[-.215,.036,68],[-.148,.057,75],[0,.076,89],[.2,.077,103],[.35,.071,121],[.38,.074,127],[.55,.068,147],[.64,.065,158,.81],[.71,.069,165],[.8,.063,175],[.87,.067,182],[.96,.061,190],[1.02,.056,196],[1.125,.037,199,.72],[1.16,.005,202,.58]]],
  [lower,[[-.115,.006,175,.72],[-.06,.043,180],[.015,.056,190],[.143,.062,211],[.214,.065,222],[.31,.062,236,.82],[.37,.064,243],[.54,.054,270],[.62,.057,284],[.72,.05,304],[.77,.055,312],[.82,.047,325],[.91,.041,325,.7]]]
 ])fabric(parent,cloth,rows.map(profile),18,'#fff2ff','sleeve')
}
export function trousers(thigh,shin,ava,side,pants){
 const mid=ava?193:575
 const leg=(parent,type,rows)=>fabric(parent,pants,rows.map(([y,w,d,z,v,dx,span,ao])=>
  [y,w,d,z,v,mid+side*dx,span,ao]),20,ava?'#e1ebff':'#ffffff',type)
 leg(thigh,'thigh',[
  [-.481,.017,.023,0,587,46,19,.64],[-.468,.056,.061,0,579,46,21],
  [-.443,.065,.073,0,564,46,22],[-.403,.068,.072,-.003,549,46,22],
  [-.38,.072,.077,-.005,543,46,22],[-.362,.069,.077,-.004,535,46,22,.84],
  [-.318,.075,.084,-.002,526,44,23],[-.274,.078,.088,0,511,44,24],
  [-.203,.084,.098,.004,491,43,26],[-.134,.095,.109,.009,470,42,30],
  [-.089,.098,.121,.01,450,41,32],[-.035,.099,.127,.009,430,40,34],
  [.023,.097,.123,.006,407,39,33],[.061,.088,.113,.003,392,38,29,.86],
  [.092,.077,.094,0,379,37,26,.74],[.11,.03,.056,0,376,37,23,.51]
 ])
 leg(shin,'shin',[
  [-.367,.044,.054,0,755,46,19],[-.344,.05,.056,0,746,46,19],
  [-.323,.055,.06,0,731,46,19],[-.297,.052,.059,0,719,46,19,.78],
  [-.278,.056,.062,.003,705,46,19],[-.195,.061,.074,.016,675,46,19],
  [-.142,.067,.078,.017,651,46,19],[-.095,.068,.077,.013,623,46,19],
  [-.074,.063,.073,.006,608,46,19,.88],[-.053,.067,.071,.002,599,46,19],
  [-.018,.064,.074,-.001,581,46,19],[.014,.064,.072,-.004,564,46,19],
  [.046,.047,.054,-.007,555,46,19,.82],[.058,.008,.012,0,552,46,19,.55]
 ])
}
// One continuous waistband above the moving legs.
export function waist(parent,ava,pants){
 const mid=ava?193:575
 fabric(parent,pants,[
  [-.108,.07,.064,.002,458,mid,31,.62],
  [-.079,.148,.115,.003,449,mid,60,.88],
  [-.04,.179,.135,.004,435,mid,72],
  [.008,.185,.139,.004,413,mid,72],
  [.043,.18,.129,.004,395,mid,68],
  [.064,.169,.124,0,382,mid,62,.91],
  [.093,.157,.12,0,373,mid,58,.81],
  [.121,.143,.114,0,372,mid,58,.68],
  [.132,.104,.092,0,372,mid,50,.51]
 ],26,ava?'#e1ebff':'#ffffff','waist')
}
export function hood(parent){
 fabric(parent,'#803434',[
  [.344,.017,.015,.127,121,578,10,.58],
  [.364,.071,.034,.127,117,578,23,.8],
  [.409,.125,.063,.112,98,578,49],
  [.46,.148,.082,.098,81,578,63],
  [.48,.155,.082,.093,72,578,69,.81],
  [.493,.162,.089,.093,63,578,71],
  [.509,.156,.094,.083,53,578,72],
  [.522,.153,.096,.074,48,578,72,.75],
  [.534,.154,.098,.068,42,578,71],
  [.556,.141,.101,.051,31,578,66],
  [.58,.123,.095,.031,17,578,51],
  [.595,.09,.075,.023,11,578,39,.74],
  [.556,.084,.064,.017,21,578,39,.49]
 ],26,'#ffe4df','hood')
}
