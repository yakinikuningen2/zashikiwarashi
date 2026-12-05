import * as T from 'three';
import { Input } from './core/Input';
import { TouchControls } from './core/TouchControls';
import { CursorController } from './core/CursorController';
import { applyGraphicsQuality, type GraphicsQuality } from './rendering/GraphicsQuality';
import { PLAYER } from './core/playerConfig';
import { createHouse } from './world/HouseStage';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { PlayerController } from './characters/PlayerController';
import { FollowCamera } from './camera/FollowCamera';
import { NpcController } from './npc/NpcController';
import { StealthSystem } from './stealth/StealthSystem';
import { VisionVisualization } from './stealth/VisionVisualization';
import { ItemSystem } from './items/ItemSystem';
import { HouseActivities } from './world/HouseActivities';
import { createHouseTasks } from './tasks/HouseTasks';
import { TaskSystem } from './tasks/TaskSystem';
import { TaskUI } from './ui/TaskUI';
import { UI } from './ui/UI';
import './style.css';
import {AthleticMode} from './athletic/AthleticMode';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Missing app root');
try { boot(app); } catch (error) {
  const message = document.createElement('p'); message.className = 'error';
  message.textContent = `ゲームを起動できませんでした。WebGL 2対応のブラウザで開いてください。\n${String(error)}`; app.append(message);
}
function boot(root: HTMLElement) {
  root.dataset.controls = 'keyboard';
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.domElement.className = 'game'; renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('aria-label', '座敷童子の3Dゲーム画面');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
  renderer.setClearColor(0x9da68a); root.append(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color(0xaaa88a); scene.fog = new T.Fog(0xbfb99c, 13, 32);
  scene.add(new T.HemisphereLight(0xe7efd6, 0x877051, 2.1));
  const sunlight = new T.DirectionalLight(0xffdfaa, 3.0); sunlight.position.set(-6, 8, 4); sunlight.target.position.set(-2, 0, 0);
  sunlight.castShadow = true; sunlight.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); sunlight.shadow.camera.left = -9; sunlight.shadow.camera.right = 9;
  sunlight.shadow.camera.top = 9; sunlight.shadow.camera.bottom = -9; sunlight.shadow.camera.near = .5; sunlight.shadow.camera.far = 25;
  sunlight.shadow.normalBias = .004; sunlight.shadow.bias = -.00006; scene.add(sunlight, sunlight.target);
  const bounce = new T.DirectionalLight(0xf5dfba, .6); bounce.position.set(4, 5, -4); scene.add(bounce);
  const house = createHouse(); scene.add(house.group);
  const physics = new PhysicsWorld(house.colliders);
  const player = new PlayerController(physics, house.spawn); scene.add(player.visual.group);
  const camera = new FollowCamera(physics);
  const input = new Input(renderer.domElement);
  const cursor = new CursorController(renderer.domElement);
  const taskData = createHouseTasks();
  const items = new ItemSystem(taskData.items, physics, taskData.bounds); house.group.add(items.group);
  const activities = new HouseActivities(physics, house);
  const npcs = house.npcs.map(def => new NpcController(def, physics)); npcs.forEach(n => scene.add(n.visual.group));
  const vision = new VisionVisualization(physics, npcs, house.group, mobile ? 256 : 512);
  const stealth = new StealthSystem(physics, npcs, house.hidingSpots); scene.add(stealth.debug);
  const tasks = new TaskSystem([...taskData.definitions, ...activities.definitions], items, npcs, physics);
  let graphicsQuality: GraphicsQuality = mobile ? 'standard' : 'high';
  applyGraphicsQuality(renderer, sunlight, house.group, graphicsQuality);
  const ui = new UI(root, house, graphicsQuality);
  ui.onGraphicsChange = quality => { graphicsQuality = quality; applyGraphicsQuality(renderer, sunlight, house.group, quality); };
  const titleCamera = new T.PerspectiveCamera(52, window.innerWidth / window.innerHeight, .004, 45);
  const composeTitle = () => {
    const portrait = window.innerHeight > window.innerWidth;
    titleCamera.aspect = window.innerWidth / window.innerHeight; titleCamera.updateProjectionMatrix();
    titleCamera.position.copy(house.spawn).add(new T.Vector3(.85, portrait ? .35 : .34, portrait ? 1.4 : 1.15));
    titleCamera.lookAt(house.spawn.clone().add(new T.Vector3(portrait ? -.4 : -.36, .075, portrait ? -.12 : -.16)));
  };
  composeTitle();
  const taskUI = new TaskUI(root, tasks, physics);
  activities.onMessage = text => taskUI.message(text);
  const touch = new TouchControls(root, renderer.domElement, input);
  const athletic=new AthleticMode({root,renderer,input,cursor,touch,mobile,quality:()=>graphicsQuality,onTitle:()=>ui.onTitle()});
  ui.onAthletic=()=>athletic.select();
  let mode: 'intro' | 'play' | 'pause' | 'caught' | 'inspect' | 'tasks' = 'intro';
  const focusGameInput = () => { if (mode === 'play') renderer.domElement.focus({ preventScroll: true }); };
  root.querySelector('.quick-controls')!.addEventListener('click', focusGameInput);
  document.addEventListener('pointerlockchange', () => { if (cursor.locked) focusGameInput(); });
  let time = 0, accumulator = 0, previous = performance.now(), fps = 60, uiTimer = 0;
  const pause = () => {
    if(athletic.active){athletic.pause();return;}
    if (mode !== 'play') return;
    mode = 'pause'; touch.setEnabled(false); input.reset(true); cursor.release(); ui.showPause();
  };
  const play = () => {
    mode = 'play'; player.cancelClimbRequest(); input.reset(true); ui.hideOverlay(); touch.setEnabled(true); renderer.domElement.focus({ preventScroll: true });
    root.dataset.controls = 'keyboard';
    if (!touch.active) void cursor.capture();
  };
  const retry = (fresh = mode !== 'caught') => {
    activities.interrupt(); tasks.interrupt(); if (fresh) { tasks.reset(); items.reset(); } else items.recoverHeld(); taskUI.clear();
    player.carryRadius = 0; player.reset(house.spawn); npcs.forEach(n => n.reset()); stealth.reset(); camera.reset(); vision.invalidate(); time = 0; accumulator = 0; play(); };
  ui.onTitle = () => {
    tasks.reset(); items.reset(); taskUI.clear(); player.carryRadius = 0;
    mode = 'intro'; root.dataset.controls = 'keyboard'; touch.setEnabled(false); input.reset(); cursor.release(); player.reset(house.spawn); npcs.forEach(n => n.reset());
    stealth.reset(); camera.reset(); vision.invalidate(); time = 0; accumulator = 0; ui.showStart();
  };
  ui.onStart = play; ui.onRetry = () => retry();
  taskUI.onToggle = open => {
    if (open && mode === 'play') { mode = 'tasks'; input.reset(true); touch.setEnabled(false); cursor.release(); taskUI.show(true); }
    else if (!open && mode === 'tasks') { taskUI.show(false); play(); }
  };
  const toggleDebug = () => { stealth.debug.visible = !stealth.debug.visible; };
  ui.onPause = pause;
  const toggleCursor = () => {
    focusGameInput();
    if (cursor.locked) { cursor.release(); root.dataset.controls = 'mouse'; return; }
    const show = root.dataset.controls !== 'mouse';
    root.dataset.controls = show ? 'mouse' : 'keyboard';
    if (show) cursor.release(); else if (!touch.active) void cursor.capture();
  };
  ui.onCursor = toggleCursor;
  ui.onCloseInspection = play;
  ui.onVisionToggle = () => vision.toggle();
  ui.onDetectionChange = enabled => stealth.setDetectionPaused(enabled);
  cursor.onEscape = pause;
  // Global shortcuts remain available while keyboard focus is inside a menu.
  window.addEventListener('keydown', event => {
    if(athletic.active)return;
    // Space belongs to jumping during play, even if a HUD button still has focus.
    if (mode === 'play' && event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    if (mode === 'play' && event.code === 'KeyH') { event.preventDefault(); ui.showHelp(); }
    if (mode === 'play' && (event.code === 'KeyG' || event.code === 'F2')) { event.preventDefault(); ui.onDetectionChange(!stealth.detectionPaused); }
    if (mode === 'play' && event.code === 'KeyM') { event.preventDefault(); ui.toggleMap(); }
    if (mode === 'inspect' && event.code === 'KeyE') { event.preventDefault(); play(); }
    if (event.code === 'KeyT') { event.preventDefault(); taskUI.onToggle(mode !== 'tasks'); }
    if (event.code === 'Tab' && mode === 'play') { event.preventDefault(); toggleCursor(); }
    if (event.code === 'Escape') { event.preventDefault(); if (mode === 'tasks') taskUI.onToggle(false); else if (mode === 'play') pause(); else if (mode === 'pause' || mode === 'inspect') play(); }
  });
  window.addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  // Retry from an explicit canvas gesture if the browser initially refused capture.
  renderer.domElement.addEventListener('click', () => {
    if(athletic.active){athletic.capture();return;}
    if (mode !== 'play' || touch.active || cursor.locked) return;
    root.dataset.controls = 'keyboard'; void cursor.capture();
  });
  const resize = () => { renderer.setSize(window.innerWidth, window.innerHeight); camera.resize(window.innerWidth, window.innerHeight); composeTitle(); };
  window.addEventListener('resize', resize); resize();
  const nearby = () => house.inspectables.filter(i => i.position.distanceTo(player.position) <= i.radius).sort((a, b) => a.position.distanceTo(player.position) - b.position.distanceTo(player.position))[0];
  function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - previous) / 1000, .05); previous = now;
    if(athletic.active){accumulator=0;athletic.frame(dt);return;}
    fps = T.MathUtils.damp(fps, 1 / Math.max(dt, .001), 2, dt);
    if (input.take('F3')) toggleDebug();
    if (input.take('KeyV')) ui.onVisionToggle();
    input.setMouseLook(mode === 'play' && root.dataset.controls !== 'mouse' && !touch.active);
    const mouse = input.mouse();
    if (mode === 'play') {
      camera.rotate(mouse.x, mouse.y);
      const axes = input.cameraAxes(); camera.rotateKeys(axes.x, axes.y, dt);
      if (input.take('KeyQ')) camera.recenter(player.yaw);
      if (input.take('KeyF')) { items.interact(player); player.carryRadius = items.carryRadius; }
      if (input.take('KeyR')) player.requestClimb();
      if (input.take('KeyE') && player.grounded && !player.climbing && !activities.interact(player, !!items.held)) {
        const item = nearby();
        if (item) { mode = 'inspect'; touch.setEnabled(false); input.reset(true); cursor.release(); ui.showInspection(item.name, item.text); }
      }
      accumulator += dt;
      while (mode === 'play' && accumulator >= 1 / 120) {
        const step = 1 / 120; time += step;
        player.carryRadius = items.carryRadius; player.update(step, input, camera.yaw); items.update(player); activities.update(step, player); npcs.forEach(n => n.update(step, time)); tasks.update(step); stealth.update(step, player);
        accumulator -= step;
        if (stealth.caught) { mode = 'caught'; touch.setEnabled(false); input.reset(); cursor.release(); ui.showCaught(); accumulator = 0; break; }
      }
      if (player.position.y < -1) retry(false);
    } else accumulator = 0;
    player.carryRadius = items.carryRadius;
    player.render(dt, time); player.visual.pushPose(activities.push.pushing); camera.update(dt, player);
    if (mode === 'intro') player.visual.group.rotation.y = Math.atan2(titleCamera.position.x - player.position.x, titleCamera.position.z - player.position.z) - .15;
    // At extreme upward angles the camera approaches the body; keep the view clear.
    player.visual.group.visible = mode === 'intro' || camera.actualDistance > PLAYER.height * .95;
    // Keep the initial house alive visually without advancing its routines.
    if (mode === 'intro') npcs.forEach(n => n.update(0, time));
    vision.update(dt, player);
    uiTimer += dt;
    if (uiTimer > .08) {
      const climb = mode === 'play' ? player.climbCandidate() : null;
      const item = mode === 'play' ? nearby() : null;
      const carry = mode === 'play' ? items.hint(player) : '';
      const placing = items.held ? items.placement(player) : null;
      const destination = placing ? tasks.destinationHint(placing) : '';
      const activityHint = mode === 'play' ? activities.hint(player, !!items.held) : '';
      const useCarry = !!carry && !activityHint;
      const action = useCarry ? carry + (destination ? `（${destination}）` : '') : activityHint ? activityHint : climb ? `${climb.collider.id}によじ登る` : item ? `${item.name}を調べる` : '';
      ui.update(player, stealth, npcs, fps, camera.actualDistance, root.dataset.controls !== 'mouse', action, vision.enabled, useCarry ? 'F' : activityHint ? 'E' : climb ? 'R' : 'E', input.shortcutDiagnostics); touch.sync(player.crouched, useCarry ? { code: 'KeyF', label: items.held ? '置く' : '拾う' } : { code: 'KeyE', label: activityHint ? activities.push.canPush(player) ? '押す' : '窓を開ける' : '調べる' }); taskUI.update(); uiTimer = 0;
    }
    taskUI.render(dt, camera.camera, mode === 'play');
    vision.render(renderer, scene, mode === 'intro' ? titleCamera : camera.camera, mode !== 'intro');
  }
  // Read-only diagnostics for local browser verification; omitted from production.
  if (import.meta.env.DEV) Object.defineProperty(window, '__ZASHIKI__', { value: {
    snapshot: () => ({ athletic: athletic.active?athletic.snapshot():null, mode: athletic.active?'athletic':mode, time, activities: activities.snapshot(), vision: { enabled: vision.enabled }, graphics: { quality: graphicsQuality, antialias: renderer.getContext().getContextAttributes()?.antialias, pixelRatio: renderer.getPixelRatio(), shadowSize: sunlight.shadow.mapSize.x }, player: { position: player.position.toArray(), grounded: player.grounded, speed: player.speed, crouched: player.crouched, height: player.height, climbing: player.climbing }, camera: { position: camera.camera.position.toArray(), distance: camera.actualDistance, yaw: camera.yaw, pitch: camera.pitch }, input: { receivedShortcuts: input.shortcutDiagnostics, movement: input.movement(), running: input.down('ShiftLeft', 'ShiftRight') }, stealth: { suspicion: stealth.suspicion, detectionPaused: stealth.detectionPaused, visible: stealth.visible, hidden: stealth.hidingName }, npcs: npcs.map(n => ({ name: n.definition.name, position: n.position.toArray(), label: n.label, activity: n.activity, speed: n.speed, reacting: n.reacting, returning: n.returning })), tasks: tasks.rows(), held: items.held?.definition.id ?? null, items: items.items.map(i => ({ id: i.definition.id, status: i.status, moved: i.moved, position: i.mesh.position.toArray() })), colliders: house.colliders.length, meshes: renderer.info.render.calls })
  } });
  requestAnimationFrame(frame);
}
