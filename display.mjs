import * as T from './engine.js'
import {weapon,animateFinish} from './models.mjs?v=13'
import {skins} from './arena.mjs?v=12'
let renderer,frame,model

export function preview(el,w,skin,motion){
 if(!el?.isConnected)return
 cancelAnimationFrame(frame)
 if(model)model.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
 try{
  if(!renderer){
   renderer=new T.WebGLRenderer({antialias:true,alpha:true})
   renderer.setSize(660,170,false)
  }
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(10,660/170,.1,10)
  scene.add(new T.HemisphereLight('#ffffff','#ccd2f0',2))
  const sun=new T.DirectionalLight('#ffedcf',2.2)
  sun.position.set(-2,3,2);scene.add(sun)
  model=weapon(w,skin,false)
  const rear=w===4?.03:.30,end=-model.userData.end
  const pivot=new T.Group()
  model.position.set(0,w===4?.061:.031,(end-rear)*.5)
  pivot.add(model);scene.add(pivot)
  camera.position.z=Math.max(w===4?1.58:2.55,(rear+end)*1.72)
  el.hidden=false
  el.replaceChildren(renderer.domElement)
  el.setAttribute('aria-label',skins[skin]+' preview')
  let last=-100
  function render(ms){
   if(!el.isConnected)return
   if(motion)frame=requestAnimationFrame(render)
   if(ms-last<41)return
   last=ms
   const t=motion?ms*.001:0
   pivot.rotation.set(-.13,-Math.PI/2+.17+.25*Math.sin(t*.92),.04)
   animateFinish(model,t,!motion)
   renderer.render(scene,camera)
  }
  render(performance.now())
 }catch{el.hidden=true}
}
