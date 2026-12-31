// Aula em vídeo: o carro anda sozinho pelo percurso, a câmera sobrevoa cada via e a voz explica. Texto em aula-roteiro.js, áudio em aula.mp3.
const aula = {
  t: 0, i: 0, toca: false, mp3: null, buf: {}, no: null, passos: [], total: 0, car: null, chave: '', cAt: null, cx: new THREE.Vector3(), ca: new THREE.Vector3(),
  // ---------- linha do tempo ----------
  monta() {
    if (this.total) return; let t = 0;
    ROTEIRO.forEach((c, ci) => {
      const [m, e, f] = c.v.split(' '); c.R = D.patio.V.find(v => v.modo === m && v.ent === e && v.fim === f); c.l = new Linha(c.R.p);
      const L = c.R.len, em = (s) => { if (typeof s === 'number') return s; if (s === 'fim') return L; if (s === 're') return L + 100; const [, k, n, d] = /^([PSX])(\d)([+-][\d.]+)?$/.exec(s), b = k === 'P' ? c.R.stops[n][0] - 2.7 : k === 'S' ? c.R.sig[n][0] - W.sinais[c.R.sig[n][1]].rec - 3 : c.R.rail[n] - 6; return b + (+d || 0); };
      c.em = em; let s = em(c.s); c.t0 = t; const lista = c.p.map(([id, ate, cam, o], k) => { const a = s, b = s = em(ate), d = AULA[id].d, dist = b > L ? 0 : b - a, dur = Math.max(o.dur || 0, !k && cam !== 'geral' ? 6 : 0, d + (k === c.p.length - 1 ? 1.3 : .8), dist ? dist / 9.2 + 1.2 : 0); const p = { ci, k, id, a: Math.min(a, L), b: Math.min(b, L), re: b > L, cam, o, t0: t, dur, d, para: typeof ate === 'string' }; t += dur; return p; });
      // velocidade nas emendas: zero onde o carro para, senão a média dos vizinhos
      const vm = lista.map(p => (p.b - p.a) / p.dur); lista.forEach((p, k) => { const n = vm[k + 1]; p.v0 = k ? lista[k - 1].v1 : 0; p.v1 = p.para || !vm[k] || n === 0 ? 0 : n === undefined ? vm[k] : Math.min((vm[k] + n) / 2, 3 * vm[k], 3 * n); if (k === 0 && c.s && vm[0] && typeof c.s === 'number') p.v0 = Math.min(vm[0], 7); });
      lista.forEach((p, k) => { p.v0 = Math.min(p.v0, this.curva(c, p.a)); p.v1 = Math.min(p.v1, this.curva(c, p.b)); });
      for (const p of lista) this.perfil(c, p); t = c.t0; for (const p of lista) { p.t0 = t; t += p.dur; } this.passos.push(...lista); c.t1 = t; { const q = ROTEIRO[ci - 1]; c.corte = !q || q.v !== c.v || Math.abs(q.p.length && this.ult - lista[0].a) > 2; this.ult = lista[lista.length - 1].b; }
    }); this.total = t;
  },
  // velocidade que a curva permite, em m/s
  curva(c, s) { const f = (d) => c.l.suave(lim(s + d, 0, c.R.len), 0, 3).h, dh = Math.abs(((f(5) - f(-5) + 9.4248) % 6.2832) - 3.1416); return lim(Math.sqrt(2 * 10 / Math.max(dh, .01)), 3.4, 9.7); },
  // perfil de cada passo: acelera e freia de leve, reduz na curva e, onde tem parada, chega antes de a fala acabar
  perfil(c, p) {
    const D = p.b - p.a; if (p.re || D < .05) return; const n = Math.max(8, Math.ceil(D / .5)), h = D / n, teto = []; for (let i = 0; i <= n; i++) teto.push(this.curva(c, p.a + h * i));
    const faz = (V) => { const v = teto.map(x => Math.min(x, V)); v[0] = p.v0; v[n] = p.v1; for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 1.5 * h)); for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 1.9 * h)); const t = [0]; for (let i = 1; i <= n; i++) t.push(t[i - 1] + h / Math.max(.05, (v[i] + v[i - 1]) / 2)); return t; };
    // saindo de uma parada, só anda depois de a voz mandar olhar os lados
    const at = p.at = p.v0 > .01 ? 0 : p.o.esp !== undefined ? p.o.esp : p.d * .8, tot = p.dur - at; let a = .4, b = 9.7; const quer = p.para ? Math.max(tot * .72, 2) : Math.max(tot, .5), min = faz(b)[n]; if (min > quer) { p.tb = faz(b); if (p.para) p.dur = Math.max(p.dur, at + min + 1.8); } else { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; faz(m)[n] > quer ? a = m : b = m; } p.tb = faz(b); } p.h = h; if (!p.para) p.dur = Math.max(at + p.tb[n], p.d + .5);
  },
  em(t) { let k = 0; while (k < this.passos.length - 1 && this.passos[k + 1].t0 <= t) k++; return k; },
  s(p, u) { if (p.tb) { const t = Math.max(0, u * p.dur - p.at), T = p.tb; let i = 0, j = T.length - 1; if (t >= T[j]) return p.b; while (j - i > 1) { const m = (i + j) >> 1; T[m] <= t ? i = m : j = m; } return p.a + p.h * (i + (t - T[i]) / (T[j] - T[i])); } const h = p.b - p.a, d = p.dur, a = p.v0 * d, b = p.v1 * d; return u >= 1 ? p.b : lim(p.a + a * u + (3 * h - 2 * a - b) * u * u + (a + b - 2 * h) * u * u * u, p.a, p.b); },
  // ---------- abrir e fechar ----------
  abre() {
    voz.para(); $('menu').hidden = true; $('fim').hidden = true; document.body.className = 'emaula'; estado = 'aula'; $('aula').hidden = false; this.monta(); this.est = W.estado; W.estado = (i) => this.verde && i === this.sinal ? 'g' : 'r';
    voz.liga(); if (!voz.ctx) { const v = op.voz; op.voz = true; voz.liga(); op.voz = v; } if (!this.mp3) this.mp3 = fetch('aula.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(semCabeca).catch(() => { this.mp3 = null; return null; });
    if (!this.car) this.cria(); this.chave = ''; for (const o of ais) o.k.visible = false; if (trem) trem.ks.forEach(k => k.visible = false); cena.fog.far = 1500;
    const g = $('aulaL'); if (!g.children.length) { ROTEIRO.forEach((c, i) => { const b = document.createElement('button'); b.innerHTML = '<i>' + (i + 1) + '</i>' + c.t; b.onclick = () => { g.hidden = true; this.vai(c.t0); this.play(true); }; g.append(b); const m = document.createElement('i'); m.style.left = c.t0 / this.total * 100 + '%'; $('aulaB').append(m); }); }
    this.vai(this.t >= this.total - .1 ? 0 : ROTEIRO[this.passos[this.em(this.t)].ci].t0); this.play(true);
  },
  fecha() {
    this.play(false); this.cala(); $('aula').hidden = true; W.estado = this.est; for (const k of [this.car, this.outro, this.ped, this.faixa, this.rota, this.pino]) k.visible = false; for (const o of (P.parados || [])) cena.remove(o.k); P = { s: 0, parados: [] }; this.chave = ''; cena.fog.far = leve ? 600 : 900; cam.near = .4; U.longe.value = 1; tamanho(); encerraMenu(); if (trem) trem.ks.forEach(k => k.visible = true); for (const o of ais) o.k.visible = true;
  },
  cria() {
    this.car = malhaCarro('#f4f4f1', true); this.outro = malhaCarro('#f4f4f1', true); this.pis = [-1, 1].map(l => { const g = new THREE.Group(); for (const z of [-1.9, 1.9]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.26, .16, .1), new THREE.MeshBasicMaterial({ color: cor('#ff9a00'), fog: false })); b.position.set(l * .66, .74, z); g.add(b); } this.car.add(g); return g; });
    this.ped = new THREE.Mesh(modeloPessoa('#d9512c', '#2b3a55', '#8d5a3b', 0, false), W.matCor); this.pp = [-1, 0, 1, 2, 3, 4, 5, 6, 7].map(q => modeloPessoa('#d9512c', '#2b3a55', '#8d5a3b', q, false)); this.ped.castShadow = alta; cena.add(this.ped);
    const t = textura(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = 'rgba(20,150,255,.72)'; c.fillRect(4, 0, 56, 64); c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(14, 44); c.lineTo(32, 22); c.lineTo(50, 44); c.stroke(); }); t.wrapT = THREE.RepeatWrapping;
    this.faixa = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })); this.faixa.frustumCulled = false; this.faixa.renderOrder = 2; cena.add(this.faixa);
    this.rota = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: cor('#1e9bff'), transparent: true, opacity: .85, depthTest: false, side: THREE.DoubleSide, fog: false })); this.rota.frustumCulled = false; this.rota.renderOrder = 4; cena.add(this.rota);
    this.pino = new THREE.Mesh(new THREE.ConeGeometry(4, 11, 4), new THREE.MeshBasicMaterial({ color: cor('#ffc72c'), fog: false, depthTest: false })); this.pino.rotation.x = Math.PI; this.pino.renderOrder = 5; cena.add(this.pino);
  },
  // ---------- cena de cada variação do trajeto ----------
  arma(c) {
    if (this.chave === c.v) return; this.chave = c.v; for (const o of (P && P.parados) || []) cena.remove(o.k); for (const o of ais) if (o.fila) cena.remove(o.k); ais = ais.filter(o => !o.fila);
    P = { rota: 'A', R: c.R, l: c.l, s: 0, lim: 40, ev: [], parados: [], fim: c.R.len, ini: true }; const m = op.modo, r = op.rota; op.modo = 'treino'; op.rota = 'A'; patioVivo(c.R); op.modo = m; op.rota = r; for (const o of ais) o.k.visible = false; P.marca.visible = true;
    // rampa de ré: do fim do trajeto até o centro da vaga, com a frente para a saída
    const L = c.R.len, n = Math.ceil(L / 1.5), pos = new Float32Array((n + 1) * 6), larga = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), ix = []; for (let i = 0; i <= n; i++) { const s = L * i / n, q = c.l.suave(s, this.lat(s), 2.6), y = W.altura(q.x, q.z) + .06, w = .8; pos.set([q.x + q.uz * w, y, q.z - q.ux * w, q.x - q.uz * w, y, q.z + q.ux * w], i * 6); larga.set([q.x + q.uz * 3.2, y, q.z - q.ux * 3.2, q.x - q.uz * 3.2, y, q.z + q.ux * 3.2], i * 6); uv.set([0, s / 3, 1, s / 3], i * 4); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    this.nf = n; for (const [m, p] of [[this.faixa, pos], [this.rota, larga]]) { const g = m.geometry; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); }
    const e = (s, t) => { const q = c.l.em(s); return [q.x, W.altura(q.x, q.z) + 6, q.z, t]; }, R = c.R; if (R.modo === 'trem') this.pts = [e(12, 'Estacionamento'), e(R.sig[0][0], 'Semáforo'), e(R.turns.find(t => /entronc/i.test(t[4]))[0], 'Entroncamento'), e(R.stops[1][0], 'Interseção'), e(R.rail[0], 'Passagem de nível')];
  },
  lat(s) { let o = 0; for (const d of [-6, -3, 0, 3, 6]) o += lado(lim(s + d, 0, P.R.len)) / 5; return o; },
  pose(s, re) {
    const L = P.R.len, q = P.l.suave(Math.min(s, L), this.lat(Math.min(s, L)), 2.6); if (!re) return q;
    const v = W.vagaA, a = [q.x, q.z], d = [v.x, v.z], k = Math.hypot(a[0] - d[0], a[1] - d[1]) * .5, b = [a[0] - q.ux * k, a[1] - q.uz * k], c = [d[0] + v.ux * k, d[1] + v.uz * k], u = re, w = 1 - u, f = (i) => w * w * w * a[i] + 3 * w * w * u * b[i] + 3 * w * u * u * c[i] + u * u * u * d[i], g = (i) => -(3 * w * w * (b[i] - a[i]) + 6 * w * u * (c[i] - b[i]) + 3 * u * u * (d[i] - c[i])), x = g(0), z = g(1), n = Math.hypot(x, z) || 1;
    return { x: f(0), z: f(1), ux: x / n, uz: z / n, h: Math.atan2(x / n, -z / n) };
  },
  // a seta desarma depois da curva, como no carro
  pisca(p, s, o) { if (!o.seta) return 0; const f = P.R.turns.filter(t => t[1] === o.seta && t[0] < s - 7), pr = P.R.turns.find(t => t[0] >= s - 7); return f.length && f[f.length - 1][0] >= p.a - 45 && !(pr && pr[1] === o.seta && pr[0] - s < 130) && s < P.R.len - 30 ? 0 : o.seta; },
  // ---------- quadro ----------
  passo(dt) {
    if (this.toca) { if (this.espera && performance.now() < this.espera) dt = 0; this.t = Math.min(this.total, this.t + dt); if (this.t >= this.total) { this.play(false); $('aulaF').hidden = false; } }
    const k = this.em(this.t), p = this.passos[k], c = ROTEIRO[p.ci], u = lim((this.t - p.t0) / p.dur, 0, 1), o = p.o; if (k !== this.i || this.novo) { const outro = this.passos[this.i].ci !== p.ci || this.novo; this.i = k; this.novo = 0; if (outro) { const cont = !this.pula && !c.corte && !p.k; this.voo = cont && p.cam !== 'geral' && this.passos[k - 1].cam === 'geral' ? { p: this.cx.clone(), a: this.ca.clone() } : null; this.tCap = p.k || (cont && !this.voo) ? 9 : 0; } this.som(p, this.t - p.t0); this.texto(p, c); } this.tCap += dt; this.arma(c);
    const s = this.s(p, u), antes = k && this.passos[k - 1].ci === p.ci && this.passos[k - 1].re, ru = p.re ? antes ? 1 : lim((u - .12) / .8, 0, 1) : 0, re = ru && (ru * ru * (3 - 2 * ru)), q = this.pose(s, p.re ? Math.max(re, 1e-4) : 0); P.s = s; this.q = q;
    const v = dt > 0 && this.cAt ? Math.hypot(q.x - C.x, q.z - C.z) / dt : 0; const q2 = P.l.suave(Math.min(P.R.len, s + 5), 0, 2), dh = ((q2.h - q.h + 9.4248) % 6.2832) - 3.1416, y = W.altura(q.x, q.z), y1 = W.altura(q.x + q.ux * 1.3, q.z + q.uz * 1.3), y0 = W.altura(q.x - q.ux * 1.3, q.z - q.uz * 1.3);
    Object.assign(C, { x: q.x, z: q.z, h: q.h, y, pit: Math.atan((y1 - y0) / 2.6), rol: 0, v: Math.min(v, 11), st: p.re ? 0 : lim(dh * .7, -.9, .9), seta: this.pisca(p, s, o), on: k > 6, w: 90, cinto: k > 5, hb: k < 7, marcha: p.re ? -1 : k < 7 ? 0 : 1 }); assenta(this.car, q.x, q.z, q.h);
    const pi = performance.now() / 333 % 2 < 1; this.pis[0].visible = C.seta === -1 && pi; this.pis[1].visible = C.seta === 1 && pi; this.verde = !!o.luz && this.t - p.t0 >= (o.luz > 1 ? o.luz : .15); { const n = ROTEIRO[p.ci + 1], a = c.corte && p.ci ? 1 - (this.t - c.t0) / .55 : 0, z = n && n.corte ? 1 - (c.t1 - this.t) / .35 : 0; $('aulaV0').style.opacity = this.toca ? lim(Math.max(a, z), 0, 1) : 0; } { const g = P.R.sig.filter(e => e[0] > s - 40)[0]; this.sinal = g ? g[1] : -1; }
    if (o.carro) { const a = c.em(o.carro[0]), b = c.em(o.carro[1]), z = a + (b - a) * Math.pow(lim(u / .75, 0, 1), 1.6), f = P.l.suave(Math.min(z, P.R.len), this.lat(Math.min(z, P.R.len)), 2.6); assenta(this.outro, f.x, f.z, f.h); this.outro.visible = b <= a + 1 || u < .75; } else this.outro.visible = false;
    if (o.ped) { const x = P.R.cross.find(e => e[0] > 1100), z = D.cross[x[1]], w = o.ped[0] + (o.ped[1] - o.ped[0]) * u, a = (w * 2 - 1) * (z[4] / 2 + 1.5), px = z[0] - z[3] * a, pz = z[1] + z[2] * a; this.ped.visible = true; this.ped.position.set(px, W.altura(px, pz) + (Math.abs(a) < z[4] / 2 + .2 ? 0 : .13), pz); this.ped.rotation.y = -Math.atan2(-z[3], -z[2]); this.ped.geometry = this.pp[1 + Math.floor(this.t * 6) % 8]; } else this.ped.visible = false;
    const f = this.t / this.total * 100; $('aulaP').style.width = f + '%'; const m = (x) => (x / 60 | 0) + ':' + String(x % 60 | 0).padStart(2, '0'); $('aulaT').textContent = m(this.t) + ' / ' + m(this.total); this.camera(p, u, dt);
  },
  alvo(m, u) {   // [posição, ponto olhado]
    const q = this.q, y = C.y, d = (a) => { const e = P.l.suave(lim(C.sm + a, 0, P.R.len), 0, 9); return e; };
    if (m === 'sai') { const a = P.l.suave(0, 0, 3); return [[a.x + a.ux * 12.5 - a.uz * 4, W.altura(a.x, a.z) + 2.5, a.z + a.uz * 12.5 + a.ux * 4], [q.x, y + .7, q.z]]; }
    if (m === 'vagaF') { const v = W.vagaA; return [[v.x - v.ux * 9.5 + v.uz * 4.2, W.altura(v.x, v.z) + 2.5, v.z - v.uz * 9.5 - v.ux * 4.2], [v.x, W.altura(v.x, v.z) + .8, v.z]]; }
    if (m === 'geral') { const a = 2.85 + .3 * Math.sin(this.t * .07); return [[-182 + Math.sin(a) * 235, 235, -69 + Math.cos(a) * 235], [-182 + Math.sin(a) * 50, 0, -69 + Math.cos(a) * 50]]; }
    if (m === 'lado') { const a = q.h + 2.5 + this.t * .07; return [[q.x + Math.sin(a) * 7.5, y + 3.2, q.z - Math.cos(a) * 7.5], [q.x, y + .8, q.z]]; }
    if (m === 'segue') { const e = d(-4), f = d(12); return [[q.x - e.ux * 8.5, y + 3.7, q.z - e.uz * 8.5], [q.x + f.ux * 9, y + .9, q.z + f.uz * 9]]; }
    if (m === 'vaga') { const v = W.vagaA; return [[v.x + v.ux * 14 + v.uz * 5.5, W.altura(v.x, v.z) + 2.9, v.z + v.uz * 14 - v.ux * 5.5], [v.x + v.ux * 2.5, W.altura(v.x, v.z) + .9, v.z + v.uz * 2.5]]; }
    const f = d(16); return [[q.x - f.ux * 20, y + 25, q.z - f.uz * 20], [q.x + f.ux * 11, y, q.z + f.uz * 11]];
  },
  camera(p, u, dt) {
    C.sm = P.s; const m = p.cam, [a, b] = this.alvo(m === 'dentro' ? 'segue' : m, u), vA2 = this.vp || (this.vp = new THREE.Vector3()), vB2 = this.vb || (this.vb = new THREE.Vector3()); vA2.set(...a); vB2.set(...b);
    // começo de seção: vem do alto e desce até a via; depois, acompanha com suavidade
    if (this.voo && this.tCap < 4) { const w = lim(this.tCap / 4, 0, 1), e = 1 - w * w * w * (w * (w * 6 - 15) + 10); vA2.lerp(this.voo.p, e); vB2.lerp(this.voo.a, e); this.cx.copy(vA2); this.ca.copy(vB2); this.pula = 0; this.dentro = false; return; }
    if (m !== 'geral' && this.tCap < 3.6 && !p.k) { const w = lim(this.tCap / 3.6, 0, 1), e = 1 - w * w * (3 - 2 * w); vA2.y += 120 * e; vA2.x += (-150 - vA2.x) * .35 * e; vA2.z += (-60 - vA2.z) * .35 * e; }
    const corta = m === 'vaga' && this.mA !== 'vaga'; this.mA = m; const salto = corta || !this.cAt || this.pula || (!p.k && m !== 'geral' && this.tCap < .06); if (salto) { this.cx.copy(vA2); this.ca.copy(vB2); this.cAt = 1; this.pula = 0; } else { const r = 1 - Math.exp(-dt * (m === 'geral' ? 1.6 : 2.6)); this.cx.lerp(vA2, r); this.ca.lerp(vB2, r); }
    this.dentro = m === 'dentro' && !(this.t - p.t0 < .5 && p.k && this.passos[this.i - 1].cam !== 'dentro' && !this.pula);
  },
  desenha() {
    { const n = this.dentro ? .4 : this.passos[this.i].cam === 'geral' || this.cx.y > 40 ? 6 : 1.2; if (cam.near !== n) { cam.near = n; cam.updateProjectionMatrix(); } U.longe.value = this.dentro ? 1 : 6; }
    this.car.visible = !this.dentro; { const g = this.passos[this.i].cam === 'geral', i0 = Math.max(0, Math.floor((P.s - 25) / P.R.len * this.nf)), i1 = Math.min(this.nf, Math.ceil((P.s + 130) / P.R.len * this.nf)); this.pino.visible = this.rota.visible = g || (!this.dentro && this.cx.y > 120); this.faixa.visible = !this.rota.visible; this.faixa.geometry.setDrawRange(i0 * 6, (i1 - i0) * 6); } if (this.pino.visible) { const s = this.t * 55 % P.R.len, q = P.l.suave(s, 0, 4); this.pino.position.set(q.x, 9 + W.altura(q.x, q.z), q.z); }
    if (this.dentro) { this.nomes(0); { const o = this.passos[this.i], w = this.t - o.t0, on = (a, b) => { const x = lim(Math.min((w - a) / .45, (b - w) / .45), 0, 1); return x * x * (3 - 2 * x); }; IN.olhar = o.o.olha === 'lados' ? 1.05 * (on(3.2, 4.9) - on(1.3, 3)) : o.o.olha === 'retro' ? -.62 * on(.7, 2.6) : 0; } IN.livre = IN.livreY = 0; if (painel && ++this.np % 6 === 0) desenhaPainel(); return false; }
    cam.position.copy(this.cx); { const y = W.altura(cam.position.x, cam.position.z) + 1.2; if (cam.position.y < y) cam.position.y = y; } cam.lookAt(this.ca); W.mata.ordena(cam.position.x, cam.position.z); W.perto(cam.position.x, cam.position.z, 9); W.ceu.position.set(cam.position.x, 0, cam.position.z);
    if (alta) { sol.position.set(this.ca.x + SOL.x * 85, SOL.y * 85, this.ca.z + SOL.z * 85); sol.target.position.set(this.ca.x, 0, this.ca.z); sol.target.updateMatrixWorld(); } rend.setRenderTarget(null); rend.clear(); rend.render(cena, cam); this.nomes(this.pino.visible); return true;
  }, np: 0,
  nomes(v) {   // nomes dos pontos principais na vista geral
    const g = $('aulaO'); g.hidden = !v; if (!v || !this.pts) return; if (!g.children.length) for (const p of this.pts) { const b = document.createElement('b'); b.textContent = p[3]; g.append(b); }
    const q = this.vn || (this.vn = new THREE.Vector3()); this.pts.forEach((p, i) => { q.set(p[0], p[1], p[2]).project(cam); g.children[i].style.transform = `translate(${(TL.x + (q.x + 1) / 2 * TL.w).toFixed(1)}px,${(TL.y + (1 - q.y) / 2 * TL.h).toFixed(1)}px) translate(${p[3] === 'Entroncamento' ? '-88%,-150%' : '-50%,-125%'})`; });
  },
  // ---------- som e texto ----------
  async som(p, off) {
    this.cala(); this.espera = 0; if (!this.toca || off > p.d - .25) return; const n = this.vez = (this.vez || 0) + 1, id = p.id; if (!op.voz) return; let b = this.buf[id];
    if (!b) { this.espera = performance.now() + 5000; try { const m = await this.mp3, k = AULA[id]; if (m && voz.ctx) b = this.buf[id] = await new Promise((s, x) => voz.ctx.decodeAudioData(m.slice(k.o, k.o + k.l), s, x)); } catch (e) { } if (this.vez !== n) return; this.espera = 0; off = this.t - p.t0; }
    if (!b) { reserva(AULA[id].t); return; } if (!this.toca) return; const o = voz.ctx.createBufferSource(); o.buffer = b; o.connect(voz.g); o.start(0, Math.max(0, Math.min(off, b.duration))); this.no = o;
    const nx = this.passos[this.i + 1]; if (nx && !this.buf[nx.id]) this.mp3.then(m => { const k = AULA[nx.id]; if (m) voz.ctx.decodeAudioData(m.slice(k.o, k.o + k.l), x => { this.buf[nx.id] = x; }, () => { }); }); const ids = Object.keys(this.buf); if (ids.length > 12) delete this.buf[ids[0]];
  },
  cala() { this.vez = (this.vez || 0) + 1; try { if (this.no) this.no.stop(); } catch (e) { } this.no = null; if (window.speechSynthesis) speechSynthesis.cancel(); },
  texto(p, c) { $('aulaC').textContent = (p.ci + 1) + ' de ' + ROTEIRO.length + ' · ' + c.t; $('aulaS').textContent = AULA[p.id].t; [...$('aulaL').children].forEach((b, i) => b.setAttribute('aria-current', i === p.ci)); },
  play(v) { this.toca = v; $('aulaG').setAttribute('aria-label', v ? 'Pausar' : 'Continuar'); $('aulaG').classList.toggle('tocando', v); if (v) { $('aulaF').hidden = true; if (this.t >= this.total) this.t = 0; if (voz.ctx) voz.ctx.resume().catch(() => { }); const p = this.passos[this.em(this.t)]; if (this.em(this.t) === this.i && !this.novo) this.som(p, this.t - p.t0); } else this.cala(); },
  vai(t) { const a = this.passos[this.em(this.t)].ci; this.t = lim(t, 0, this.total - .01); this.novo = 1; this.pula = 1; $('aulaF').hidden = true; if (this.passos[this.em(this.t)].ci === a) this.tCap = 9; },
  sec(d) { const c = this.passos[this.em(this.t)].ci; this.vai(ROTEIRO[lim(d < 0 && this.t - ROTEIRO[c].t0 > 4 ? c : c + d, 0, ROTEIRO.length - 1)].t0); },
};
$('assistir').onclick = () => aula.abre(); $('aulaX').onclick = () => aula.fecha(); $('aulaG').onclick = () => aula.play(!aula.toca); $('aulaA').onclick = () => aula.sec(-1); $('aulaN').onclick = () => aula.sec(1); $('aulaV').onclick = () => aula.vai(aula.t - 10); $('aulaZ').onclick = () => aula.vai(aula.t + 10);
$('aulaM').onclick = () => { $('aulaL').hidden = !$('aulaL').hidden; }; $('aulaR').onclick = () => { aula.t = 0; aula.vai(0); aula.play(true); }; $('aulaD').onclick = () => { aula.fecha(); };
{ const b = $('aulaB'), v = (e) => { const r = b.getBoundingClientRect(); aula.vai((e.clientX - r.left) / r.width * aula.total); }; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); v(e); b.onpointermove = v; }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = null; }; }
addEventListener('keydown', e => { if (estado !== 'aula') return; const f = { Space: () => aula.play(!aula.toca), ArrowLeft: () => aula.vai(aula.t - 10), ArrowRight: () => aula.vai(aula.t + 10), Escape: () => aula.fecha() }[e.code]; if (f) { e.preventDefault(); f(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && estado === 'aula') aula.play(false); });
