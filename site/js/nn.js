// Küçük ileri beslemeli ağ: 2-6-4-1, gizli katmanlar tanh, çıkış sigmoid, kayıp ikili çapraz entropi.
// Tüm hesap elle yazılmıştır (kütüphane yok). Hem tarayıcıda hem Node'da çalışır.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

export class Net {
  constructor(sizes = [2, 6, 4, 1], seed = 1) {
    this.sizes = sizes;
    const r = rng(seed);
    // W[l][j][i]: katman l+1'deki j. nöronun, l'deki i. nörondan ağırlığı (Xavier)
    this.W = []; this.b = [];
    for (let l = 0; l < sizes.length - 1; l++) {
      const s = Math.sqrt(2 / (sizes[l] + sizes[l + 1]));
      this.W.push(Array.from({ length: sizes[l + 1] }, () => Array.from({ length: sizes[l] }, () => gauss(r) * s)));
      this.b.push(new Array(sizes[l + 1]).fill(0));
    }
  }
  // a[0]=girdi, a[son]=olasılık
  forward(x) {
    const a = [x.slice()];
    const L = this.W.length;
    for (let l = 0; l < L; l++) {
      const out = this.W[l].map((row, j) => {
        let z = this.b[l][j];
        for (let i = 0; i < row.length; i++) z += row[i] * a[l][i];
        return l === L - 1 ? sigmoid(z) : Math.tanh(z);
      });
      a.push(out);
    }
    return a;
  }
  // BCE + sigmoid: son delta = y - t. Gizli: delta = (W^T delta_sonraki) * (1 - a^2).
  backward(a, t) {
    const L = this.W.length;
    const delta = new Array(L);
    delta[L - 1] = [a[L][0] - t];
    for (let l = L - 2; l >= 0; l--) {
      delta[l] = a[l + 1].map((al, i) => {
        let s = 0;
        for (let j = 0; j < this.W[l + 1].length; j++) s += this.W[l + 1][j][i] * delta[l + 1][j];
        return s * (1 - al * al);
      });
    }
    const dW = this.W.map((Wl, l) => Wl.map((row, j) => row.map((_, i) => delta[l][j] * a[l][i])));
    return { delta, dW, db: delta };
  }
  step(g, lr) {
    for (let l = 0; l < this.W.length; l++)
      for (let j = 0; j < this.W[l].length; j++) {
        this.b[l][j] -= lr * g.db[l][j];
        for (let i = 0; i < this.W[l][j].length; i++) this.W[l][j][i] -= lr * g.dW[l][j][i];
      }
  }
  predict(x) { const a = this.forward(x); return a[a.length - 1][0]; }
  evaluate(data) {
    let loss = 0, ok = 0;
    for (const { x, t } of data) {
      const y = Math.min(1 - 1e-7, Math.max(1e-7, this.predict(x)));
      loss += -(t * Math.log(y) + (1 - t) * Math.log(1 - y));
      ok += (y > 0.5) === (t === 1) ? 1 : 0;
    }
    return { loss: loss / data.length, acc: ok / data.length };
  }
}

export function makeData(kind, n = 80, seed = 7) {
  const r = rng(seed), out = [];
  while (out.length < n) {
    const x = r() * 2 - 1, y = r() * 2 - 1;
    let t;
    if (kind === 'xor') { if (Math.abs(x) < 0.12 || Math.abs(y) < 0.12) continue; t = x * y > 0 ? 1 : 0; }
    else { const d = Math.hypot(x, y); if (Math.abs(d - 0.6) < 0.08) continue; t = d < 0.6 ? 1 : 0; }
    out.push({ x: [x, y], t });
  }
  return out;
}
