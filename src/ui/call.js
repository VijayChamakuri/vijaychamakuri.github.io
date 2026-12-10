import { h } from './dom.js';
import { call } from '../content.js';
import { audio } from './audio.js';

// The phone: a scripted call that shows streaming transcripts, turn-taking and barge-in.

const STAGES = ['Caller speaks', 'Speech to text, streaming', 'Turn detector', 'Language model', 'Text to speech', 'Caller hears'];

export function createCall({ onDone }) {
  const log = h('div', { class: 'call-log', 'aria-live': 'polite' });
  const stageEls = STAGES.map((s) => h('li', {}, s));
  const pipe = h('ol', { class: 'call-pipe', 'aria-label': 'Pipeline' }, stageEls);
  const meter = h('div', { class: 'call-meter' }, h('span', { class: 'm-c' }), h('span', { class: 'm-r' }));
  const status = h('p', { class: 'call-status' }, 'Connecting…');
  const replay = h('button', { class: 'btn', onclick: () => start() }, 'Play it again');
  const el = h('section', { class: 'skin-phone' },
    h('p', { class: 'eyebrow-plain' }, 'Parley, on the phone'),
    h('h2', { id: 'panel-title' }, 'After-hours line'),
    h('div', { class: 'phone-ui' }, status, meter, log),
    pipe,
    h('p', { class: 'small' }, call.note),
    h('div', { class: 'row' }, replay));

  let timers = [], alive = true;
  const voices = () => (window.speechSynthesis ? speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)) : []);
  function speak(text, who) {
    if (!audio.on || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    const vs = voices();
    if (vs.length) u.voice = who === 'r' ? vs[0] : vs[Math.min(vs.length - 1, 3)];
    u.rate = who === 'r' ? 1.06 : 1; u.pitch = who === 'r' ? 1.05 : 0.85;
    speechSynthesis.speak(u);
  }
  function stage(i) { stageEls.forEach((e, j) => e.classList.toggle('on', j === i)); }
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

  function start() {
    timers.forEach(clearTimeout); timers = [];
    if (window.speechSynthesis) speechSynthesis.cancel();
    log.textContent = '';
    status.textContent = 'Connected · Parley answering';
    let t = 300;
    call.lines.forEach((line, idx) => {
      const words = line.text.split(' ');
      const row = h('p', { class: `call-line ${line.who}` }, h('b', {}, line.who === 'r' ? 'Parley' : 'Caller'), h('span'));
      const span = row.querySelector('span');
      const per = line.who === 'r' ? 190 : 230;
      const begin = t;
      later(() => {
        log.append(row); log.scrollTop = log.scrollHeight;
        meter.className = `call-meter talk-${line.who}`;
        stage(line.who === 'c' ? 1 : 4);
        if (line.barge) { status.textContent = 'Caller cut in · Parley stopped talking'; row.classList.add('barge'); }
        speak(line.text, line.who);
      }, begin);
      words.forEach((w, i) => later(() => { span.textContent += (i ? ' ' : '') + w; log.scrollTop = log.scrollHeight; }, begin + i * per));
      t = begin + words.length * per;
      if (line.cut) {
        // The caller starts talking: stop mid-word, no waiting for the end of the sentence.
        later(() => { span.textContent += '—'; row.classList.add('cut'); if (window.speechSynthesis) speechSynthesis.cancel(); }, t);
        t += 120;
      } else {
        later(() => { stage(2); meter.className = 'call-meter'; }, t);
        later(() => stage(3), t + 260);
        t += line.who === 'c' ? 650 : 500;
        if (call.lines[idx + 1]?.barge === undefined && line.who === 'r') later(() => { status.textContent = 'Connected · Parley answering'; }, t);
      }
    });
    later(() => { status.textContent = 'Call ended · booked for 7:30'; stage(-1); meter.className = 'call-meter'; onDone?.(); }, t + 600);
  }
  start();
  return { el, destroy() { alive = false; timers.forEach(clearTimeout); if (window.speechSynthesis) speechSynthesis.cancel(); } };
}
