// Skyfall Isles — a floating-isle voxel sandbox with one bent rule:
// the isle's edge crumbles away while you build outward.
// Mine 18 block kinds, help 6 islanders, buy 24 upgrades,
// gather 6 Star Shards and light the Sky Beacon before the sky keeps you.
import { TILE, WORLD_W, WORLD_H, SHARD_GOAL, CRUMBLE_BASE_MS, MAX_LIVES } from './config.js';
import { mulberry32 } from './rng.js';
import { genWorld, stepWorld, crumbleEdge, islandIntegrity, blockAt } from './world.js';
import { newPlayer, updatePlayer, tryMine, tryPlace } from './player.js';
import { spawnNpcs, npcNear, questReady, completeQuest, deriveStats, buyUpgrade, shopRegions } from './npcs.js';
import { draw } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

function freshState() {
  const world = genWorld(seed);
  const player = newPlayer(world);
  const npcs = spawnNpcs(world);
  return {
    world, player, npcs,
    cam: { x: 0, y: 0 },
    screen: 'title',
    tick: 0, time: 0,
    owned: new Set(),
    unlocks: new Set(),
    particles: [],
    debris: [],
    toast: '', toastUntil: 0,
    dialogNpc: null, questReady: false,
    nearNpc: null,
    crumbleAt: performance.now() + CRUMBLE_BASE_MS,
    crumbleWarn: 0,
    integrity: 1,
    shardMsg: '',
    crystalShardGiven: false,
    chestGiven: false,
    shopMsg: '',
    keys: {},
    mouse: { x: 0, y: 0, left: false, right: false },
    shotReady: false,
    over: false,
  };
}

let state = freshState();
let stats = deriveStats(state);
let rand = mulberry32(seed * 31 + 5);

function say(msg, ms) {
  state.toast = msg;
  state.toastUntil = performance.now() + (ms || 2600);
}

function beep(freq, dur) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    state.audio = state.audio || new AC();
    const o = state.audio.createOscillator();
    const g = state.audio.createGain();
    o.frequency.value = freq;
    o.connect(g); g.connect(state.audio.destination);
    g.gain.setValueAtTime(0.08, state.audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, state.audio.currentTime + (dur || 0.08));
    o.start(); o.stop(state.audio.currentTime + (dur || 0.08));
  } catch (e) { /* sound is garnish; silence never breaks the game */ }
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x * TILE + 8, y: y * TILE + 8,
      vx: (rand() - 0.5) * 3, vy: -rand() * 2.5,
      life: 30 + rand() * 20, max: 50, size: 3 + rand() * 3, color,
    });
  }
}

function onGameEvent(ev) {
  if (ev.type === 'mined') {
    beep(ev.block === 17 ? 880 : 220, 0.07);
    const colors = { 1: '#5cb85c', 3: '#8d97a3', 15: '#b9c0c9', 16: '#f2c94c', 17: '#c9a7ff' };
    burst(ev.x, ev.y, colors[ev.block] || '#ffffff', 8);
    if (ev.block === 17 && state.player.crystalMined >= 12 && !state.crystalShardGiven) {
      state.crystalShardGiven = true;
      state.player.shards++;
      say('12 Starcrystal mined — a Star Shard forms in your pack!', 3400);
      beep(660, 0.15);
    }
  }
  if (ev.type === 'placed') {
    beep(330, 0.05);
    burst(ev.x, ev.y, '#ffffff', 4);
  }
}

function mouseTile() {
  const wx = state.mouse.x + state.cam.x;
  const wy = state.mouse.y + state.cam.y;
  return { x: Math.floor(wx / TILE), y: Math.floor(wy / TILE) };
}

function protectedTiles() {
  const set = new Set();
  for (const n of state.npcs) set.add(n.tx + ',' + (n.ty + 1));
  return set;
}

function step(dt) {
  state.tick++;
  state.time += dt;
  const p = state.player;
  if (state.toast && performance.now() > state.toastUntil) state.toast = '';
  // Particles drift and fade.
  for (const pt of state.particles) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life--; }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  if (state.screen !== 'play') return;
  // Camera follows the skyfarer.
  state.cam.x = Math.max(0, Math.min(WORLD_W * TILE - canvas.width, p.x + p.w / 2 - canvas.width / 2));
  state.cam.y = Math.max(0, Math.min(WORLD_H * TILE - canvas.height, p.y + p.h / 2 - canvas.height / 2));
  // World ticks: sand falls, clouds drift.
  stepWorld(state.world, state.tick);
  // The twist: the edge crumbles on a timer, slowed by Anchor Charms.
  if (performance.now() >= state.crumbleAt) {
    const lost = crumbleEdge(state.world, protectedTiles(), rand);
    for (const [x, y] of lost) burst(x, y, '#8d97a3', 6);
    if (lost.length > 0) {
      state.crumbleWarn = 150;
      beep(140, 0.2);
    }
    state.crumbleAt = performance.now() + CRUMBLE_BASE_MS * stats.crumbleMul;
  }
  if (state.crumbleWarn > 0) state.crumbleWarn--;
  state.integrity = islandIntegrity(state.world);
  // The Heart Chest: walk up to it and press E for a shard.
  const ch = state.world.chest;
  const ptx = Math.floor((p.x + p.w / 2) / TILE), pty = Math.floor((p.y + p.h / 2) / TILE);
  if (!ch.opened && Math.abs(ptx - ch.tx) <= 1 && Math.abs(pty - ch.ty) <= 1) {
    state.nearChest = true;
  } else state.nearChest = false;
  // Movement and mining.
  const input = {
    left: !!(state.keys['ArrowLeft'] || state.keys['a'] || state.keys['A']),
    right: !!(state.keys['ArrowRight'] || state.keys['d'] || state.keys['D']),
    jumpPressed: false,
  };
  if (state.jumpQueued) { input.jumpPressed = true; state.jumpQueued = false; }
  input.jump = !!(state.keys['ArrowUp'] || state.keys['w'] || state.keys['W'] || state.keys[' ']);
  if (input.jump && p.onGround) input.jumpPressed = true;
  const fell = updatePlayer(p, input, state.world, stats, dt);
  if (fell === 'fell') {
    say('You fell into the sky! ' + p.lives + ' lives left.', 3000);
    beep(110, 0.3);
    if (p.lives <= 0) { state.screen = 'lose'; state.over = true; }
  }
  if (state.mouse.left) tryMine(p, state.world, stats, mouseTile(), dt, onGameEvent);
  else { p.mine = null; p.mineProg = 0; }
  state.nearNpc = npcNear(state.npcs, p);
  // Win check: the beacon burns when all six shards are gathered.
  if (p.shards >= SHARD_GOAL && state.screen === 'play') {
    state.screen = 'win';
    state.over = true;
    beep(880, 0.4);
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(50, now - last);
  last = now;
  step(dt);
  draw(state, ctx, canvas);
  if (!state.shotReady) {
    state.shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(loop);
}

// ---------- input: keyboard ----------
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  if (e.repeat) return;
  state.keys[e.key] = true;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') state.jumpQueued = true;
  const p = state.player;
  if (e.key >= '1' && e.key <= '8') {
    const i = Number(e.key) - 1;
    if (i < p.hotbar.length) p.hotSel = i;
  }
  if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    state.screen = 'play';
    say('Light the beacon: gather 6 Star Shards!', 3600);
    return;
  }
  if (e.key === 'r' || e.key === 'R') {
    const keepSeed = seed;
    state = freshState();
    stats = deriveStats(state);
    rand = mulberry32(keepSeed * 31 + 5);
    if (shot) stageShot();
    else state.screen = 'title';
    return;
  }
  if (state.screen === 'play' && (e.key === 'q' || e.key === 'Q')) { state.screen = 'shop'; return; }
  if (state.screen === 'shop' && e.key === 'Escape') { state.screen = 'play'; return; }
  if (state.screen === 'play' && (e.key === 'e' || e.key === 'E')) {
    if (state.nearChest && !state.world.chest.opened) {
      state.world.chest.opened = true;
      p.shards++;
      say('The Heart Chest opens — a Star Shard!', 3200);
      beep(740, 0.2);
      return;
    }
    if (state.nearNpc) {
      state.dialogNpc = state.nearNpc;
      state.dialogNpc.talked = true;
      state.questReady = questReady(state.dialogNpc, p);
      state.screen = 'dialog';
    }
    return;
  }
  if (state.screen === 'dialog' && e.key === 'Enter' && state.dialogNpc && !state.dialogNpc.done && state.questReady) {
    const msg = completeQuest(state.dialogNpc, p, state);
    stats = deriveStats(state);
    say(msg, 3600);
    beep(660, 0.15);
    state.screen = 'play';
    return;
  }
  if (state.screen === 'dialog' && e.key === 'Escape') { state.screen = 'play'; return; }
});
window.addEventListener('keyup', (e) => { state.keys[e.key] = false; });

// ---------- input: mouse ----------
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  state.mouse.x = e.clientX - r.left;
  state.mouse.y = e.clientY - r.top;
});
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) state.mouse.left = true;
  if (e.button === 2) state.mouse.right = true;
  if (state.screen === 'title') { state.screen = 'play'; say('Light the beacon: gather 6 Star Shards!', 3600); return; }
  if (state.screen === 'shop') {
    const { regions } = shopRegions(canvas);
    for (const rg of regions) {
      if (state.mouse.x >= rg.x && state.mouse.x <= rg.x + rg.w && state.mouse.y >= rg.y && state.mouse.y <= rg.y + rg.h) {
        if (rg.id === '__close') { state.screen = 'play'; return; }
        const msg = buyUpgrade(state, rg.id);
        if (msg) { say(msg, 2200); stats = deriveStats(state); }
        return;
      }
    }
  }
  if (state.screen === 'play' && state.mouse.right) {
    tryPlace(state.player, state.world, mouseTile(), onGameEvent);
    state.mouse.right = false;
  }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) state.mouse.left = false;
  if (e.button === 2) state.mouse.right = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- screenshot staging (?shot=start|play|end&seed=N) ----------
function stageShot() {
  const p = state.player;
  if (shot === 'start') { state.screen = 'title'; return; }
  if (shot === 'play') {
    state.screen = 'play';
    // A lived-in mid-game: a bridge built outward, shards half gathered.
    p.gems = 86; p.shards = 3;
    p.inv[8] = 24; p.inv[7] = 18;
    const top = state.world.topY[Math.floor(WORLD_W / 2)];
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(WORLD_W / 2) + 8 + i;
      if (blockAt(state.world, x, top - 1) === 0) state.world.grid[(top - 1) * WORLD_W + x] = 8;
    }
    p.x = (Math.floor(WORLD_W / 2) + 4) * TILE;
    p.y = (top - 3) * TILE;
    state.cam.x = Math.max(0, p.x - canvas.width / 2);
    state.cam.y = Math.max(0, Math.min(WORLD_H * TILE - canvas.height, p.y - canvas.height / 2));
    return;
  }
  if (shot === 'end') {
    p.shards = SHARD_GOAL; p.gems = 214; p.blocksPlaced = 41;
    state.screen = 'win'; state.over = true;
  }
}
if (shot) stageShot();
requestAnimationFrame(loop);

