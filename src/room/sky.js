import * as THREE from 'three';
import { canvasTex, rng } from './kit.js';

// The view out of the window: San Francisco, drawn in code, painted by the live weather.
// weather = { kind: 'clear'|'cloudy'|'fog'|'rain'|'storm', day: bool }

const W = 1024, H = 640;

function skyline(ctx, ink, lit) {
  const r = rng(42);
  const base = H * 0.86;
  ctx.fillStyle = ink;
  // Hills first.
  ctx.beginPath();
  ctx.moveTo(0, base);
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, base - 40 - Math.sin(x / 140) * 26 - Math.sin(x / 47) * 6);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  // Towers, with one tall pyramid in the middle because it is that city.
  const towers = [];
  let x = 40;
  while (x < W - 40) {
    const w = 18 + r() * 42;
    const h = 40 + r() * 150 * (1 - Math.abs(x - W * 0.5) / (W * 0.62));
    towers.push([x, w, Math.max(30, h)]);
    x += w + 2 + r() * 8;
  }
  for (const [tx, tw, th] of towers) ctx.fillRect(tx, base - th, tw, th + 60);
  const px = W * 0.47, ph = 300;
  ctx.beginPath();
  ctx.moveTo(px - 26, base); ctx.lineTo(px - 4, base - ph); ctx.lineTo(px, base - ph - 26); ctx.lineTo(px + 4, base - ph); ctx.lineTo(px + 26, base); ctx.fill();
  ctx.fillRect(px - 40, base - 60, 14, 60); ctx.fillRect(px + 26, base - 60, 14, 60);
  // A bridge on the left edge, mostly hidden by hills.
  ctx.fillRect(70, base - 220, 10, 200);
  ctx.fillRect(62, base - 160, 26, 6);
  ctx.strokeStyle = ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-40, base - 60); ctx.quadraticCurveTo(30, base - 40, 75, base - 218); ctx.quadraticCurveTo(140, base - 70, 240, base - 70); ctx.stroke();
  if (lit) {
    for (const [tx, tw, th] of towers) {
      for (let yy = base - th + 8; yy < base - 6; yy += 9) {
        for (let xx = tx + 4; xx < tx + tw - 4; xx += 7) {
          if (r() < 0.16) {
            ctx.fillStyle = r() < 0.8 ? 'rgba(255,214,150,.85)' : 'rgba(180,210,255,.8)';
            ctx.fillRect(xx, yy, 3, 4);
          }
        }
      }
    }
    // The red light on top of the pyramid.
    ctx.fillStyle = '#ff4030'; ctx.beginPath(); ctx.arc(px, base - ph - 30, 3, 0, Math.PI * 2); ctx.fill();
  }
}

export function makeSky() {
  const tex = canvasTex(W, H, () => {});
  const fogTex = canvasTex(512, 256, () => {});
  fogTex.wrapS = THREE.RepeatWrapping;
  const rainTex = canvasTex(256, 512, (ctx, w, h) => {
    const r = rng(5);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = r() * w, y = r() * h, len = 6 + r() * 22;
      ctx.strokeStyle = `rgba(200,220,255,${0.12 + r() * 0.3})`;
      ctx.lineWidth = 1 + r() * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1, y + len); ctx.stroke();
      if (r() < 0.3) { ctx.fillStyle = 'rgba(220,235,255,.35)'; ctx.beginPath(); ctx.arc(x, y + len, 1.6, 0, Math.PI * 2); ctx.fill(); }
    }
  });
  rainTex.wrapS = rainTex.wrapT = THREE.RepeatWrapping;

  let state = { kind: 'fog', day: false };

  function paint(weather) {
    state = { ...state, ...weather };
    const { kind, day } = state;
    const ctx = tex.userData.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const pal = day
      ? { clear: ['#5f9ae0', '#bcd8f2'], cloudy: ['#8f9cab', '#c9d0d8'], fog: ['#a9b0b8', '#d9dcdf'], rain: ['#6d7784', '#9aa3ad'], storm: ['#3e4652', '#6a727c'] }[kind]
      : { clear: ['#050914', '#1b2440'], cloudy: ['#0c1019', '#232a38'], fog: ['#141922', '#3a4250'], rain: ['#090c13', '#1c2230'], storm: ['#05070b', '#161b25'] }[kind];
    g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = rng(9);
    if (!day && kind === 'clear') {
      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`;
        ctx.fillRect(r() * W, r() * H * 0.6, 1.4, 1.4);
      }
      ctx.fillStyle = '#f4f1e6'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.2, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal[0]; ctx.beginPath(); ctx.arc(W * 0.78 + 9, H * 0.2 - 6, 20, 0, Math.PI * 2); ctx.fill();
    }
    if (day && kind === 'clear') {
      const s = ctx.createRadialGradient(W * 0.8, H * 0.18, 4, W * 0.8, H * 0.18, 160);
      s.addColorStop(0, 'rgba(255,250,230,1)'); s.addColorStop(0.2, 'rgba(255,240,200,.5)'); s.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = s; ctx.fillRect(0, 0, W, H);
    }
    if (kind === 'cloudy' || kind === 'rain' || kind === 'storm') {
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = day ? `rgba(240,244,248,${0.18 + r() * 0.2})` : `rgba(70,80,100,${0.15 + r() * 0.2})`;
        ctx.beginPath(); ctx.ellipse(r() * W, r() * H * 0.45, 80 + r() * 120, 18 + r() * 26, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    skyline(ctx, day ? (kind === 'fog' ? '#8b929b' : '#3b4552') : '#05070b', !day);
    if (kind === 'fog') {
      const f = ctx.createLinearGradient(0, H * 0.45, 0, H);
      f.addColorStop(0, day ? 'rgba(225,228,232,0)' : 'rgba(80,88,104,0)');
      f.addColorStop(0.6, day ? 'rgba(225,228,232,.7)' : 'rgba(80,88,104,.55)');
      f.addColorStop(1, day ? 'rgba(225,228,232,.85)' : 'rgba(80,88,104,.7)');
      ctx.fillStyle = f; ctx.fillRect(0, 0, W, H);
    }
    tex.needsUpdate = true;

    // Drifting fog bands, drawn once and scrolled.
    const fc = fogTex.userData.ctx;
    fc.clearRect(0, 0, 512, 256);
    const strength = kind === 'fog' ? 0.5 : kind === 'cloudy' || kind === 'rain' ? 0.18 : 0.06;
    const fr = rng(3);
    for (let i = 0; i < 18; i++) {
      const x = fr() * 512, y = 120 + fr() * 120, rx = 90 + fr() * 140, ry = 10 + fr() * 22;
      const gg = fc.createRadialGradient(x, y, 0, x, y, rx);
      const col = day ? '235,238,242' : '120,130,150';
      gg.addColorStop(0, `rgba(${col},${strength})`); gg.addColorStop(1, `rgba(${col},0)`);
      fc.fillStyle = gg;
      fc.save(); fc.translate(x, y); fc.scale(1, ry / rx); fc.translate(-x, -y);
      fc.beginPath(); fc.arc(x, y, rx, 0, Math.PI * 2); fc.fill(); fc.restore();
      // wrap so the scroll is seamless
      fc.save(); fc.translate(x - 512, y); fc.scale(1, ry / rx); fc.translate(-(x - 512), -y);
      fc.beginPath(); fc.arc(x - 512, y, rx, 0, Math.PI * 2); fc.fill(); fc.restore();
    }
    fogTex.needsUpdate = true;
  }

  const raining = () => state.kind === 'rain' || state.kind === 'storm';
  return { tex, fogTex, rainTex, paint, raining, get state() { return state; } };
}
