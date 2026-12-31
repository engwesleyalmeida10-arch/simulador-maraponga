// Cenário: ruas, calçadas, prédios, árvores, placas, semáforos e veículos.
const T3 = THREE;
const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
const cor = (h) => new T3.Color(h).convertSRGBToLinear();

function textura(w, h, desenho, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenho(c.getContext('2d'), w, h);
  const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4;
  if (rx) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rx, ry || rx); }
  return t;
}
function ruido(g, w, h, base, n, a) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

// Acumula triângulos soltos e gera uma malha única.
class Malha {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  tri(a, b, c, n, col, ua, ub, uc) {
    this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.n.push(...n); this.c.push(col.r, col.g, col.b); }
    this.u.push(...(ua || [0, 0]), ...(ub || [0, 0]), ...(uc || [0, 0]));
  }
  quad(a, b, c, d, n, col, uv) {
    uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    this.tri(a, b, c, n, col, uv[0], uv[1], uv[2]); this.tri(a, c, d, n, col, uv[0], uv[2], uv[3]);
  }
  caixa(x, y, z, w, h, d, col, rot = 0) {
    const cs = Math.cos(rot), sn = Math.sin(rot), P = (a, b, c) => [x + a * cs - c * sn, y + b, z + a * sn + c * cs], N = (a, b, c) => [a * cs - c * sn, b, a * sn + c * cs];
    const X = w / 2, Z = d / 2;
    this.quad(P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z), N(0, 0, 1), col); this.quad(P(X, 0, -Z), P(-X, 0, -Z), P(-X, h, -Z), P(X, h, -Z), N(0, 0, -1), col);
    this.quad(P(X, 0, Z), P(X, 0, -Z), P(X, h, -Z), P(X, h, Z), N(1, 0, 0), col); this.quad(P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z), N(-1, 0, 0), col);
    this.quad(P(-X, h, Z), P(X, h, Z), P(X, h, -Z), P(-X, h, -Z), [0, 1, 0], col); if (y > .2) this.quad(P(-X, 0, -Z), P(X, 0, -Z), P(X, 0, Z), P(-X, 0, Z), [0, -1, 0], col);
  }
  geo(g3, col, m) {   // junta uma geometria do three
    const g = g3.index ? g3.toNonIndexed() : g3; if (m) g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(col.r, col.g, col.b); this.u.push(0, 0); }
  }
  fim() {
    const g = new T3.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T3.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.u, 2); g.computeBoundingSphere(); return g;
  }
}
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(s, s, s));

// Trajeto: posição, direção e projeção ao longo de uma linha.
class Linha {
  constructor(f) {
    this.x = []; this.z = []; this.s = [0];
    for (let i = 0; i < f.length; i += 2) {
      const n = this.x.length;
      if (n && Math.hypot(f[i] - this.x[n - 1], f[i + 1] - this.z[n - 1]) < .02) continue;
      this.x.push(f[i]); this.z.push(f[i + 1]); if (n) this.s.push(this.s[n - 1] + Math.hypot(this.x[n] - this.x[n - 1], this.z[n] - this.z[n - 1]));
    }
    this.len = this.s[this.s.length - 1];
  }
  seg(s) { let a = 0, b = this.s.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (this.s[m] <= s) a = m; else b = m - 1; } return a; }
  em(s) {
    s = Math.max(0, Math.min(this.len, s)); const i = this.seg(s), L = this.s[i + 1] - this.s[i], t = (s - this.s[i]) / L, ux = (this.x[i + 1] - this.x[i]) / L, uz = (this.z[i + 1] - this.z[i]) / L;
    return { x: this.x[i] + ux * L * t, z: this.z[i] + uz * L * t, ux, uz };
  }
  suave(s, off = 0, d = 3.5) {   // curva suavizada, com deslocamento lateral à direita
    const a = this.em(s - d), b = this.em(s + d), m = this.em(s); let ux = b.x - a.x, uz = b.z - a.z; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L;
    const x = (a.x + b.x + 2 * m.x) / 4, z = (a.z + b.z + 2 * m.z) / 4;
    return { x: x - uz * off, z: z + ux * off, ux, uz, h: Math.atan2(ux, -uz) };
  }
  proj(x, z, s0, s1) {
    let melhor = { d: 1e9 };
    for (let i = this.seg(Math.max(0, s0)); i < this.s.length - 1 && this.s[i] <= s1; i++) {
      const L = this.s[i + 1] - this.s[i], ux = (this.x[i + 1] - this.x[i]) / L, uz = (this.z[i + 1] - this.z[i]) / L;
      let t = (x - this.x[i]) * ux + (z - this.z[i]) * uz; t = Math.max(0, Math.min(L, t));
      const s = this.s[i] + t; if (s < s0 || s > s1) continue;
      const px = x - this.x[i] - ux * t, pz = z - this.z[i] - uz * t, d = Math.hypot(px, pz);
      if (d < melhor.d - 1e-6) melhor = { d, s, lat: -px * uz + pz * ux, ux, uz };
    }
    return melhor;
  }
}

function modeloCiclista() {
  const m = new Malha(), r = new T3.TorusGeometry(.32, .03, 6, 18), k = cor('#16181a');
  for (const z of [-.52, .52]) m.geo(r.clone(), k, mat4(0, .34, z, 0, Math.PI / 2));
  m.caixa(0, .55, 0, .05, .06, .9, cor('#c62828')); m.caixa(0, .9, -.45, .5, .04, .04, k); m.caixa(0, .55, -.48, .04, .38, .04, k);
  m.caixa(-.1, .45, .05, .12, .55, .2, cor('#26384d')); m.caixa(.1, .45, .05, .12, .55, .2, cor('#26384d'));
  m.geo(new T3.BoxGeometry(.4, .62, .22), cor('#e8eef0'), mat4(0, 1.2, .1, -.35)); m.geo(new T3.SphereGeometry(.15, 10, 8), cor('#d7dde0'), mat4(0, 1.62, -.06));
  for (const s of [-1, 1]) m.geo(new T3.BoxGeometry(.08, .5, .08), cor('#8d5a3b'), mat4(s * .23, 1.12, -.2, 1));
  return m.fim();
}

// Relevo: a malha do terreno é uma grade de triângulos; toda superfície é cortada nas linhas da grade e encosta nela sem fresta.
const contem = (r, q) => { let d = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > q[1]) !== (r[j + 1] > q[1]) && q[0] < (r[j] - r[i]) * (q[1] - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; };
// contorno marcado na imagem de satélite, arredondado entre os pontos
function curvaFechada(r, n) { const p = [], o = []; for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]); const L = p.length; for (let i = 0; i < L; i++) { const a = p[(i + L - 1) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } return o; }
function terreno(R) {
  const { c, x0, z0, nx, nz, h } = R, fora = 2, H = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? fora : h[j * nx + i];
  const alt = (x, z) => { const a = (x - x0) / c, b = (z - z0) / c, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return fora; const p = H(i + 1, j), q = H(i, j + 1); if (u + v < 1) { const o = H(i, j); return o + (p - o) * u + (q - o) * v; } const o = H(i + 1, j + 1); return o + (q - o) * (1 - u) + (p - o) * (1 - v); };
  // assenta uma geometria no relevo; triângulos grandes são cortados nas linhas da grade
  const assenta = (g) => {
    const nm = Object.keys(g.attributes), at = nm.map(n => g.attributes[n]), tm = at.map(a => a.itemSize), of = []; let tot = 0; for (const t of tm) { of.push(tot); tot += t; } const ip = of[nm.indexOf('position')], n = at[0].count, sai = [], px = g.attributes.position.array;
    const f = [(v) => (v[ip] - x0) / c, (v) => (v[ip + 2] - z0) / c, (v) => (v[ip] - x0 + v[ip + 2] - z0) / c];
    const corta = (P, k) => { if (k === 0) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const v of P) { a = Math.min(a, v[ip]); b = Math.max(b, v[ip]); d = Math.min(d, v[ip + 2]); e = Math.max(e, v[ip + 2]); } if ((b - a < 2.2 && e - d < 2.2) || b < x0 || a > x0 + c * (nx - 1) || e < z0 || d > z0 + c * (nz - 1)) k = 3; } if (k === 3) { for (let i = 1; i < P.length - 1; i++) sai.push(P[0], P[i], P[i + 1]); return; } const d = P.map(f[k]), a = Math.min(...d), b = Math.max(...d); let ini = Math.floor(a + 1e-6), fim = Math.ceil(b - 1e-6); if (fim - ini <= 1) return corta(P, k + 1);
      for (let m = ini; m < fim; m++) { let Q = P, q = d; for (const [lv, sg] of [[m, 1], [m + 1, -1]]) { const N = [], M = []; for (let i = 0; i < Q.length; i++) { const j = (i + 1) % Q.length, e = (q[i] - lv) * sg, w = (q[j] - lv) * sg; if (e >= 0) { N.push(Q[i]); M.push(q[i]); } if ((e > 0 && w < 0) || (e < 0 && w > 0)) { const t = e / (e - w); N.push(Q[i].map((v, z) => v + (Q[j][z] - v) * t)); M.push(lv); } } Q = N; q = M; if (Q.length < 3) break; } if (Q.length > 2) corta(Q, k + 1); } };
    const ps = g.attributes.position; let grande = false; for (let i = 0; i < n && !grande; i += 3) { const x = [ps.getX(i), ps.getX(i + 1), ps.getX(i + 2)], z = [ps.getZ(i), ps.getZ(i + 1), ps.getZ(i + 2)]; if (Math.max(...x) - Math.min(...x) > 1.6 || Math.max(...z) - Math.min(...z) > 1.6) grande = true; }
    if (!grande) { for (let i = 0; i < n; i++) px[i * 3 + 1] += alt(px[i * 3], px[i * 3 + 2]); g.computeBoundingSphere(); return g; }
    for (let i = 0; i < n; i += 3) { const T = []; for (let k = 0; k < 3; k++) { const v = new Array(tot); at.forEach((a, m) => { for (let q = 0; q < tm[m]; q++) v[of[m] + q] = a.array[(i + k) * tm[m] + q]; }); T.push(v); } corta(T, 0); }
    at.forEach((a, m) => { const o = new Float32Array(sai.length * tm[m]); for (let i = 0; i < sai.length; i++) for (let q = 0; q < tm[m]; q++) o[i * tm[m] + q] = sai[i][of[m] + q]; g.setAttribute(nm[m], new T3.BufferAttribute(o, tm[m])); });
    const o = g.attributes.position.array; for (let i = 0; i < o.length; i += 3) o[i + 1] += alt(o[i], o[i + 2]); g.computeBoundingSphere(); return g;
  };
  return { alt, assenta };
}

function ladrilhos(g, lado = 220) {
  const p = g.attributes.position, n = p.count; if (g.index || n < 9000) return [g]; const T = new Map();
  for (let i = 0; i < n; i += 3) { const k = Math.floor((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 / lado) * 1000 + Math.floor((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / lado); let l = T.get(k); if (!l) T.set(k, l = []); l.push(i); }
  return [...T.values()].map(l => { const q = new T3.BufferGeometry(); for (const nm in g.attributes) { const a = g.attributes[nm], s = a.itemSize, o = new Float32Array(l.length * 3 * s); l.forEach((i, j) => o.set(a.array.subarray(i * s, (i + 3) * s), j * 3 * s)); q.setAttribute(nm, new T3.BufferAttribute(o, s)); } q.computeBoundingSphere(); return q; });
}
function montarMundo(D, cena, alta) {
  const M = {}, MAT = (o) => new T3.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
  const RE = D.real, TR = terreno(RE.rel); const add = (g, m, rec = true, cast = false, solto = false) => { if (!solto) TR.assenta(g); let k; for (const q of ladrilhos(g)) { k = new T3.Mesh(q, m); k.receiveShadow = rec; k.castShadow = cast; k.matrixAutoUpdate = false; if (m.ordem) k.renderOrder = m.ordem; cena.add(k); } return k; };
  const branco = cor('#ffffff');
  const PT = D.patio;
  M.altura = TR.alt;

  // ---- superfícies planas ----
  const plano = (polis, y, col, esc, mm) => {
    for (const p of polis) {
      const an = p.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new T3.Vector2(r[i], r[i + 1])); return o; }), all = [].concat(...an);
      for (const t of T3.ShapeUtils.triangulateShape(an[0], an.slice(1))) { const q = t.map(i => all[i]); if ((q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x) > 0) q.reverse(); mm.tri(...q.map(v => [v.x, y, v.y]), [0, 1, 0], col, ...q.map(v => [v.x / esc, v.y / esc])); }
    }
  };
  const alt3 = [], casas = []; preparaPredios(D, alt3, casas); sorteiaArvores(D); M.sombra = mapaDeLuz(D, alt3);
  const comMist = (mm, l) => { const g = mm.fim(); g.setAttribute('mist', new T3.Float32BufferAttribute(l, 2)); return g; }, rep = (n, a) => { const l = []; for (let i = 0; i < n; i++) l.push(...a); return l; };
  // o lago é um buraco de verdade no terreno: nada de grama por baixo da água
  const lago = curvaFechada(RE.lago, 5), anel = lago.flat(), dentroLago = (x, z) => { let d = false; for (let i = 0, j = lago.length - 1; i < lago.length; j = i++) { const a = lago[i], b = lago[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }; M.lago = lago; M.dentroLago = dentroLago;
  const chao = new Malha(); { const R = RE.rel, X0 = R.x0, X1 = R.x0 + R.c * (R.nx - 1), Z0 = R.z0, Z1 = R.z0 + R.c * (R.nz - 1), q = (a, c, b, d) => chao.quad([a, -.1, d], [b, -.1, d], [b, -.1, c], [a, -.1, c], [0, 1, 0], branco);
    plano([[[X0, Z0, X1, Z0, X1, Z1, X0, Z1], anel]], -.1, branco, 5, chao); q(-1000, -1000, X0, 1000); q(X1, -1000, 1100, 1000); q(X0, -1000, X1, Z0); q(X0, Z1, X1, 1000); }
  const mTerra = matChao('terra', X.grama, X.areia); add(comMist(chao, rep(chao.p.length / 3, [1, 0])), mTerra);
  const gr = new Malha(); plano(D.green.map(p => contem(p[0], lago[0]) ? [...p, anel] : p), .03, branco, 5, gr); add(comMist(gr, rep(gr.p.length / 3, [.75, .2])), mTerra);
  const ru = new Malha(); plano(D.roads, 0, branco, 6, ru); add(ru.fim(), matChao('asfalto', X.asfalto, X.trinca));
  const ca = new Malha(), gu = new Malha(); plano(D.walk, .13, branco, 1.6, ca); const guia = cor('#cfccc3'), guia2 = cor('#dedbd2');
  for (const p of D.walk) for (const r of p) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, a = [r[i], r[i + 1]], b = [r[j], r[j + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, k = .13;
    gu.quad([a[0], -.1, a[1]], [b[0], -.1, b[1]], [b[0], .135, b[1]], [a[0], .135, a[1]], [nx, .35, nz], guia, [[0, 0], [L, 0], [L, .3], [0, .3]]);
    gu.quad([a[0], .135, a[1]], [b[0], .135, b[1]], [b[0] - nx * k, .135, b[1] - nz * k], [a[0] - nx * k, .135, a[1] - nz * k], [0, 1, 0], guia2, [[0, .3], [L, .3], [L, .5], [0, .5]]);
  }
  add(ca.fim(), matChao('calcada', X.calcada)); add(gu.fim(), MAT({ map: X.reboco, side: T3.DoubleSide }));
  // máscara de colisão: 1 pista, 2 prédio
  { const e = 3, x0 = -390, z0 = -320, w = 1000 * e, h = 840 * e, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    const cam = (rs) => { g.beginPath(); for (const r of rs) { for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo']((r[i] - x0) * e, (r[i + 1] - z0) * e); g.closePath(); } g.fill('evenodd'); };
    g.fillStyle = '#f00'; D.roads.forEach(cam); g.fillStyle = '#0f0'; D.blds.forEach(b => cam([b.slice(1)])); g.strokeStyle = '#0f0'; g.lineWidth = .7 * e; for (const b of PT.bloq) { g.beginPath(); g.moveTo((b[0] - x0) * e, (b[1] - z0) * e); g.lineTo((b[2] - x0) * e, (b[3] - z0) * e); g.stroke(); }
    const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 1] > 128 ? 2 : d[i * 4] > 90 ? 1 : 0; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#f00'; D.walk.forEach(cam); const d2 = g.getImageData(0, 0, w, h).data, s2 = new Uint8Array(w * h); for (let i = 0; i < s2.length; i++) s2[i] = d2[i * 4] > 90 ? 1 : 0; c.width = c.height = 1;
    M.solo = (x, z) => { const i = Math.floor((x - x0) * e), j = Math.floor((z - z0) * e); if (i < 6 || j < 6 || i >= w - 6 || j >= h - 6) return 1; return m[j * w + i] || m[j * w + i + 3] || m[j * w + i - 3] || m[(j + 3) * w + i] || m[(j - 3) * w + i] || s2[j * w + i]; };
    M.piso = (x, z) => { const i = Math.floor((x - x0) * e), j = Math.floor((z - z0) * e); return i < 0 || j < 0 || i >= w || j >= h ? 0 : m[j * w + i]; };
  }
  // ---- pintura da pista ----
  const pin = new Malha(), Y = .02, am = cor('#f0b91c'), bc = cor('#f3f3ee');
  const faixa = (x, z, ux, uz, comp, larg, col, y = Y) => { const a = comp / 2, b = larg / 2, P = (i, j) => [x + ux * i * a - uz * j * b, y, z + uz * i * a + ux * j * b]; pin.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [0, 1, 0], col); };
  for (const k of D.marks) { const l = new Linha(k.slice(1)); for (let s = 1; s < l.len - 1; s += 4) { const q = l.em(s + 1); faixa(q.x, q.z, q.ux, q.uz, 2, .13, k[0] ? am : bc); } }
  for (const c of D.cross) { const n = Math.floor((c[4] - .6) / .8); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .8; faixa(c[0] - c[3] * o, c[1] + c[2] * o, c[2], c[3], 3, .42, bc); } }
  M.sinais = D.sig.map((s, i) => { if (s[6] === 'patio') return { x: s[0], z: s[1], ux: s[2], uz: s[3], w: s[4], mao: s[5], rec: 0, i, nome: s[7], longe: s[8] }; let rec = 2; for (const c of D.cross) { const dl = (c[0] - s[0]) * s[2] + (c[1] - s[1]) * s[3], lt = Math.abs(-(c[0] - s[0]) * s[3] + (c[1] - s[1]) * s[2]); if (lt < 5 && dl < 1 && dl > -14) rec = Math.max(rec, -dl + 2.6); } return { x: s[0], z: s[1], ux: s[2], uz: s[3], w: s[4], mao: s[5], cls: s[6], rec, i }; });
  const ret = (x, z, ux, uz, w, mao) => { const m = mao ? 0 : w / 4, L = mao ? w - .4 : w / 2 - .3; faixa(x - uz * m, z + ux * m, -uz, ux, L, .42, bc); };
  const pare = textura(256, 256, (g, w, h) => { g.fillStyle = '#f3f3ee'; g.font = '700 118px Arial'; g.textAlign = 'center'; g.save(); g.scale(1, 2.1); g.fillText('PARE', w / 2, 100, 246); g.restore(); });
  const mp = matChao('tinta', 0, 0, { vertexColors: false, map: pare, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const chapa = (g, m, x, y, z, ux, uz) => { if (!m.verso) { m.verso = 1; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif(!gl_FrontFacing) diffuseColor.rgb=vec3(.30,.32,.33);'); }; m.customProgramCacheKey = () => 'chapa'; } const k = new T3.Mesh(g, m); k.position.set(x, y + M.altura(x, z), z); k.rotation.y = Math.atan2(-ux, -uz); cena.add(k); return k; };
  const deita = (w, h, m, x, z, ang) => { const g = new T3.PlaneGeometry(w, h).toNonIndexed(); g.rotateX(-Math.PI / 2); g.rotateY(ang); g.translate(x, .03, z); return add(g, m, false, false); };   // legenda pintada no chão
  const postes = new Malha(), cinza = cor('#8c9094');
  const poste = (x, z, h = 2.6, r = .035) => postes.geo(new T3.CylinderGeometry(r, r, h, 6), cinza, mat4(x, h / 2, z));
  const texPare = textura(256, 256, (g, w) => { g.translate(w / 2, w / 2); const oc = (r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }; oc(127, '#fff'); oc(118, '#c4161c'); g.fillStyle = '#fff'; g.font = '700 78px Overpass,Arial'; g.textAlign = 'center'; g.fillText('PARE', 0, 28); });
  const mPare = new T3.MeshBasicMaterial({ map: texPare, transparent: true, alphaTest: .5, side: T3.DoubleSide }), gPlaca = new T3.PlaneGeometry(.75, .75);
  
  for (const s of D.stops) {
    if (s[4] < 5) continue; const mao = s[5] && s[4] < 7.9 ? 1 : 0, lado = s[4] / 2 + .55; ret(s[0], s[1], s[2], s[3], s[4], mao);
    const px = s[0] - s[3] * lado, pz = s[1] + s[2] * lado; poste(px, pz); chapa(gPlaca, mPare, px - s[2] * .05, 2.35, pz - s[3] * .05, s[2], s[3]); if (s[8]) continue;
    const m = mao ? 0 : s[4] / 4; deita(2.2, 3.4, mp, s[0] - s[3] * m - s[2] * 4, s[1] + s[2] * m - s[3] * 4, Math.atan2(-s[2], -s[3]));
  }
  // semáforos
  const lampG = new T3.CircleGeometry(.11, 14), LC = { r: '#ff2a1f', y: '#ffc21a', g: '#1fe07a' }, lig = {}, des = {}; for (const c in LC) { lig[c] = new T3.MeshBasicMaterial({ color: cor(LC[c]) }); des[c] = new T3.MeshBasicMaterial({ color: cor(LC[c]).multiplyScalar(.16) }); }
  M.focos = [];
  const foco = (sn, x, y, z, ux, uz) => { postes.caixa(x, y - .55, z, .34, 1.1, .2, cor('#14171a'), Math.atan2(uz, ux) + Math.PI / 2); { const a = Math.atan2(uz, ux) + Math.PI / 2; postes.caixa(x + ux * .06, y - .68, z + uz * .06, .60, 1.36, .02, cor('#101214'), a); for (const [d, w, h, e] of [[-.31, .035, 1.40, -.70], [.31, .035, 1.40, -.70], [0, .60, .035, -.70], [0, .60, .035, .665]]) postes.caixa(x + ux * .055 - uz * d, y + e, z + uz * .055 + ux * d, w, h, .03, cor('#e8e8e4'), a); for (let i = 0; i < 3; i++) postes.geo(new T3.CylinderGeometry(.125, .125, .2, 10, 1, true, Math.PI * .5, Math.PI), cor('#0c0e0f'), mat4(x - ux * .2, y + .35 - i * .34, z - uz * .2, 0, Math.atan2(-ux, -uz), 0).multiply(new T3.Matrix4().makeRotationX(Math.PI / 2))); }
    const o = { sn, l: {} };['r', 'y', 'g'].forEach((c, i) => { const k = new T3.Mesh(lampG, des[c]); k.position.set(x - ux * .13, y + .35 - i * .34 + M.altura(x, z), z - uz * .13); k.rotation.y = Math.atan2(-ux, -uz); cena.add(k); o.l[c] = k; }); M.focos.push(o); };
  for (const s of M.sinais) {
    if (s.i === 4 || s.cls === 'fora') continue; ret(s.x - s.ux * s.rec, s.z - s.uz * s.rec, s.ux, s.uz, s.w, s.mao);
    const { ux, uz } = s, l = s.w / 2 + .7, L = l - (s.mao ? 0 : s.w / 4), a = s.longe || 1, bx = s.x + ux * a - uz * l, bz = s.z + uz * a + ux * l;   // braço: do outro lado do cruzamento quando há espaço
    poste(bx, bz, 5.4, .08); postes.geo(new T3.CylinderGeometry(.05, .05, L, 6), cinza, mat4(bx + uz * L / 2, 5.3, bz - ux * L / 2, 0, -Math.atan2(uz, ux), 0).multiply(mat4(0, 0, 0, Math.PI / 2))); foco(s, bx + uz * L, 5.1, bz - ux * L, ux, uz);
    const cx = s.x + ux - uz * l, cz = s.z + uz + ux * l; if (s.longe) poste(cx, cz, 3.2, .06); foco(s, cx - ux * .16, 2.7, cz - uz * .16, ux, uz);
  }
  M.estado = (i, t) => { const n = M.sinais[i].nome; if (n) { /* de 43 a 53 fica vermelho para todos os carros: é a vez dos pedestres */ const [a, b] = { P1: [0, 15], P2: [20, 30], P3: [35, 40] }[n]; t = t % 53; return t >= a && t < b ? 'g' : t >= b && t < b + 3 ? 'y' : 'r'; } if (i === 4) return 'g'; t = t % 42; if (i === 0 || i === 3) return t < 19 ? 'g' : t < 22 ? 'y' : 'r'; if (i === 1 || i === 2) return t < 24 ? 'r' : t < 37 ? 'g' : t < 40 ? 'y' : 'r'; t = (t + 14) % 42; if (i === 6 || i === 7) return t < 25 ? 'g' : t < 28 ? 'y' : 'r'; return t < 30 ? 'r' : t < 37 ? 'g' : t < 40 ? 'y' : 'r'; };
  M.luzes = (t) => { for (const f of M.focos) { const e = M.estado(f.sn.i, t); if (f.e !== e) { f.e = e; for (const c in f.l) f.l[c].material = c === e ? lig[c] : des[c]; } } };
  // passagem de nível do pátio
  { const [x, z, ux, uz] = PT.railDir, q = { x, z, ux, uz }; for (const o of [-.72, .72]) faixa(q.x + q.ux * o, q.z + q.uz * o, -q.uz, q.ux, 9, .09, cor('#aeb3b6'), .04); for (let i = -5; i <= 5; i++) faixa(q.x - q.uz * i * .8, q.z + q.ux * i * .8, q.ux, q.uz, 2.4, .24, cor('#6b5444'), .026); }
  // pintura da maquete: linhas, legendas, setas e X
  { const cs = { b: bc, a: am }, MT = {}, leg = (t, c) => MT[t] || (MT[t] = matChao('tinta', 0, 0, { vertexColors: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: textura(t.length > 6 ? 1024 : 256, 256, (g, w, h) => { g.fillStyle = c === 'a' ? '#f5b81c' : '#f3f3ee'; g.font = '700 118px Arial'; g.textAlign = 'center'; g.save(); g.scale(1, 2.1); g.fillText(t, w / 2, 100, w - 10); g.restore(); }) }));
    const pol = (x, z, ux, uz, pts, col) => { const v = pts.map(p => new T3.Vector2(p[0], p[1])); for (const t of T3.ShapeUtils.triangulateShape(v, [])) pin.tri(...t.map(i => [x + ux * pts[i][1] - uz * pts[i][0], .024, z + uz * pts[i][1] + ux * pts[i][0]]), [0, 1, 0], col); };
    const F = [[-.09, -2.4], [.09, -2.4], [.09, .9], [.42, .9], [0, 2.4], [-.42, .9], [-.09, .9]], G = (s) => [[-.09, -2.4], [.09, -2.4], [.09, .5], [.09 + .5, 1.15], [.75, .75], [1.05, 1.9], [.05, 1.95], [.35, 1.5], [-.09, .85]].map(p => [p[0] * s, p[1]]);
    for (const q of PT.pint) {
      if (q[0] === 'l') { const c = cs[q[1]], l = new Linha(q.slice(4)); if (q[3]) for (let s = 0; s < l.len - 1; s += 4) { const m = l.em(s + 1); faixa(m.x, m.z, m.ux, m.uz, 2, q[2], c); } else for (let i = 0; i < l.x.length - 1; i++) { const d = l.s[i + 1] - l.s[i]; faixa((l.x[i] + l.x[i + 1]) / 2, (l.z[i] + l.z[i + 1]) / 2, (l.x[i + 1] - l.x[i]) / d, (l.z[i + 1] - l.z[i]) / d, d + .04, q[2], c); } }
      else if (q[0] === 't') { const [, c, x, z, ux, uz, t, w, h, d] = q; deita(d ? h : w, d ? w : h, leg(t, c), x, z, Math.atan2(-ux, -uz) + (d ? Math.PI / 2 : 0)); }
      else if (q[0] === 'a') { const [, x, z, ux, uz, k] = q; if (k === 'fe') { pol(x, z, ux, uz, F, bc); pol(x, z, ux, uz, [[-.09, -1.3], [-.09, -.95], [-.55, -.35], [-.36, -.2], [-1.0, .25], [-1.02, -.75], [-.8, -.58]], bc); } else pol(x, z, ux, uz, k === 'f' ? F : G(k === 'd' ? 1 : -1), bc); }
      else { const [, x, z, ux, uz] = q; for (const s of [-1, 1]) { const a = s * .5, c = Math.cos(a), n = Math.sin(a); faixa(x, z, ux * c - uz * n, uz * c + ux * n, 6, .32, bc); } }
    }
    const [x, z, ux, uz] = PT.interd; deita(18, 5, leg('INTERDITADO', 'a'), x, z, Math.atan2(-ux, -uz) + Math.PI / 2); }
  // vagas
  const B = new Linha(D.B.p); { const c = 1937, larg = 2.45, meia = 5.45, q = B.em(c); M.vagaB = { s: c, meia, larg, lat: 3.5 - larg / 2 }; const g = (o, lt, a, b, comp) => faixa(q.x + q.ux * o - q.uz * lt, q.z + q.uz * o + q.ux * lt, a, b, comp, .12, bc); g(0, 3.5 - larg, q.ux, q.uz, 2 * meia); g(-meia, M.vagaB.lat, -q.uz, q.ux, larg); g(meia, M.vagaB.lat, -q.uz, q.ux, larg); }
  pintaReal(RE, pin, bc, cor);
  add(pin.fim(), matChao('tinta', 0, 0, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));

  // ---- prédios ----
  predios(casas, add, MAT, alta, D, M);
  // cercas e muros
  const mu = new Malha(); muros(D.fences, RE, add, MAT); lugar(D, cena, add, MAT, M, TR);
  // linha do metrô
  const br = cor('#8d857a'); M.trilhos = D.rail.map(r => new Linha(r)); for (const l of M.trilhos) for (let i = 0; i < l.x.length - 1; i++) { const L = l.s[i + 1] - l.s[i], a = Math.atan2(l.z[i + 1] - l.z[i], l.x[i + 1] - l.x[i]), x = (l.x[i] + l.x[i + 1]) / 2, z = (l.z[i] + l.z[i + 1]) / 2; mu.caixa(x, -.1, z, L + .4, .16, 3.4, br, a); for (const o of [-.72, .72]) mu.caixa(x - Math.sin(a) * o, .05, z + Math.cos(a) * o, L + .1, .14, .08, cor('#6a5a50'), a); }
  add(mu.fim(), MAT({ map: X.reboco }), true, false);
  // postes e fios nas ruas
  const fios = []; for (const e of D.edges) { if (e[2] !== 1) continue; const l = new Linha(e.slice(4)), o = -(e[1] / 2 + 1.1); let ant = null; for (let s = 10; s < l.len - 6; s += 33) { const q = l.em(s), x = q.x - q.uz * o, z = q.z + q.ux * o; if (M.piso(x, z)) { ant = null; continue; } postes.geo(new T3.CylinderGeometry(.11, .16, 8.4, 7), cor('#a39d92'), mat4(x, 4.2, z)); postes.caixa(x, 7.7, z, 1.6, .1, .1, cor('#7d7468'), Math.atan2(q.ux, -q.uz)); postes.caixa(x + q.uz * -o * .28, 6.9, z - q.ux * -o * .28, .3, .09, .5, cor('#d9dcdc'), Math.atan2(q.uz, q.ux)); if (ant) for (const y of [7.75, 7.1, 6.6]) for (let i = 0; i < 6; i++) { const f = t => [ant[0] + (x - ant[0]) * t, y - .6 * 4 * t * (1 - t), ant[1] + (z - ant[1]) * t]; for (const e of [f(i / 6), f((i + 1) / 6)]) fios.push(e[0], e[1] + M.altura(e[0], e[2]), e[2]); } ant = [x, z]; } }
  { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(fios, 3)); cena.add(new T3.LineSegments(g, new T3.LineBasicMaterial({ color: cor('#3b3a38'), transparent: true, opacity: .65 }))); }
  // placas de velocidade e nomes de rua
  const pv = (v) => new T3.MeshBasicMaterial({ transparent: true, alphaTest: .4, side: T3.DoubleSide, map: textura(128, 128, (g, w) => { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '700 54px Overpass,Arial'; g.textAlign = 'center'; g.fillText(v, 64, 79); g.font = '700 17px Overpass,Arial'; g.fillText('km/h', 64, 98); }) });
  const p30 = pv(30), p50 = pv(50), p40 = pv(40), gv = new T3.PlaneGeometry(.62, .62), placaV = (l, s, w, m) => { const q = l.em(s), o = w / 2 + .6, x = q.x - q.uz * o, z = q.z + q.ux * o; poste(x, z); chapa(gv, m, x - q.ux * .05, 2.4, z - q.uz * .05, q.ux, q.uz); };
  for (const s of [60, 200, 380, 560, 800, 1640, 1800, 1880]) placaV(B, s, 7, p30); for (const s of [1010, 1290, 1420]) placaV(B, s, 7.4, p50);
  const nome = (t, x, z, ux, uz) => { const c = textura(512, 96, (g, w, h) => { g.fillStyle = '#0d4ea2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#fff'; g.font = '600 44px Overpass,Arial'; g.textAlign = 'center'; g.fillText(t, w / 2, 64, w - 40); }); poste(x, z, 2.9); chapa(new T3.PlaneGeometry(1.9, .36), new T3.MeshBasicMaterial({ map: c, side: T3.DoubleSide }), x - ux * .05, 2.75, z - uz * .05, ux, uz); };
  for (const t of D.B.turns) { const q = B.em(t[0] - 8), sg = D.B.seg.filter(k => k[0] <= t[0] + 2).pop(), o = 4.5; nome(sg[4].replace('Avenida', 'Av.').replace('Rua', 'R.'), q.x - q.uz * o, q.z + q.ux * o, q.ux, q.uz); }
  // placas da maquete
  { const mp2 = {}, cruz = (g) => { for (const a of [.7, -.7]) { g.save(); g.rotate(a); g.fillStyle = '#fff'; g.fillRect(-124, -19, 248, 38); g.strokeStyle = '#c4161c'; g.lineWidth = 7; g.strokeRect(-121, -16, 242, 32); g.restore(); } };
    const los = (g) => { g.save(); g.rotate(Math.PI / 4); g.fillStyle = '#ffc400'; g.fillRect(-88, -88, 176, 176); g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(-79, -79, 158, 158); g.restore(); g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 17; };
    const red = (g) => { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 101, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 19; };
    const L = (g, ...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); }, ponta = (g, x, y, a, t = 32) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -t); g.lineTo(t * .85, t * .5); g.lineTo(-t * .85, t * .5); g.fill(); g.restore(); };
    const vira = (g, s) => { L(g, [-30 * s, 58], [-30 * s, -18], [22 * s, -18]); ponta(g, 40 * s, -18, s * Math.PI / 2); }, curva = (g, s) => { g.beginPath(); g.moveTo(-26 * s, 60); g.lineTo(-26 * s, 14); g.quadraticCurveTo(-26 * s, -20, 14 * s, -26); g.stroke(); ponta(g, 30 * s, -30, s * 1.35, 28); };
    const arte = { cruz, proib(g) { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-84, -20, 168, 40); },
      dir(g) { red(g); vira(g, 1); }, esq(g) { red(g); vira(g, -1); }, duplo(g) { red(g); L(g, [-32, 50], [-32, -20]); ponta(g, -32, -36, 0); L(g, [32, -50], [32, 20]); ponta(g, 32, 36, Math.PI); },
      estac(g) { red(g); g.font = '700 150px Overpass,Arial'; g.textAlign = 'center'; g.fillText('E', 0, 56); },
      sem(g) { los(g); g.fillRect(-27, -66, 54, 132); [['#e32219', -42], ['#ffd21f', 0], ['#17a34a', 42]].forEach(([c, y]) => { g.fillStyle = c; g.beginPath(); g.arc(0, y, 17, 0, 7); g.fill(); }); },
      linha(g) { los(g); g.lineWidth = 11; L(g, [-48, 44], [-48, -40]); L(g, [0, 44], [0, -40]); L(g, [48, 44], [48, -40]); L(g, [-66, -14], [66, -14]); L(g, [-66, 20], [66, 20]); },
      curvaE(g) { los(g); curva(g, -1); }, curvaD(g) { los(g); curva(g, 1); }, entE(g) { los(g); L(g, [12, 64], [12, -64]); L(g, [12, 0], [-54, 0]); }, tee(g) { los(g); L(g, [0, 64], [0, -18]); L(g, [-58, -18], [58, -18]); },
      ped(g) { los(g); g.beginPath(); g.arc(4, -52, 13, 0, 7); g.fill(); g.lineWidth = 15; L(g, [2, -34], [-2, 10], [-26, 52]); L(g, [-2, 8], [22, 52]); g.lineWidth = 11; L(g, [2, -26], [-26, 2]); L(g, [2, -26], [30, -4]); },
      interd(g) { g.fillStyle = '#ff8a1f'; g.fillRect(-126, -78, 252, 156); g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(-119, -71, 238, 142); g.fillStyle = '#111'; g.font = '700 44px Overpass,Arial'; g.textAlign = 'center'; g.fillText('TRECHO', 0, -14); g.fillText('INTERDITADO', 0, 40, 220); } };
    const mat = (k) => mp2[k] || (mp2[k] = k === 'v40' ? p40 : new T3.MeshBasicMaterial({ transparent: true, alphaTest: .4, side: T3.DoubleSide, map: textura(256, 256, (g) => { g.lineCap = g.lineJoin = 'round'; g.translate(128, 128); arte[k](g); }) })), tam = { cruz: 1.25, interd: 1.5, v40: .72, proib: .75 }, ge = {};
    for (const [x, z, ux, uz, k] of PT.plac) { const t = tam[k] || (/^(dir|esq|duplo|estac)$/.test(k) ? .72 : .9), y = k === 'cruz' ? 2.7 : 2.4; poste(x, z, y + .2); chapa(ge[t] || (ge[t] = new T3.PlaneGeometry(t, t)), mat(k), x - ux * .05, y, z - uz * .05, ux, uz); }
    for (const [ax, az, bx, bz] of PT.bloq) { const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax), n = 7; for (const y of [.45, .85]) for (let i = 0; i < n; i++) postes.caixa(ax + (bx - ax) * (i + .5) / n, y, az + (bz - az) * (i + .5) / n, L / n, .22, .06, cor(i % 2 ? '#f5f5f2' : '#e8641b'), a); for (let i = 0; i <= 3; i++) postes.caixa(ax + (bx - ax) * i / 3, 0, az + (bz - az) * i / 3, .1, 1.12, .3, cinza, a); } }
  { const c = textura(512, 128, (g, w, h) => { g.fillStyle = '#006b3f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff'; g.font = '700 58px Overpass,Arial'; g.textAlign = 'center'; g.fillText('DETRAN', w / 2, 84); }); const k = chapa(new T3.PlaneGeometry(7, 1.75), new T3.MeshBasicMaterial({ map: c, side: T3.DoubleSide }), 70, 4.6, 72, -1, .3); poste(68, 78, 4, .1); poste(72, 66, 4, .1); }
  add(postes.fim(), MAT({ side: T3.DoubleSide }), false, alta);
  // ---- vegetação e céu ----
  arredores(D, add, MAT);
  for (const a of ARV.lista) a.y = (a.y || 0) + M.altura(a.x, a.z);
  M.mata = placasVivas(ARV.lista, X.arvores, 4, 4, 0, null, true); cena.add(M.mata); { const [baixo, alto] = capinzal(D, M); M.capim = placasVivas(baixo, X.capim, 4, 2, 62, M.sombra); cena.add(M.capim); const b = placasVivas(alto, X.capim, 4, 2, 0, M.sombra); cena.add(b); M.nCapim = [baixo.length, alto.length]; }
  const ceu = new T3.Mesh(new T3.SphereGeometry(1500, 48, 16, 0, Math.PI * 2, 0, Math.PI * 2112 / 4096), new T3.MeshBasicMaterial({ side: T3.BackSide, fog: false, depthWrite: false, toneMapped: false, map: X.ceu })); ceu.rotation.y = Math.PI; ceu.renderOrder = -1; cena.add(ceu); M.ceu = ceu;
  M.B = B; M.matCor = MAT({}); return M;
}
