import * as T from 'three';
import { VisionVisualization } from '../src/stealth/VisionVisualization';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { NpcController } from '../src/npc/NpcController';

export function checkVisionPixels(overlap = false) {
    const stage = new T.Group(), scene = new T.Scene(); scene.background = new T.Color(0x333333); scene.add(stage);
    const floor = new T.Mesh(new T.BoxGeometry(8, .1, 8), new T.MeshBasicMaterial({ color: 0x888888 })); floor.position.set(0, -.05, 2); stage.add(floor);
    const wall = new T.Mesh(new T.BoxGeometry(4, 2, .12), new T.MeshBasicMaterial({ color: 0x777777 })); wall.position.set(0, 1, 2.1); stage.add(wall);
    const physics = new PhysicsWorld([]);
    const npc = new NpcController({ name: 'test', color: 0x888888, speed: .4, route: [{ position: new T.Vector3(), action: 'idle', duration: 999, facing: 0, label: 'idle' }] }, physics); npc.update(0, 0);
    const npcs = [npc];
    if (overlap) {
      const second = new NpcController({ name:'overlap', color:0x888888, speed:.4, route:[{position:new T.Vector3(),action:'idle',duration:999,facing:.6,label:'idle'}]}, physics);second.update(0,0);npcs.push(second);
    }
    const vision = new VisionVisualization(physics, npcs, stage, 256);
    const player = { position: new T.Vector3(0, 0, -1), height: .1, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false };
    vision.update(1 / 60, player);
    const camera = new T.OrthographicCamera(-3, 3, 3, -3, .1, 20); camera.position.set(0, 8, 2); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 2); camera.updateMatrixWorld(true);
    const renderer = new T.WebGLRenderer(); renderer.setSize(128, 128); const target = new T.WebGLRenderTarget(128, 128); renderer.setRenderTarget(target);
    const get = (point: T.Vector3) => { const p = point.clone().project(camera); const data = new Uint8Array(4); renderer.readRenderTargetPixels(target, Math.floor((p.x * .5 + .5) * 128), Math.floor((p.y * .5 + .5) * 128), 1, 1, data); return Array.from(data).slice(0, 3); };
    const front = new T.Vector3(0, .001, 1.8), behind = new T.Vector3(0, .001, 3.4);
    vision.toggle(); vision.render(renderer, scene, camera); const baseFront = get(front), baseBehind = get(behind);
    vision.toggle(); vision.update(1 / 60, player); vision.render(renderer, scene, camera); const tintedFront = get(front), tintedBehind = get(behind);
    const outside = get(new T.Vector3(-2.7,.001,1.8));
    const row = Array.from({length:120},(_,i)=>get(new T.Vector3(-2.8 + i*5.6/119,.001,1.8)));
    player.position.set(-1.2,0,1.8);for(let i=0;i<40;i++)vision.update(1/60,player);vision.render(renderer,scene,camera);
    const alertFront=get(front),alertBehind=get(behind),alerts=vision.views.map(view=>view.alert.value);
    vision.toggle();vision.render(renderer,scene,camera);const offAgain=get(front);
    renderer.dispose(); target.dispose();
    return { baseFront, baseBehind, tintedFront, tintedBehind, outside, row, alertFront, alertBehind, alerts, offAgain };
}
