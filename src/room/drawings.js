import { canvasTex, rng } from './kit.js';
import { stack, projects } from '../content.js';

const HAND = '"Kalam", "Bradley Hand", cursive';
const UI = '"Titillium Web", system-ui, sans-serif';

// A marker line with a little wobble, so it never looks ruled.
function wobble(ctx, pts, r, amp = 1.4) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const jx = (r() - 0.5) * amp, jy = (r() - 0.5) * amp;
    if (i === 0) ctx.moveTo(x + jx, y + jy); else ctx.lineTo(x + jx, y + jy);
  });
  ctx.stroke();
}
function handBox(ctx, x, y, w, h, r) {
  const p = [];
  const seg = 8;
  for (let i = 0; i <= seg; i++) p.push([x + (w * i) / seg, y]);
  for (let i = 1; i <= seg; i++) p.push([x + w, y + (h * i) / seg]);
  for (let i = 1; i <= seg; i++) p.push([x + w - (w * i) / seg, y + h]);
  for (let i = 1; i <= seg + 1; i++) p.push([x, y + h - (h * i) / seg]);
  wobble(ctx, p, r, 2.2);
}

export function whiteboardTex() {
  // Two markers only: near-black blue for the writing, red for the one thing that matters.
  const INK = '#1d2433', INK2 = '#4a5265', RED = '#b8312a';
  return canvasTex(1280, 800, (ctx, W, H) => {
    const r = rng(21);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#f4f4f1'); g.addColorStop(1, '#e9eae6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Ghosts of things erased last week.
    ctx.strokeStyle = 'rgba(110,120,140,.09)'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) wobble(ctx, [[r() * W, r() * H], [r() * W, r() * H], [r() * W, r() * H]], r, 30);
    ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = INK; ctx.font = `700 50px ${HAND}`;
    ctx.fillText('The stack', 80, 96);
    ctx.font = `300 30px ${HAND}`; ctx.fillStyle = INK2;
    ctx.fillText('all of it, top to bottom', 322, 96);
    ctx.strokeStyle = INK; wobble(ctx, [[76, 114], [300, 111]], r, 2.5);

    const bx = 90, bw = 600, bh = 80, gap = 14;
    stack.forEach((s, i) => {
      const y = 146 + i * (bh + gap);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      handBox(ctx, bx, y, bw, bh, r);
      ctx.fillStyle = INK; ctx.font = `700 36px ${HAND}`;
      ctx.fillText(s.layer, bx + 22, y + 36);
      ctx.font = `400 24px ${HAND}`; ctx.fillStyle = INK2;
      ctx.fillText(s.detail, bx + 22, y + 66);
      const p = projects.find((q) => q.id === s.by);
      const prev = i > 0 ? stack[i - 1].by : null;
      if (prev !== s.by) {
        ctx.strokeStyle = INK2; ctx.lineWidth = 3;
        wobble(ctx, [[bx + bw + 16, y + bh / 2], [bx + bw + 58, y + bh / 2]], r, 1.5);
        wobble(ctx, [[bx + bw + 46, y + bh / 2 - 8], [bx + bw + 58, y + bh / 2], [bx + bw + 46, y + bh / 2 + 8]], r, 1);
        ctx.fillStyle = INK; ctx.font = `400 34px ${HAND}`;
        ctx.fillText(p.name, bx + bw + 70, y + bh / 2 + 11);
      }
    });

    // Right column, in red: the rule under everything.
    ctx.save(); ctx.translate(990, 330); ctx.rotate(-0.04);
    ctx.fillStyle = RED; ctx.font = `700 36px ${HAND}`;
    ctx.fillText('measured at', 0, 0); ctx.fillText('every layer', 0, 42);
    ctx.strokeStyle = RED; ctx.lineWidth = 3; wobble(ctx, [[0, 56], [176, 52]], r, 2);
    ctx.font = `400 26px ${HAND}`; ctx.fillStyle = INK2;
    ctx.fillText('error bars, or', 0, 98); ctx.fillText("it didn't happen", 0, 130);
    ctx.restore();

    // Top right: the eternal todo.
    ctx.save(); ctx.translate(990, 96); ctx.rotate(0.03);
    ctx.font = `400 28px ${HAND}`; ctx.fillStyle = INK2;
    ctx.fillText('todo:', 0, 0);
    ctx.fillText('sleep', 76, 0);
    ctx.strokeStyle = INK2; ctx.lineWidth = 2.5; wobble(ctx, [[72, -9], [146, -11]], r, 1.5);
    ctx.fillText('v2', 156, 0);
    ctx.restore();

    // A small car doodle, bottom right.
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    const cx = 1070, cy = 640;
    wobble(ctx, [[cx - 80, cy], [cx - 60, cy - 14], [cx + 40, cy - 16], [cx + 70, cy - 6], [cx + 84, cy], [cx - 80, cy]], r, 1);
    wobble(ctx, [[cx - 84, cy - 22], [cx - 84, cy + 2]], r, 1);
    ctx.beginPath(); ctx.arc(cx - 50, cy + 4, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 50, cy + 4, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = INK2; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) wobble(ctx, [[cx - 140 - i * 6, cy - 12 + i * 10], [cx - 100, cy - 12 + i * 10]], r, 1);
    ctx.font = `400 24px ${HAND}`; ctx.fillStyle = INK2;
    ctx.fillText('box box', cx - 60, cy + 56);
  });
}

export function stickyTex(text, color = '#ffe66b', seed = 1) {
  return canvasTex(256, 256, (ctx, W, H) => {
    const r = rng(seed);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, color); g.addColorStop(1, shade(color, -14));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = '#23262e'; ctx.font = `700 38px ${HAND}`; ctx.textBaseline = 'top';
    text.split('\n').forEach((line, i) => {
      ctx.save(); ctx.translate(18 + (r() - 0.5) * 4, 48 + i * 46); ctx.rotate((r() - 0.5) * 0.04);
      ctx.fillText(line, 0, 0); ctx.restore();
    });
  });
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// Photo frame: a long exposure of a night race, until there's a real photo.
export function photoTex() {
  return canvasTex(512, 384, (ctx, W, H) => {
    const r = rng(77);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a0f1e'); g.addColorStop(0.55, '#1a1730'); g.addColorStop(1, '#090a10');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${r() * 0.5})`; ctx.fillRect(r() * W, r() * H * 0.4, 1, 1); }
    // Floodlights.
    for (let i = 0; i < 6; i++) {
      const x = 30 + i * 90, y = 120 + r() * 20;
      const fl = ctx.createRadialGradient(x, y, 0, x, y, 60);
      fl.addColorStop(0, 'rgba(255,240,210,.9)'); fl.addColorStop(1, 'rgba(255,240,210,0)');
      ctx.fillStyle = fl; ctx.fillRect(x - 60, y - 60, 120, 120);
    }
    // Track and light trails.
    ctx.fillStyle = '#15161c';
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.bezierCurveTo(160, 230, 340, 250, 512, 200); ctx.lineTo(512, 300); ctx.bezierCurveTo(340, 330, 160, 330, 0, 384); ctx.fill();
    const trail = (col, off, w) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(-10, 330 + off); ctx.bezierCurveTo(160, 268 + off, 340, 280 + off, 520, 236 + off); ctx.stroke();
      ctx.shadowBlur = 0;
    };
    trail('rgba(255,40,30,.95)', 0, 3); trail('rgba(255,60,40,.7)', 6, 2); trail('rgba(255,250,240,.9)', -16, 2.5); trail('rgba(255,220,120,.8)', 22, 2);
    // Kerbs.
    for (let x = 0; x < 512; x += 20) { ctx.fillStyle = (x / 20) % 2 ? '#d22' : '#eee'; ctx.fillRect(x, 300 + (x / 512) * -100 + 38 - (x > 250 ? 4 : 0), 20, 5); }
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 0, W, H);
  });
}

export function spineTex(book) {
  return canvasTex(64, 320, (ctx, W, H) => {
    ctx.fillStyle = book.color; ctx.fillRect(0, 0, W, H);
    const light = parseInt(book.color.slice(1, 3), 16) > 150;
    ctx.fillStyle = light ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.85)';
    ctx.fillRect(0, 16, W, 3); ctx.fillRect(0, H - 19, W, 3);
    ctx.save(); ctx.translate(W / 2 + 8, H - 30); ctx.rotate(-Math.PI / 2);
    ctx.font = `600 ${book.kind === 'paper' ? 20 : 24}px ${UI}`;
    let t = book.kind === 'paper' ? book.title.split(':')[0] : book.title;
    while (ctx.measureText(t).width > H - 60 && t.length > 4) t = t.slice(0, -2);
    if (t !== book.title && t !== book.title.split(':')[0]) t = t.trim() + '…';
    ctx.fillText(t, 0, 0);
    ctx.restore();
  });
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Wall calendar, open at the month of the next race, with race day ringed in marker.
export function drawCalendar(tex, race) {
  const ctx = tex.userData.ctx;
  const W = tex.userData.canvas.width, H = tex.userData.canvas.height;
  const r = rng(13);
  ctx.fillStyle = '#f5f2ea'; ctx.fillRect(0, 0, W, H);
  // Top half: a print of a car at speed.
  ctx.fillStyle = '#15151e'; ctx.fillRect(0, 0, W, H * 0.42);
  ctx.fillStyle = '#e10600';
  ctx.beginPath(); ctx.moveTo(60, 200); ctx.lineTo(120, 170); ctx.lineTo(330, 160); ctx.lineTo(420, 178); ctx.lineTo(470, 200); ctx.closePath(); ctx.fill();
  ctx.fillRect(56, 150, 18, 52); ctx.fillRect(440, 186, 50, 10);
  ctx.fillStyle = '#0c0c10';
  ctx.beginPath(); ctx.arc(130, 204, 30, 0, Math.PI * 2); ctx.arc(390, 204, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 150 + i * 12); ctx.lineTo(50 - i * 4, 150 + i * 12); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.font = `700 30px ${UI}`;
  ctx.fillText('LIGHTS OUT', 24, 52);
  const date = race && race.date ? new Date(race.date) : null;
  const y0 = H * 0.42;
  ctx.fillStyle = '#15151e'; ctx.font = `700 40px ${UI}`;
  const month = date ? date.getUTCMonth() : 2;
  const year = date ? date.getUTCFullYear() : new Date().getFullYear() + 1;
  ctx.fillText(`${MONTHS[month]} ${year}`, 24, y0 + 56);
  // Grid.
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cw = (W - 48) / 7, ch = 52, gy = y0 + 96;
  ctx.font = `600 18px ${UI}`; ctx.fillStyle = '#8a8a94';
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => ctx.fillText(d, 24 + i * cw + 8, gy - 8));
  ctx.font = `600 24px ${UI}`;
  for (let d = 1; d <= days; d++) {
    const i = first + d - 1, cx = 24 + (i % 7) * cw, cy = gy + Math.floor(i / 7) * ch;
    ctx.fillStyle = i % 7 === 0 ? '#e10600' : '#2a2a33';
    ctx.fillText(String(d), cx + 8, cy + 28);
    if (date && d === date.getUTCDate()) {
      ctx.strokeStyle = '#e10600'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(cx + 20, cy + 19, 26, 22, -0.2, 0.2, Math.PI * 2.1); ctx.stroke();
    }
  }
  // Handwritten note at the bottom.
  ctx.fillStyle = '#c22d1f'; ctx.font = `700 40px ${HAND}`;
  const note = race ? race.short : 'off-season...';
  ctx.save(); ctx.translate(30, H - 34); ctx.rotate(-0.03 + (r() - 0.5) * 0.01); ctx.fillText(note, 0, 0); ctx.restore();
  tex.needsUpdate = true;
}

// Clock face stuck at two o'clock. The second hand is a separate mesh.
export function clockTex() {
  return canvasTex(256, 256, (ctx, W) => {
    const c = W / 2;
    ctx.fillStyle = '#f2efe6'; ctx.beginPath(); ctx.arc(c, c, 124, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#15151e'; ctx.lineWidth = 3;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, l = i % 5 ? 6 : 16;
      ctx.lineWidth = i % 5 ? 2 : 5;
      ctx.beginPath(); ctx.moveTo(c + Math.sin(a) * (112 - l), c - Math.cos(a) * (112 - l)); ctx.lineTo(c + Math.sin(a) * 112, c - Math.cos(a) * 112); ctx.stroke();
    }
    ctx.fillStyle = '#15151e'; ctx.font = `700 22px ${UI}`; ctx.textAlign = 'center';
    ctx.fillText('2 A.M.', c, c + 50);
    ctx.font = `600 11px ${UI}`; ctx.fillStyle = '#8a8a94'; ctx.fillText('ALWAYS', c, c + 66);
    // Hands at 2:00.
    ctx.lineCap = 'round';
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.sin(Math.PI / 3) * 56, c - Math.cos(Math.PI / 3) * 56); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c, c - 92); ctx.stroke();
    ctx.fillStyle = '#e10600'; ctx.beginPath(); ctx.arc(c, c, 7, 0, Math.PI * 2); ctx.fill();
  });
}

// Desk mat with a little circuit printed around the keyboard.
export const trackPoints = [
  [-0.4, 0.15], [-0.2, 0.17], [0.05, 0.16], [0.28, 0.13], [0.38, 0.05], [0.37, -0.06],
  [0.26, -0.13], [0.05, -0.12], [-0.08, -0.15], [-0.25, -0.14], [-0.38, -0.09], [-0.43, 0.03],
];
export function matTex() {
  return canvasTex(1024, 440, (ctx, W, H) => {
    ctx.fillStyle = '#16171d'; ctx.fillRect(0, 0, W, H);
    const map = ([x, z]) => [W / 2 + (x / 0.92) * W, H / 2 + (z / 0.4) * H];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = () => {
      ctx.beginPath();
      const pts = trackPoints.map(map);
      ctx.moveTo(...pts[0]);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      ctx.closePath();
    };
    ctx.strokeStyle = '#2a2c35'; ctx.lineWidth = 44; path(); ctx.stroke();
    ctx.strokeStyle = '#3a3d48'; ctx.lineWidth = 2; path(); ctx.stroke();
    ctx.setLineDash([16, 16]); ctx.strokeStyle = 'rgba(225,6,0,.7)'; ctx.lineWidth = 5; path(); ctx.stroke(); ctx.setLineDash([]);
    // Start line.
    const [sx, sy] = map(trackPoints[1]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#111'; ctx.fillRect(sx - 4 + j * 8, sy - 22 + i * 7.5, 8, 7.5); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `600 18px ${UI}`;
    ctx.fillText('CIRCUIT DE BUREAU  ·  12 TURNS  ·  LAP RECORD: YOURS TO TAKE', 28, H - 22);
  });
}
