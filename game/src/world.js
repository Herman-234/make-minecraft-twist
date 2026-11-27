// World generation, mining, placing and the crumbling-edge twist.
import { BLOCKS, WORLD_W, WORLD_H } from './config.js';
import { mulberry32 } from './rng.js';

export function genWorld(seed) {
  const rand = mulberry32(seed);
  const grid = new Uint8Array(WORLD_W * WORLD_H);
  const idx = (x, y) => y * WORLD_W + x;
  const inB = (x, y) => x >= 0 && x < WORLD_W && y >= 0 && y < WORLD_H;
  const set = (x, y, v) => { if (inB(x, y)) grid[idx(x, y)] = v; };
  const get = (x, y) => (inB(x, y) ? grid[idx(x, y)] : 0);
  const cx = WORLD_W / 2;
  const topY = new Array(WORLD_W).fill(0);
  for (let x = 0; x < WORLD_W; x++) {
    const edge = Math.abs(x - cx) / (WORLD_W / 2);
    const depth = Math.max(5, Math.round(26 * (1 - edge * edge) + rand() * 2));
    const top = 12 + Math.round(2 * Math.sin(x * 0.35) + rand() * 2);
    topY[x] = top;
    for (let y = top; y <= top + depth && y < WORLD_H; y++) {
      let b = 3;
      const deep = y - top;
      if (y === top) b = 1;
      else if (y <= top + 3) b = 2;
      else {
        const r = rand();
        if (deep > 18 && r < 0.012) b = 17;
        else if (deep > 13 && r < 0.03) b = 16;
        else if (deep > 7 && r < 0.06) b = 15;
        else if (r < 0.075) b = 11;
        else if (r < 0.10) b = 12;
        else if (r < 0.125) b = 13;
        else if (r < 0.15) b = 14;
        else if (deep <= 4 && r < 0.2) b = 4;
      }
      set(x, y, b);
    }
  }
  // Sky-timber trees with leafbloom crowns.
  for (let x = 6; x < WORLD_W - 6; x += 9 + Math.floor(rand() * 6)) {
    if (get(x, topY[x]) !== 1) continue;
    const h = 3 + Math.floor(rand() * 2);
    for (let i = 1; i <= h; i++) set(x, topY[x] - i, 5);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -h - 2; dy <= -h; dy++) {
        if (Math.abs(dx) + Math.abs(dy + h + 1) <= 3 && get(x + dx, topY[x] + dy) === 0) {
          set(x + dx, topY[x] + dy, 6);
        }
      }
    }
  }
  // Drifting cloudpuffs above the isle.
  for (let i = 0; i < 26; i++) {
    const x = 2 + Math.floor(rand() * (WORLD_W - 4));
    const y = 3 + Math.floor(rand() * 7);
    const w = 2 + Math.floor(rand() * 4);
    for (let dx = 0; dx < w; dx++) if (get(x + dx, y) === 0) set(x + dx, y, 10);
  }
  // The Heart Chest sleeps at the deepest point of the isle.
  const hx = Math.floor(cx);
  const hy = Math.min(topY[hx] + 22, WORLD_H - 4);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 0; dy++) set(hx + dx, hy + dy, 17);
  let solid = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i] !== 0) solid++;
  return { grid, topY, seed, chest: { tx: hx, ty: hy - 2, opened: false }, initialSolid: solid };
}

export function solidAt(world, x, y) {
  if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return false;
  return world.grid[y * WORLD_W + x] !== 0;
}
export function blockAt(world, x, y) {
  if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return 0;
  return world.grid[y * WORLD_W + x];
}
export function setBlock(world, x, y, v) {
  if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return;
  world.grid[y * WORLD_W + x] = v;
}
export function countSolid(world) {
  let n = 0;
  for (let i = 0; i < world.grid.length; i++) if (world.grid[i] !== 0) n++;
  return n;
}
export function islandIntegrity(world) {
  return countSolid(world) / world.initialSolid;
}

// Driftsand falls when nothing holds it up; cloudpuffs drift sideways.
export function stepWorld(world, tick) {
  for (let y = WORLD_H - 2; y >= 0; y--) {
    for (let x = 0; x < WORLD_W; x++) {
      const b = blockAt(world, x, y);
      if (b === 4 && blockAt(world, x, y + 1) === 0) {
        setBlock(world, x, y, 0);
        setBlock(world, x, y + 1, 4);
      }
    }
  }
  if (tick % 90 === 0) {
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        if (blockAt(world, x, y) === 10 && blockAt(world, x + 1, y) === 0 && x + 1 < WORLD_W) {
          setBlock(world, x, y, 0);
          setBlock(world, x + 1, y, 10);
        }
      }
    }
  }
}

function nearAnchorstone(world, x, y) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (blockAt(world, x + dx, y + dy) === 18) return true;
    }
  }
  return false;
}

// THE TWIST: the isle's outer edge crumbles away, a few blocks at a time.
// Anchorstone never crumbles and shields everything within 2 tiles.
// Returns the crumbled tiles so the renderer can burst them into debris.
export function crumbleEdge(world, protectedTiles, rand) {
  const lost = [];
  const rows = new Map();
  for (let y = 0; y < WORLD_H; y++) {
    let left = -1, right = -1;
    for (let x = 0; x < WORLD_W; x++) {
      if (blockAt(world, x, y) !== 0) { if (left === -1) left = x; right = x; }
    }
    if (left !== -1) rows.set(y, [left, right]);
  }
  const candidates = [];
  for (const [y, pair] of rows) {
    const [left, right] = pair;
    for (const x of [left, left + 1, right - 1, right]) {
      const b = blockAt(world, x, y);
      if (b === 0 || b === 18) continue;
      if (protectedTiles && protectedTiles.has(x + ',' + y)) continue;
      if (nearAnchorstone(world, x, y)) continue;
      candidates.push([x, y]);
    }
  }
  const take = Math.min(candidates.length, 2 + Math.floor(rand() * 2));
  for (let i = 0; i < take; i++) {
    const pick = candidates.splice(Math.floor(rand() * candidates.length), 1)[0];
    if (!pick) break;
    setBlock(world, pick[0], pick[1], 0);
    lost.push(pick);
  }
  return lost;
}
