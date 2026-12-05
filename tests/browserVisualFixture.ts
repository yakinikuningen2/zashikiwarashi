import * as T from 'three';
import {CharacterVisual} from '../src/characters/CharacterVisual';
import {createHouse} from '../src/world/HouseStage';
let renderer: T.WebGLRenderer | null = null;
function preview() {
  renderer?.dispose();document.querySelector('#visual-preview')?.remove();
  renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const canvas=renderer.domElement;canvas.id='visual-preview';canvas.style.cssText='position:fixed;inset:0;z-index:999;';document.body.append(canvas);
  const scene=new T.Scene();scene.background=new T.Color(0xded8bf);scene.add(new T.HemisphereLight(0xf4edda,0x806d55,2.3));const light=new T.DirectionalLight(0xffdfae,2.6);light.position.set(-2,5,4);scene.add(light);
  return {renderer,scene};
}
export function previewCharacter(angle:number,crouch=false) {
  const {renderer,scene}=preview(),visual=new CharacterVisual(true,0xa84f43);scene.add(visual.group);
  for(let i=0;i<40;i++)visual.animate(1/60,0,crouch,true,false,'idle',0);
  const floor=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshStandardMaterial({color:0xc3b28a,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.0002;scene.add(floor);
  const camera=new T.PerspectiveCamera(34,innerWidth/innerHeight,.001,10);camera.position.set(Math.sin(angle)*.235,.100,Math.cos(angle)*.235);camera.lookAt(0,crouch?.036:.058,0);renderer.render(scene,camera);
}
export function previewEntrance() {
  const {renderer,scene}=preview(),house=createHouse();scene.add(house.group);const visual=new CharacterVisual(true,0xa84f43);visual.group.position.set(.20,.017,5.22);visual.group.rotation.y=Math.PI;scene.add(visual.group);
  const camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.01,35);camera.position.set(-.28,1.42,5.20);camera.lookAt(.12,.78,6.55);renderer.render(scene,camera);
}

export function previewToilet(view:'door'|'inside'|'paper') {
  const {renderer,scene}=preview();scene.add(createHouse().group);
  const camera=new T.PerspectiveCamera(view==='paper'?48:70,innerWidth/innerHeight,.005,35);
  if(view==='paper'){camera.position.set(.14,.74,-5.79);camera.lookAt(.62,.50,-6.15);}
  else if(view==='inside'){camera.position.set(.30,1.20,-5.8);camera.lookAt(-.20,1.0,-4.7);}
  else{camera.position.set(.30,1.20,-3.45);camera.lookAt(-.15,1.0,-5.08);}
  renderer.render(scene,camera);
}
