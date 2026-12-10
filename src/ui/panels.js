import { h, link } from './dom.js';
import { person, intro, areas, stack, receipts, projects, habits, books, eggs } from '../content.js';
import { createTerminal } from './terminal.js';
import { createRaftView } from './raftview.js';
import { createCall } from './call.js';

// One function per object. Each returns { el, destroy?, focus? }.

const title = (t) => h('h2', { id: 'panel-title' }, t);
const eyebrow = (t) => h('p', { class: 'eyebrow-plain' }, t);

function timingPanel() {
  const rows = receipts.map((r, i) => h('tr', { class: r.best ? 'best' : '' },
    h('td', { class: 'pos' }, String(i + 1)),
    h('td', { class: `code c-${r.code}` }, r.code),
    h('td', { class: 'val' }, r.value),
    h('td', { class: 'what' }, r.link ? link(r.link, r.what) : r.what)));
  const cards = projects.map((p) => h('li', { class: `proj c-${p.code}` },
    h('p', { class: 'proj-head' }, h('b', {}, p.name), h('span', {}, p.code)),
    h('p', { class: 'proj-line' }, p.line),
    h('p', { class: 'proj-what' }, p.what),
    h('p', { class: 'proj-foot' }, link(p.url, 'Source on GitHub'), h('span', {}, ` · ${p.object}`))));
  return { el: h('section', { class: 'skin-timing' },
    eyebrow('Live timing'),
    title('Receipts'),
    h('p', { class: 'read' }, 'Every number on this screen sits in a committed file with the exact command, commit, hardware and settings that produced it. Purple is a personal best.'),
    h('div', { class: 'scroll' }, h('table', { class: 'tower' }, h('tbody', {}, rows))),
    h('h3', {}, 'The cars on the grid'),
    h('ul', { class: 'projs' }, cards)) };
}

function whiteboardPanel() {
  return { el: h('section', { class: 'skin-board' },
    eyebrow('Whiteboard'),
    title('What I know, top to bottom'),
    h('ol', { class: 'board-stack' }, stack.map((s) => h('li', {}, h('b', {}, s.layer), h('span', {}, s.detail), h('i', {}, projects.find((p) => p.id === s.by).name)))),
    h('p', { class: 'board-note' }, 'Measured at every layer: benchmarks with confidence intervals, fault injection, simulation and a regression gate.'),
    h('dl', { class: 'areas' }, areas.flatMap((a) => [h('dt', {}, a.name), h('dd', {}, a.items)]))) };
}

function shelfPanel() {
  const list = h('ol', { class: 'spines' }, books.map((b) => h('li', { style: `--c:${b.color}` },
    h('p', { class: 'b-title' }, b.title),
    h('p', { class: 'b-by' }, `${b.by} · ${b.kind}`),
    h('p', { class: 'b-note' }, b.note))));
  return { el: h('section', { class: 'skin-shelf' }, eyebrow('Bookshelf'), title('On the shelf'), h('p', { class: 'read' }, 'The papers behind the work, and a few books that changed how I build. Each has a note on why it stays within reach.'), list) };
}

function stickiesPanel() {
  return { el: h('section', { class: 'skin-sticky' }, eyebrow('Sticky notes'), title('How I work'),
    h('ol', { class: 'notes' }, habits.map((x, i) => h('li', {},
      h('p', { class: 'n-num' }, String(i + 1).padStart(2, '0')), h('p', { class: 'n-title' }, x.title), h('p', { class: 'n-text' }, x.text))))) };
}

function framePanel() {
  return { el: h('section', { class: 'skin-frame' }, eyebrow('Photo frame'),
    h('div', { class: 'print' }, h('p', { class: 'print-cap' }, 'Real photos coming soon. For now, a long exposure of a night race.')),
    title(`Hi, I'm ${person.first}.`),
    h('p', { class: 'lede' }, intro.lead),
    ...intro.body.map((p) => h('p', { class: 'read' }, p)),
    h('p', { class: 'read' }, intro.offClock),
    h('div', { class: 'row' }, link(person.resume, 'Resume', 'btn go'), link(person.github, 'GitHub', 'btn'), link(person.linkedin, 'LinkedIn', 'btn'))) };
}

function drawerPanel({ found }) {
  const got = eggs.filter((e) => found.has(e.id)).length;
  return { el: h('section', { class: 'skin-drawer' }, eyebrow('Top drawer'), title('The useful stuff'),
    h('ul', { class: 'folders' },
      h('li', {}, link(person.resume, 'Resume (PDF)'), h('span', {}, 'The short version.')),
      h('li', {}, link(person.github, 'GitHub'), h('span', {}, 'Strata, Spindle, Conductor and Parley.')),
      h('li', {}, link(person.linkedin, 'LinkedIn'), h('span', {}, 'Work history, and a way to say hi.')),
      h('li', {}, link('plain/', 'Everything on one plain page'), h('span', {}, 'No 3D, loads instantly.'))),
    h('h3', {}, `Found in this room: ${got} of ${eggs.length}`),
    h('ul', { class: 'eggs' }, eggs.map((e) => h('li', { class: found.has(e.id) ? 'got' : '' }, found.has(e.id) ? '✓ ' : '· ', e.hint)))) };
}

function calendarPanel({ race }) {
  const kids = [eyebrow('Race calendar'), title(race ? race.name : 'Off-season')];
  if (race) {
    const when = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(race.date);
    const days = Math.max(0, Math.ceil((race.date - Date.now()) / 864e5));
    kids.push(h('p', { class: 'lede' }, `${when}, your time.`),
      h('p', { class: 'read' }, [race.circuit, race.place].filter(Boolean).join(', ')),
      h('p', { class: 'countdown' }, h('b', {}, String(days)), days === 1 ? ' day to lights out' : ' days to lights out'),
      h('p', { class: 'small' }, 'Live from the Jolpica F1 API.'));
  } else {
    kids.push(h('p', { class: 'read' }, 'Refreshing the calendar does not make March come sooner. I have checked.'), h('p', { class: 'small' }, 'The live race calendar could not load here.'));
  }
  kids.push(h('p', { class: 'read' }, intro.offClock));
  return { el: h('section', { class: 'skin-cal' }, kids) };
}

export function renderPanel(id, ctx) {
  switch (id) {
    case 'monitor': {
      const t = createTerminal(ctx);
      return { el: t.el, focus: t.focus };
    }
    case 'timing': return timingPanel();
    case 'rack': return createRaftView(ctx);
    case 'phone': return createCall(ctx);
    case 'whiteboard': return whiteboardPanel();
    case 'shelf': return shelfPanel();
    case 'stickies': return stickiesPanel();
    case 'frame': return framePanel();
    case 'drawer': return drawerPanel(ctx);
    case 'calendar': return calendarPanel(ctx);
    default: return null;
  }
}
