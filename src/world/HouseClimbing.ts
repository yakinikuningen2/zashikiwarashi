import { Objects, palette as P } from './Objects';
/** Household objects remain on real supports; the routes come from their normal arrangement. */
export function addHouseClimbing(o: Objects) {
  // A reading pile and footstool in front of the sofa.
  o.book(-4.43, .020, 1.68, 0x687568, .26, .22);
  o.book(-4.43, .079, 1.68, 0xa55d4e, .26, .22);
  o.box('足置きの座面', -4.78, .14, 1.68, .30, .04, .28, P.lightWood, true, .018);
  for (const x of [-4.887, -4.673]) for (const z of [1.592, 1.768]) o.box('足置きの脚', x, .020, z, .04, .12, .04, P.wood, true, .006);

  // Laundry belongs in the dressing room; keep the drawers accessible.
  const x = 2.70, z = -4.55;
  o.box('洗濯かごの底', x, .026, z, .34, .025, .42, P.lightWood, true, .010);
  for (const side of [-1, 1]) {
    o.box('洗濯かごの側面', x + side * .161, .051, z, .018, .17, .42, P.lightWood, true, .007);
    o.box('洗濯かごの側面', x, .051, z + side * .201, .34, .17, .018, P.lightWood, true, .007);
  }
  o.box('洗濯かごの畳んだタオル', x, .051, z, .29, .065, .37, 0xd9cfb5, true, .014);
  o.box('洗濯かごの畳んだタオル', x, .116, z, .29, .065, .37, 0x98a396, true, .014);
  const storageCase = (base: number, width: number, depth: number, height: number) => {
    o.box('衣装ケース', 3.70, base, .80, width, height - .02, depth, 0xc4c9b7, true, .018);
    o.box('衣装ケースのふた', 3.70, base + height - .02, .80, width + .025, .02, depth + .025, P.paper, true, .008);
  };
  storageCase(.010, .42, .40, .25);
  storageCase(.260, .36, .36, .18);
}
