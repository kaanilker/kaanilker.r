import { Net, makeData, rng } from './nn.js';

const root = document.querySelector('[data-nn]');
if (root) {
  const cv = root.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const stats = root.querySelector('[data-stats]');
  const bReset = root.querySelector('[data-reset]');
  const bData = root.querySelector('[data-data]');
  const W = 560, H = 340, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang = document.documentElement.lang;
  const LBL = lang === 'en'
    ? { xor: 'XOR', circle: 'circle', loss: 'loss', acc: 'accuracy', step: 'update', map: 'decision map' }
    : { xor: 'XOR', circle: 'daire', loss: 'kayıp', acc: 'doğruluk', step: 'güncelleme', map: 'karar haritası' };

  const LR = 0.1, SIZES = [2, 6, 4, 1];
  const xs = [44, 134, 224, 314];
  const pos = (l, i) => { const n = SIZES[l], gap = 44; return [xs[l], H / 2 + (i - (n - 1) / 2) * gap]; };
  const MAP = { x: 372, y: 34, s: 168 };

  let kind = 'xor', seed = 1, net, data, r, steps, cur, phase, t, acts, grads;
  const FWD = 28, BWD = 28, UPD = 6;

  const init = () => {
    net = new Net(SIZES, seed++);
    data = makeData(kind, 80, 7);
    r = rng(seed * 31 + 5);
    steps = 0; phase = 'fwd'; t = 0;
    pickSample();
    bData.textContent = kind === 'xor' ? `${LBL.xor} → ${LBL.circle}` : `${LBL.circle} → ${LBL.xor}`;
  };
  const sgd = (k) => { for (let n = 0; n < k; n++) { const s = data[Math.floor(r() * data.length)]; net.step(net.backward(net.forward(s.x), s.t), LR); steps++; } };
  const pickSample = () => { cur = data[Math.floor(r() * data.length)]; acts = net.forward(cur.x); grads = null; };

  const css = () => {
    const s = getComputedStyle(document.documentElement);
    const g = (k) => s.getPropertyValue(k).trim();
    return { pos: g('--pos'), neg: g('--neg'), hot: g('--hot'), fg: g('--fg'), surface: g('--surface'), muted: g('--muted') };
  };
  let C = css();
  new MutationObserver(() => { C = css(); if (reduce) draw(); }).observe(document.documentElement, { attributes: true });

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const L = SIZES.length;
    const sweep = phase === 'fwd' ? (t / FWD) * (L - 1) : L - 1;           // ileri: 0..3
    const back = phase === 'bwd' ? (t / BWD) * (L - 1) : phase === 'upd' ? L - 1 : -1; // geri: 0..3
    const gmax = grads ? Math.max(1e-9, ...grads.dW.flat(2).map(Math.abs)) : 1;
    const dmax = grads ? Math.max(1e-9, ...grads.delta.flat().map(Math.abs)) : 1;

    // kenarlar
    for (let l = 0; l < L - 1; l++) for (let j = 0; j < SIZES[l + 1]; j++) for (let i = 0; i < SIZES[l]; i++) {
      const w = net.W[l][j][i];
      const [x1, y1] = pos(l, i), [x2, y2] = pos(l + 1, j);
      const reached = sweep >= l + 1;
      const hotBack = grads && back >= (L - 2) - l; // geri yayılım sağdan sola ilerler
      let alpha = 0.22, color = w >= 0 ? C.pos : C.neg, lw = 0.6 + Math.min(2.6, Math.abs(w) * 1.4);
      if (reached) alpha = 0.55;
      if (hotBack) { color = C.hot; alpha = 0.25 + 0.75 * Math.min(1, Math.abs(grads.dW[l][j][i]) / gmax); lw = 1 + 2.6 * Math.min(1, Math.abs(grads.dW[l][j][i]) / gmax); }
      ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // düğümler
    for (let l = 0; l < L; l++) for (let i = 0; i < SIZES[l]; i++) {
      const [x, y] = pos(l, i);
      ctx.fillStyle = C.surface; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
      if (sweep >= l) {
        const a = acts[l][i], v = l === L - 1 ? 2 * a - 1 : a;
        ctx.globalAlpha = Math.min(1, Math.abs(v) * 0.95 + 0.08);
        ctx.fillStyle = v >= 0 ? C.pos : C.neg; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.lineWidth = 1.5; ctx.strokeStyle = C.fg; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.stroke();
      if (grads && l > 0 && back >= (L - 1) - l) {
        const d = Math.abs(grads.delta[l - 1][i]) / dmax;
        ctx.strokeStyle = C.hot; ctx.lineWidth = 1 + 4 * d; ctx.beginPath(); ctx.arc(x, y, 14 + 2 * d, 0, 7); ctx.stroke();
      }
    }

    // karar haritası
    const N = 24, cs = MAP.s / N;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const p = net.predict([(a + 0.5) / N * 2 - 1, 1 - (b + 0.5) / N * 2]);
      ctx.globalAlpha = 0.12 + 0.6 * Math.abs(2 * p - 1);
      ctx.fillStyle = p >= 0.5 ? C.pos : C.neg;
      ctx.fillRect(MAP.x + a * cs, MAP.y + b * cs, cs + 0.5, cs + 0.5);
    }
    ctx.globalAlpha = 1;
    const mp = (x) => [MAP.x + (x[0] + 1) / 2 * MAP.s, MAP.y + (1 - x[1]) / 2 * MAP.s];
    for (const d of data) {
      const [px, py] = mp(d.x);
      ctx.fillStyle = d.t ? C.pos : C.neg; ctx.strokeStyle = C.fg; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, 7); ctx.fill(); ctx.stroke();
    }
    const [cx, cy] = mp(cur.x);
    ctx.strokeStyle = C.hot; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, 7); ctx.stroke();
    ctx.strokeStyle = C.fg; ctx.lineWidth = 1.5; ctx.strokeRect(MAP.x, MAP.y, MAP.s, MAP.s);
    ctx.fillStyle = C.muted; ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(LBL.map, MAP.x, MAP.y + MAP.s + 18);
    ctx.fillText(phase === 'fwd' ? 'forward  →' : phase === 'bwd' ? '←  backward' : 'w ← w − η·∇', MAP.x, MAP.y + MAP.s + 36);
  };

  const updateStats = () => {
    const e = net.evaluate(data);
    stats.textContent = `${LBL.step} ${steps} · ${LBL.loss} ${e.loss.toFixed(3)} · ${LBL.acc} ${(e.acc * 100).toFixed(0)}%`;
  };

  const tick = () => {
    t++;
    if (phase === 'fwd' && t > FWD) { phase = 'bwd'; t = 0; grads = net.backward(acts, cur.t); }
    else if (phase === 'bwd' && t > BWD) { phase = 'upd'; t = 0; }
    else if (phase === 'upd' && t > UPD) {
      net.step(grads, LR); steps++; sgd(120);  // görünen örnek gerçek bir SGD adımıdır; ardından arka planda 120 adım
      phase = 'fwd'; t = 0; pickSample();
    }
  };

  let running = true, f = 0;
  const loop = () => {
    if (!running) return;
    tick(); draw();
    if (f++ % 8 === 0) updateStats();
    requestAnimationFrame(loop);
  };
  const restartStatic = () => { sgd(3000); phase = 'fwd'; t = FWD; pickSample(); draw(); updateStats(); };

  const start = () => { init(); if (reduce) restartStatic(); };
  start();
  if (!reduce) loop();
  bReset.addEventListener('click', start);
  bData.addEventListener('click', () => { kind = kind === 'xor' ? 'circle' : 'xor'; start(); });
  document.addEventListener('visibilitychange', () => { const v = !document.hidden; if (v && !running && !reduce) { running = true; loop(); } else if (!v) running = false; });
}
