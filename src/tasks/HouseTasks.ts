import * as T from 'three';
import type { ItemDefinition } from '../items/ItemSystem';
import { placedInside, type TaskDefinition } from './types';
export function createHouseTasks() {
  const items: ItemDefinition[] = [
    { id: 'coin', name: '100円玉', kind: 'coin', spawn: new T.Vector3(-5.2, .025, 2.05), hint: '居間のソファの下を探す' },
    { id: 'key', name: 'なくした鍵', kind: 'key', spawn: new T.Vector3(2.86, .02, -.65), hint: '寝室の布団の横を探す' },
    { id: 'toy', name: '木の玩具', kind: 'toy', spawn: new T.Vector3(0, .02, 1.5), hint: '廊下の中央を探す' },
  ];
  const zone = (x1: number, z1: number, x2: number, z2: number) => new T.Box3(new T.Vector3(x1, .009, z1), new T.Vector3(x2, .09, z2));
  const coin = zone(-2.6, 3.4, -1.4, 4.05), key = zone(-.55, 3.82, .22, 4.2), toy = zone(-.66, .8, -.40, 2.2);
  const definitions: TaskDefinition[] = [
    { id: 'return-coin', itemId: 'coin', title: '見つけた100円玉', objective: '100円玉を居間の入口の板張りへ運び、住人に気づいてもらう。', destination: coin, destinationName: '居間の入口、ラジオ寄りの板張り',
      ready: c => placedInside(c.items.get('coin'), coin), complete: c => c.items.get('coin').status === 'collected' && c.observed.has('return-coin'),
      reaction: { kind: 'collect', label: '落ちている100円玉に気づいた', response: 'あ、100円。こんなところに落ちていたんだ。' } },
    { id: 'return-key', itemId: 'key', title: 'なくした鍵', objective: '鍵を玄関の上がり口（靴の手前の空いた床）に置き、住人に見つけてもらう。', destination: key, destinationName: '玄関の上がり口、靴の手前',
      ready: c => placedInside(c.items.get('key'), key), complete: c => c.items.get('key').status === 'collected' && c.observed.has('return-key'),
      reaction: { kind: 'collect', label: '鍵を見つけて立ち止まる', response: '鍵、ここにあった。見つかってよかった。' } },
    { id: 'clear-passage', itemId: 'toy', title: '歩きやすい廊下', objective: '玩具を廊下の居間側の壁際へ寄せ、住人が中央を安全に通れるようにする。', destination: toy, destinationName: '廊下の居間側（左側）の壁際',
      ready: c => placedInside(c.items.get('toy'), toy), complete: c => placedInside(c.items.get('toy'), toy) && c.observed.has('clear-passage') && c.traversed.has('clear-passage'),
      reaction: { kind: 'acknowledge', label: '廊下の足もとを確かめる', response: '端に寄せてあったのね。これなら安心。', passage: { center: new T.Vector3(0, .01, 1.5), radius: .4 } } },
  ];
  return { items, definitions, bounds: new T.Box3(new T.Vector3(-5.95, -.02, -4.95), new T.Vector3(5.95, 2.65, 4.95)) };
}
