import { h } from './dom.js';
import { person, intro, areas, receipts, projects, habits, books, stack } from '../content.js';
import { audio } from './audio.js';

// The terminal on the main monitor. Real commands, real answers, nothing made up.

const FILES = {
  'about.txt': () => [intro.lead, '', ...intro.body, '', intro.offClock],
  'receipts.csv': () => ['project,value,what', ...receipts.map((r) => `${r.code},"${r.value}","${r.what}"`)],
  'how-i-work.md': () => habits.flatMap((x, i) => [`${i + 1}. ${x.title}`, `   ${x.text}`, '']),
  'shelf.txt': () => books.map((b) => `${b.title}  (${b.by})`),
  'stack.txt': () => stackArt(),
};

function stackArt() {
  const w = 52;
  const out = [];
  stack.forEach((s, i) => {
    const p = projects.find((q) => q.id === s.by).name;
    if (i === 0) out.push('┌' + '─'.repeat(w) + '┐');
    out.push('│ ' + s.layer.padEnd(w - 1) + '│  ' + p);
    out.push('│   ' + s.detail.padEnd(w - 3).slice(0, w - 3) + '│');
    out.push(i === stack.length - 1 ? '└' + '─'.repeat(w) + '┘' : '├' + '─'.repeat(w) + '┤');
  });
  out.push('', 'Measured at every layer: confidence intervals, fault injection, simulation, a regression gate.');
  return out;
}

// Keyword answers for plain questions. Every answer is built from content.js.
const TOPICS = [
  { re: /\b(raft|consensus|strata|storage|replicat\w*|distributed|linearizab\w*|tla\+?)\b/, id: 'strata' },
  { re: /\b(inference|spindle|kv|cache|caching|batch\w*|speculative|gpus?|triton|cuda|serving|quantiz\w*|vllm)\b/, id: 'spindle' },
  { re: /\b(agents?|conductor|tools?|sandbox\w*|durable|mcp|grpo|rl|evals?)\b/, id: 'conductor' },
  { re: /\b(voice|parley|speech|calls?|phone|interrupt\w*|real-?time)\b/, id: 'parley' },
];
function answer(q) {
  const s = q.toLowerCase();
  if (/\b(hire|hiring|contact|resume|cv|reach|email|linkedin)\b/.test(s)) return [`Resume: ${person.resume} (in the drawer, too)`, `GitHub: ${person.github}`, `LinkedIn: ${person.linkedin}`];
  for (const t of TOPICS) if (t.re.test(s)) return projectLines(projects.find((p) => p.id === t.id));
  if (/\b(f1|formula|race|racing|cars?|drivers?|grand prix)\b/.test(s)) return [intro.offClock, 'There is a car on the desk mat. Click it.'];
  if (/\bhow\b.*\bwork|\b(process|habits?|approach)\b/.test(s)) return habits.map((x) => '· ' + x.title);
  if (/\b(know|skills?|stack|expert\w*)\b/.test(s)) return areas.map((a) => `${a.name}: ${a.items}`);
  if (/\b(numbers?|receipts?|results?|benchmarks?|proof)\b/.test(s)) return receipts.map((r) => `${r.value.padEnd(16)} ${r.what}`);
  if (/\b(who|about|yourself|you)\b/.test(s)) return [intro.lead, ...intro.body];
  return null;
}
function projectLines(p) {
  const out = [`${p.name}: ${p.line}`, p.what];
  p.proof.forEach((i) => out.push(`  ✓ ${receipts[i].value} ${receipts[i].what}`));
  out.push(`  ${p.url}`);
  out.push(`  In this room: ${p.object.toLowerCase()}.`);
  return out;
}

export function createTerminal({ onEgg, onBump, onOpen }) {
  const out = h('div', { class: 'term-out', role: 'log', 'aria-live': 'polite' });
  const input = h('input', { class: 'term-in', 'aria-label': 'Terminal input', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const promptEl = h('span', { class: 'term-prompt' }, h('b', {}, 'vijay@desk'), ':~$ ');
  const form = h('form', { class: 'term-line' }, promptEl, input);
  const el = h('section', { class: 'skin-term' },
    h('div', { class: 'term-bar' }, h('i'), h('i'), h('i'), h('span', {}, 'zsh · ~')),
    h('div', { class: 'term-screen' }, out, form));
  const history = [];
  let hi = 0, vim = false, model = null;

  const print = (lines, cls) => {
    for (const line of [].concat(lines)) {
      const row = h('div', { class: cls ? `term-row ${cls}` : 'term-row' });
      const m = String(line).match(/(https?:\/\/\S+)/);
      if (m) {
        const [a, b] = String(line).split(m[1]);
        row.append(a, h('a', { href: m[1], target: '_blank', rel: 'noopener' }, m[1]), b);
      } else row.textContent = line;
      out.append(row);
    }
    out.parentElement.scrollTop = out.parentElement.scrollHeight;
  };

  const COMMANDS = {
    help: () => print([
      'Commands:',
      '  whoami            who sits at this desk',
      '  ls                files and projects',
      '  cat <file>        read a file',
      '  open <project>    strata, spindle, conductor, parley',
      '  receipts          numbers, each with a committed receipt',
      '  stack             the whole stack, top to bottom',
      '  skills            what I know, by area',
      '  model             load a small language model in your browser',
      '  clear             clear the screen',
      'Or just ask a question in plain words.',
    ]),
    whoami: () => print([person.name, intro.lead]),
    ls: () => print(['about.txt  how-i-work.md  receipts.csv  shelf.txt  stack.txt  resume.pdf', 'projects/  strata  spindle  conductor  parley']),
    cat: (arg) => {
      if (!arg) return print('cat: which file? Try ls.');
      if (arg === 'resume.pdf') { print('Binary file. Opening it in a new tab instead.'); window.open(person.resume, '_blank', 'noopener'); return; }
      const f = FILES[arg.replace(/^\.\//, '')];
      print(f ? f() : `cat: ${arg}: No such file. Try ls.`);
    },
    open: (arg) => {
      const p = projects.find((q) => q.id === (arg || '').toLowerCase().replace(/\/$/, '').replace(/^projects\//, ''));
      if (!p) return print('open: try strata, spindle, conductor or parley.');
      print(projectLines(p));
      onOpen?.(p.id);
    },
    cd: (arg) => (arg && projects.some((p) => p.id === arg) ? COMMANDS.open(arg) : print(`cd: ${arg || '~'}: you are already home. It's 2 a.m.`)),
    receipts: () => print(receipts.map((r) => `${r.code}  ${r.value.padEnd(16)} ${r.what}`)),
    stack: () => print(stackArt()),
    skills: () => print(areas.flatMap((a) => [a.name, '  ' + a.items, ''])),
    clear: () => { out.textContent = ''; },
    date: () => print('02:00. It is always 02:00 here.'),
    uptime: () => print('up since the last green build'),
    pwd: () => print('/home/vijay/desk'),
    echo: (arg) => print(arg || ''),
    exit: () => { print('There is no exit. There is only the Esc key.'); },
    history: () => print(history.map((c, i) => `${String(i + 1).padStart(4)}  ${c}`)),
    sleep: () => COMMANDS.sudo('sleep'),
    sudo: (arg) => {
      if (/sleep/.test(arg || '')) { print('sleep: permission denied. The tests are green and the night is young.', 'warn'); onEgg('sleep'); }
      else if (/\brm\b/.test(arg || '')) print('Nice try. The rubber duck has been notified.');
      else print(`${person.first} is not in the sudoers file. This incident will be reported to the rubber duck.`);
    },
    rm: () => print('Nice try.'),
    vim: () => { vim = true; print(['~', '~', '~', '"untitled" [New]   You are in vim now. Good luck.']); },
    git: (arg) => print(/blame/.test(arg || '') ? `Every line: ${person.name}. Including that one.` : 'On branch main. Nothing to commit, working tree clean. Suspiciously clean.'),
    ping: () => print('PONG from San Francisco. The window is live, look left.'),
    coffee: () => print("Tea, actually. Check the mugs."),
    model: (arg) => loadModel(arg),
  };

  async function loadModel() {
    if (model?.ready) return print('The model is already loaded. Ask away.');
    if (!('gpu' in navigator)) return print(['Your browser has no WebGPU, so no model tonight.', 'The plain answers still work: ask me something.']);
    print(['Downloading a small model (Qwen2.5 0.5B, roughly 400 MB) to run on your own GPU.', 'Nothing you type leaves this page. This can take a minute.']);
    const status = h('div', { class: 'term-row dim' }, 'starting…');
    out.append(status);
    try {
      const webllm = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm');
      const engine = await webllm.CreateMLCEngine('Qwen2.5-0.5B-Instruct-q4f16_1-MLC', {
        initProgressCallback: (r) => { status.textContent = `${Math.round((r.progress || 0) * 100)}%  ${r.text || ''}`.slice(0, 120); onBump?.(0.15); },
      });
      model = { engine, ready: true };
      status.textContent = 'Loaded. Ask anything about me. Answers that invent numbers get caught.';
    } catch (err) {
      status.textContent = 'The model could not load here. The plain answers still work.';
    }
  }

  // A number counts only with its receipt: answers that cite a number not in content.js are replaced.
  const FACTS = [intro.lead, ...intro.body, intro.offClock, ...areas.map((a) => `${a.name}: ${a.items}`), ...receipts.map((r) => `${r.value} ${r.what} (${r.code})`), ...projects.map((p) => `${p.name}: ${p.line} ${p.what}`), ...habits.map((x) => x.title + ' ' + x.text)].join('\n');
  const allowed = new Set((FACTS.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]$/, '')));
  async function ask(q) {
    const row = h('div', { class: 'term-row model' });
    out.append(row);
    const msgs = [
      { role: 'system', content: `You answer questions about ${person.name} for visitors to ${person.first}'s personal website. Use only these facts. If the facts don't cover it, say so in one sentence. Two or three short sentences. Never invent numbers, employers, schools or places.\n\nFACTS:\n${FACTS}` },
      { role: 'user', content: q },
    ];
    let text = '';
    const chunks = await model.engine.chat.completions.create({ messages: msgs, stream: true, temperature: 0.3, max_tokens: 160 });
    for await (const c of chunks) { text += c.choices?.[0]?.delta?.content || ''; row.textContent = text; onBump?.(0.05); out.parentElement.scrollTop = out.parentElement.scrollHeight; }
    const nums = (text.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]$/, ''));
    const bad = nums.filter((n) => !allowed.has(n) && !/^[0-9]$/.test(n));
    if (bad.length) {
      row.classList.add('struck');
      print(`receipt check failed: the model said ${bad.join(', ')}, which isn't in any receipt. Here's the checked answer instead.`, 'warn');
      print(answer(q) || ['I only answer from what is written in this room.']);
    }
  }

  async function run(raw) {
    const line = raw.trim();
    print(`vijay@desk:~$ ${line}`, 'echo');
    if (!line) return;
    history.push(line); hi = history.length;
    onBump?.(0.3);
    if (vim) {
      if (/^:(q|wq|x|q!)$/.test(line)) { vim = false; print('You escaped vim. Most people never do.'); }
      else print('E37: No write since last change. (Hint: :q)');
      return;
    }
    const [cmd, ...rest] = line.split(/\s+/);
    const fn = COMMANDS[cmd.toLowerCase()];
    if (fn) return fn(rest.join(' '));
    if (model?.ready) { try { await ask(line); } catch { print('The model tripped. Try again, or ask without it.'); } return; }
    const a = answer(line);
    if (a) print(a);
    else print([`zsh: command not found: ${cmd}`, 'Type help, or ask about Raft, inference, agents, voice, F1, or how I work.']);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', (e) => {
    audio.key();
    if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); input.value = history[hi] || ''; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(history.length, hi + 1); input.value = history[hi] || ''; e.preventDefault(); }
    if (e.key === 'Tab') {
      e.preventDefault();
      const opts = [...Object.keys(COMMANDS), ...Object.keys(FILES), ...projects.map((p) => p.id)];
      const word = input.value.split(' ').pop();
      const m = opts.filter((o) => o.startsWith(word));
      if (m.length === 1 && word) input.value = input.value.slice(0, input.value.length - word.length) + m[0];
    }
    if (e.key === 'Escape') input.blur();
  });
  el.addEventListener('click', (e) => { if (!e.target.closest('a')) input.focus(); });

  print('Last login: tonight, 02:00', 'dim');
  print([`Hi. I'm ${person.first}. Type help, or ask me something.`, 'Try: open conductor']);
  return { el, focus: () => input.focus({ preventScroll: true }) };
}
