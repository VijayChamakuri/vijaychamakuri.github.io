// Everything the site says lives here, so the room and the plain page never disagree.
// Numbers come only from committed receipts in the four repos. No invented figures.

export const person = {
  name: 'Vijay Shankar Chamakuri',
  first: 'Vijay',
  github: 'https://github.com/VijayChamakuri',
  linkedin: 'https://www.linkedin.com/in/vijaychamakuri',
  resume: 'resume.pdf',
};

export const intro = {
  lead: 'I treat my own workflow like a product. I keep trying new AI tools on it and hold on to the ones that make me faster.',
  body: [
    "I go through papers, release notes, talks and source code constantly, so there's rarely a term in this field I haven't already dug into.",
    'Learning is the habit. Building is how I check that I really understood it, and the room you are standing in is where that happens.',
  ],
  offClock: 'Off the clock: Formula 1. Race strategy is a distributed systems problem with tyres, and I will explain that to anyone who stands still long enough.',
};

export const areas = [
  { name: 'Inference', items: 'continuous batching, paged KV caches, prefix reuse, speculative decoding, int8 and int4 quantization, grammar-constrained decoding, multi-LoRA serving, attention kernels in Triton, CUDA graphs' },
  { name: 'Agents', items: 'tool use, durable execution, sandboxing, cost and time budgets, MCP, retrieval, evals with confidence intervals, RL post-training with GRPO and LoRA' },
  { name: 'Real-time AI', items: "streaming speech pipelines, turn-taking, interruption handling, overlapping model calls with the user's speech" },
  { name: 'Distributed systems', items: 'Raft, replication, linearizability, fault injection, deterministic simulation, crash recovery, TLA+' },
  { name: 'Measurement', items: 'statistics, A/B testing, bootstrap intervals, benchmark design that survives a second look' },
  { name: 'Production', items: 'Postgres, Kubernetes, Terraform on AWS, Docker and gVisor, OpenTelemetry, Prometheus and Grafana' },
];

// Stack, top to bottom. Each layer names the project that built it.
export const stack = [
  { layer: 'Real-time voice', detail: 'streaming speech, turn-taking, interruptions', by: 'parley' },
  { layer: 'Agent runtime', detail: 'tools, sandboxes, budgets, crash-safe resume', by: 'conductor' },
  { layer: 'Inference engine', detail: 'batching, paged KV cache, speculative decoding', by: 'spindle' },
  { layer: 'GPU kernels', detail: 'Triton attention, CUDA graphs', by: 'spindle' },
  { layer: 'Replicated storage', detail: 'Raft, linearizable reads, crash recovery', by: 'strata' },
  { layer: 'Production', detail: 'Kubernetes, Terraform on AWS, OpenTelemetry', by: 'strata' },
];

// Receipts. `code` is a three-letter timing-screen tag. `best` marks the purple ones.
export const receipts = [
  { code: 'STR', value: '0 of 1,721,340', what: 'acknowledged writes lost across 10,000 simulated power losses', best: true },
  { code: 'STR', value: '1,000,000', what: 'fault-injected schedules replayed with 0 linearizability violations', best: true },
  { code: 'STR', value: '13', what: 'real bugs caught by simulation, fuzzing and chaos testing, each with a replayable seed' },
  { code: 'CON', value: '20 / 20', what: 'agent workers killed mid-run and resumed with no lost or duplicated step', best: true },
  { code: 'SPN', value: '5.6x', what: 'faster time to first token from prefix caching on a 7B model' },
  { code: 'STR', value: '9', what: 'Rust crates published on crates.io', link: 'https://crates.io/search?q=strata-raftlog' },
];

export const projects = [
  {
    id: 'strata', code: 'STR', name: 'Strata',
    line: 'A Raft-replicated log and key-value store in Rust.',
    what: 'Leader election, log replication, linearizable reads and crash recovery, checked by deterministic simulation, fuzzing, fault injection and a TLA+ spec. Ships with a Kubernetes operator.',
    proof: [0, 1, 2, 5],
    tech: 'Rust · gRPC · TLA+ · Kubernetes',
    url: 'https://github.com/VijayChamakuri/strata',
    object: 'The server rack under the desk',
  },
  {
    id: 'spindle', code: 'SPN', name: 'Spindle',
    line: 'An LLM inference engine.',
    what: 'Continuous batching, a paged KV cache, prefix reuse and speculative decoding, with Triton attention kernels and CUDA graphs underneath.',
    proof: [4],
    tech: 'Rust · PyTorch · Triton · CUDA',
    url: 'https://github.com/VijayChamakuri/spindle',
    object: 'The second monitor',
  },
  {
    id: 'conductor', code: 'CON', name: 'Conductor',
    line: 'A runtime for AI agents that survives crashes.',
    what: 'Durable execution, sandboxed tools, cost and time budgets, and crash-safe resume, so a killed worker picks up exactly where it stopped.',
    proof: [3],
    tech: 'Postgres · gVisor · Terraform · OpenTelemetry',
    url: 'https://github.com/VijayChamakuri/conductor',
    object: 'The terminal on the main monitor',
  },
  {
    id: 'parley', code: 'PAR', name: 'Parley',
    line: 'A real-time AI voice receptionist for small businesses.',
    what: 'Streaming speech in and out, turn-taking, and handling the moment a caller cuts in mid-sentence.',
    proof: [],
    tech: 'TypeScript · Fastify · Next.js · Postgres',
    url: 'https://github.com/VijayChamakuri/parley',
    object: 'The phone on the desk',
  },
];

export const habits = [
  { title: 'I rebuild the core idea myself.', text: "When something new lands, like paged attention or deterministic simulation, I read the paper and the reference code, then write the central piece from scratch. If I can't rebuild it, I don't understand it yet.", note: "can't rebuild it?\ndon't get it yet" },
  { title: 'I define "good" before I write code.', text: 'Each piece of work starts with a short plan that names the question, the metric, the baseline to beat, and the result that would make me stop or change direction.', note: 'what would make\nme stop?' },
  { title: 'I write down every design decision.', text: 'Each one gets a short record of what I chose, what I rejected and why, so anyone can pick up the work without asking me.', note: 'write down\nwhat I rejected' },
  { title: 'A number counts only with its receipt.', text: 'Every result sits in a committed file with the exact command, git commit, hardware and settings that produced it, so anyone can rerun it and get the same answer.', note: 'no receipt,\nno number' },
  { title: 'I try to break my systems before anyone else can.', text: 'Property tests, fuzzing, fault injection, crash simulation and model checking all run before I call something done. Every bug they find keeps its seed so it can be replayed.', note: 'break it\nbefore prod does' },
  { title: 'I develop for free and pay only to measure.', text: 'Everything runs end to end on a laptop with stand-in models and services. Paid APIs and GPUs come in only for the final numbers.', note: 'GPUs only for\nthe final lap' },
  { title: 'I protect what already works.', text: 'A regression gate compares every change with the last good result and fails the build if performance slips.', note: 'slower?\nbuild fails' },
];

export const books = [
  { title: 'Designing Data-Intensive Applications', by: 'Martin Kleppmann', kind: 'book', note: 'The spine is cracked in the replication chapter, which tells you most of what you need to know.', color: '#b8322a', h: 0.25 },
  { title: 'In Search of an Understandable Consensus Algorithm', by: 'Diego Ongaro and John Ousterhout', kind: 'paper', note: 'The Raft paper. Strata is built on it, and Figure 2 is basically the whole job.', color: '#e8e2d0', h: 0.2 },
  { title: 'Specifying Systems', by: 'Leslie Lamport', kind: 'book', note: 'TLA+. For the bugs you can only find by thinking about every possible order of events at once.', color: '#2f4d6b', h: 0.24 },
  { title: 'Efficient Memory Management for LLM Serving with PagedAttention', by: 'Woosuk Kwon and others', kind: 'paper', note: 'The vLLM paper. Virtual memory, but for the KV cache. One of those ideas that is obvious only afterwards.', color: '#ece6d6', h: 0.21 },
  { title: 'Orca: A Distributed Serving System for Transformer-Based Generative Models', by: 'Gyeong-In Yu and others', kind: 'paper', note: 'Where continuous batching comes from. Spindle schedules requests this way.', color: '#ddd5c2', h: 0.2 },
  { title: 'Fast Inference from Transformers via Speculative Decoding', by: 'Yaniv Leviathan, Matan Kalman and Yossi Matias', kind: 'paper', note: 'A small model guesses, a big model checks. Free speed, as long as the guesses are good.', color: '#f0ead9', h: 0.2 },
  { title: 'FlashAttention', by: 'Tri Dao and others', kind: 'paper', note: 'The reason I care about how many times a byte crosses the memory bus.', color: '#e4dcc8', h: 0.21 },
  { title: 'Attention Is All You Need', by: 'Ashish Vaswani and others', kind: 'paper', note: 'Everyone has it. Not everyone has it with this many pencil marks.', color: '#efe9da', h: 0.2 },
  { title: 'LoRA: Low-Rank Adaptation of Large Language Models', by: 'Edward Hu and others', kind: 'paper', note: 'Fine-tuning that fits on a laptop, which matters when you only pay to measure.', color: '#e6dfcc', h: 0.2 },
  { title: 'DeepSeekMath', by: 'Zhihong Shao and others', kind: 'paper', note: 'The GRPO paper. Reinforcement learning without a value model, which is the part that makes it practical.', color: '#ddd6c4', h: 0.21 },
  { title: 'Trustworthy Online Controlled Experiments', by: 'Ron Kohavi, Diane Tang and Ya Xu', kind: 'book', note: 'For the day someone shows you a 4% lift with no confidence interval.', color: '#1f5e4a', h: 0.23 },
  { title: 'Systems Performance', by: 'Brendan Gregg', kind: 'book', note: 'Measure first, then argue. Mostly measure.', color: '#c56b1e', h: 0.26 },
  { title: 'How to Build a Car', by: 'Adrian Newey', kind: 'book', note: 'The only book on the shelf about a system faster than my build.', color: '#15151e', h: 0.24, f1: true },
];

export const jokes = {
  clock: "It's always 2 a.m. in here. The window doesn't agree, and that's fine.",
  sleepNote: 'you should\nprobably sleep\ntoo',
  cactus: 'The only thing in this room that gets sunlight.',
  tower: 'RGB is off. This is a serious workstation.',
  lampOff: 'Lamp off. Monitor brightness: still 100%.',
  lampOn: 'Lamp on. Eyes thank you.',
  bulbOn: 'Big light on. Very 2 p.m. of you.',
  bulbOff: 'Big light off. Back to 2 a.m.',
  ferrari: 'Forza Ferrari. The strategy calls are sold separately.',
  lego: 'Built in one night. Three pieces left over, which is normal.',
  me: "That's me. Hood up means it's going well.",
  helmet: 'Scale model. The closest it has been to a race is this shelf.',
  plant: 'Plastic. The cactus is the only real plant in here, and it knows.',
  iu: 'Indiana University. The hoodie came with the degree.',
  mug: (n) => [
    'Mug 1. Fresh start.',
    'Mug 2. The tests are green and nobody trusts it yet.',
    'Mug 3. Reading the Raft paper again, for fun.',
    'Mug 4. The bug was a missing fsync. It is always a missing fsync.',
    'Mug 5. Writing the receipt for that one number.',
    'Mug 6. The window says morning somewhere.',
  ][Math.min(n - 1, 5)],
  phoneDecline: 'Declined. Very 2 a.m. of you.',
  calendarOff: 'Refreshing the calendar does not make March come sooner. I have checked.',
  calendarOff2: 'The cars are in pieces, the drivers are on beaches, and I am staring at an empty calendar like it owes me money.',
  drs: 'DRS enabled.',
};

export const eggs = [
  { id: 'clock', hint: 'Ask the clock what time it is.' },
  { id: 'cactus', hint: 'Find the only plant.' },
  { id: 'tower', hint: 'Bother the PC under the desk.' },
  { id: 'mugs', hint: 'Stay long enough to need a second mug.' },
  { id: 'fastlap', hint: 'Set a purple lap.' },
  { id: 'leader', hint: 'Take down a Raft leader.' },
  { id: 'sleep', hint: 'Try to go to sleep from the terminal.' },
  { id: 'drs', hint: 'An old code from old games.' },
];

export const call = {
  business: 'Ridgeline Plumbing',
  note: "A reenactment of how Parley handles a call: transcripts stream in as people speak, it waits for its turn, and it stops mid-sentence when the caller cuts in. The business is made up. The voices are your browser's.",
  // who: r = receptionist (Parley), c = caller. cut: word index where the caller barges in.
  lines: [
    { who: 'r', text: 'Thanks for calling Ridgeline Plumbing, this is the after-hours line. How can I help?' },
    { who: 'c', text: 'Hi, my kitchen sink is leaking under the cabinet.' },
    { who: 'r', text: 'Sorry about that. Is water still coming out right now, or did it stop when you closed the cabinet door and', cut: 18 },
    { who: 'c', text: "It's still dripping, I put a bucket under it.", barge: true },
    { who: 'r', text: 'Got it, a bucket is perfect for now. The shutoff valve under the sink stops the drip if you turn it clockwise. I can book a plumber for the morning. Does 8 a.m. work?' },
    { who: 'c', text: 'Can it be any earlier?' },
    { who: 'r', text: 'The earliest opening is 7:30. Want that one?' },
    { who: 'c', text: 'Yes please.' },
    { who: 'r', text: "Done. You're booked for 7:30 tomorrow, and I've texted you the details." },
  ],
};
