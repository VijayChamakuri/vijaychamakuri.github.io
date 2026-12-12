import { h } from './dom.js';
import { raft } from '../sim/raft.js';

// The server rack, opened up: five nodes, the messages between them, and buttons to break things.

const ROLE = { leader: 'leader', candidate: 'asking for votes', follower: 'follower' };
const MSG = { 'vote?': '#c7a8f5', vote: '#c7a8f5', append: '#e9c48f', ack: '#80868f' };
const WORDS = ['apple', 'tyre', 'fsync', 'lap', 'term', 'quorum', 'pit', 'kerb', 'drs', 'apex'];

export function createRaftView({ onEgg }) {
  const canvas = h('canvas', { class: 'raft-canvas', role: 'img', 'aria-label': 'Five Raft nodes in a ring, with messages moving between them' });
  const feed = h('ol', { class: 'raft-feed', 'aria-live': 'polite' });
  const stats = h('p', { class: 'raft-stats' });
  const hint = h('p', { class: 'small' }, 'Click a node to cut its power. Shift-click, or use the buttons, to pull its network cable. Writes only commit once three of the five nodes have them.');
  let wi = 0;
  const write = h('button', { class: 'btn go', onclick: () => { raft.write(WORDS[wi % WORDS.length], ++wi); } }, 'Send a write');
  const kill = h('button', { class: 'btn danger', onclick: () => { const L = raft.leader(); if (L) { raft.crash(L.id); onEgg('leader'); } } }, 'Crash the leader');
  const cut = h('button', { class: 'btn', onclick: () => { const L = raft.leader(); if (L) { raft.toggleCut(L.id); onEgg('leader'); } } }, 'Pull the leader’s cable');
  const heal = h('button', { class: 'btn', onclick: () => raft.heal() }, 'Fix everything');
  const el = h('section', { class: 'skin-rack' },
    h('p', { class: 'eyebrow-plain' }, 'Strata, made physical'),
    h('h2', { id: 'panel-title' }, 'Five nodes. Break one.'),
    h('p', { class: 'read' }, 'This is a real Raft cluster running in your browser: elections, log replication, commits by majority. The LEDs on the rack under the desk show the same cluster.'),
    canvas, h('div', { class: 'row' }, write, kill, cut, heal), hint, stats,
    h('h3', {}, 'What just happened'), feed);

  const pts = [];
  function layout() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr);
    const W = canvas.width, H = canvas.height, R = Math.min(W, H) * 0.34;
    pts.length = 0;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      pts.push([W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R]);
    }
  }
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const dpr = canvas.width / r.width;
    const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
    pts.forEach(([px, py], i) => {
      if (Math.hypot(px - x, py - y) < 54 * dpr) {
        const n = raft.nodes[i];
        const wasLeader = n.state === 'leader';
        if (e.shiftKey) raft.toggleCut(i);
        else if (n.alive) raft.crash(i); else raft.restart(i);
        if (wasLeader) onEgg('leader');
      }
    });
  });

  let raf = 0, shown = 0;
  function draw() {
    raf = requestAnimationFrame(draw);
    if (!pts.length || canvas.width < 2) layout();
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, dpr = W / Math.max(1, canvas.getBoundingClientRect().width);
    ctx.clearRect(0, 0, W, H);
    // Links.
    ctx.lineWidth = 1 * dpr;
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      const ok = raft.reachable(i, j);
      ctx.strokeStyle = ok ? 'rgba(255,255,255,.07)' : 'rgba(255,42,31,.12)';
      ctx.setLineDash(ok ? [] : [4 * dpr, 6 * dpr]);
      ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); ctx.stroke();
    }
    ctx.setLineDash([]);
    // Messages in flight.
    for (const m of raft.msgs) {
      const k = Math.min(1, Math.max(0, (raft.now - m.sent) / (m.arrive - m.sent)));
      const [ax, ay] = pts[m.from], [bx, by] = pts[m.to];
      const dropped = !raft.reachable(m.from, m.to);
      ctx.fillStyle = dropped ? 'rgba(255,42,31,.35)' : MSG[m.type];
      ctx.beginPath(); ctx.arc(ax + (bx - ax) * k, ay + (by - ay) * k, (m.type === 'append' && m.entries?.length ? 6 : 4) * dpr, 0, Math.PI * 2); ctx.fill();
    }
    // Nodes.
    raft.nodes.forEach((n, i) => {
      const [x, y] = pts[i];
      const col = !n.alive ? '#2a1414' : n.state === 'leader' ? '#2b2418' : n.state === 'candidate' ? '#221c2c' : '#151820';
      const ring = !n.alive ? '#e0736a' : n.state === 'leader' ? '#e9c48f' : n.state === 'candidate' ? '#c7a8f5' : '#3a3f4a';
      ctx.fillStyle = col; ctx.strokeStyle = ring; ctx.lineWidth = 3 * dpr;
      ctx.beginPath(); ctx.arc(x, y, 50 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (n.cut) { ctx.strokeStyle = '#e0736a'; ctx.setLineDash([3 * dpr, 4 * dpr]); ctx.beginPath(); ctx.arc(x, y, 60 * dpr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = '#ede8de'; ctx.textAlign = 'center';
      ctx.font = `400 ${22 * dpr}px "Newsreader"`; ctx.fillText(`node ${i + 1}`, x, y - 9 * dpr);
      ctx.font = `500 ${13.5 * dpr}px "IBM Plex Mono"`; ctx.fillStyle = n.state === 'leader' && n.alive ? '#e9c48f' : '#b4b9c2';
      ctx.fillText(!n.alive ? 'no power' : n.cut ? 'unplugged' : ROLE[n.state], x, y + 11 * dpr);
      ctx.font = `400 ${12.5 * dpr}px "IBM Plex Mono"`; ctx.fillStyle = '#9aa0aa';
      ctx.fillText(`term ${n.term} · ${n.commit}/${n.log.length}`, x, y + 29 * dpr);
    });
    const L = raft.leader();
    stats.textContent = `Leader: ${L ? `node ${L.id + 1}, term ${L.term}` : 'none yet'}  ·  Elections so far: ${raft.elections}  ·  Writes: ${raft.writes}`;
    if (raft.events.length !== shown || raft.events[0]?.t !== feed.dataset.t) {
      feed.dataset.t = raft.events[0]?.t;
      shown = raft.events.length;
      feed.textContent = '';
      raft.events.slice(0, 8).forEach((e) => feed.append(h('li', { class: `ev-${e.kind}` }, e.text)));
    }
  }
  const ro = new ResizeObserver(() => layout());
  ro.observe(canvas);
  draw();
  return { el, destroy() { cancelAnimationFrame(raf); ro.disconnect(); } };
}
