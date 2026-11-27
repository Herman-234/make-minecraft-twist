// The skyfarer: movement, collision, mining and placing.
import { BLOCKS, TILE, WORLD_W, WORLD_H, GRAVITY, MOVE_SPEED, JUMP_VEL, REACH } from './config.js';
import { solidAt, blockAt, setBlock } from './world.js';

export function newPlayer(world) {
  const sx = Math.floor(WORLD_W / 2);
  const sy = world.topY[sx] - 2;
  return {
    x: sx * TILE + 2, y: sy * TILE, w: 12, h: 26,
    vx: 0, vy: 0, onGround: false, facing: 1, jumps: 0,
    lives: 3, gems: 0, shards: 0, crystalMined: 0, blocksPlaced: 0,
    inv: { 1: 12, 2: 20, 3: 16, 5: 8, 7: 6, 18: 2 },
    hotbar: [1, 2, 3, 5, 7, 8, 9, 18],
    hotSel: 0, mine: null, mineProg: 0, fell: 0,
  };
}

function tileSolid(world, tx, ty) {
  if (tx < 0 || tx >= WORLD_W) return true; // world walls
  if (ty < 0) return false;
  if (ty >= WORLD_H) return false;
  return solidAt(world, tx, ty);
}

export function updatePlayer(p, input, world, stats, dt) {
  const speed = MOVE_SPEED * stats.speedMul;
  const target = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  p.vx = target * speed;
  if (target !== 0) p.facing = target;
  p.vy += GRAVITY * (stats.feather ? 0.55 : 1);
  if (p.vy > 12) p.vy = 12;
  if (input.jumpPressed) {
    if (p.onGround) { p.vy = JUMP_VEL * stats.jumpMul; p.onGround = false; p.jumps = 1; }
    else if (stats.doubleJump && p.jumps < 2) { p.vy = JUMP_VEL * stats.jumpMul; p.jumps = 2; }
  }
  // Move X, then resolve.
  p.x += p.vx;
  let tx0 = Math.floor(p.x / TILE), tx1 = Math.floor((p.x + p.w - 0.01) / TILE);
  let ty0 = Math.floor(p.y / TILE), ty1 = Math.floor((p.y + p.h - 0.01) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (!tileSolid(world, tx, ty)) continue;
      if (p.vx > 0) p.x = tx * TILE - p.w - 0.01;
      else if (p.vx < 0) p.x = (tx + 1) * TILE + 0.01;
      p.vx = 0;
    }
  }
  // Move Y, then resolve.
  const wasGround = p.onGround;
  p.y += p.vy;
  p.onGround = false;
  tx0 = Math.floor(p.x / TILE); tx1 = Math.floor((p.x + p.w - 0.01) / TILE);
  ty0 = Math.floor(p.y / TILE); ty1 = Math.floor((p.y + p.h - 0.01) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (!tileSolid(world, tx, ty)) continue;
      if (p.vy > 0) { p.y = ty * TILE - p.h - 0.01; p.onGround = true; p.jumps = 0; }
      else if (p.vy < 0) { p.y = (ty + 1) * TILE + 0.01; }
      p.vy = 0;
    }
  }
  if (p.onGround && !wasGround) p.jumps = 0;
  // Fell into the void below the isle.
  if (p.y > WORLD_H * TILE + 80) {
    p.fell++;
    p.lives--;
    p.x = Math.floor(WORLD_W / 2) * TILE + 2;
    p.y = (world.topY[Math.floor(WORLD_W / 2)] - 2) * TILE;
    p.vx = 0; p.vy = 0;
    return 'fell';
  }
  return null;
}

// Hold left mouse on a block to mine it. Returns a mined event or null.
export function tryMine(p, world, stats, mouseTile, dt, onEvent) {
  if (!mouseTile) { p.mine = null; p.mineProg = 0; return; }
  const pcx = (p.x + p.w / 2) / TILE, pcy = (p.y + p.h / 2) / TILE;
  const dist = Math.max(Math.abs(mouseTile.x - pcx), Math.abs(mouseTile.y - pcy));
  const b = blockAt(world, mouseTile.x, mouseTile.y);
  if (b === 0 || dist > REACH) { p.mine = null; p.mineProg = 0; return; }
  const key = mouseTile.x + ',' + mouseTile.y;
  if (p.mine !== key) { p.mine = key; p.mineProg = 0; }
  const hard = BLOCKS[b].hard;
  p.mineProg += (dt / 16.7) * stats.pickMul / hard;
  if (p.mineProg >= 1) {
    p.mine = null; p.mineProg = 0;
    setBlock(world, mouseTile.x, mouseTile.y, 0);
    const def = BLOCKS[b];
    if (def.gems) p.gems += def.gems;
    else {
      const cap = stats.bagCap;
      p.inv[b] = Math.min(cap, (p.inv[b] || 0) + 1);
    }
    if (b === 17) p.crystalMined++;
    if (onEvent) onEvent({ type: 'mined', block: b, x: mouseTile.x, y: mouseTile.y });
  }
}

// Right-click an empty tile beside solid ground to place the hotbar block.
export function tryPlace(p, world, mouseTile, onEvent) {
  if (!mouseTile) return false;
  const pcx = (p.x + p.w / 2) / TILE, pcy = (p.y + p.h / 2) / TILE;
  const dist = Math.max(Math.abs(mouseTile.x - pcx), Math.abs(mouseTile.y - pcy));
  if (dist > REACH) return false;
  if (blockAt(world, mouseTile.x, mouseTile.y) !== 0) return false;
  // Needs a solid neighbour to stick to, and must not bury the player.
  const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let anchored = false;
  for (const [dx, dy] of neighbours) if (solidAt(world, mouseTile.x + dx, mouseTile.y + dy)) anchored = true;
  if (!anchored) return false;
  const px0 = Math.floor(p.x / TILE), px1 = Math.floor((p.x + p.w) / TILE);
  const py0 = Math.floor(p.y / TILE), py1 = Math.floor((p.y + p.h) / TILE);
  if (mouseTile.x >= px0 && mouseTile.x <= px1 && mouseTile.y >= py0 && mouseTile.y <= py1) return false;
  const id = p.hotbar[p.hotSel];
  if ((p.inv[id] || 0) <= 0) return false;
  p.inv[id]--;
  setBlock(world, mouseTile.x, mouseTile.y, id);
  p.blocksPlaced++;
  if (onEvent) onEvent({ type: 'placed', block: id, x: mouseTile.x, y: mouseTile.y });
  return true;
}
