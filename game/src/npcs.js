// The six islanders: quests, rewards and the 24-upgrade sky shop.
import { NPC_DEFS, UPGRADES, BLOCKS } from './config.js';

export function spawnNpcs(world) {
  const spots = [0.1, 0.28, 0.44, 0.6, 0.76, 0.9];
  return NPC_DEFS.map((def, i) => {
    const tx = Math.floor(world.topY.length * spots[i]);
    const ty = world.topY[tx];
    return { def, tx, ty: ty - 1, done: false, talked: false };
  });
}

export function npcNear(npcs, player) {
  let best = null, bestD = 48;
  for (const n of npcs) {
    const nx = n.tx * 16 + 8, ny = n.ty * 16 + 8;
    const d = Math.hypot(player.x + 6 - nx, player.y + 13 - ny);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function questReady(npc, player) {
  if (npc.done) return false;
  const q = npc.def.quest;
  if (q.type === 'give') {
    for (const [id, n] of Object.entries(q.need)) {
      if ((player.inv[id] || 0) < n) return false;
    }
    return true;
  }
  if (q.type === 'build') return player.blocksPlaced >= q.need;
  return false;
}

export function completeQuest(npc, player, state) {
  const q = npc.def.quest;
  if (q.type === 'give') {
    for (const [id, n] of Object.entries(q.need)) player.inv[id] -= n;
  }
  npc.done = true;
  const r = npc.def.reward;
  if (r.gems) player.gems += r.gems;
  if (r.shards) { player.shards += r.shards; state.shardMsg = r.text; }
  if (r.unlock === 'steel') state.unlocks.add('steel');
  if (r.unlock === 'cloudstep') state.unlocks.add('cloudstep');
  return r.text;
}

// Derived stats from owned upgrades + quest unlocks.
export function deriveStats(state) {
  const owned = state.owned;
  const pickLvl = ['pick1', 'pick2', 'pick3', 'pick4', 'pick5', 'pick6'].filter((id) => owned.has(id)).length;
  const bootLvl = ['boot1', 'boot2', 'boot3', 'boot4', 'boot5', 'boot6'].filter((id) => owned.has(id)).length;
  const bagLvl = ['bag1', 'bag2', 'bag3', 'bag4', 'bag5', 'bag6'].filter((id) => owned.has(id)).length;
  const charmLvl = ['charm1', 'charm2', 'charm3', 'charm4', 'charm5', 'charm6'].filter((id) => owned.has(id)).length;
  return {
    pickMul: (1 + pickLvl * 0.25 + (pickLvl >= 4 ? 0.5 : 0) + (pickLvl >= 6 ? 0.5 : 0)) * (state.unlocks.has('steel') ? 2 : 1),
    speedMul: 1 + bootLvl * 0.08 + (bootLvl >= 5 ? 0.1 : 0),
    jumpMul: 1 + (bootLvl >= 2 ? 0.12 : 0) + (bootLvl >= 4 ? 0.18 : 0),
    doubleJump: state.unlocks.has('cloudstep') || bootLvl >= 2,
    feather: bootLvl >= 6,
    bagCap: [30, 60, 120, 200, 350, 600, 999][bagLvl],
    crumbleMul: Math.max(0.15, 1 - charmLvl * 0.15),
    pickLvl, bootLvl, bagLvl, charmLvl,
  };
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || state.owned.has(id)) return null;
  const group = UPGRADES.filter((u) => u.group === up.group);
  const pos = group.findIndex((u) => u.id === id);
  if (pos > 0 && !state.owned.has(group[pos - 1].id)) return 'Buy the earlier ' + up.group + ' upgrade first.';
  if (state.player.gems < up.cost) return 'Not enough gems — you need ' + up.cost + '.';
  state.player.gems -= up.cost;
  state.owned.add(id);
  return 'Bought ' + up.name + '!';
}

// Shop click regions, recomputed from the canvas size so main.js can hit-test.
export function shopRegions(canvas) {
  const regions = [];
  const pw = Math.min(760, canvas.width - 40), ph = Math.min(560, canvas.height - 40);
  const px = (canvas.width - pw) / 2, py = (canvas.height - ph) / 2;
  const groups = ['Pickaxes', 'Boots', 'Bags', 'Charms'];
  groups.forEach((g, gi) => {
    const colX = px + 16 + gi * (pw / 4);
    UPGRADES.filter((u) => u.group === g).forEach((u, ri) => {
      regions.push({ id: u.id, x: colX, y: py + 64 + ri * 62, w: pw / 4 - 24, h: 54 });
    });
  });
  regions.push({ id: '__close', x: px + pw - 92, y: py + 10, w: 80, h: 30 });
  return { regions, panel: { x: px, y: py, w: pw, h: ph } };
}
