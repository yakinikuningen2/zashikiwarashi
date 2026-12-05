import { Objects, palette as P } from './Objects';
import { Vector3 } from 'three';
/** Structural floors and full-height walls enclose the sunken genkan, including below house floor level. */
export function addHouseEntrance(o: Objects) {
  const floor = -.09;
  o.box('玄関の基礎', 0, -.30, 6.14, 2.84, .18, 2.28, P.darkWood);
  o.box('玄関の土間', 0, -.12, 6.375, 2.56, .028, 1.65, P.darkWood);
  // Large stone slabs with shallow grout. Every visible slab has a matching solid body.
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 5; iz++) {
    o.box('玄関の石床', -1.28 + (ix + .5) * .64, -.12, 5.55 + (iz + .5) * .33, .638, .030, .328, [0x98a396, 0x8a968b, 0xa8bab3][(ix + iz) % 3]!);
  }
  o.box('玄関の板間', 0, -.12, 5.225, 2.56, .118, .45, P.darkWood);
  for (let i = 0; i < 16; i++) o.box('玄関の床板', -1.28 + (i + .5) * .16, -.002, 5.225, .16, .012, .45, i % 2 ? 0xa77b50 : 0xad8053, true, 0, 'wood');
  o.box('玄関の上がり框', 0, -.12, 5.50, 2.56, .13, .10, P.darkWood);
  o.box('玄関マット', 0, .010, 5.22, .90, .007, .34, 0x536f6b, true, .005, 'woven');
  for (const x of [-.67, .67]) o.box('玄関の入口柱', x, -.12, 5.19, .06, 2.34, .07, P.wood);
  o.box('玄関の入口鴨居', 0, 2.16, 5.19, 1.40, .09, .07, P.wood);
  o.box('玄関の天井', 0, 2.70, 6.14, 2.84, .10, 2.28, P.plaster);
  o.cylinder(0, 2.655, 6.36, .18, .045, P.paper, .18, '玄関の天井灯');
  // Shoes rest on the stone rather than hanging above or sinking into it.
  for (const x of [-.24, -.02]) {
    o.box('玄関の靴底', x, floor, 6.25, .124, .018, .284, 0x484c47, true, .012);
    o.sphere(x, floor + .036, 6.25, .12, P.darkWood, new Vector3(.50, .30, 1.18), '玄関の靴');
    o.sphere(x, -.021, 6.33, .055, 0x484c47, new Vector3(.77, .12, .76), '靴の履き口');
  }
  // A closed shoe cabinet leaves the central path and landing free.
  o.box('下駄箱の台輪', 1.02, floor, 6.31, .44, .05, 1.06, P.darkWood);
  o.box('下駄箱', 1.02, -.04, 6.31, .48, .75, 1.10, P.wood, true, .014);
  o.box('下駄箱の天板', 1.01, .71, 6.31, .52, .035, 1.14, P.lightWood, true, .008);
  for (const z of [6.04, 6.58]) {
    o.box('下駄箱の扉', .773, -.015, z, .026, .69, .52, 0xa77b50, true, .006, 'wood');
    o.box('下駄箱の取っ手', .748, .30, z, .025, .11, .025, P.darkWood, true, .005);
  }
  // The closed leaf and jambs overlap; neither the bottom nor the corners leave a crawl-through gap.
  o.box('玄関の扉', 0, -.12, 7.175, 1.12, 2.18, .060, 0xa77b50, true, .006, 'wood');
  for (const x of [-.57, .57]) o.box('玄関の戸枠', x, -.12, 7.20, .09, 2.28, .14, P.darkWood);
  o.box('玄関の鴨居', 0, 2.06, 7.20, 1.23, .10, .14, P.darkWood);
  o.box('玄関の敷居', 0, -.12, 7.20, 1.23, .035, .14, 0x6e7067);
  o.box('玄関の蹴り板', 0, floor, 7.141, 1.10, .18, .014, 0x484c47);
  o.box('玄関の採光窓', 0, .95, 7.138, .29, .77, .018, 0xb7c6b9, true, .004);
  for (const x of [-.165, .165]) o.box('玄関の窓枠', x, .927, 7.133, .026, .816, .028, P.darkWood);
  for (const y of [.927, 1.717]) o.box('玄関の窓枠', 0, y, 7.133, .356, .026, .028, P.darkWood);
  o.box('玄関の取っ手の座', -.35, .74, 7.132, .04, .23, .028, 0x484c47, true, .005);
  o.box('玄関の取っ手', -.30, .83, 7.111, .16, .026, .035, 0xc3af82, true, .008);
  o.sphere(-.35, 1.00, 7.123, .013, 0xc3af82, new Vector3(1,1,.4), '玄関の鍵穴');
  o.cylinder(-1.03, floor, 6.94, .086, .28, P.darkWood, .092, '傘立て');
  o.cylinder(-1.03, .19, 6.94, .077, .004, 0x484c47, .077, '傘立ての内側');
  o.cylinder(-1.03, -.04, 6.94, .007, .85, P.wood, .007, '傘の軸');
  o.cylinder(-1.03, .19, 6.94, .032, .45, 0x536f6b, .008, '畳んだ傘');
  o.sphere(-1.03, .81, 6.94, .026, P.darkWood, new Vector3(1,.8,1), '傘の持ち手');
}
