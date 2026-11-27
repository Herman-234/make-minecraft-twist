// All drawing: sky, isle, islanders, the skyfarer, HUD and screens.
import { BLOCKS, TILE, WORLD_W, WORLD_H, SHARD_GOAL, UPGRADES } from './config.js';
import { hash2 } from './rng.js';
import { blockAt } from './world.js';
import { shopRegions } from './npcs.js';

export function draw(state, ctx, cv) {
  const W = cv.width, H = cv.height;
  const cam = state.cam;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b2a52'); sky.addColorStop(0.55, '#7fb2e8'); sky.addColorStop(1, '#f2c98a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Stars above the isle.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const sx = hash2(i, 3, state.world.seed) * W;
    const sy = hash2(i, 7, state.world.seed) * H * 0.35;
    ctx.globalAlpha = 0.4 + hash2(i, 11, state.world.seed) * 0.6;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Distant drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 8; i++) {
    const cxp = ((hash2(i, 21, state.world.seed) * W * 1.4 + state.tick * 0.12 * (1 + (i % 3))) % (W + 240)) - 120;
    const cyp = 30 + hash2(i, 29, state.world.seed) * 130;
    ctx.beginPath();
    ctx.ellipse(cxp, cyp, 46, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cxp + 30, cyp + 6, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiles in view.
  const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + W) / TILE) + 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + H) / TILE) + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const b = blockAt(state.world, x, y);
      if (b === 0) continue;
      const def = BLOCKS[b];
      const px = x * TILE - cam.x, py = y * TILE - cam.y;
      ctx.fillStyle = def.color;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = def.dark;
      ctx.fillRect(px, py + TILE - 4, TILE, 4);
      ctx.fillRect(px, py, 4, TILE);
      // Deterministic speckle so each block reads as its own kind.
      const h = hash2(x, y, state.world.seed);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      if (h > 0.5) ctx.fillRect(px + 4 + Math.floor(h * 6), py + 4, 3, 3);
      if (b === 15 || b === 16 || b === 17) {
        ctx.fillStyle = b === 17 ? '#ffffff' : '#fff2b0';
        ctx.fillRect(px + 5, py + 5, 3, 3);
        ctx.fillRect(px + 10, py + 9, 3, 3);
      }
      if (b === 18) {
        ctx.strokeStyle = '#8f95c9'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
      }
    }
  }
  // The Heart Chest.
  const ch = state.world.chest;
  if (!ch.opened) {
    const cxp = ch.tx * TILE - cam.x, cyp = ch.ty * TILE - cam.y;
    ctx.fillStyle = '#f2c94c'; ctx.fillRect(cxp, cyp, TILE, TILE);
    ctx.fillStyle = '#8a6a1f'; ctx.fillRect(cxp + 6, cyp + 6, 4, 4);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace';
    ctx.fillText('★', cxp + 2, cyp - 2);
  }
  // Beacon: lights up with every shard.
  const bx = Math.floor(WORLD_W / 2) * TILE - cam.x;
  const by = (state.world.topY[Math.floor(WORLD_W / 2)] - 3) * TILE - cam.y;
  ctx.fillStyle = '#4a4e6d'; ctx.fillRect(bx - 3, by, 22, 48);
  const glow = state.player.shards / SHARD_GOAL;
  ctx.fillStyle = glow >= 1 ? '#ffe66d' : '#c9a7ff';
  ctx.beginPath(); ctx.arc(bx + 8, by - 6, 6 + glow * 6, 0, Math.PI * 2); ctx.fill();
  if (glow > 0) {
    ctx.fillStyle = 'rgba(255,230,109,' + (0.25 + glow * 0.5) + ')';
    ctx.fillRect(bx + 5, by - 90 * glow, 6, 90 * glow);
  }
  // Islanders.
  for (const n of state.npcs) {
    const nx = n.tx * TILE + 8 - cam.x, ny = n.ty * TILE + 16 - cam.y;
    ctx.fillStyle = n.def.color;
    ctx.fillRect(nx - 6, ny - 14, 12, 14); // body
    ctx.beginPath(); ctx.arc(nx, ny - 18, 6, 0, Math.PI * 2); ctx.fill(); // head
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace';
    ctx.fillText(n.def.name, nx - 12, ny - 28);
    if (!n.done) {
      ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 13px monospace';
      ctx.fillText('!', nx + 8, ny - 26);
    }
  }
  // The skyfarer.
  const p = state.player;
  const pxp = p.x - cam.x, pyp = p.y - cam.y;
  ctx.fillStyle = '#2f6db3';
  ctx.fillRect(pxp, pyp + 8, p.w, p.h - 8); // coat
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(pxp + p.w / 2, pyp + 5, 6, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#e84a4a';
  ctx.fillRect(pxp + (p.facing > 0 ? 4 : -6), pyp + 10, 10, 3); // scarf
  ctx.fillStyle = '#2f6db3';
  ctx.fillRect(pxp + 1, pyp + p.h - 3, 4, 3);
  ctx.fillRect(pxp + 7, pyp + p.h - 3, 4, 3);
  // Mining progress ring on the target block.
  if (p.mine && p.mineProg > 0) {
    const [mx, my] = p.mine.split(',').map(Number);
    const txp = mx * TILE - cam.x, typ = my * TILE - cam.y;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(txp + 8, typ + 8, 9, -Math.PI / 2, -Math.PI / 2 + p.mineProg * Math.PI * 2);
    ctx.stroke();
  }
  // Particles and falling debris.
  for (const pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillRect(pt.x - cam.x, pt.y - cam.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  drawHud(state, ctx, W, H);
  if (state.screen === 'title') drawTitle(state, ctx, W, H);
  if (state.screen === 'dialog') drawDialog(state, ctx, W, H);
  if (state.screen === 'shop') drawShop(state, ctx, W, H);
  if (state.screen === 'win') drawEnd(state, ctx, W, H, true);
  if (state.screen === 'lose') drawEnd(state, ctx, W, H, false);
  if (state.toast) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    const tw = ctx.measureText(state.toast).width + 24;
    ctx.fillRect((W - tw) / 2, H - 84, tw, 26);
    ctx.fillStyle = '#ffe66d'; ctx.font = '13px monospace';
    ctx.fillText(state.toast, (W - tw) / 2 + 12, H - 66);
  }
}

function drawHud(state, ctx, W, H) {
  const p = state.player;
  ctx.fillStyle = 'rgba(10,14,30,0.72)';
  ctx.fillRect(0, 0, W, 34);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace';
  ctx.fillText('♥'.repeat(Math.max(0, p.lives)) + '♡'.repeat(Math.max(0, 3 - p.lives)), 10, 22);
  ctx.fillStyle = '#ffe66d';
  ctx.fillText('◆ ' + p.gems + ' gems', 90, 22);
  ctx.fillStyle = '#c9a7ff';
  ctx.fillText('★ ' + p.shards + '/' + SHARD_GOAL + ' shards', 200, 22);
  const integ = state.integrity;
  ctx.fillStyle = '#333'; ctx.fillRect(330, 11, 150, 12);
  ctx.fillStyle = integ > 0.6 ? '#5cb85c' : integ > 0.4 ? '#e8b13c' : '#e84a4a';
  ctx.fillRect(330, 11, 150 * integ, 12);
  ctx.fillStyle = '#ffffff'; ctx.font = '11px monospace';
  ctx.fillText('ISLE ' + Math.round(integ * 100) + '%', 486, 22);
  ctx.fillText('Q shop · E talk · R restart', W - 210, 22);
  // Hotbar.
  const hbY = H - 44;
  p.hotbar.forEach((id, i) => {
    const bx = 10 + i * 40;
    ctx.fillStyle = i === p.hotSel ? 'rgba(255,230,109,0.9)' : 'rgba(10,14,30,0.7)';
    ctx.fillRect(bx, hbY, 36, 36);
    ctx.fillStyle = BLOCKS[id].color;
    ctx.fillRect(bx + 5, hbY + 5, 26, 26);
    ctx.fillStyle = '#ffffff'; ctx.font = '10px monospace';
    ctx.fillText(String(i + 1), bx + 3, hbY + 13);
    ctx.fillText(String(p.inv[id] || 0), bx + 20, hbY + 33);
  });
  ctx.fillStyle = '#ffffff'; ctx.font = '12px monospace';
  ctx.fillText('Selected: ' + BLOCKS[p.hotbar[p.hotSel]].name, 10 + p.hotbar.length * 40 + 8, hbY + 22);
  if (state.nearNpc) {
    ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 13px monospace';
    ctx.fillText('Press E — talk to ' + state.nearNpc.def.name + ' the ' + state.nearNpc.def.role, 10, 52);
  }
  if (state.crumbleWarn > 0) {
    ctx.fillStyle = '#ff6b5e'; ctx.font = 'bold 14px monospace';
    ctx.fillText('⚠ THE EDGE IS CRUMBLING — anchor it with Anchorstone!', 10, 72);
  }
}

function panel(ctx, W, H, pw, ph) {
  const x = (W - pw) / 2, y = (H - ph) / 2;
  ctx.fillStyle = 'rgba(8,12,28,0.92)';
  ctx.fillRect(x, y, pw, ph);
  ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, pw, ph);
  return { x, y, w: pw, h: ph };
}

function drawTitle(state, ctx, W, H) {
  const pn = panel(ctx, W, H, 560, 330);
  ctx.fillStyle = '#c9a7ff'; ctx.font = 'bold 26px monospace';
  ctx.fillText('SKYFALL ISLES', pn.x + 30, pn.y + 48);
  ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 14px monospace';
  ctx.fillText('18 blocks · 6 islanders · 24 upgrades', pn.x + 30, pn.y + 76);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px monospace';
  const lines = [
    'A floating isle in the sky — and its edges crumble away',
    'while you build. Mine, build outward, anchor the rim',
    'with Anchorstone, and light the Sky Beacon with 6 Star Shards.',
    '',
    'Move: A / D or ← / →    Jump: W / Space (double jump later)',
    'Mine: hold left click    Place: right click    Hotbar: 1–8',
    'Talk: E near an islander    Shop: Q    Restart: R',
    'Fall off the isle 3 times and the sky keeps you.',
    '',
    'Click or press Enter to play.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, pn.x + 30, pn.y + 106 + i * 19));
}

function drawDialog(state, ctx, W, H) {
  const n = state.dialogNpc;
  if (!n) return;
  const pn = panel(ctx, W, H, 560, 230);
  ctx.fillStyle = n.def.color; ctx.font = 'bold 16px monospace';
  ctx.fillText(n.def.name + ' — ' + n.def.role, pn.x + 24, pn.y + 36);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px monospace';
  const wrap = (s) => {
    const words = s.split(' ');
    const out = ['']; let li = 0;
    for (const w of words) {
      if ((out[li] + ' ' + w).length > 58) { li++; out[li] = ''; }
      out[li] = (out[li] ? out[li] + ' ' : '') + w;
    }
    return out;
  };
  const text = n.done ? 'Thank you, skyfarer. The isle remembers what you did.' : n.def.quest.text;
  wrap(text).forEach((l, i) => ctx.fillText(l, pn.x + 24, pn.y + 66 + i * 19));
  const ready = state.questReady;
  ctx.fillStyle = ready ? '#5cb85c' : '#888888'; ctx.font = 'bold 13px monospace';
  ctx.fillText(ready ? '[Enter] Complete the quest' : '[Esc] Close — quest not ready yet', pn.x + 24, pn.y + 190);
}

function drawShop(state, ctx, W, H) {
  const cv = { width: W, height: H };
  const { panel: pn } = shopRegions(cv);
  ctx.fillStyle = 'rgba(8,12,28,0.94)';
  ctx.fillRect(pn.x, pn.y, pn.w, pn.h);
  ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 2;
  ctx.strokeRect(pn.x, pn.y, pn.w, pn.h);
  ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 16px monospace';
  ctx.fillText('SKY SHOP — ' + state.player.gems + ' gems  (click to buy, Esc to close)', pn.x + 16, pn.y + 30);
  const groups = ['Pickaxes', 'Boots', 'Bags', 'Charms'];
  groups.forEach((g, gi) => {
    const colX = pn.x + 16 + gi * (pn.w / 4);
    ctx.fillStyle = '#c9a7ff'; ctx.font = 'bold 12px monospace';
    ctx.fillText(g, colX, pn.y + 56);
    UPGRADES.filter((u) => u.group === g).forEach((u, ri) => {
      const y = pn.y + 64 + ri * 62;
      const owned = state.owned.has(u.id);
      ctx.fillStyle = owned ? 'rgba(92,184,92,0.35)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(colX, y, pn.w / 4 - 24, 54);
      ctx.fillStyle = owned ? '#9be89b' : '#ffffff'; ctx.font = 'bold 11px monospace';
      ctx.fillText(u.name, colX + 6, y + 16);
      ctx.fillStyle = '#ffe66d'; ctx.font = '11px monospace';
      ctx.fillText(owned ? 'OWNED' : u.cost + ' gems', colX + 6, y + 32);
      ctx.fillStyle = '#cccccc'; ctx.font = '10px monospace';
      ctx.fillText(u.desc, colX + 6, y + 46);
    });
  });
}

function drawEnd(state, ctx, W, H, won) {
  const pn = panel(ctx, W, H, 520, 260);
  ctx.fillStyle = won ? '#ffe66d' : '#ff6b5e'; ctx.font = 'bold 24px monospace';
  ctx.fillText(won ? 'THE BEACON BURNS BRIGHT!' : 'THE SKY KEPT YOU', pn.x + 30, pn.y + 52);
  ctx.fillStyle = '#ffffff'; ctx.font = '14px monospace';
  const p = state.player;
  const lines = won
    ? ['Six Star Shards lit the Sky Beacon. The isle is safe —', 'for now. The edges still crumble, but you built', 'outward and held the sky together.', '', 'Shards: ' + p.shards + '/' + SHARD_GOAL + '   Gems: ' + p.gems + '   Blocks placed: ' + p.blocksPlaced, '', 'Press R to play again.']
    : ['You fell from the isle three times. The clouds close', 'over Skyfall Isles… this time.', '', 'Shards: ' + p.shards + '/' + SHARD_GOAL + '   Gems: ' + p.gems + '   Blocks placed: ' + p.blocksPlaced, '', 'Press R to try again.'];
  lines.forEach((l, i) => ctx.fillText(l, pn.x + 30, pn.y + 86 + i * 21));
}
