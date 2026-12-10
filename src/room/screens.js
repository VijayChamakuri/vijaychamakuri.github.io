import { canvasTex } from './kit.js';
import { receipts } from '../content.js';

const MONO = '"JetBrains Mono", ui-monospace, monospace';
const UI = '"Titillium Web", system-ui, sans-serif';

// The main monitor while nobody is using it: an editor scrolling through a vote handler.
const CODE = [
  ['k', 'fn '], ['f', 'handle_request_vote'], ['p', '(&mut self, req: VoteRequest) -> VoteReply {'], null,
  ['c', '    // A newer term always wins. Step down first, ask questions later.'], null,
  ['k', '    if '], ['p', 'req.term > self.term {'], null,
  ['p', '        self.become_follower(req.term);'], null,
  ['p', '    }'], null,
  ['k', '    let '], ['p', 'up_to_date = (req.last_term, req.last_index)'], null,
  ['p', '        >= (self.log.last_term(), self.log.last_index());'], null,
  ['k', '    let '], ['p', 'free = self.voted_for.map_or('], ['n', 'true'], ['p', ', |c| c == req.candidate);'], null,
  ['k', '    let '], ['p', 'granted = req.term == self.term && free && up_to_date;'], null,
  ['k', '    if '], ['p', 'granted {'], null,
  ['p', '        self.voted_for = Some(req.candidate);'], null,
  ['p', '        self.storage.persist_vote(self.term, req.candidate)?; '], ['c', '// fsync. always fsync.'], null,
  ['p', '        self.reset_election_timer();'], null,
  ['p', '    }'], null,
  ['p', '    VoteReply { term: self.term, granted }'], null,
  ['p', '}'], null, null,
  ['k', 'fn '], ['f', 'on_append_entries'], ['p', '(&mut self, req: Append) -> AppendReply {'], null,
  ['c', '    // Silence from the leader is what starts elections, so listen first.'], null,
  ['p', '    self.reset_election_timer();'], null,
  ['k', '    if '], ['p', '!self.log.matches(req.prev_index, req.prev_term) {'], null,
  ['k', '        return '], ['p', 'AppendReply::reject(self.term);'], null,
  ['p', '    }'], null,
  ['p', '    self.log.truncate_conflicts_and_append(req.prev_index, &req.entries);'], null,
  ['p', '    self.commit_to(req.leader_commit.min(self.log.last_index()));'], null,
  ['p', '    AppendReply::ok(self.term, self.log.last_index())'], null,
  ['p', '}'], null, null,
];
const COLORS = { k: '#ff7b72', f: '#d2a8ff', p: '#c9d1d9', c: '#6e7781', n: '#79c0ff' };

function codeLines() {
  const lines = []; let cur = [];
  for (const t of CODE) { if (t === null) { lines.push(cur); cur = []; } else cur.push(t); }
  return lines;
}

export function mainScreen() {
  const tex = canvasTex(1024, 580, () => {});
  const lines = codeLines();
  let scroll = 0, blink = 0, typed = '', last = 0;
  const prompt = 'click the screen to use the terminal';
  function draw(t) {
    const ctx = tex.userData.ctx; const W = 1024, H = 580;
    ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#161b22'; ctx.fillRect(0, 0, W, 34);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(20 + i * 20, 17, 6, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#8b949e'; ctx.font = `14px ${MONO}`; ctx.fillText('raft/node.rs', 90, 22);
    ctx.font = `17px ${MONO}`;
    const lh = 24, top = 52;
    const visible = Math.floor((H - 120) / lh);
    for (let i = 0; i < visible; i++) {
      const idx = (Math.floor(scroll) + i) % lines.length;
      let x = 64;
      ctx.fillStyle = '#3b434b'; ctx.fillText(String(idx + 1).padStart(3, ' '), 14, top + i * lh + 16 - (scroll % 1) * lh);
      for (const [kind, txt] of lines[idx]) {
        ctx.fillStyle = COLORS[kind]; ctx.fillText(txt, x, top + i * lh + 16 - (scroll % 1) * lh);
        x += ctx.measureText(txt).width;
      }
    }
    ctx.fillStyle = '#0d1117'; ctx.fillRect(0, H - 70, W, 70);
    ctx.fillStyle = '#161b22'; ctx.fillRect(0, H - 64, W, 64);
    ctx.fillStyle = '#2bd46a'; ctx.font = `18px ${MONO}`;
    ctx.fillText('vijay@desk', 18, H - 26);
    ctx.fillStyle = '#c9d1d9'; ctx.fillText(':~$ ' + typed + (blink % 2 ? '█' : ''), 18 + ctx.measureText('vijay@desk').width, H - 26);
    tex.needsUpdate = true;
  }
  function update(t) {
    if (t - last < 0.09) return;
    const dt = t - last; last = t;
    scroll += dt * 0.55;
    blink = Math.floor(t * 2);
    const n = Math.floor((t % 9) * 10);
    typed = prompt.slice(0, Math.min(prompt.length, n));
    draw(t);
  }
  draw(0);
  return { tex, update };
}

// Second monitor: F1 style timing tower of real receipts, and a load graph that follows the visitor.
export function timingScreen() {
  const W = 900, H = 560;
  const tex = canvasTex(W, H, () => {});
  const hist = new Array(90).fill(0.08);
  let load = 0.08, last = 0, highlight = -1;
  function draw() {
    const ctx = tex.userData.ctx;
    ctx.fillStyle = '#0b0b10'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e10600'; ctx.fillRect(0, 0, W, 6);
    ctx.fillStyle = '#fff'; ctx.font = `700 26px ${UI}`; ctx.fillText('LIVE TIMING', 22, 44);
    ctx.fillStyle = '#8a8f9c'; ctx.font = `600 20px ${UI}`; ctx.fillText('RECEIPTS  ·  EVERY NUMBER HAS A COMMIT', 190, 44);
    const rowH = 42, y0 = 66;
    receipts.forEach((r, i) => {
      const y = y0 + i * rowH;
      ctx.fillStyle = i % 2 ? '#121219' : '#16161e'; if (i === highlight) ctx.fillStyle = '#23202f';
      ctx.fillRect(14, y, W - 28, rowH - 4);
      ctx.fillStyle = '#fff'; ctx.font = `700 22px ${UI}`; ctx.fillText(String(i + 1), 28, y + 27);
      const col = { STR: '#3d7bff', CON: '#2bd46a', SPN: '#ffb020', PAR: '#ff5c8a' }[r.code];
      ctx.fillStyle = col; ctx.fillRect(60, y + 8, 5, rowH - 20);
      ctx.fillStyle = '#e9e9ee'; ctx.font = `700 22px ${UI}`; ctx.fillText(r.code, 74, y + 27);
      ctx.fillStyle = r.best ? '#b05cff' : '#2bd46a'; ctx.font = `700 22px ${MONO}`;
      ctx.fillText(r.value, 140, y + 28);
      ctx.fillStyle = '#9aa0ad'; ctx.font = `500 17px ${UI}`;
      let what = r.what; while (ctx.measureText(what).width > W - 370 && what.length > 8) what = what.slice(0, -2);
      if (what !== r.what) what = what.trim() + '…';
      ctx.fillText(what, 340, y + 27);
    });
    // Load graph.
    const gy = y0 + receipts.length * rowH + 18, gh = H - gy - 18;
    ctx.fillStyle = '#121219'; ctx.fillRect(14, gy, W - 28, gh);
    ctx.fillStyle = '#8a8f9c'; ctx.font = `600 16px ${UI}`; ctx.fillText('LOAD  ·  THIS GOES UP WHEN YOU DO THINGS', 28, gy + 24);
    ctx.fillStyle = '#e9e9ee'; ctx.font = `700 20px ${MONO}`; ctx.fillText(`${Math.round(load * 100)}%`, W - 90, gy + 26);
    ctx.strokeStyle = '#ffd200'; ctx.lineWidth = 2.5; ctx.beginPath();
    hist.forEach((v, i) => {
      const x = 28 + (i / (hist.length - 1)) * (W - 56), y = gy + gh - 10 - v * (gh - 44);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.stroke();
    tex.needsUpdate = true;
  }
  function update(t, activity) {
    if (t - last < 0.12) return;
    last = t;
    const target = Math.min(0.98, 0.06 + activity * 0.9 + Math.sin(t * 1.7) * 0.02);
    load += (target - load) * 0.25;
    hist.push(load); hist.shift();
    draw();
  }
  draw();
  return { tex, update, setHighlight(i) { highlight = i; draw(); } };
}
