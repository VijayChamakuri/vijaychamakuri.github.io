import '@fontsource/titillium-web/latin-400.css';
import '@fontsource/titillium-web/latin-600.css';
import '@fontsource/titillium-web/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/kalam/latin-300.css';
import '@fontsource/kalam/latin-400.css';
import '@fontsource/kalam/latin-700.css';
import './styles/panels.css';
import gsap from 'gsap';

import { person, jokes, eggs } from './content.js';
import { audio } from './ui/audio.js';
import { sfWeather, nextRace } from './live/live.js';

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;

// No WebGL, no room. The plain page has everything.
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

// ---------------------------------------------------------------- small UI bits
const toastEl = $('#toast');
let toastTimer = 0;
function toast(text, { egg = false, ms = 3200 } = {}) {
  toastEl.textContent = text;
  toastEl.classList.toggle('egg', egg);
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
}

const found = new Set();
try { JSON.parse(localStorage.getItem('desk-eggs') || '[]').forEach((id) => found.add(id)); } catch { /* private mode */ }
function paintEggs() { $('#eggs b').textContent = String(found.size); $('#eggs').lastChild.textContent = ` of ${eggs.length}`; }
function egg(id, text) {
  if (found.has(id)) { if (text) toast(text); return; }
  found.add(id);
  try { localStorage.setItem('desk-eggs', JSON.stringify([...found])); } catch { /* fine */ }
  paintEggs();
  // The first find says there are more, and where the hints are.
  const more = found.size === 1 ? ` ${eggs.length - 1} more are hidden in here. The top drawer has hints.` : '';
  toast(`${text ? `${text}  ` : ''}Easter egg ${found.size} of ${eggs.length}.${more}`, { egg: true, ms: more ? 6500 : 4200 });
}

const loaderBar = $('.loader-bar i');
const progress = (p) => { if (loaderBar) loaderBar.style.width = `${Math.round(p * 100)}%`; };

// ---------------------------------------------------------------- start
async function start() {
  paintEggs();
  if (!hasWebGL()) { location.replace('plain/'); return; }
  progress(0.1);

  // Textures are drawn on canvases, so the fonts have to be ready first.
  await Promise.race([
    Promise.all([
      document.fonts.load('600 20px "Titillium Web"'),
      document.fonts.load('700 20px "Titillium Web"'),
      document.fonts.load('400 20px "JetBrains Mono"'),
      document.fonts.load('700 20px "Kalam"'),
      document.fonts.load('400 20px "Kalam"'),
      document.fonts.load('300 20px "Kalam"'),
      document.fonts.load('400 20px "Newsreader"'),
      document.fonts.load('400 20px "Hanken Grotesk"'),
    ]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});
  progress(0.3);

  const [{ createWorld }, { buildRoom }, { createInteraction }, { renderPanel }] = await Promise.all([
    import('./room/scene.js'), import('./room/build.js'), import('./room/interact.js'), import('./ui/panels.js'),
  ]);
  progress(0.6);

  const canvas = $('#scene');
  const world = createWorld(canvas, { lite });
  const room = buildRoom(world, { lite, reduced });
  const { actions, items } = room;

  // The figure at the desk steps out of the way while the camera is zoomed in.
  const meMats = new Set(), meMeshes = [];
  actions.me.traverse((o) => { if (o.isMesh) { meMeshes.push(o); o.userData.rc = o.raycast; meMats.add(o.material); } });
  function fadeMe(show) {
    const d = reduced ? 0 : 0.45;
    meMeshes.forEach((o) => { o.raycast = show ? o.userData.rc : () => {}; });
    if (show) actions.me.visible = true;
    meMats.forEach((m) => {
      if (!m.userData.keepT) m.userData.keepT = m.transparent ? 'yes' : 'no';
      m.transparent = true; m.needsUpdate = true;
      gsap.to(m, { opacity: show ? 1 : 0, duration: d, ease: 'power2.inOut', overwrite: true,
        onComplete: () => { if (show) { m.transparent = m.userData.keepT === 'yes'; m.needsUpdate = true; } else actions.me.visible = false; } });
    });
  }
  progress(0.85);

  // ---------------------------------------------------------- panels
  const panel = $('#panel');
  const body = panel.querySelector('.panel-body');
  let current = null; // { id, view, opener }
  let showTimer = 0;
  let openedAt = 0;
  let quickClosedAt = -1e9;

  const ctx = {
    found,
    race: null,
    onEgg: (id) => egg(id, id === 'leader' ? 'New leader elected. You did that.' : id === 'sleep' ? 'Nice try.' : ''),
    onBump: (a) => { actions.bump(a); actions.towerState.boost = Math.min(1, actions.towerState.boost + a * 0.6); audio.key(); },
    // `open <project>` in the terminal walks over to that project's object. Conductor lives in the terminal itself.
    onOpen: (pid) => { const to = { strata: 'rack', spindle: 'timing', parley: 'phone' }[pid]; if (to) setTimeout(() => { if (current?.id === 'monitor') open(to); }, 900); },
    onDone: () => {},
  };

  function closePanel(quick = false) {
    if (!current) return;
    current.view?.destroy?.();
    const was = current;
    current = null;
    clearTimeout(showTimer);
    if (quick && !panel.hidden) quickClosedAt = performance.now();
    panel.hidden = true;
    body.replaceChildren();
    document.body.classList.remove('is-panel');
    if (was.id === 'drawer') gsap.to(actions.drawer.position, { z: -0.1, duration: reduced ? 0 : 0.5, ease: 'power2.inOut' });
    if (!quick) {
      interaction.unfocus();
      fadeMe(true);
      (was.opener || canvas).focus?.({ preventScroll: true });
    }
  }

  function open(id, opener) {
    const it = items.get(id);
    if (it?.alias) id = it.alias;
    if (current?.id === id) return;
    const switching = (!!current && !panel.hidden) || performance.now() - quickClosedAt < 100;
    if (current) closePanel(true);
    const view = renderPanel(id, ctx);
    if (!view) return;
    current = { id, view, opener };
    openedAt = performance.now();
    body.replaceChildren(view.el);
    document.body.classList.add('is-panel');
    interaction.clearHover();
    // Fly first, open the panel once the camera has nearly settled. Switching between panels skips the wait.
    const fly = interaction.focus(id) || 0;
    const wait = switching ? 0 : Math.max(0, fly - 0.25) * 1000;
    fadeMe(false);
    if (id === 'drawer') gsap.to(actions.drawer.position, { z: 0.22, duration: reduced ? 0 : 0.6, ease: 'power2.out' });
    if (id === 'phone' && actions.phoneState.ringing) { actions.answer(); audio.click(); }
    clearTimeout(showTimer);
    showTimer = setTimeout(() => {
      if (current?.view !== view) return;
      panel.hidden = false;
      panel.querySelector('.panel-card').scrollTop = 0;
      setTimeout(() => (view.focus ? view.focus() : panel.querySelector('.panel-close').focus({ preventScroll: true })), reduced ? 0 : 300);
    }, wait);
  }

  panel.querySelector('.panel-close').addEventListener('click', () => closePanel());

  // ---------------------------------------------------------- objects that answer in a line
  let lastMugToast = 0;
  let bulbTried = false;
  const simple = {
    lamp() { const on = actions.toggleLamp(); audio.click(); toast(on ? jokes.lampOn : jokes.lampOff); },
    bulb() { bulbTried = true; const on = actions.toggleBulb(); audio.click(); toast(on ? jokes.bulbOn : jokes.bulbOff); },
    ferrari() { toast(jokes.ferrari); },
    lego() { audio.click(); toast(jokes.lego); },
    me() { toast(jokes.me); },
    helmet() { toast(jokes.helmet); },
    plant() { toast(jokes.plant); },
    iu() { toast(jokes.iu); },
    clock() { egg('clock', jokes.clock); },
    cactus() { egg('cactus', jokes.cactus); },
    tower() { actions.towerState.boost = 1; egg('tower', jokes.tower); },
    poster() { toast('Off the clock: Formula 1. The car on the desk does laps if you click it.'); },
    window() { toast(weatherLine || 'San Francisco. Checking the sky.'); },
    mugs() {
      const n = actions.state.mugsShown;
      if (performance.now() - lastMugToast > 400) { audio.clink(); toast(jokes.mug(n)); lastMugToast = performance.now(); }
    },
    car() { lap(); },
  };

  // The car: click for a lap, beat your own time for purple.
  let lapping = false;
  function lap() {
    if (lapping) { toast('Already on a lap. Patience, it has no brakes.'); return; }
    lapping = true;
    const t0 = performance.now();
    let started = false;
    actions.carState.lap = 0;
    actions.startLap((cs) => {
      if (!started) { if (cs.u > cs.lapStartU + 0.05 || cs.u < cs.lapStartU) started = true; audio.engine(cs.speed); return; }
      audio.engine(cs.speed);
      const crossed = cs.u >= cs.lapStartU && cs.u < cs.lapStartU + 0.03;
      if (!crossed) return;
      const time = (performance.now() - t0) / 1000;
      actions.stopCar();
      audio.engine(0);
      lapping = false;
      const prev = actions.carState.best;
      const best = time < prev;
      if (best) actions.carState.best = time;
      const txt = `Lap ${time.toFixed(3)}s.${prev === Infinity ? ' Click again to beat it.' : best ? ' Purple sector.' : ` Best is ${prev.toFixed(3)}s.`}`;
      if (best && prev !== Infinity) egg('fastlap', txt); else toast(txt);
    });
    // The first laps get quicker as the car warms up. That's the joke and the trick.
    actions.carState.lap = Math.min(4, (actions.carState.laps = (actions.carState.laps || 0) + 1));
  }

  const interaction = createInteraction({
    world, items, canvas, tipEl: $('#tip'), reduced, lite,
    onPick(id) {
      if (!id) { closePanel(); return; }
      const it = items.get(id);
      if (it?.view || it?.alias) open(id, canvas);
      else simple[id]?.();
    },
  });

  // Keyboard and the hidden object list (screen readers and Tab users).
  document.querySelectorAll('#objects [data-go]').forEach((b) => b.addEventListener('click', () => open(b.dataset.go, b)));

  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kpos = 0;
  window.addEventListener('keydown', (e) => {
    kpos = e.key === konami[kpos] ? kpos + 1 : (e.key === konami[0] ? 1 : 0);
    if (kpos === konami.length) { kpos = 0; egg('drs', jokes.drs); }
    if (e.key === 'Escape' && current) { e.preventDefault(); closePanel(); return; }
    const typing = e.target.closest?.('input, textarea, [contenteditable]');
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'm' || e.key === 'M') toggleSound();
    else if (e.key === 's' || e.key === 'S') location.href = 'plain/';
    else if (e.key === 't' || e.key === 'T' || e.key === '`') { e.preventDefault(); open('monitor'); }
  });

  // Sound, off until asked.
  const soundBtn = $('#sound');
  function toggleSound() {
    const on = audio.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.textContent = on ? 'Sound on' : 'Sound off';
    if (on) audio.setRain(rainLevel);
  }
  soundBtn.addEventListener('click', toggleSound);

  // ---------------------------------------------------------- live data
  let weatherLine = '';
  let rainLevel = 0;
  sfWeather().then((w) => {
    actions.setWeather(w);
    rainLevel = w.kind === 'rain' ? 0.6 : w.kind === 'storm' ? 1 : 0;
    audio.setRain(rainLevel);
    const temp = w.tempF != null ? `${w.tempF}°F, ` : '';
    weatherLine = w.live
      ? `San Francisco right now: ${temp}${w.word}, ${w.time}. The clock in here still says 2.`
      : 'San Francisco, probably foggy. The forecast did not pick up.';
    const win = items.get('window');
    if (win) win.hint = w.live ? `${temp}${w.word}, ${w.time} in SF.` : 'Live weather, when it can reach the forecast.';
  });
  nextRace().then((race) => {
    ctx.race = race;
    actions.setRace(race);
    const cal = items.get('calendar');
    if (cal) cal.hint = race ? `Next: ${race.name}.` : 'Off-season. Nothing to count down to.';
  }).catch(() => {});

  // ---------------------------------------------------------- things that happen if you stay
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  // If nobody has found the big light after a few seconds, the bulb pulses once and says so.
  later(9000, () => {
    if (bulbTried || current) return;
    actions.hintBulb(performance.now() / 1000, 6);
    toast(lite ? 'Try the big light. Tap the bulb hanging on the right.' : 'Try the big light. It is the bulb hanging on the right.', { ms: 5000 });
  });
  later(25000, () => {
    if (current) return;
    actions.ring(true, performance.now() / 1000);
    audio.ring(2);
    toast('The phone is ringing. Parley will get it, or you can.', { ms: 5000 });
    later(9000, () => { if (actions.phoneState.ringing) { actions.ring(false, 0); actions.phoneState.rang = true; } });
  });
  let mugTimer = setInterval(() => {
    const before = actions.state.mugsShown;
    const n = actions.addMug();
    if (n === before) { clearInterval(mugTimer); return; }
    const m = n - 1;
    actions.growMug(m, 0.01);
    const s = { v: 0.01 };
    gsap.to(s, { v: 1, duration: reduced ? 0 : 0.7, ease: 'back.out(2)', onUpdate: () => actions.growMug(m, s.v) });
    audio.clink();
    if (n === 2) egg('mugs', 'A second mug appeared. You have been here a while.');
  }, 90000);
  later(5 * 60000, () => actions.showSleepNote());

  // ---------------------------------------------------------- frame loop, with a quality watchdog
  try { world.renderer.compile(world.scene, world.camera); } catch { /* not fatal */ }
  let last = performance.now();
  let slow = 0, frames = 0, degraded = false, visible = true, redraw = false;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    // With a panel open and the camera settled, the room holds still and costs nothing.
    if (current && !panel.hidden && !interaction.moving() && now - openedAt > 1500 && !redraw) { last = now; return; }
    redraw = false;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    room.tick(t, dt);
    interaction.update(t);
    world.render();
    frames += 1;
    if (!degraded && frames > 90) {
      slow = dt > 1 / 32 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 90) { degraded = true; world.degrade(); }
    }
  }
  world.resize();
  window.addEventListener('resize', () => { world.resize(); redraw = true; });
  requestAnimationFrame(frame);

  progress(1);
  setTimeout(() => {
    document.body.classList.remove('is-loading');
    $('#loader')?.remove();
  }, reduced ? 0 : 350);

  console.log(
    `%cHello, fellow tab-opener.%c\nThe room is three.js and a lot of canvas. Every object is code.\nType \`help\` in the terminal on the monitor, or press T.\n${person.github}`,
    'font: 700 15px sans-serif; color: #e10600', 'font: 13px monospace',
  );
}

start().catch((err) => {
  console.error(err);
  location.replace('plain/');
});
