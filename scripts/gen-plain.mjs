// Writes plain/index.html from src/content.js, so the plain page and the room never disagree.
// The plain page is the fast path: no WebGL, no JavaScript, the same night palette as the room.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { person, intro, areas, stack, receipts, projects, habits, books } from '../src/content.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const out = (href, text, cls = '') => `<a href="${esc(href)}" rel="noopener"${cls ? ` class="${cls}"` : ''}>${text}</a>`;
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const byCode = Object.fromEntries(projects.map((p) => [p.code, p]));
const arrow = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

// "0 of 1,721,340" reads best as a big 0 and a small "of 1,721,340".
function bigNumber(v) {
  const m = String(v).match(/^(\S+) (of .+)$/);
  return m ? `<span class="num">${esc(m[1])}</span><span class="num-of">${esc(m[2])}</span>` : `<span class="num">${esc(v)}</span>`;
}

const receiptCards = receipts.map((r) => `
          <li class="rc t-${r.code}${r.best ? ' best' : ''}">
            <p class="rc-n">${bigNumber(r.value)}</p>
            <p class="rc-what">${esc(r.what)}</p>
            <p class="rc-team"><i></i>${esc(byCode[r.code].name)}${r.link ? ` · ${out(r.link, 'crates.io')}` : ''}</p>
          </li>`).join('');

const projectRows = projects.map((p) => `
        <article class="proj t-${p.code}" id="${p.id}">
          <header class="proj-head">
            <h3>${esc(p.name)}</h3>
            <p class="proj-tech">${esc(p.tech)}</p>
          </header>
          <div class="proj-body">
            <p class="proj-line">${esc(p.line)}</p>
            <p class="proj-what">${esc(p.what)}</p>
            ${p.proof.length ? `<ul class="proj-proof">${p.proof.map((i) => `<li><b>${esc(receipts[i].value)}</b> ${esc(receipts[i].what)}</li>`).join('')}</ul>` : ''}
            <p class="proj-link">${out(p.url, `Read the source ${arrow}`)}</p>
          </div>
        </article>`).join('');

const stackRows = stack.map((s) => `
          <li class="t-${byId[s.by].code}"><span class="st-layer">${esc(s.layer)}</span><span class="st-detail">${esc(s.detail)}</span><span class="st-by">${esc(byId[s.by].name)}</span></li>`).join('');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(person.name)}</title>
  <meta name="description" content="${esc(intro.lead)}" />
  <meta name="theme-color" content="#0c0e13" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%2315151e' stroke='%23e10600' stroke-width='3'/%3E%3Cpath d='M16 16V8M16 16l6-3.5' stroke='%23fff' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="../src/styles/plain.css" />
</head>
<body>
  <div class="page">
    <aside class="side">
      <a class="back" href="../"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 10V5.2M10 10l3.6-2.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>Back to the room</a>
      <h1>${esc(person.name.split(' ').slice(0, -1).join(' '))}<br />${esc(person.name.split(' ').at(-1))}</h1>
      <p class="lead">${esc(intro.lead)}</p>
      <nav class="actions" aria-label="Links">
        <a class="btn" href="../${esc(person.resume)}">Resume <span>PDF</span></a>
        ${out(person.github, `GitHub ${arrow}`, 'link')}
        ${out(person.linkedin, `LinkedIn ${arrow}`, 'link')}
      </nav>
      <nav class="toc" aria-label="On this page">
        <a href="#receipts">Receipts</a><a href="#built">Built so far</a><a href="#stack">The stack</a><a href="#know">What I know</a><a href="#work">How I work</a><a href="#shelf">The shelf</a>
      </nav>
    </aside>

    <main class="main">
      <section class="intro">
        ${intro.body.map((b) => `<p>${esc(b.replace(', and the room you are standing in is where that happens', ', and everything on this page came out of it'))}</p>`).join('\n        ')}
      </section>

      <section id="receipts">
        <header class="sec"><p class="kicker">Receipts</p><h2>Every number comes with the command that produced it.</h2></header>
        <ol class="board">${receiptCards}
        </ol>
        <p class="aside">Purple marks a personal best, the way a timing screen does. Each figure lives in a committed file in its repo, with the commit, hardware and settings, so anyone can rerun it.</p>
      </section>

      <section id="built">
        <header class="sec"><p class="kicker">Built so far</p><h2>Four projects, one stack, top to bottom.</h2></header>
        <div class="projs">${projectRows}
        </div>
      </section>

      <section id="stack">
        <header class="sec"><p class="kicker">The stack</p><h2>Who built which layer.</h2></header>
        <div class="stack-wrap">
          <p class="note note-top">You hear this part.</p>
          <ol class="stack">${stackRows}
          </ol>
          <p class="note note-bottom">The disk remembers this part.</p>
        </div>
      </section>

      <section id="know">
        <header class="sec"><p class="kicker">What I know</p><h2>Six areas I keep current on.</h2></header>
        <dl class="areas">${areas.map((a) => `
          <div><dt>${esc(a.name)}</dt><dd>${esc(a.items)}</dd></div>`).join('')}
        </dl>
      </section>

      <section id="work">
        <header class="sec"><p class="kicker">How I work</p><h2>Seven habits.</h2></header>
        <ol class="habits">${habits.map((h, i) => `
          <li><span class="h-n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(h.title)}</h3><p>${esc(h.text)}</p></div></li>`).join('')}
        </ol>
      </section>

      <section id="shelf">
        <header class="sec"><p class="kicker">The shelf</p><h2>What I keep going back to.</h2></header>
        <ul class="shelf">${books.map((b) => `
          <li><p class="b-t">${esc(b.title)}</p><p class="b-by">${esc(b.by)} · ${b.kind}</p><p class="b-note">${esc(b.note)}</p></li>`).join('')}
        </ul>
      </section>

      <section class="off">
        <div class="flag" aria-hidden="true"></div>
        <p>${esc(intro.offClock)}</p>
      </section>

      <footer class="foot">
        <p>This is the quick version. The long one is <a href="../">a desk at 2 a.m.</a> you can click around.</p>
      </footer>
    </main>
  </div>
</body>
</html>
`;

mkdirSync(resolve(root, 'plain'), { recursive: true });
writeFileSync(resolve(root, 'plain/index.html'), html);
console.log('plain/index.html written');
