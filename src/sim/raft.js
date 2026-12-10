// A small but honest Raft: elections, log replication, commit by majority,
// crash and restart, and network partitions. Time is in milliseconds of wall clock,
// slowed down on purpose so a human can watch messages travel.

const N = 5;
const HEARTBEAT = 900;
const ELECTION_MIN = 2400;
const ELECTION_MAX = 4200;
const DELAY_MIN = 280;
const DELAY_MAX = 520;

const rand = (a, b) => a + Math.random() * (b - a);

export class Raft {
  constructor() {
    this.now = 0;
    this.nodes = [];
    this.msgs = [];
    this.events = [];
    this.listeners = new Set();
    this.elections = 0;
    this.writes = 0;
    for (let i = 0; i < N; i++) {
      this.nodes.push({
        id: i, state: 'follower', term: 0, votedFor: null, log: [], commit: 0,
        alive: true, cut: false, votes: new Set(), next: [], match: [],
        deadline: rand(ELECTION_MIN, ELECTION_MAX) * (i === 2 ? 0.55 : 1), beat: 0, flash: 0, leaderId: null,
      });
    }
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  log(text, kind = 'info') {
    this.events.unshift({ t: this.now, text, kind });
    this.events.length = Math.min(this.events.length, 40);
    this.listeners.forEach((f) => f({ type: 'event', text, kind }));
  }
  leader() { return this.nodes.find((n) => n.alive && n.state === 'leader' && !n.cut) || this.nodes.find((n) => n.alive && n.state === 'leader'); }
  lastIndex(n) { return n.log.length; }
  lastTerm(n) { return n.log.length ? n.log[n.log.length - 1].term : 0; }
  name(i) { return `node ${i + 1}`; }

  send(from, to, type, body) {
    this.msgs.push({ from, to, type, ...body, sent: this.now, arrive: this.now + rand(DELAY_MIN, DELAY_MAX) });
  }
  reachable(a, b) {
    const A = this.nodes[a], B = this.nodes[b];
    return A.alive && B.alive && !A.cut && !B.cut;
  }

  resetTimer(n) { n.deadline = this.now + rand(ELECTION_MIN, ELECTION_MAX); }

  stepDown(n, term) {
    if (term > n.term) { n.term = term; n.votedFor = null; }
    if (n.state !== 'follower') n.state = 'follower';
    n.votes.clear();
  }

  startElection(n) {
    n.state = 'candidate'; n.term += 1; n.votedFor = n.id; n.votes = new Set([n.id]);
    this.elections += 1;
    this.resetTimer(n);
    this.log(`Term ${n.term}: ${this.name(n.id)} heard nothing from a leader and asks for votes.`, 'elect');
    for (const p of this.nodes) if (p.id !== n.id) this.send(n.id, p.id, 'vote?', { term: n.term, lastIndex: this.lastIndex(n), lastTerm: this.lastTerm(n) });
  }

  becomeLeader(n) {
    n.state = 'leader'; n.leaderId = n.id;
    n.next = this.nodes.map(() => n.log.length + 1);
    n.match = this.nodes.map(() => 0);
    n.match[n.id] = n.log.length;
    this.log(`Term ${n.term}: ${this.name(n.id)} won ${n.votes.size} of 5 votes and leads.`, 'lead');
    this.listeners.forEach((f) => f({ type: 'leader', id: n.id, term: n.term }));
    this.heartbeat(n);
  }

  heartbeat(n) {
    n.beat = this.now + HEARTBEAT;
    for (const p of this.nodes) {
      if (p.id === n.id) continue;
      const prev = n.next[p.id] - 1;
      this.send(n.id, p.id, 'append', {
        term: n.term, prevIndex: prev, prevTerm: prev > 0 ? n.log[prev - 1].term : 0,
        entries: n.log.slice(prev, prev + 4), commit: n.commit,
      });
    }
  }

  write(key, value) {
    const L = this.leader();
    if (!L || L.cut) { this.log('Write refused: no leader can reach a majority right now.', 'warn'); return false; }
    L.log.push({ term: L.term, key, value });
    L.match[L.id] = L.log.length;
    this.writes += 1;
    this.log(`${this.name(L.id)} takes ${key}=${value} as entry ${L.log.length}, then copies it out.`, 'write');
    this.heartbeat(L);
    return true;
  }

  crash(i) {
    const n = this.nodes[i];
    if (!n.alive) return;
    const was = n.state;
    n.alive = false; n.state = 'follower'; n.votes.clear();
    this.log(`${this.name(i)} lost power${was === 'leader' ? ' while leading. The others will notice the silence.' : '.'}`, 'crash');
    if (was === 'leader') this.listeners.forEach((f) => f({ type: 'leader-down', id: i }));
  }
  restart(i) {
    const n = this.nodes[i];
    if (n.alive) return;
    n.alive = true; n.state = 'follower'; this.resetTimer(n);
    this.log(`${this.name(i)} is back. It keeps its log and term, and catches up from the leader.`, 'info');
  }
  toggleCut(i) {
    const n = this.nodes[i];
    n.cut = !n.cut;
    if (n.cut) this.log(`Cable pulled on ${this.name(i)}. It can't hear anyone, and nobody can hear it.`, 'crash');
    else this.log(`Cable back in on ${this.name(i)}. If its term is higher, the cluster will hold a new election.`, 'info');
    if (n.cut && n.state === 'leader') this.listeners.forEach((f) => f({ type: 'leader-down', id: i }));
  }
  heal() {
    for (const n of this.nodes) { if (!n.alive) this.restart(n.id); if (n.cut) this.toggleCut(n.id); }
  }

  deliver(m) {
    const n = this.nodes[m.to];
    n.flash = this.now;
    if (m.term > n.term) this.stepDown(n, m.term);
    if (m.type === 'vote?') {
      const upToDate = m.lastTerm > this.lastTerm(n) || (m.lastTerm === this.lastTerm(n) && m.lastIndex >= this.lastIndex(n));
      const grant = m.term === n.term && (n.votedFor === null || n.votedFor === m.from) && upToDate;
      if (grant) { n.votedFor = m.from; this.resetTimer(n); }
      this.send(n.id, m.from, 'vote', { term: n.term, granted: grant });
    } else if (m.type === 'vote') {
      if (n.state === 'candidate' && m.term === n.term && m.granted) {
        n.votes.add(m.from);
        if (n.votes.size >= 3) this.becomeLeader(n);
      }
    } else if (m.type === 'append') {
      if (m.term < n.term) { this.send(n.id, m.from, 'ack', { term: n.term, ok: false }); return; }
      if (n.state !== 'follower') n.state = 'follower';
      n.leaderId = m.from;
      this.resetTimer(n);
      const ok = m.prevIndex === 0 || (n.log.length >= m.prevIndex && n.log[m.prevIndex - 1].term === m.prevTerm);
      if (!ok) { this.send(n.id, m.from, 'ack', { term: n.term, ok: false }); return; }
      let idx = m.prevIndex;
      for (const e of m.entries) {
        idx += 1;
        if (n.log.length >= idx && n.log[idx - 1].term !== e.term) n.log.length = idx - 1;
        if (n.log.length < idx) n.log.push(e);
      }
      if (m.commit > n.commit) n.commit = Math.min(m.commit, n.log.length);
      this.send(n.id, m.from, 'ack', { term: n.term, ok: true, match: idx });
    } else if (m.type === 'ack') {
      if (n.state !== 'leader' || m.term !== n.term) return;
      if (m.ok) {
        n.match[m.from] = Math.max(n.match[m.from], m.match);
        n.next[m.from] = n.match[m.from] + 1;
        for (let k = n.log.length; k > n.commit; k--) {
          const count = n.match.filter((x) => x >= k).length;
          if (count >= 3 && n.log[k - 1].term === n.term) {
            const e = n.log[k - 1];
            n.commit = k;
            this.log(`Entry ${k} (${e.key}=${e.value}) is on ${count} of 5 nodes. Committed, and it will survive any 2 failures.`, 'commit');
            break;
          }
        }
      } else {
        n.next[m.from] = Math.max(1, n.next[m.from] - 1);
      }
    }
  }

  step(dt) {
    this.now += dt;
    const due = [];
    this.msgs = this.msgs.filter((m) => {
      if (m.arrive > this.now) return true;
      due.push(m);
      return false;
    });
    for (const m of due) if (this.reachable(m.from, m.to)) this.deliver(m);
    for (const n of this.nodes) {
      if (!n.alive) continue;
      if (n.state === 'leader') { if (this.now >= n.beat) this.heartbeat(n); }
      else if (this.now >= n.deadline) this.startElection(n);
    }
  }
}

export const raft = new Raft();
