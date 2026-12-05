import * as T from 'three';
import { PLAYER } from '../core/playerConfig';
import { createFringeGeometry, createHairGeometry } from './CharacterHair';
export class CharacterVisual {
  readonly group = new T.Group();
  readonly body = new T.Group();
  private leftArm = new T.Group();
  private rightArm = new T.Group();
  private leftLeg = new T.Group();
  private rightLeg = new T.Group();
  private head = new T.Group();
  private phase = 0;
  private footOffset = 0;
  constructor(public readonly small: boolean, color: number, hairStyle: 'short' | 'tied' = 'short') {
    const mat = (c: number) => new T.MeshStandardMaterial({ color: c, roughness: .86 });
    const skin = mat(0xe7ba91), hair = mat(0x302c2a), cloth = mat(color), cream = mat(0xe9dac0), dark = mat(0x434b49);
    const add = (parent: T.Group, geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
      const m = new T.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    this.group.add(this.body);
    const torso = add(this.body, new T.CylinderGeometry(.135, small ? .18 : .12, small ? .36 : .27, 20), cloth, 0, small ? .39 : .455, 0); torso.scale.z = .68;
    if (small) {
      add(this.body, new T.BoxGeometry(.26, .065, .18), mat(0xdbc699), 0, .38, .01);
      const collar = add(this.body, new T.BoxGeometry(.034, .23, .012), cream, -.015, .51, .10); collar.rotation.z = -.5;
      const collar2 = add(this.body, new T.BoxGeometry(.028, .20, .012), cream, .02, .52, .099); collar2.rotation.z = .5;
      add(this.body, new T.BoxGeometry(.12, .09, .07), mat(0xcab280), 0, .38, -.13);
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4; const blossom = add(this.body, new T.SphereGeometry(.017, 16, 12), cream, Math.sin(a) * .12, .24 + (i % 3) * .04, .105); blossom.scale.z = .18;
      }
    }
    if (!small) {
      const trousers = new T.Group(); trousers.name = 'ズボン'; this.body.add(trousers);
      add(trousers, new T.CylinderGeometry(.12, .12, .12, 24), dark, 0, .29, 0).scale.z = .72;
      add(trousers, new T.CylinderGeometry(.123, .123, .023, 24), mat(0x63544a), 0, .34, 0).scale.z = .72;
    }
    for (const [pivot, side] of [[this.leftLeg, -1], [this.rightLeg, 1]] as const) {
      pivot.position.set(side * .068, .23, 0); this.body.add(pivot);
      const leg = add(pivot, new T.CylinderGeometry(small ? .043 : .054, small ? .035 : .040, .19, 20), small ? cream : dark, 0, -.09, 0);
      if (!small) leg.name = 'ズボンの脚';
      add(pivot, new T.SphereGeometry(.052, 16, 12), small ? mat(0x855d42) : dark, 0, -.19, .025).scale.set(.8, .4, 1.4);
    }
    for (const [pivot, side] of [[this.leftArm, -1], [this.rightArm, 1]] as const) {
      pivot.position.set(side * .15, .53, 0); this.body.add(pivot);
      const sleeve = add(pivot, new T.CylinderGeometry(.061, small ? .084 : .048, .21, 16), cloth, side * .018, -.08, 0); sleeve.scale.z = small ? 1.15 : 1;
      add(pivot, new T.SphereGeometry(.037, 16, 12), skin, side * .025, -.20, .018);
    }
    this.head.name = '頭'; this.head.position.y = .66; this.body.add(this.head);
    const head = add(this.head, new T.SphereGeometry(.14, 32, 24), skin, 0, .025, .01); head.name = '顔'; head.scale.set(.88, 1, .88);
    // Preserve the original cap, five bangs, side locks and ornament; close the cap into the scalp.
    const cap = add(this.head, createHairGeometry(small), hair, 0, 0, 0); cap.name = '髪';
    if (small) {
      for (const side of [-1, 1]) {
        const lock = add(this.head, new T.SphereGeometry(.073, 20, 16), hair, side * .10, -.006, -.02); lock.scale.set(.50, 1.2, .95); lock.name = '横髪';
      }
      for (let i = -2; i <= 2; i++) {
        const fringe = add(this.head, createFringeGeometry(i * .037, .067 + (i % 2) * .008), hair, i * .037, .065, 0); fringe.name = '前髪';
      }
      const ornament = add(this.head, new T.SphereGeometry(.025, 16, 12), mat(0xc88665), -.12, .095, .03); ornament.name = '髪飾り';
    } else {
      const adultHair = new T.Group(); adultHair.name = hairStyle === 'tied' ? '人間の髪・ひとつ結び' : '人間の髪・短髪'; this.head.add(adultHair);
      const fringe = add(adultHair, new T.SphereGeometry(.09, 24, 16), hair, -.025, .090, .082); fringe.scale.set(1.12, .30, .52); fringe.rotation.z = .18;
      for (const side of [-1, 1]) add(adultHair, new T.SphereGeometry(.055, 20, 16), hair, side * .105, .047, -.025).scale.set(.40, .75, .88);
      if (hairStyle === 'tied') {
        add(adultHair, new T.SphereGeometry(.11, 24, 16), hair, 0, .020, -.060).scale.set(.92, .85, .52);
        const tail = add(adultHair, new T.SphereGeometry(.075, 24, 16), hair, 0, -.066, -.145); tail.scale.set(.65, 1.35, .72); tail.rotation.x = -.15;
        const tie = add(adultHair, new T.TorusGeometry(.036, .006, 5, 12), mat(0x796c67), 0, -.035, -.121); tie.rotation.x = .45;
      }
    }
    for (const side of [-1, 1]) {
      add(this.head, new T.SphereGeometry(.012, 16, 12), hair, side * .045, .025, .129).scale.set(.7, 1, .45);
      add(this.head, new T.SphereGeometry(.021, 16, 12), mat(0xd9957e), side * .074, -.005, .116).scale.set(1, .5, .15);
      add(this.head, new T.SphereGeometry(.026, 16, 12), skin, side * .125, .005, 0);
    }
    add(this.head, new T.SphereGeometry(.010, 16, 12), mat(0xa46c59), 0, -.035, .13).scale.set(1, .35, .2);
    // Normalize the actual geometry, including sandals and hair, to the target height.
    this.group.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(this.group);
    const modelHeight = bounds.max.y - bounds.min.y;
    this.footOffset = -bounds.min.y;
    this.body.position.y = this.footOffset;
    this.group.scale.setScalar((small ? PLAYER.height : 1.65) / modelHeight);
  }
  pushPose(pushing: boolean) { if (pushing) { this.leftArm.rotation.x = -.95; this.rightArm.rotation.x = -.95; } }
  carryPose(carrying: boolean) { if (carrying) { this.leftArm.rotation.x = -1.2; this.rightArm.rotation.x = -1.2; } }
  reactPose(target: T.Vector3, bend: number, pleased: boolean) {
    this.body.rotation.x = bend * .55;
    this.body.scale.y = 1 - bend * .18;
    this.body.position.y = this.footOffset * this.body.scale.y;
    this.rightArm.rotation.x = -1.45 - bend * .35;
    if (pleased) { this.head.rotation.z = .06; this.leftArm.rotation.x = -.5; }
    this.group.updateMatrixWorld(true);
    this.head.lookAt(target);
    this.group.updateMatrixWorld(true);
    const footY = new T.Box3().setFromObject(this.group).min.y;
    this.body.position.y += Math.max(0, (this.group.position.y - footY) / this.group.scale.y);
    this.group.updateMatrixWorld(true);
  }
  get lookYaw() { return this.head.rotation.y; }
  eyePosition(target: T.Vector3) {
    this.group.updateMatrixWorld(true);
    return this.head.localToWorld(target.set(0, .025, .13));
  }
  eyeDirection(target: T.Vector3) { return target.set(0, 0, 1).transformDirection(this.head.matrixWorld); }
  animate(dt: number, speed: number, crouch: boolean, grounded: boolean, climbing: boolean, activity = 'idle', time = 0) {
    this.phase += dt * speed * (this.small ? 65 : 5.6);
    const stride = Math.sin(this.phase) * Math.min(speed * (this.small ? 1.7 : 1.4), .65);
    this.leftLeg.rotation.x = grounded ? stride : -.35;
    this.rightLeg.rotation.x = grounded ? -stride : .3;
    this.leftArm.rotation.x = climbing ? -2.25 : !grounded ? -.85 : -stride * .7;
    this.rightArm.rotation.x = climbing ? -2.25 : activity === 'inspect' ? -1 + Math.sin(time * 1.7) * .15 : !grounded ? -.85 : stride * .7;
    this.body.scale.y = T.MathUtils.damp(this.body.scale.y, crouch ? .56 : 1, 18, dt);
    this.body.rotation.x = T.MathUtils.damp(this.body.rotation.x, crouch ? .12 : climbing ? -.15 : speed > .7 ? .09 : 0, 12, dt);
    // Animate without moving the soles below the ground plane.
    this.body.position.y = this.footOffset * this.body.scale.y + (grounded && speed > .02 ? Math.abs(Math.sin(this.phase)) * .008 : (Math.sin(time * 2) + 1) * .0005);
    if (activity === 'sit') { this.leftLeg.rotation.x = -1.45; this.rightLeg.rotation.x = -1.45; }
    this.head.rotation.z = 0;
    this.head.rotation.y = activity === 'look' ? Math.sin(time * 1.15) * .55 : Math.sin(time * .7) * .025;
    this.head.rotation.x = this.small ? 0 : activity === 'inspect' ? .45 : .28;
  }
}
