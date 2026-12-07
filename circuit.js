// Header animation: a small spiking network. Each neuron fires spontaneously at a
// low rate; a spike travels along the neuron's connections and may make the
// receiving neuron fire in turn, after which it is briefly refractory.
(() => {
  'use strict';
  const canvas = document.getElementById('circuit');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0, h = 0, nodes = [], edges = [], pulses = [], last = 0, running = false, frame = 0;

  function rand(seed) {
    return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  }

  function build() {
    const r = rand(20261207);
    const box = canvas.getBoundingClientRect();
    w = box.width; h = box.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const n = Math.round(Math.min(90, Math.max(35, w * h / 9000)));
    nodes = [];
    for (let i = 0; i < n; i++) {
      // denser towards the brain on the right, sparse behind the text on the left
      const x = w * Math.pow(r(), 0.6);
      nodes.push({ x, y: h * (0.04 + 0.92 * r()), glow: 0, refractory: 0, rate: 0.015 + 0.03 * r() });
    }
    edges = [];
    nodes.forEach((a, i) => {
      a.out = [];
      nodes.map((b, j) => ({ j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
        .filter(o => o.j !== i).sort((p, q) => p.d - q.d).slice(0, 3)
        .forEach(o => { a.out.push(edges.length); edges.push({ a: i, b: o.j, len: o.d }); });
    });
    pulses = [];
  }

  function fire(i) {
    const a = nodes[i];
    if (a.refractory > 0) return;
    a.glow = 1; a.refractory = 1.2;
    a.out.forEach(e => pulses.push({ e, t: 0 }));
  }

  function step(dt) {
    nodes.forEach((a, i) => {
      a.glow = Math.max(0, a.glow - dt * 1.6);
      a.refractory = Math.max(0, a.refractory - dt);
      if (Math.random() < a.rate * dt) fire(i);
    });
    const speed = 140; // px per second
    pulses = pulses.filter(p => {
      const e = edges[p.e];
      p.t += dt * speed / e.len;
      if (p.t >= 1) { if (Math.random() < 0.34) fire(e.b); return false; }
      return true;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    edges.forEach(e => { const a = nodes[e.a], b = nodes[e.b]; ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); });
    ctx.stroke();
    pulses.forEach(p => {
      const e = edges[p.e], a = nodes[e.a], b = nodes[e.b];
      const t0 = Math.max(0, p.t - 0.18);
      const g = ctx.createLinearGradient(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0, a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.85)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
      ctx.lineTo(a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t);
      ctx.stroke();
    });
    nodes.forEach(a => {
      if (a.glow > 0.02) {
        ctx.fillStyle = `rgba(255,255,255,${0.18 * a.glow})`;
        ctx.beginPath(); ctx.arc(a.x, a.y, 4 + 7 * a.glow, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgba(255,255,255,${0.45 + 0.5 * a.glow})`;
      ctx.beginPath(); ctx.arc(a.x, a.y, 1.8 + 0.8 * a.glow, 0, Math.PI * 2); ctx.fill();
    });
  }

  function loop(now) {
    if (!running) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now; step(dt); draw();
    frame = requestAnimationFrame(loop);
  }
  function start() { if (!running && !reduce) { running = true; last = 0; frame = requestAnimationFrame(loop); } }
  function stop() { running = false; cancelAnimationFrame(frame); }

  build(); draw();
  if (reduce) return;
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { build(); draw(); }, 150); });
})();
