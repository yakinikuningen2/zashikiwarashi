import * as T from 'three';
import { Objects, palette as P } from './Objects';
import { addHouseEntrance } from './HouseEntrance';
import { addHouseToilet } from './HouseToilet';
import { addHouseClimbing } from './HouseClimbing';
import { ACTIVITY_WINDOW as W } from './HouseActivityLayout';
import type { StageData, Room, RoutinePoint } from '../core/types';
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const bounds = (x1: number, z1: number, x2: number, z2: number) => new T.Box3(v(x1, -.2, z1), v(x2, 3, z2));
export function createHouse(): StageData {
  const o = new Objects();
  const rooms: Room[] = [
    { id: 'living', name: '居間', bounds: bounds(-6, 0, -.7, 5), subtitle: '木漏れ日のさす、家族の場所' },
    { id: 'tatami', name: '和室', bounds: bounds(-6, -5, -.7, 0), subtitle: '畳の匂いと、障子越しの光' },
    { id: 'kitchen', name: '台所', bounds: bounds(.7, 1.2, 6, 5), subtitle: '大きな椅子の、足もとを抜けて' },
    { id: 'bedroom', name: '寝室', bounds: bounds(.7, -2, 6, 1.2), subtitle: 'やわらかな布団に、ひとやすみ' },
    { id: 'dressing', name: '脱衣所', bounds: bounds(.7, -5, 3.15, -2), subtitle: '' },
    { id: 'bath', name: '浴室', bounds: bounds(3.15, -5, 6, -2), subtitle: 'ひんやりとした、タイルの道' },
    { id: 'entry', name: '玄関', bounds: bounds(-1.28, 5.0, 1.28, 7.2), subtitle: '大きな靴と、小さな足あと' },
    { id: 'closet', name: '押し入れ', bounds: bounds(-6, -5, -4.5, -3.5), subtitle: '布団のかげに、そっと隠れる' },
    { id: 'toilet', name: 'トイレ', bounds: bounds(-.7, -6.92, .7, -5.0), subtitle: '' },
    { id: 'hall', name: '廊下', bounds: bounds(-.7, -5, .7, 5.0), subtitle: '足音に耳をすませて' },
  ];
  o.box('床の基礎', 0, -.18, 0, 12.2, .18, 10.2, P.wood);
  o.colliders.push({ id: '床面', box: new T.Box3(v(-6.1, 0, -5.1), v(6.1, .010, 5.1)), camera: true, occluder: true, climbable: false });
  // Individual planks carry subtle alternating wood tones and real seams.
  for (let x = -5.9; x < 6; x += .24) for (let z = -4.9; z < 5; z += 1.65) {
    const x1 = Math.max(-6, x - .233 / 2), x2 = Math.min(6, x + .233 / 2);
    const z1 = Math.max(-5, z - 1.64 / 2), z2 = Math.min(5, z + 1.64 / 2);
    o.box('板張り', (x1 + x2) / 2, .001, (z1 + z2) / 2, x2 - x1, .008, z2 - z1, [0xa77b50, 0xad8053, 0xb0875d, 0x9e754d][Math.abs(Math.round(x * 13 + z * 7)) % 4] ?? P.lightWood, false, 0, 'wood');
  }
  const wall = (x: number, z: number, w: number, d: number, floor = .015) => {
    o.box('壁・漆喰', x, -.30, z, w, 3.0, d, P.plaster);
    o.box('巾木', x, floor, z, w + .012, .075, d + .012, P.darkWood, true);
    o.box('長押', x, 2.12, z, w + .015, .085, d + .015, P.wood, true);
  };
  // The butterfly leaves through a small opening in the washitsu's west wall.
  const openingMin = W.centerZ - W.width / 2, openingMax = W.centerZ + W.width / 2;
  wall(W.wallX, (-5.15 + openingMin) / 2, .16, openingMin + 5.15);
  wall(W.wallX, (openingMax + 5.15) / 2, .16, 5.15 - openingMax);
  o.box('壁・小窓の下', W.wallX, -.30, W.centerZ, .16, W.bottom + .30, W.width, P.plaster);
  o.box('壁・小窓の上', W.wallX, W.top, W.centerZ, .16, 2.7 - W.top, W.width, P.plaster);
  o.box('小窓の巾木', W.wallX, .015, W.centerZ, .172, .075, W.width, P.darkWood);
  o.box('小窓の長押', W.wallX, 2.12, W.centerZ, .175, .085, W.width, P.wood);
  wall(6.08, 0, .16, 10.3); wall(-3.29, -5.08, 5.72, .16); wall(3.29, -5.08, 5.72, .16);
  o.box('壁・トイレ入口の上', 0, 2.18, -5.08, .86, .52, .16, P.plaster); wall(-3.425, 5.08, 5.45, .16); wall(3.425, 5.08, 5.45, .16);
  wall(-1.35, 6.14, .14, 2.28, -.09); wall(1.35, 6.14, .14, 2.28, -.09);
  wall(-.99, 7.28, .86, .14, -.09); wall(.99, 7.28, .86, .14, -.09);
  o.box('壁・玄関の扉の上', 0, 2.06, 7.28, 1.12, .64, .14, P.plaster);
  // Open doorways connect every room to the central corridor. No invisible doors.
  wall(-.76, -4.1, .12, 1.8); wall(-.76, .05, .12, 4.5); wall(-.76, 4.65, .12, .8);
  wall(.76, -4.75, .12, .5); wall(.76, -2, .12, 1.4); wall(.76, .95, .12, 2.1); wall(.76, 4.65, .12, .8);
  wall(-3.45, 0, 5.3, .12); wall(3.45, 1.2, 5.3, .12); wall(3.45, -2, 5.3, .12);
  for (const x of [-.76, .76]) {
    for (const z of [-3.2, -2.2, 2.3, 4.2]) o.box('戸口の柱', x, 0, z, .15, 2.7, .15, P.wood);
    for (const z of [-2.7, 3.25]) o.box('戸口の鴨居', x, 2.12, z, .16, .15, 1.9, P.wood);
  }
  // Shoji and a sunlit garden beyond the windows.
  o.shoji(-5.98, 2.15, 3.3, true); o.shoji(-3.25, -4.97, 2.4); o.shoji(5.98, 3.15, 2.5, true);
  o.box('庭の緑', -6.7, -.20, 0, 1, .07, 10, 0x75845a, true);
  for (let i = 0; i < 8; i++) o.sphere(-6.7, .30 + (i % 2) * .2, i * 1.3 - 4.5, .45, i % 2 ? 0x687d4e : 0x87925c);
  // Living room: low table, cushions, sofa, sideboard, a traversable bookshelf.
  o.box('織りの敷物', -3.65, .012, 2.1, 3.2, .008, 2.8, 0xa39c77, true, .003, 'woven');
  o.table(-3.5, 1.7, 1.45, .85, .27);
  o.cup(-3.15, .27, 1.6); o.book(-3.72, .27, 1.65, 0x53716c);
  o.cylinder(-3.37, .27, 1.87, .10, .018, 0x715340);
  for (let i = 0; i < 3; i++) o.sphere(-3.42 + .05 * i, .314, 1.87, .026, 0xc29a5a);
  o.cushion(-3.5, 2.5, 0x8c6250); o.cushion(-3.5, .92, 0x536f6b); o.cushion(-4.28, 2.45, 0xb5a078);
  o.box('ソファの土台', -5.35, .17, 1.65, .8, .18, 2.1, P.darkWood, true, .045);
  for (const x of [-5.63, -5.07]) for (const z of [.78, 2.52]) {
    o.box('ソファの脚', x, .009, z, .085, .17, .085, P.darkWood, true, .008);
  }
  o.box('ソファの座面', -5.25, .35, 1.65, .68, .15, 1.93, 0x747e66, true, .065);
  o.box('ソファの背', -5.68, .34, 1.65, .18, .63, 2.1, 0x68765e, true, .075);
  for (const z of [.65, 2.65]) o.box('ソファの肘掛け', -5.32, .32, z, .8, .34, .17, 0x7d846a, true, .05);
  o.box('飾り棚の天板', -1.4, .57, .62, .7, .07, .73, P.wood, true, .025);
  for (const x of [-1.69, -1.11]) o.box('飾り棚の側板', x, 0, .62, .065, .57, .73, P.wood);
  o.box('飾り棚の棚板', -1.4, .27, .62, .65, .04, .73, P.lightWood);
  o.plant(-1.4, .62, .64, .65);
  o.box('踏み台', -1.65, 0, 1.6, .4, .13, .36, P.lightWood, true, .022);
  o.box('木箱', -1.6, 0, 1.12, .42, .28, .36, P.wood, true, .015);
  for (let i = 0; i < 4; i++) o.book(-1.4, .04 + i * .06, .55, [0xa55d4e, 0x687568, 0xb79c65, 0x525d61][i] ?? P.red, .3, .27);
  o.plant(-5.4, 4.3); o.box('ラジオ', -2, 0, 4.5, .43, .28, .22, P.darkWood, true, .03);
  o.box('ラジオの布', -2, .05, 4.38, .31, .17, .008, 0xae9d77, true, .01);
  for (const x of [-2.13, -1.87]) o.cylinder(x, .285, 4.5, .023, .018, 0xc3af82);
  // Washitsu: woven tatami, tokonoma, a hanging scroll, floor lamp.
  o.box('畳の下地', -3.41, .010, -2.51, 5.10, .023, 4.76, 0xa7ac7a, true);
  for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 2; iz++) {
    const x = -5.11 + ix * 1.7, z = -3.7 + iz * 2.38;
    o.box('畳', x, .01, z, 1.70, .025, 2.38, (ix + iz) % 2 ? 0xa7ac7a : 0xb2b283, true, 0, 'woven');
    for (const side of [-1, 1]) o.box('畳縁', x + side * .8225, .036, z, .055, .003, 2.38, 0x4c6254, true);
  }
  o.table(-2.7, -2, 1.15, .72, .31, P.darkWood); o.cushion(-2.7, -1.25, 0x786b89);
  o.box('床の間', -2.4, 0, -4.6, 2.0, .10, .7, P.darkWood);
  o.box('掛け軸の縁', -2.4, .8, -4.965, .6, 1.25, .015, 0x8a7854, true);
  o.box('掛け軸の紙', -2.4, .9, -4.952, .48, 1.05, .012, 0xeee4ca, true);
  const ink = o.box('掛け軸の筆跡', -2.4, 1.19, -4.94, .045, .44, .008, 0x4a5344, false); ink.rotation.z = -.15;
  o.cylinder(-1.8, .1, -4.55, .08, .23, 0x7e927d, .04); o.plant(-4.1, -4.5, 0, .65);
  o.cylinder(-4.7, 0, -.6, .20, .035, P.darkWood);
  o.cylinder(-4.7, .035, -.6, .14, .48, 0xe9d6a7, .17);
  for (let i = 0; i < 6; i++) o.cylinder(-4.7, .09 + i * .07, -.6, .151 + i * .005, .006, 0x9c815b);
  // Open closet, with a low cloth pile and accessible upper shelf.
  o.box('押し入れの床', -5.25, 0, -4.35, 1.42, .055, 1.25, P.darkWood);
  o.box('押し入れの棚', -5.25, .62, -4.35, 1.42, .065, 1.25, P.lightWood);
  o.box('押し入れの脇', -4.52, 0, -4.35, .07, 2.3, 1.3, P.wood);
  for (let i = 0; i < 3; i++) o.box('畳んだ布団', -5.27, .685 + i * .11, -4.45, 1.1, .11, .84, i % 2 ? 0x98a396 : 0xd9cfb5, true, .05);
  o.box('布の箱', -5.77, .055, -4.45, .25, .20, .5, 0x8f826c, true, .02);
  o.box('押し入れの踏み台', -4.85, 0, -3.35, .45, .22, .36, P.wood, true, .02);
  o.box('押し入れの木箱', -5.35, 0, -3.50, .40, .40, .36, P.lightWood, true, .02);
  // Kitchen: cabinets, sink, stove, dining table and chairs.
  for (let x = 2; x < 5.7; x += .8) {
    o.box('台所の戸棚', x, 0, 4.67, .78, .79, .64, 0x7a897b, true, .018);
    o.box('戸棚の取手', x + .20, .52, 4.337, .14, .018, .025, P.darkWood, true, .006);
  }
  o.box('台所の天板', 3.6, .79, 4.65, 4.1, .06, .72, 0xd5d0ba, true, .014);
  o.box('流し', 2.4, .852, 4.6, .63, .012, .45, 0x7d9191, true, .035);
  o.cylinder(2.4, .85, 4.82, .018, .29, 0xb0b9ad);
  const faucet = o.cylinder(2.4, 1.10, 4.74, .018, .17, 0xb0b9ad); faucet.rotation.x = Math.PI / 2;
  for (const x of [4.4, 4.9]) { o.cylinder(x, .852, 4.6, .16, .018, 0x484c47); o.cylinder(x, .87, 4.6, .11, .012, 0x6e7066); }
  o.cylinder(4.4, .89, 4.6, .125, .16, 0x9d6950, .14);
  o.box('冷蔵庫', 5.5, 0, 1.8, .72, 1.65, .67, 0xc4c9b7, true, .04);
  o.box('冷蔵庫の区切り', 5.5, 1.16, 1.456, .7, .02, .016, 0x8a968b, true);
  o.box('冷蔵庫の取手', 5.2, .72, 1.43, .026, .29, .032, P.darkWood, true);
  o.table(3.2, 2.6, 1.4, .85, .73); o.chair(3.2, 1.87); o.chair(3.2, 3.35, Math.PI);
  o.cup(3, .73, 2.7); o.cylinder(3.5, .73, 2.5, .16, .022, 0xd9d7bf);
  o.sphere(3.5, .81, 2.5, .07, 0xd39345); o.sphere(3.61, .80, 2.48, .055, 0xb99b53);
  // Bedroom and bath.
  o.box('布団の敷き', 3.7, .01, -.5, 1.25, .085, 2.0, 0xdacfb7, true, .04);
  o.box('掛け布団', 3.7, .095, -.22, 1.28, .13, 1.45, 0x78918e, true, .065);
  o.box('枕', 3.7, .10, -1.15, .67, .13, .36, 0xeee3cd, true, .06);
  // Leave a narrow, traversable rear gap where the lost key is hidden.
  for (let i = 0; i < 3; i++) {
    o.box('箪笥の引出し', 5.49, i * .26, -.4, .70, .25, 1.5, P.wood, true, .018);
    for (const z of [-.75, -.05]) o.box('箪笥の取手', 5.12, .12 + i * .26, z, .025, .035, .13, P.darkWood, true, .01);
  }
  o.box('枕元の台', 2.4, 0, -1.3, .48, .29, .4, P.lightWood, true, .025); o.book(2.4, .29, -1.3, 0x8f6552);
  for (let x = 1; x < 6; x += .32) for (let z = -4.85; z < -2.1; z += .32) o.box('浴室のタイル', x, .011, z, .31, .012, .31, (Math.round((x + z) * 10) % 2) ? 0xa8bab3 : 0xb7c6b9, true);
  // Hollow tub assembled from collidable rims, so its interior is real space.
  o.box('浴槽の底', 4.5, 0, -4.2, 2.0, .12, 1.25, 0xd0d3c1, true, .04);
  for (const x of [3.52, 5.48]) o.box('浴槽の縁', x, .12, -4.2, .13, .48, 1.3, 0xd9dccb, true, .04);
  for (const z of [-4.81, -3.59]) o.box('浴槽の縁', 4.5, .12, z, 2, .48, .13, 0xd9dccb, true, .04);
  o.box('洗面台', 1.55, 0, -4.65, 1.0, .72, .6, 0x9caa9e, true, .025);
  o.box('鏡', 1.55, 1.01, -4.966, .73, .80, .018, 0xa2b7b2, true, .02);
  // A framed, opaque sliding partition separates the dressing area and bathroom.
  // The panel is parked open, leaving a full-height one-metre doorway.
  o.box('脱衣所の床', 1.94, .023, -3.5, 2.30, .003, 2.84, 0xc4b89b);
  o.box('浴室の仕切り腰壁', 3.15, .023, -4.12, .10, .87, 1.76, 0xa2afa6);
  o.box('浴室の仕切りパネル', 3.15, .893, -4.12, .07, 1.31, 1.76, 0xc4d0bd);
  o.box('浴室の仕切り前壁', 3.15, .023, -2.11, .10, 2.181, .22, 0xa2afa6);
  for (const z of [-3.24, -2.22]) o.box('浴室の戸枠', 3.15, .023, z, .13, 2.25, .055, 0x647b73);
  o.box('浴室の鴨居', 3.15, 2.20, -2.73, .13, .075, 1.08, 0x647b73);
  o.box('浴室の敷居', 3.15, .023, -2.73, .16, .008, 1.08, 0x9ba89a);
  o.box('開けた浴室の引き戸', 3.23, .035, -3.84, .035, 2.12, 1.02, 0xb5c5b5);
  o.box('浴室の戸の取っ手', 3.26, .93, -3.36, .035, .22, .035, 0x596e65);
  o.box('浴室の椅子', 4.8, .023, -2.65, .32, .22, .28, 0xd0b381, true, .025);
  o.cylinder(4.1, .023, -2.75, .14, .15, 0xc0a178, .17, '浴室の桶');
  addHouseEntrance(o);
  addHouseToilet(o);
  // A few subtle framed prints and a clock, all made locally.
  o.box('額縁', -3.3, 1.25, .073, .65, .65, .035, P.darkWood, true);
  o.box('絵の紙', -3.3, 1.30, .094, .53, .53, .012, 0xc1b588, true);
  o.sphere(-3.3, 1.60, .105, .14, 0x71806b, v(1, .65, .05));
  const clock = o.cylinder(4.2, 1.85, 1.28, .18, .04, P.darkWood); clock.rotation.x = Math.PI / 2;
  const point = (x: number, z: number, action: RoutinePoint['action'], duration: number, facing: number, label: string, y = .010): RoutinePoint => ({ position: v(x, y, z), action, duration, facing, label });
  addHouseClimbing(o);
  o.optimize();
  return {
    group: o.group, colliders: o.colliders, rooms,
    spawn: v(-3.5, .025, 3.35),
    hidingSpots: [
      { name: 'ちゃぶ台の下', bounds: new T.Box3(v(-4.12, 0, 1.36), v(-2.88, .215, 2.04)), maxHeight: .145 },
      { name: 'ソファの下', bounds: new T.Box3(v(-5.7, 0, .75), v(-4.97, .17, 2.55)), maxHeight: .145 },
      { name: '押し入れのかげ', bounds: new T.Box3(v(-5.8, .05, -4.9), v(-4.6, .62, -3.85)), maxHeight: .30 },
      { name: '食卓の下', bounds: new T.Box3(v(2.65, 0, 2.27), v(3.75, .67, 2.93)), maxHeight: .30 },
    ],
    inspectables: [
      { name: 'トイレ', position: v(.42,.05,-5.80), radius: .40, text: 'ひんやりしたタイルと、丸い陶器の便器。壁には小さなタオルが掛かっている。' },
      { name: '玄関の扉', position: v(0, .02, 6.95), radius: .60, text: '外につながる、大きな玄関の扉。ずっと上に人間のための取っ手がある。' },
      { name: '湯のみ', position: v(-3.15, .31, 1.6), radius: .52, text: 'まだ、ほんのり温かい。さっきまで誰かがここにいたみたい。' },
      { name: '古いラジオ', position: v(-2, .14, 4.5), radius: .53, text: '木の箱から、かすかな音。家の人が大切にしているラジオだ。' },
      { name: '畳', position: v(-2.9, .04, -2.8), radius: .65, text: 'い草のやさしい匂い。小さな足の裏に、畳の目がくすぐったい。' },
      { name: '枕', position: v(3.7, .22, -1.15), radius: .52, text: 'わたしより大きな枕。ここなら、ふかふかの山みたい。' },
      { name: '大きな靴', position: v(-.25, -.03, 6.25), radius: .45, text: '人間の靴は、小さな舟くらいある。踏まれないように気をつけよう。' },
      { name: '押し入れ', position: v(-5.1, .15, -4.2), radius: .55, text: '静かで、少しだけほこりの匂い。布団のかげなら落ち着けそう。' },
      { name: '台所', position: v(2.4, .05, 4.1), radius: .65, text: '食器の触れ合う、小さな音。上のほうから、お茶の匂いがする。' },
      { name: '浴室の桶', position: v(4.1, .1, -2.75), radius: .45, text: 'からりと乾いた木の桶。中に入ったら、お風呂くらいの大きさだ。' },
    ],
    npcs: [
      { name: 'お母さん', color: 0xb47b65, hairStyle: 'tied', speed: .42, route: [
        point(2.4, 3.95, 'inspect', 6, 0, 'お茶の支度'), point(1.25, 3.25, 'idle', 1, -Math.PI / 2, 'ひと息'),
        point(0, 3.25, 'look', 3, -Math.PI / 2, '居間を見渡す'), point(-1.4, 3.25, 'idle', 1, -Math.PI / 2, '居間へ'),
        point(-2.6, 3.25, 'look', 5, 0, '部屋を見渡す'), point(-1.4, 3.25, 'walk', .5, Math.PI / 2, '台所へ'),
        point(0, 3.25, 'walk', .5, Math.PI / 2, '廊下を歩く'), point(1.3, 3.25, 'walk', .5, Math.PI / 2, '食卓へ'),
        { ...point(3.2, 3.9, 'sit', 8, Math.PI, '食卓でひと休み'), seat: v(3.2, .44, 3.35) }, point(1.4, 3.25, 'look', 2, Math.PI / 2, '台所を見渡す'),
      ] },
      { name: 'お父さん', color: 0x657f82, hairStyle: 'short', speed: .36, route: [
        point(-1.8, -2.0, 'inspect', 5, -Math.PI / 2, '本を読む'), point(-1.4, -2.7, 'look', 3, 0, '畳の上でひと息'),
        point(0, -2.7, 'walk', .5, Math.PI, '廊下へ'), point(0, -.9, 'idle', 3, Math.PI, '立ち止まる'),
        point(0, 3.25, 'look', 3, Math.PI / 2, '台所を見渡す'), point(0, -.9, 'walk', .5, 0, '和室へ戻る'),
        point(0, -2.7, 'look', 2, -Math.PI / 2, '周囲を見渡す'), point(-1.4, -2.7, 'idle', 1, -Math.PI / 2, '和室へ'),
      ] },
    ],
  };
}
