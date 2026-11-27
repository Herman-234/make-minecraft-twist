// Skyfall Isles — content counts the game is built around:
// 18 mineable block types, 6 islander NPCs with quests, 24 shop upgrades.
export const TILE = 16;
export const WORLD_W = 120;
export const WORLD_H = 56;
export const GRAVITY = 0.5;
export const MOVE_SPEED = 2.7;
export const JUMP_VEL = -8.6;
export const REACH = 5; // tiles

// id, name, colours, hardness (mine seconds at pick level 1), falls?, gem drop
export const BLOCKS = [
  null,
  { name: 'Skygrass',    color: '#5cb85c', dark: '#3e8f46', hard: 1 },
  { name: 'Cloudsoil',   color: '#8a6a4f', dark: '#6b4f38', hard: 1 },
  { name: 'Skystone',    color: '#8d97a3', dark: '#6d7683', hard: 2 },
  { name: 'Driftsand',   color: '#e8d27a', dark: '#c9ad55', hard: 1, falls: true },
  { name: 'Skytimber',   color: '#9a6b3f', dark: '#7a5230', hard: 2 },
  { name: 'Leafbloom',   color: '#3fae5a', dark: '#2f8a45', hard: 1 },
  { name: 'Cloudplank',  color: '#c9a06a', dark: '#a37f50', hard: 2 },
  { name: 'Skybrick',    color: '#b0584a', dark: '#8f4238', hard: 3 },
  { name: 'Starglass',   color: '#bfe8ff', dark: '#8fc8e8', hard: 2 },
  { name: 'Cloudpuff',   color: '#f2f6ff', dark: '#d5deef', hard: 1 },
  { name: 'Emberstone',  color: '#e8763a', dark: '#c05a26', hard: 3 },
  { name: 'Frostshard',  color: '#a8e8f0', dark: '#7fc8d8', hard: 2 },
  { name: 'Skycoral',    color: '#ff7fa8', dark: '#e85a88', hard: 2 },
  { name: 'Mossglow',    color: '#7ac74f', dark: '#5da83a', hard: 1 },
  { name: 'Ironvein',    color: '#b9c0c9', dark: '#8f979f', hard: 3, gems: 4 },
  { name: 'Goldvein',    color: '#f2c94c', dark: '#d4a92a', hard: 4, gems: 10 },
  { name: 'Starcrystal', color: '#c9a7ff', dark: '#9a6ee8', hard: 5, gems: 25 },
  { name: 'Anchorstone', color: '#4a4e6d', dark: '#33364e', hard: 5 },
];
export const BLOCK_COUNT = 18;

// 6 islanders — each has a story, a spot on the isle and one quest.
export const NPC_DEFS = [
  { id: 'pip',   name: 'Pip',      role: 'Cartographer', color: '#e8b13c', quest: { type: 'give', need: { 5: 10 }, text: 'Bring me 10 Skytimber and I will chart the crystal veins for you.' }, reward: { gems: 40, text: 'Pip marks every crystal vein on your map. +40 gems.' } },
  { id: 'moss',  name: 'Moss',     role: 'Gardener',     color: '#7ac74f', quest: { type: 'give', need: { 6: 8, 14: 6 }, text: 'My garden needs 8 Leafbloom and 6 Mossglow. Bring them and take a Star Shard.' }, reward: { shards: 1, text: 'Moss hands you a Star Shard, warm as sunrise.' } },
  { id: 'flint', name: 'Flint',    role: 'Smith',        color: '#c96a3b', quest: { type: 'give', need: { 15: 5 }, text: 'Five Ironvein and I will forge you a Steel Pick. No ore, no pick.' }, reward: { gems: 25, unlock: 'steel', text: 'Flint forges your Steel Pick. Mining is twice as fast now.' } },
  { id: 'wren',  name: 'Wren',     role: 'Skyfisher',    color: '#5aa8e8', quest: { type: 'give', need: { 13: 6 }, text: 'The sky-fish only bite Skycoral. Fetch 6 and I will teach you cloud-stepping.' }, reward: { gems: 30, unlock: 'cloudstep', text: 'Wren teaches you cloud-stepping: double jump unlocked.' } },
  { id: 'bram',  name: 'Old Bram', role: 'Keeper',       color: '#b8b0a0', quest: { type: 'build', need: 25, text: 'This isle shrinks every day. Place 25 blocks — build outward — and prove it can grow.' }, reward: { shards: 1, text: 'Old Bram nods slowly and gives you a Star Shard.' } },
  { id: 'nova',  name: 'Nova',     role: 'Star-reader',  color: '#c9a7ff', quest: { type: 'give', need: { 17: 3 }, text: 'Three Starcrystal and the stars will answer. That is the price of the sky.' }, reward: { shards: 1, text: 'Nova reads the stars: a Star Shard falls into your hands.' } },
];

// 24 upgrades in 4 groups of 6. Costs in gems.
export const UPGRADES = [
  { id: 'pick1', group: 'Pickaxes', name: 'Stone Pick',    cost: 15,  desc: 'Mine 25% faster.' },
  { id: 'pick2', group: 'Pickaxes', name: 'Iron Pick',     cost: 35,  desc: 'Mine 50% faster.' },
  { id: 'pick3', group: 'Pickaxes', name: 'Gold Pick',     cost: 70,  desc: 'Mine 75% faster.' },
  { id: 'pick4', group: 'Pickaxes', name: 'Crystal Pick',  cost: 120, desc: 'Mine twice as fast.' },
  { id: 'pick5', group: 'Pickaxes', name: 'Ember Pick',    cost: 200, desc: 'Mine 2.5x as fast.' },
  { id: 'pick6', group: 'Pickaxes', name: 'Star Pick',     cost: 320, desc: 'Mine 3x as fast.' },
  { id: 'boot1', group: 'Boots',    name: 'Swift Boots',   cost: 20,  desc: 'Walk 15% faster.' },
  { id: 'boot2', group: 'Boots',    name: 'Cloud Boots',   cost: 45,  desc: 'Jump higher.' },
  { id: 'boot3', group: 'Boots',    name: 'Feather Boots', cost: 80,  desc: 'Walk 30% faster.' },
  { id: 'boot4', group: 'Boots',    name: 'Storm Boots',   cost: 130, desc: 'Jump much higher.' },
  { id: 'boot5', group: 'Boots',    name: 'Gale Boots',    cost: 210, desc: 'Walk 50% faster.' },
  { id: 'boot6', group: 'Boots',    name: 'Sky Boots',     cost: 300, desc: 'Feather fall: drift down gently.' },
  { id: 'bag1',  group: 'Bags',     name: 'Pouch',         cost: 10,  desc: 'Carry 60 of each block.' },
  { id: 'bag2',  group: 'Bags',     name: 'Satchel',       cost: 25,  desc: 'Carry 120 of each block.' },
  { id: 'bag3',  group: 'Bags',     name: 'Pack',          cost: 50,  desc: 'Carry 200 of each block.' },
  { id: 'bag4',  group: 'Bags',     name: 'Chestpack',     cost: 90,  desc: 'Carry 350 of each block.' },
  { id: 'bag5',  group: 'Bags',     name: 'Vaultpack',     cost: 150, desc: 'Carry 600 of each block.' },
  { id: 'bag6',  group: 'Bags',     name: 'Hoardpack',     cost: 240, desc: 'Carry 999 of each block.' },
  { id: 'charm1', group: 'Charms',  name: 'Anchor Charm I',   cost: 30,  desc: 'Edges crumble 15% slower.' },
  { id: 'charm2', group: 'Charms',  name: 'Anchor Charm II',  cost: 60,  desc: 'Edges crumble 30% slower.' },
  { id: 'charm3', group: 'Charms',  name: 'Anchor Charm III', cost: 100, desc: 'Edges crumble 45% slower.' },
  { id: 'charm4', group: 'Charms',  name: 'Anchor Charm IV',  cost: 160, desc: 'Edges crumble 60% slower.' },
  { id: 'charm5', group: 'Charms',  name: 'Anchor Charm V',   cost: 230, desc: 'Edges crumble 75% slower.' },
  { id: 'charm6', group: 'Charms',  name: 'Anchor Charm VI',  cost: 320, desc: 'Edges barely crumble at all.' },
];
export const SHARD_GOAL = 6;
export const CRUMBLE_BASE_MS = 12000;
export const MAX_LIVES = 3;
