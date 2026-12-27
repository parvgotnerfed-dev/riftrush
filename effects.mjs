// Shared, cached alpha textures for WebGL billboards and the canvas renderer.
const cache={}
export function sprite(kind){
 if(cache[kind])return cache[kind]
 let el=document.createElement('canvas')
 el.width=el.height=192
 let c=el.getContext('2d')
 c.translate(96,96)
 function puff(x,y,r,colors){
  let grad=c.createRadialGradient(x,y,0,x,y,r)
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v))
  c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
 }
 if(kind==='flash'){
  puff(0,0,96,['#fffcdc','#ff9f2590','#ff45002c','#fd2d0000'])
  c.globalCompositeOperation='lighter'
  for(let i=0;i<11;i++){
   c.rotate(2.4)
   c.save();c.scale(.09+(i%3)*.09,.52+(i%5)*.11)
   puff(0,-33,58,['#fffcceec','#ffac316a','#fe460000'])
   c.restore()
  }
  puff(0,0,36,['white','#fffed2','#ffc74790','#ff5e0000'])
 }else{
  // Vary both density and heat across the cloud. Sample once per texture.
  const data=c.createImageData(192,192),pixels=data.data,grid=Float32Array.from({length:65536},Math.random)
  const smooth=t=>t*t*(3-2*t)
  function noise(x,y){
   let u=x|0,v=y|0,k=u+v*256,a=smooth(x-u),b=smooth(y-v)
   return (grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+256]*(1-a)+grid[k+257]*a)*b
  }
  for(let y=0,k=0;y<192;y++)for(let x=0;x<192;x++,k+=4){
   let radius=Math.hypot(x-96,y-96)/93
   if(radius>=1)continue
   let cloud=0
   for(let i=0,scale=1/38,weight=.46;i<5;i++,scale*=2,weight*=.57)
    cloud+=noise(x*scale+17*i,y*scale+13*i)*weight
   let density=Math.min(1,Math.max(0,(.8-radius+(cloud-.5)*.86)*3.4))
   let heat=Math.min(1,Math.max(0,(.79-radius*.65+(cloud-.5)*1.55)))
   if(kind==='fire'){
    pixels[k]=202+heat*115;pixels[k+1]=36+heat*211;pixels[k+2]=6+185*heat**3
   }else{
    pixels[k]=48+cloud*89;pixels[k+1]=43+cloud*76;pixels[k+2]=43+cloud*68
   }
   pixels[k+3]=255*density*smooth(Math.min(1,(1-radius)*3))
  }
  c.putImageData(data,0,0)
 }
 return cache[kind]=el
}
