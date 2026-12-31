// Direção, prova e interface. O trajeto vem de mapa.json (patio.V e B): trocar o percurso não exige mexer aqui.
const $ = (i) => document.getElementById(i), lim = (v, a, b) => Math.max(a, Math.min(b, v)), toque = matchMedia('(pointer:coarse)').matches;
const FALTA = {
  208: ['Avançou o PARE ou o sinal vermelho', 'art. 208', 6, 'Pare totalmente antes da linha branca. Só reduzir não vale.'],
  212: ['Não parou antes da linha férrea', 'art. 212', 6, 'Imobilize o carro antes dos trilhos e olhe os dois lados, mesmo sem trem.'],
  214: ['Não deu preferência ao pedestre na faixa', 'art. 214, I', 6, 'Se há alguém na faixa, pare antes dela e espere a pessoa terminar.'],
  193: ['Subiu na calçada', 'art. 193', 6, 'Abra mais a curva e use o retrovisor direito para ver a guia.'],
  1862: ['Entrou na contramão em via de mão única', 'art. 186, II', 6, 'Confira o sentido da via antes de entrar.'],
  1861: ['Andou na contramão', 'art. 186, I', 4, 'Fique à direita da faixa amarela.'],
  196: ['Não deu seta com antecedência', 'art. 196', 4, 'Ligue a seta uns 30 metros antes de virar, parar ou sair com o carro.'],
  215: ['Não deu a preferência a outro veículo', 'art. 215', 4, 'Depois de parar, espere o cruzamento ficar livre.'],
  167: ['Andou sem o cinto', 'art. 167 do CTB', 4, 'Coloque o cinto antes de ligar o carro.'],
  183: ['Parou em cima da faixa de pedestres', 'art. 183', 2, 'Pare antes da linha de retenção.'],
  197: ['Virou saindo da faixa errada', 'art. 197', 2, 'Passe para a faixa do lado da curva com antecedência.'],
  201: ['Passou a menos de 1,5 m da bicicleta', 'art. 201', 2, 'Afaste-se ou espere atrás até dar espaço.'],
  2181: ['Passou da velocidade em até 20%', 'art. 218, I', 2, 'Olhe o velocímetro logo depois de cada placa.'],
  2182: ['Passou da velocidade entre 20% e 50%', 'art. 218, II', 4, 'Olhe o velocímetro logo depois de cada placa.'],
  2183: ['Passou da velocidade em mais de 50%', 'art. 218, III', 6, 'Olhe o velocímetro logo depois de cada placa.'],
  1812: ['Estacionou entre 50 cm e 1 m da guia', 'art. 181, II', 1, 'Aproxime o carro da guia até ficar a menos de 50 cm.'],
  1813: ['Estacionou a mais de 1 m da guia', 'art. 181, III', 4, 'Aproxime o carro da guia até ficar a menos de 50 cm.'],
  1814: ['Estacionou torto ou fora da vaga', 'art. 181, IV', 2, 'Pode ajustar quantas vezes precisar. O número de manobras não conta ponto.'],
};
let salvo = {}; try { salvo = JSON.parse(localStorage.getItem('sim-detran') || '{}'); } catch (e) { }
const op = { rota: salvo.rota || 'A', cambio: salvo.v3 && salvo.cambio || 'auto', v3: 1, modo: salvo.modo || 'treino', som: salvo.som !== false, voz: salvo.voz !== false, traj: salvo.traj || 'sorteio', vinte: salvo.vinte || 'nao', linha: salvo.linha || 'sim', mapa: salvo.mapa || 'sim', volante: salvo.volante || 'normal' };
const guarda = () => { try { localStorage.setItem('sim-detran', JSON.stringify(op)); } catch (e) { } };
for (const g of ['rota', 'cambio', 'modo', 'traj', 'vinte', 'linha', 'mapa', 'volante']) for (const b of document.querySelectorAll(`[data-g=${g}]`)) { const pinta = () => document.querySelectorAll(`[data-g=${g}]`).forEach(k => k.setAttribute('aria-pressed', k.dataset.v === op[g])); b.onclick = () => { op[g] = b.dataset.v; guarda(); pinta(); }; pinta(); }

let D, W, cena, rend, cam, cabine, camC, sol, estado = 'menu', T = 0, alta = !toque, dpr = Math.min(devicePixelRatio || 1, toque ? 1.6 : 2);
const C = { x: 0, z: 0, h: 0, v: 0, a: 0, st: 0, w: 0, on: false, marcha: 0, hb: true, cinto: false, seta: 0, y: 0, pit: 0, rol: 0, giro: 0 };
const IN = { ac: 0, fr: 0, em: 0, dir: 0, tv: null, olhar: 0, livre: 0, livreY: 0 };
let luzCab, matCab, sombraAgora = 0, P, ais = [], peds = [], cicl = null, espelhos = [], volante, painel, trem;

// ---------- cabine ----------
function fazCabine() {
  cabine = new THREE.Scene(); cabine.add(new THREE.HemisphereLight('#dfeaf2', '#4a443b', .95)); const l = new THREE.DirectionalLight('#fff0d6', 1.5); l.position.set(-2, 4, -3); cabine.add(l);
  camC = new THREE.PerspectiveCamera(62, 1, .02, 20); luzCab = [cabine.children[0], l]; matCab = pecasCabine(cabine);
  // volante
  volante = new THREE.Group(); const vm = new THREE.Mesh(pecasVolante(), matCab); volante.add(vm); volante.giro = vm; volante.position.set(-.36, .80, -.455); volante.rotation.x = -.42; cabine.add(volante);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, 'rgba(38,66,84,.62)'); k.addColorStop(.12, 'rgba(60,96,112,.30)'); k.addColorStop(.24, 'rgba(120,150,160,.03)'); k.addColorStop(.62, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(214,222,226,.13)'); g.fillStyle = k; g.fillRect(0, 0, 64, 256);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-.78, .885, -1.0, .78, .885, -1.0, .66, 1.475, -.36, -.66, 1.475, -.36], 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); G.setIndex([0, 1, 2, 0, 2, 3]); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const v = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); v.renderOrder = -1; cabine.add(v); }
  // painel de instrumentos
  const c = document.createElement('canvas'); c.width = 640; c.height = 224; painel = { g: c.getContext('2d'), t: new THREE.CanvasTexture(c) }; painel.t.encoding = THREE.sRGBEncoding; const gq = new THREE.ShapeGeometry(formaR(.40, .13, .06), 10), uq = gq.attributes.uv, pq = gq.attributes.position; for (let i = 0; i < uq.count; i++) uq.setXY(i, pq.getX(i) / .40 + .5, pq.getY(i) / .14 + .5); const q = new THREE.Mesh(gq, new THREE.MeshBasicMaterial({ map: painel.t })); q.position.set(-.36, .945, -.662); q.rotation.x = -.28; cabine.add(q);
  // retrovisores
  for (const d of [{ n: 'c', w: .2, h: .056, x: .03, y: 1.36, z: -.5, ry: -.3, fov: 15, cx: 0, cy: 1.3, cz: .6, yaw: 0, pit: -.02 }, { n: 'e', w: .185, h: .125, x: -.93, y: 1.02, z: -.62, ry: .42, fov: 21, cx: -.95, cy: 1.02, cz: -.5, yaw: .13, pit: -.09 }, { n: 'd', w: .185, h: .125, x: .93, y: 1.02, z: -.68, ry: -.55, fov: 21, cx: .95, cy: 1.02, cz: -.5, yaw: -.13, pit: -.09 }]) {
    const rt = new THREE.WebGLRenderTarget(d.n === 'c' ? 384 : 256, d.n === 'c' ? 108 : 172), k = new THREE.Group(), g2 = new THREE.ShapeGeometry(formaR(d.w, d.h, d.n === 'c' ? .02 : .028), 8), uv = g2.attributes.uv, po = g2.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / d.w + .5, po.getY(i) / d.h + .5); rt.texture.encoding = THREE.LinearEncoding; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const vid = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ map: rt.texture })), cg = caixaR(d.w + .016, d.h + .016, d.n === 'c' ? .022 : .05, d.n === 'c' ? .024 : .032, .006), mm = new MalhaB(), ca = (mm.em(0), mm.geo(cg, cor('#232628'), new THREE.Matrix4()), new THREE.Mesh(mm.fim(), matCab)); ca.position.z = -.0015; k.add(ca, vid); k.position.set(d.x, d.y, d.z); k.rotation.y = d.ry; cabine.add(k);
    const cm = new THREE.PerspectiveCamera(d.fov * (d.h / d.w > .5 ? 1.6 : 1), d.w / d.h, .3, 260); espelhos.push(Object.assign(d, { rt, k, cam: cm }));
  }
}
function desenhaPainel() {
  const g = painel.g, k = Math.abs(C.v) * 3.6; g.fillStyle = '#0b0e10'; g.fillRect(0, 0, 640, 224);
  const rel = (x, y, r, v, max, passo, un) => { g.strokeStyle = '#d7dee2'; g.lineWidth = 3; g.font = '600 19px Overpass,Arial'; g.textAlign = 'center'; g.fillStyle = '#e8eef0'; for (let i = 0; i <= max; i += passo) { const a = 2.4 + i / max * 4.6; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - 11), y + Math.sin(a) * (r - 11)); g.stroke(); g.fillText(i, x + Math.cos(a) * (r - 27), y + Math.sin(a) * (r - 27) + 7); } const a = 2.4 + lim(v / max, 0, 1) * 4.6; g.strokeStyle = '#ff4a2e'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16)); g.stroke(); g.fillStyle = '#c9d2d6'; g.font = '500 15px Overpass,Arial'; g.fillText(un, x, y + 50); };
  const auto = op.cambio === 'auto'; if (!auto) rel(112, 114, 98, C.w * 9.55 / 1000, 7, 1, 'rpm x1000');
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 116px Overpass,Arial'; g.fillText(Math.round(k), 320, 100); g.font = '600 26px Overpass,Arial'; g.fillStyle = '#c9d2d6'; g.fillText('km/h', 320, 130); if (!auto && !toque) { g.fillStyle = '#fff'; g.font = '700 40px Overpass,Arial'; g.fillText(nomeM(), 112, 126); }
  { const lm = P && P.lim || 30, pas = k > lm + 3; g.fillStyle = '#c4161c'; g.beginPath(); g.arc(532, 92, 66, 0, 7); g.fill(); g.fillStyle = pas ? '#ffc72c' : '#fff'; g.beginPath(); g.arc(532, 92, 51, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '800 62px Overpass,Arial'; g.fillText(lm, 532, 114); }
  const pis = T * 1.5 % 1 < .5; for (const s of [-1, 1]) { g.fillStyle = C.seta === s && pis ? '#25e06a' : '#1d2a22'; g.beginPath(); g.moveTo(320 + s * 138, 74); g.lineTo(320 + s * 98, 46); g.lineTo(320 + s * 98, 102); g.fill(); }
  g.font = '700 21px Overpass,Arial'; g.fillStyle = C.hb ? '#ff3b30' : '#2a1716'; g.fillText('FREIO', 262, 204); g.fillStyle = C.cinto ? '#2a1716' : '#ff3b30'; g.fillText('CINTO', 338, 204); g.fillStyle = C.on ? '#1f2a2f' : '#ffb000'; g.fillText('MOTOR', 414, 204); painel.t.needsUpdate = true;
}
const nomeM = () => op.cambio === 'auto' ? ['R', 'N', 'D'][C.marcha + 1] : C.marcha < 0 ? 'R' : C.marcha === 0 ? 'N' : C.marcha + 'ª';

// ---------- física ----------
const REL = [0, 3.7, 2.1, 1.42, 1.05, .82], RE = 3.6, DIF = 4.2, RAIO = .29, MASSA = 1080;
function fisica(dt) {
  const f = [Math.sin(C.h), -Math.cos(C.h)], y0 = W.altura(C.x - f[0], C.z - f[1]), y1 = W.altura(C.x + f[0], C.z + f[1]), inc = Math.atan((y1 - y0) / 2);
  let ac = 0; const v0 = C.v;
  if (op.cambio === 'auto') {
    const s = C.marcha, vs = C.v * s; if (C.on && s) { ac = s * (IN.ac * 3.3 * Math.max(0, 1 - vs / 42) + (vs < 1.8 ? 1.0 * (1 - vs / 1.8) : 0) * (IN.fr < .1 ? 1 : 0)); }
    const alvo = C.on ? 84 + Math.abs(C.v) * 13 % 140 + IN.ac * 130 : 0; C.w += (alvo - C.w) * Math.min(1, dt * 6); C.v += (ac - 9.81 * Math.sin(inc)) * dt;
  } else {
    const n = 8, h = dt / n, rt = (C.marcha < 0 ? -RE : REL[C.marcha]) * DIF, k = lim((.78 - IN.em) / .55, 0, 1), cap = 175 * Math.pow(k, 1.4);
    for (let i = 0; i < n; i++) {
      const roda = C.v * rt / RAIO; let tc = 0; if (C.marcha) tc = lim((C.w - roda) * 9, -cap, cap);
      let te = 0; if (C.on) { const cv = lim(.62 + C.w / 700, .5, 1) * (C.w > 620 ? 0 : 1); te = IN.ac * 112 * cv + lim((88 - C.w) * 2.2, 0, 34) - (5 + C.w * .035); } else te = -Math.sign(C.w) * 45;
      const w0 = C.w; C.w += (te - tc) / .2 * h; if (!C.on && w0 * C.w < 0) C.w = 0; if (!C.on && Math.abs(C.w) < 1) C.w = 0;
      C.v += (tc * rt / RAIO / MASSA * .92 - 9.81 * Math.sin(inc)) * h;
      if (C.on && C.w < 36) { C.on = false; som.morreu(); aviso('O carro morreu', 'Não conta ponto. Pise na embreagem e ligue de novo.', 'info'); }
      if (!C.marcha || IN.em > .8) continue;
    }
  }
  const dec = (IN.fr * 8.2 + (C.hb ? 5 : 0) + .13 + .0011 * C.v * C.v) * dt; C.v = Math.abs(C.v) <= dec ? 0 : C.v - Math.sign(C.v) * dec;
  // direção
  const av = Math.abs(C.v); if (IN.tv !== null) C.st += lim(IN.tv - C.st, -dt * 4, dt * 4); else if (IN.dir) { const mx = 1 / (1 + Math.pow(av / 8, 2)); const al = IN.dir * Math.max(mx, .12); C.st += lim(al - C.st, -dt * (av > 6 ? 1.1 : 1.5), dt * (av > 6 ? 1.1 : 1.5)); } else C.st -= lim(C.st, -1, 1) && Math.sign(C.st) * Math.min(Math.abs(C.st), dt * lim(av / 3, 0, 1) * 1.7);
  const dl = C.st * .62, nx = C.x, nz = C.z, nh = C.h; let rx = C.x - f[0] * 1.25, rz = C.z - f[1] * 1.25; rx += f[0] * C.v * Math.cos(inc) * dt; rz += f[1] * C.v * dt; C.h += C.v * Math.tan(dl) / 2.5 * dt; C.x = rx + Math.sin(C.h) * 1.25; C.z = rz - Math.cos(C.h) * 1.25;
  // batidas
  for (const [a, b] of [[.8, 1.95], [-.8, 1.95], [.8, -1.95], [-.8, -1.95], [0, 2], [0, -2], [.83, 0], [-.83, 0]]) { const p = noMundo(a, b); if (W.piso(p[0], p[1]) === 2) { C.x = nx; C.z = nz; C.h = nh; if (av > .4) bateu('Você bateu em um muro ou prédio'); C.v = 0; break; } }
  for (const o of ais.concat(P.parados)) { if (Math.abs(o.x - C.x) > 6 || Math.abs(o.z - C.z) > 6) continue; const g = [Math.sin(o.h), -Math.cos(o.h)]; let hit = false; for (const i of [-1.25, 0, 1.25]) for (const j of [-1.25, 0, 1.25]) { const p = noMundo(0, i); if (Math.hypot(p[0] - o.x - g[0] * j, p[1] - o.z - g[1] * j) < 1.62) hit = true; } if (hit) { C.x = nx; C.z = nz; C.h = nh; if (av > .25 || o.v > .5) bateu('Você bateu em outro carro'); C.v = 0; break; } }
  C.a += ((C.v - v0) / dt - C.a) * Math.min(1, dt * 7); const naC = [[.7, 1.2], [-.7, 1.2], [.7, -1.2], [-.7, -1.2]].map(q => { const p = noMundo(q[0], q[1]); return W.piso(p[0], p[1]) ? 0 : 1; }); P.fora = naC[0] + naC[1] + naC[2] + naC[3];
  const ay = (y0 + y1) / 2 + P.fora * .03; C.y += (ay - C.y) * Math.min(1, dt * 14); C.pit += (inc - C.a * .006 - C.pit) * Math.min(1, dt * 9); C.rol += (((naC[1] + naC[3]) - (naC[0] + naC[2])) * .035 + C.v * C.v * Math.tan(dl) * .0012 - C.rol) * Math.min(1, dt * 9);
}
const noMundo = (l, fr) => [C.x + Math.cos(C.h) * l + Math.sin(C.h) * fr, C.z + Math.sin(C.h) * l - Math.cos(C.h) * fr];

// ---------- trânsito ----------
function malhaCarro(c, ae) { const k = new THREE.Mesh(modeloCarro(c, ae), matCarro); k.castShadow = alta; const s = new THREE.Mesh(sombraG, sombraM); s.rotation.x = -Math.PI / 2; s.position.y = .04; k.add(s); k.userData.g = [k.geometry, modeloCarro(c, ae, true)]; cena.add(k); return k; }
let sombraG, sombraM;
function fazTransito() {
  sombraG = new THREE.PlaneGeometry(3.3, 5.6); sombraM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, map: textura(64, 128, (g, w, h) => { const k = g.createRadialGradient(32, 32, 6, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.72)'); k.addColorStop(.62, "rgba(0,0,0,.5)"); k.addColorStop(1, 'rgba(0,0,0,0)'); g.scale(1, 2); g.fillStyle = k; g.fillRect(0, 0, w, h); }) });
  const cs = ['#d9dcde', '#a8201a', '#2c3e50', '#f2f2ef', '#6d7276', '#1b1d1f', '#8c9aa3', '#274b7a']; let i = 0;
  D.ai.forEach((r, pi) => { const l = new Linha(r.p); for (let k = 0; k < r.n; k++) ais.push({ r, pi, l, s: l.len * (k + .3 + (pi % 3) * .2) / r.n % l.len, v: r.v, espera: 0, k: malhaCarro(r.loop ? '#f4f4f1' : cs[i++ % 8], r.loop) }); });
  for (const o of ais) poeAi(o);
}
function assenta(k, x, z, h) { const s = Math.sin(h) * 1.3, c = -Math.cos(h) * 1.3; k.position.set(x, W.altura(x, z), z); k.rotation.set(Math.atan((W.altura(x + s, z + c) - W.altura(x - s, z - c)) / 2.6), -h, 0, 'YXZ'); }
function poeAi(o) { const q = o.l.suave(o.s, o.r.off, 5); Object.assign(o, { x: q.x, z: q.z, h: q.h }); o.k.position.set(q.x, W.altura(q.x, q.z), q.z); const a = W.altura(q.x + q.ux * 1.3, q.z + q.uz * 1.3), b = W.altura(q.x - q.ux * 1.3, q.z - q.uz * 1.3); o.k.rotation.set(Math.atan((a - b) / 2.6), -q.h, 0, 'YXZ'); }
function transito(dt) {
  const eu = { x: C.x, z: C.z, h: C.h, v: C.v, eu: 1 };
  for (const o of ais) {
    if (o.sumiu || (o.r.loop && op.rota === 'B')) { o.k.visible = false; o.x = 1e4; continue; } o.k.visible = true;
    let folga = 60, causa = null; const ux = Math.sin(o.h), uz = -Math.cos(o.h);
    for (const [s, i] of o.r.sig) { const d = s - W.sinais[i].rec - o.s - 2.1; if (d > -1 && d < folga) { const e = W.estado(i, T); if (e === 'r' || (e === 'y' && d > o.v * o.v / 8 + .2)) folga = d; } }
    (o.r.par || []).forEach((sp, n) => { const d = sp - o.s - 2.1; if (d > -.5 && d < folga && o.ok !== n) { folga = d; if (d < 2.2 && o.v < .3) { o.espera += dt; const ex = C.x - o.x, ez = C.z - o.z, D0 = Math.hypot(ex, ez), anda = Math.abs(C.v) > .5; /* só sai se o aluno está longe, já passou, vem atrás na mesma rua ou está parado esperando */ if (o.espera > 2.4 && (D0 > (anda ? 60 : 13) || (anda && ex * Math.sin(C.h) - ez * Math.cos(C.h) > 4) || (ex * ux + ez * uz < 1 && Math.cos(C.h - o.h) > .85) || (!anda && o.espera > 8)) && !ais.some(k => k !== o && k.v > 1 && Math.hypot(k.x - o.x, k.z - o.z) < 20)) { o.ok = n; o.espera = 0; } } } if (o.ok === n && d < -20) o.ok = -1; });
    if (o.fila) { const d = Math.hypot(o.x - C.x, o.z - C.z); if (o.preso) { folga = 0; if (d < 17 && P.ini) { o.tp = (o.tp || 0) + dt * (Math.abs(C.v) < .3 ? 1 : .12); if (o.tp > 1.6) o.preso = false; } } folga = Math.min(folga, o.r.alvo ? o.l.len - o.s + 1 : 99); if (!o.r.alvo && o.s > o.l.len - 4) { o.sumiu = 1; continue; } }
    for (const q of [eu, ...ais, ...peds, ...(cicl ? [cicl] : [])]) {
      if (q === o) continue; let dx = q.x - o.x, dz = q.z - o.z; if (Math.abs(dx) > 32 || Math.abs(dz) > 32) continue; let fr = dx * ux + dz * uz, lt = -dx * uz + dz * ux; const cs = Math.cos(q.h - o.h);
      let bate = fr > 0 && Math.abs(lt) < (q.p ? 1.5 : 1.75) + Math.abs(Math.sin(q.h - o.h)) * 1.1; if (!bate && q.eu && Math.abs(q.v) > .5 && cs < .75) { const t = 1; const f2 = fr + q.v * cs * t, l2 = lt + q.v * Math.sin(q.h - o.h) * t; if (f2 > 2 && Math.abs(l2) < 1.8 && fr > 2) bate = true; }
      if (bate) { const g = fr - (q.p ? 3.4 : 4.5); if (g < folga) { folga = Math.max(g, -.5); causa = q; } }
    }
    const curva = Math.abs(((o.l.suave(o.s + 8, 0).h - o.h + 9.4248) % 6.2832) - 3.1416), vm = Math.min(o.r.v, curva > .5 ? 4.2 : curva > .22 ? 7 : 99), alvo = Math.min(vm, Math.sqrt(Math.max(0, 2 * 2.6 * (folga - 1)))); const dv = lim(alvo - o.v, -7 * dt, 1.8 * dt);
    if (causa && causa.eu && o.v > 3.5 && o.v * o.v / (2 * Math.max(.6, folga)) > 5 && Math.cos(C.h - o.h) < .8 && P.cruz > 0) { P.cruz = 0; falta(215); som.buzina(); }
    o.v = Math.max(0, o.v + dv); o.s += o.v * dt; if (o.s >= o.l.len) { if (o.fila) { o.s = o.l.len; o.v = 0; } else { o.s -= o.l.len; if (!o.r.loop) o.v = o.r.v; } } poeAi(o);
  }
}
// sinais que mandam nos carros que passam por uma faixa de pedestre
function sinaisDa(c, R) {
  if (c[7] >= 0) { const p1 = D.sig.findIndex(s => s[7] === 'P1'); return c[7] === p1 ? [p1] : D.sig.map((s, i) => s[6] === 'patio' ? i : -1).filter(i => i >= 0); }
  const S = new Set(), ve = (l, sg) => { for (const [a, j] of sg) { const q = l.proj(c[0], c[1], a - W.sinais[j].rec - 1, a + 40); if (q.d < c[4] / 2 + 1 && !sg.some(k => k[0] > a + 1 && k[0] < q.s - 2)) S.add(j); } };
  ve(P.l, R.sig); for (const r of D.ai) if (r.sig.length) ve(new Linha(r.p), r.sig); return [...S];
}
// só sai da calçada com o vermelho já firme para os carros e se der para chegar do outro lado antes do verde
function podeAtravessar(p) {
  const c = p.c, falta = (Math.abs(p.o) + c[4] / 2 + .2) / 1.25 + .6; for (const i of p.conf) for (let t = -1; t < falta + .5; t += .5) if (W.estado(i, T + Math.min(t, falta)) !== 'r') return false;
  return ![C, ...ais].some(q => { const dx = q.x - c[0], dz = q.z - c[1]; return Math.abs(dx * c[2] + dz * c[3]) < 3.6 && Math.abs(-dx * c[3] + dz * c[2]) < c[4] / 2 + 1; });
}
function pessoas(dt) {
  for (const p of peds) {
    if (p.ss.length && P.s > p.s + 9) { p.s = p.ss.shift(); p.jul = 0; p.fav = 0; } const c = p.c, d = p.s - (P.s + 2); if (p.f === 0 && (p.conf.length ? podeAtravessar(p) : d < 34 && d > 9)) p.f = 1;
    if (p.f === 1) { p.o += p.dir * 1.25 * dt; if (Math.abs(p.o) > c[4] / 2 + (p.conf.length ? 1.3 : 2.6) && Math.sign(p.o) === p.dir) { p.f = 2; p.t = 0; } } else if (p.f === 2 && p.conf.length) { p.t += dt; if (p.t > 16) { p.f = 0; p.dir *= -1; } }
    p.x = c[0] - c[3] * p.o; p.z = c[1] + c[2] * p.o; p.h = Math.atan2(-c[3] * p.dir, -c[2] * p.dir); p.v = p.f === 1 ? 1.25 : 0;  p.na = Math.abs(p.o) < c[4] / 2 + .2; p.k.position.set(p.x, W.altura(p.x, p.z) + (p.na ? 0 : .13) + (p.f === 1 ? Math.abs(Math.cos(T * 5.6)) * .025 : 0), p.z); p.k.rotation.set(0, -p.h, 0); p.k.geometry = p.passos[p.f === 1 ? 1 + Math.floor(T * 5.6 / 6.2832 * 8) % 8 : 0];
    const dx = p.x - C.x, dz = p.z - C.z, fr = dx * Math.sin(C.h) - dz * Math.cos(C.h), lt = dx * Math.cos(C.h) + dz * Math.sin(C.h); if (Math.abs(fr) < 2.15 && Math.abs(lt) < 1.05 && Math.abs(C.v) > .4) bateu('Você atingiu um pedestre');
  }
  if (cicl) { if (!cicl.on && P.s > cicl.s - 42) cicl.on = 1; if (cicl.on && cicl.s < cicl.fim) { cicl.v = 3.6; cicl.s += cicl.v * dt; } else { cicl.v = 0; if (cicl.on) { cena.remove(cicl.k); cicl = null; return; } } const q = P.l.suave(cicl.s, 2.75); Object.assign(cicl, { x: q.x, z: q.z, h: q.h }); cicl.k.position.set(q.x, W.altura(q.x, q.z), q.z); cicl.k.rotation.y = -q.h;
    const dx = q.x - C.x, dz = q.z - C.z, fr = dx * Math.sin(C.h) - dz * Math.cos(C.h), lt = Math.abs(dx * Math.cos(C.h) + dz * Math.sin(C.h)); if (Math.abs(fr) < 2.4) { if (lt < 1.1 && Math.abs(fr) < 2) bateu('Você atingiu um ciclista'); else if (lt - .83 - .28 < 1.5 && C.v > cicl.v && !cicl.ja) { cicl.ja = 1; falta(201); } } }
}

// ---------- prova ----------
const sorteia = (a) => a[Math.random() * a.length | 0];
// sorteio do pátio: primeiro o percurso, depois a variação e o fim. Não repete o caminho da vez anterior
let anterior = ''; const chaveV = v => v.modo + ' ' + v.ent;
function escolhe() {
  let V = D.patio.V.filter(v => op.traj === 'sorteio' || op.rota === 'V' || v.modo === op.traj); if (!V.length) V = D.patio.V; const N = V.filter(v => chaveV(v) !== anterior); if (N.length) V = N;
  const m = sorteia([...new Set(V.map(v => v.modo))]); V = V.filter(v => v.modo === m); const e = sorteia([...new Set(V.map(v => v.ent))]), R = sorteia(V.filter(v => v.ent === e)); anterior = chaveV(R); return R;
}
// nome de cada percurso do pátio, para o menu e o resultado
const NOMEP = { curto: 'Sem linha férrea', trem: 'Com linha férrea', reto: 'Reto no semáforo', voltas: 'Duas voltas', oito: 'Linha férrea duas vezes', liga: 'Pela via de ligação', meio: 'Via do meio ao contrário' };
const km = m => (m / 1000).toFixed(1).replace('.', ',') + ' km';
function comecar() {
  for (const p of peds) cena.remove(p.k); if (cicl) cena.remove(cicl.k); for (const o of (P && P.parados) || []) cena.remove(o.k); for (const o of ais) if (o.fila) cena.remove(o.k); ais = ais.filter(o => !o.fila); cicl = null; peds = [];
  // as ordens do examinador mudam a cada partida
  const rota = op.rota === 'B' ? 'B' : 'A', R = rota === 'B' ? D.B : escolhe(), l = rota === 'A' ? new Linha(R.p) : W.B;
  P = { rota, R, l, s: 0, lat: 0, faltas: [], ev: [], cruz: 0, fora: 0, tFora: 0, tContra: 0, tVel: 0, vel: 0, setaS: 0, setaT: 0, dir: 0, parados: [], ini: false, dica: '', t0: T, ult: 0 };
  const linha = (s) => s;
  for (const [s, i] of R.stops) P.ev.push({ t: 'pare', s, i }); for (const [s, i] of R.sig) P.ev.push({ t: 'sinal', s: s - W.sinais[i].rec, i }); for (const s of R.rail) P.ev.push({ t: 'trem', s: s - 3.2 }); P.faixas = rota === 'A' ? R.cross.map(q => ({ s: q[0], w: D.cross[q[1]][4] })) : [];
  for (const t of R.turns) P.ev.push({ t: 'curva', s: t[0] - 6, no: t[0], lado: t[1], w: t }); P.ev.sort((a, b) => a.s - b.s);
  P.fim = rota === 'A' ? R.len : W.vagaB.s; const ini = op.rota === 'V' ? R.iniV : rota === 'A' ? 0 : 30, off = op.rota === 'V' ? 2 : rota === 'A' ? 0 : 2.4; P.s = P.s0 = ini; const q = l.suave(ini, off, 1.5);
  Object.assign(C, { x: q.x, z: q.z, h: q.h, v: 0, st: 0, w: 0, on: false, marcha: op.cambio === 'auto' ? 1 : 0, hb: true, cinto: false, seta: 0, y: W.altura(q.x, q.z), pit: 0, rol: 0, giro: 0 }); P.ev.forEach(e => { if (e.s < ini) e.ok = 1; });
  const roupa = [['#d9512c', '#2b3a55', '#8d5a3b'], ['#2f7d6b', '#3a3a3a', '#c08a63'], ['#f2c94c', '#27415f', '#5b3a27'], ['#e8e8e8', '#5a4636', '#a56b46'], ['#7a3e8e', '#222', '#7a4b30']];
  R.cross.forEach(([s, i], n) => {
    if (s < ini) return; const c = D.cross[i], anda = c[7] >= 0 && c[7] !== undefined ? c[7] : -1; 
    if (peds.some(p => p.i === i && Math.abs(p.s - s) > 1)) return; if (rota === 'A' && anda < 0 && (c[4] < 7 || Math.random() < .3)) return;
    const rp = (n + (Math.random() * 5 | 0)) % 5, passos = [-1, 0, 1, 2, 3, 4, 5, 6, 7].map(q => modeloPessoa(...roupa[rp], q, rp % 2 === 1)), k = new THREE.Mesh(passos[0], W.matCor); k.castShadow = alta; cena.add(k); const dir = Math.random() < .5 ? 1 : -1; peds.push({ p: 1, i, c, s, ss: R.cross.filter(q => q[1] === i && q[0] > s + 1).map(q => q[0]), conf: sinaisDa(c, R), f: 0, o: -dir * (c[4] / 2 + 1.3), dir, k, passos });
  });
  if (rota === 'A') patioVivo(R);
  if (rota === 'B') { cicl = { s: 610, fim: 940, v: 0, x: 0, z: 0, h: 0, p: 1, k: new THREE.Mesh(modeloCiclista(), W.matCor) }; cena.add(cicl.k); const v = W.vagaB; [[v.s - v.meia - 2.3, '#8c9aa3'], [v.s + v.meia + 2.3, '#a8201a'], [v.s + v.meia + 7.4, '#f2f2ef']].forEach(([s, c]) => { const q = l.suave(s, 2.35, 1), k = malhaCarro(c); k.position.set(q.x, W.altura(q.x, q.z), q.z); k.rotation.y = -q.h; P.parados.push({ x: q.x, z: q.z, h: q.h, v: 0, k }); }); }
  for (const o of ais) if (!o.fila && Math.hypot(o.x - C.x, o.z - C.z) < 25) o.s = (o.s + 70) % o.l.len;
  estado = 'dirigindo'; document.body.className = 'jogo ' + op.modo + ' ' + op.cambio + (op.mapa === 'sim' ? '' : ' semmapa'); $('menu').hidden = $('fim').hidden = true; $('faltas').textContent = '0'; pinta(); som.liga(); voz.liga(); voz.para(); { const c = P.ev.filter(e => !e.ok && e.t === 'curva'), t = fala(op.rota === 'V' ? (R.fim === 'frente' ? 'iniVF' : 'iniVR') : rota === 'A' ? 'ini' : 'iniB', 2); if (rota === 'A' && c[0]) dado(c[0], t); } IN.ac = IN.fr = IN.em = 0; IN.tv = null; embT = false; C.troca = 0;
}
// carros parados nas vagas, vaga livre da vez e carro à frente nas paradas
function patioVivo(R) {
  const p = D.patio, [vx, vz] = p.vdir, h = Math.atan2(vx, -vz), re = R.fim === 're', viz = Math.random() < .5 ? 1 : -1, alvo = re ? 2 + (Math.random() * 3 | 0) : 21, livre = (x, z) => ({ x, z, ux: vx, uz: vz, w: 2.7, l: 5.2 }), cs = ['#d9dcde', '#a8201a', '#2c3e50', '#f2f2ef', '#6d7276', '#8c9aa3', '#274b7a'];
  W.livres = []; for (const [x, z, k] of p.vagas) {
    const nl = W.livres.length; if (re === k < 20) W.livres.push(livre(x, z)); if (k === alvo) { W.vagaA = livre(x, z); continue; } if (k === 8 && op.rota !== 'V') continue;
    const cheia = k >= 20 ? re || k !== 21 : re && Math.abs(k - alvo) === 1 ? k - alvo === viz : Math.random() < .45; if (!cheia) continue; W.livres.length = nl;
    const m = malhaCarro(sorteia(cs), k < 20 && Math.random() < .4), e = .1 - Math.random() * .2; assenta(m, x + vx * e, z + vz * e, h); P.parados.push({ x: x + vx * e, z: z + vz * e, h, v: 0, k: m });
  }
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.1), new THREE.MeshBasicMaterial({ color: cor('#28d17c'), transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); b.rotation.x = -Math.PI / 2; g.add(b); g.position.set(W.vagaA.x, .035 + W.altura(W.vagaA.x, W.vagaA.z), W.vagaA.z); { const e = 2, a = (W.altura(W.vagaA.x + vx * e, W.vagaA.z + vz * e) - W.altura(W.vagaA.x - vx * e, W.vagaA.z - vz * e)) / 2 / e; g.rotation.set(0, Math.atan2(-vz, vx), Math.atan(a), 'YXZ'); } cena.add(g); P.marca = g; P.parados.push({ x: 1e5, z: 1e5, h: 0, v: 0, k: g }); g.visible = op.modo === 'treino';
  p.fila.forEach((f, i) => { if ((i === 0 && op.rota === 'V') || Math.random() < .45) return; const o = { r: f, l: new Linha(f.p), s: f.s, v: 0, espera: 0, ok: -1, fila: 1, preso: true, k: malhaCarro('#f4f4f1', true) }; ais.push(o); poeAi(o); });
}
function falta(c, extra) { if (estado !== 'dirigindo') return; const f = FALTA[c]; P.faltas.push({ c, s: P.s, t: T, p: [C.x, C.z, C.h, P.lat].map(v => +v.toFixed(2)) }); const n = pontos(); $('faltas').textContent = n; $('faltas').parentNode.classList.toggle('mal', n > 10); if (op.modo === 'treino') { aviso(f[0], `${f[1]} · ${f[2]} ${f[2] > 1 ? 'pontos' : 'ponto'}. ${f[3]}`, 'falta'); som.falta(); } }
const pontos = () => P.faltas.reduce((a, f) => a + FALTA[f.c][2], 0);
function bateu(t) { if (estado !== 'dirigindo' || T - (P.tb || -9) < 2) return; P.tb = T; som.bate(); if (op.modo === 'treino') aviso(t, 'Na prova, o exame seria interrompido aqui. Dê ré ou volte ao trajeto para continuar.', 'falta'); else encerrar(t); P.bat = (P.bat || 0) + 1; }
let tAv; function aviso(a, b, tipo) { const e = $('aviso'); e.className = tipo; $('avT').textContent = a; $('avX').textContent = b; e.hidden = false; document.body.classList.add('comaviso'); clearTimeout(tAv); tAv = setTimeout(() => { e.hidden = true; document.body.classList.remove('comaviso'); }, tipo === 'falta' ? 6500 : 5000); }
function prova(dt) {
  const j = P.l.proj(C.x, C.z, P.s - 14, P.s + 26); if (j.d < 11) { P.s = j.s; P.lat = j.lat; P.des = 0; } else P.des = 1; $('volta').hidden = !P.des;
  const cosd = Math.sin(C.h) * j.ux - Math.cos(C.h) * j.uz, fr = P.s + 1.95 * Math.max(0, cosd), v = Math.abs(C.v), sg = P.R.seg.filter(q => q[0] <= P.s + .1).pop(), fim = P.R.fimS ? P.s > P.R.fimS : P.fim - P.s < 34;
  if (C.seta) { P.setaT += dt; P.setaD = (P.setaD || 0) + v * dt; } else { P.setaT = 0; P.setaD = 0; } if (C.seta !== P.setaL) { P.setaL = C.seta; P.setaT = 0; P.setaD = 0; } if (C.seta === 1) P.setaDir = T;
  if (!P.ini && v > .7) { P.ini = true; if (!C.cinto) falta(167); if (op.rota !== 'V' && C.seta !== -1) falta(196); }
  P.cruz = Math.max(0, P.cruz - dt);
  for (const e of P.ev) {
    if (e.ok || P.des) continue; const d = e.s - fr;
    if (e.t === 'pare' || e.t === 'trem') { if (v < .09 && d > -.7 && d < 5.5) { e.parou = 1; e.tp = (e.tp || 0) + dt; } if (d < -1) { e.ok = 1; if (!e.parou) falta(e.t === 'pare' ? 208 : 212); else if (e.tp < 2.6 && P.rota === 'A' && op.modo === 'treino') aviso('Parada curta', 'Não conta ponto, mas o instrutor orienta contar 3 segundos parado antes de seguir.', 'info'); P.cruz = 7; } }
    else if (e.t === 'sinal') { const c = W.estado(e.i, T); if (v < .09 && d < -.6 && d > -4 && c === 'r' && !e.fx) { e.fx = 1; falta(183); } if (d < -.3) { if (!e.av) { e.av = 1; if (c === 'r') falta(208); if (P.rota === 'A' && op.modo === 'treino' && !P.ev.some(k => k.t === 'curva' && Math.abs(k.no - e.s) < 16) && sg[3] === 'duas' && P.lat < -.4) aviso('Reto é pela faixa da direita', 'A faixa da esquerda é só para virar à esquerda. Não tira ponto aqui, mas na prova siga a seta do chão.', 'info'); } if (d < -5) e.ok = 1; } }
    else if (d < 0) { e.ok = 1; P.cruz = 7; const tarde = !e.dado || T - e.t0 < 6, semS = C.seta !== e.lado || (P.setaT < 1.1 && P.setaD < 9); if (semS && !tarde) falta(196); if ((sg[3] === 'duas' || (P.rota === 'B' && sg[1] && sg[2] > 7 && sg[2] < 8 && sg[3] !== 'service')) && P.lat * e.lado < -.2) { if (!tarde) falta(197); else if (op.modo === 'treino') aviso('Ordem em cima da hora', 'Não conta ponto, porque não deu tempo de mudar de faixa.', 'info'); } P.virou = e; }
  }
  // seta desarma depois da curva
  if (C.seta && C.st * C.seta > .28) P.armou = 1; if (P.armou && Math.abs(C.st) < .07) { P.armou = 0; if (!fim && (P.s - P.s0 < 34 || (P.virou && P.s - P.virou.no < 34))) C.seta = 0; pinta(); }
  // calçada, contramão e velocidade
  if (P.fora > 0 && v > .3) P.tFora += dt; else if (!P.fora) { P.tFora = 0; P.jaF = 0; } if (P.tFora > .35 && !P.jaF) { P.jaF = 1; falta(193); }
  const perto = P.R.turns.some(t => Math.abs(t[0] - P.s) < 11) || fim || P.s - P.s0 < 12 || (cicl && Math.abs(cicl.s - P.s) < 16);
  if (!P.des && cosd < -.4 && C.v > 1 && sg[1] && sg[3] !== 'lote') P.tContra += dt * 1.2; else if (!sg[1] && !perto && !P.des && P.lat < -.5 && v > 1) P.tContra += dt; else P.tContra = 0; if (P.tContra > 1.6 && !P.jaC) { P.jaC = 1; falta(sg[1] ? 1862 : 1861); } if (!P.tContra) P.jaC = 0;
  P.lim = sg[3] === 'primary' || sg[3] === 'secondary' ? 50 : P.rota === 'A' ? 40 : 30; const k = v * 3.6; for (const f of P.faixas) { const em = v < .09 && P.s + 1.95 > f.s - 1.2 && P.s - 1.95 < f.s + 1.2 && Math.abs(cosd) > .7 && !fim; f.t = em ? (f.t || 0) + dt : 0; if (f.t > .8 && !f.ja) { f.ja = 1; falta(183); } } if (k > P.lim + 3) { P.tVel += dt; P.vel = Math.max(P.vel, k / P.lim); } else if (P.vel) { if (P.tVel > .9) falta(P.vel <= 1.2 ? 2181 : P.vel <= 1.5 ? 2182 : 2183); P.vel = P.tVel = 0; }
  for (const p of peds) if (!p.jul && !P.des && fr > p.s - 1.2 && fr < p.s + 4 && v > .5) { if (p.na && p.f === 1) { p.jul = 1; falta(214); } }
  voz.anda(); instrui(fr, fim, v);
  if ((P.rota === 'A' ? fim : P.fim - P.s < 16) && !C.on && C.hb && v < .05) estacionou();
}
function vagaOk() {
  if (P.rota === 'A') { const dv = q => Math.hypot(C.x - q.x, C.z - q.z), g = op.modo === 'prova' ? W.livres.reduce((a, b) => dv(b) < dv(a) ? b : a) : W.vagaA, dx = C.x - g.x, dz = C.z - g.z, a = dx * g.ux + dz * g.uz, b = -dx * g.uz + dz * g.ux, an = Math.abs(Math.sin(C.h) * g.uz + Math.cos(C.h) * g.ux); return { perto: Math.abs(a) < 3.6 && Math.abs(b) < 1.5, bem: Math.abs(a) < .9 && Math.abs(b) < .5 && an < .16 }; }
  const g = W.vagaB, q = P.l.em(g.s), dx = C.x - q.x, dz = C.z - q.z, a = dx * q.ux + dz * q.uz, b = -dx * q.uz + dz * q.ux, an = Math.abs(Math.sin(C.h) * q.uz + Math.cos(C.h) * q.ux); return { perto: Math.abs(a) < 5.5 && b > .5, bem: Math.abs(a) < g.meia - 1.6 && an < .2, guia: 3.5 - b - .83 };
}
function estacionou() { const g = vagaOk(); if (!g.perto) { if (T - P.ult > 6) { P.ult = T; aviso('Ainda não está na vaga', op.modo === 'treino' ? 'Ligue o motor e leve o carro até a vaga marcada.' : 'Ligue o motor e termine de estacionar.', 'info'); } return; } if (!g.bem) falta(1814); if (g.guia > 1) falta(1813); else if (g.guia > .5) falta(1812); if (P.R.fim !== 'frente' && T - (P.setaDir || -99) > 60) falta(196); encerrar(); }
const conta = (e, t) => e.tp < 3 ? `Parado: ${Math.floor(e.tp) + 1}` : t;
// ordem do examinador: sai cedo, com tempo para seta, retrovisor, troca de faixa e curva
const entrouE = g => P.R.turns.some(t => t[1] < 0 && Math.abs(t[0] - g[0]) < 3), naReta = () => { const g = P.R.seg.filter(q => q[0] <= P.s + .1).pop(); return g[3] !== 'duas' || !entrouE(g) || P.s > g[0] + 16; };
const troca = (e) => e && e.lado < 0 && P.R.seg.filter(q => q[0] < e.no - 3).pop()[3] === 'duas';
const textoO = (e, ns) => { const rua = P.rota === 'B' ? P.R.seg.filter(q => q[0] <= e.no + 2).pop()[4] : ''; return e.w[4] || (ns ? 'No semáforo, vire à ' : 'Vire à ') + (e.lado > 0 ? 'direita' : 'esquerda') + (rua ? ', ' + rua : ''); };
const JUNTAS = { 'No entroncamento, entre à esquerda': 1, 'No entroncamento, entre à direita': 1, 'Pare depois da faixa e entre à esquerda no estacionamento': 9, 'Siga para a saída e vire à direita': 1 };
function dado(e, t0) { e.dado = 1; e.t0 = t0; e.sd = P.s; const cs = P.ev.filter(k => k.t === 'curva'), i = cs.indexOf(e), n = e.w && e.w[6] === 'vol2E' ? 1 : JUNTAS[e.w && e.w[4]] || 0; if (e.w && e.w[6]) { const k = P.ev.find(q => q.t === 'sinal' && q.s > e.s); if (k) { k.dado = 1; k.t0 = t0; k.sd = P.s; } } for (let k = 1; k <= n; k++) if (cs[i + k]) { cs[i + k].dado = 1; cs[i + k].t0 = t0; } }
function ordena(fr, fim, v, cur, sin, ns) {
  if (!P.ini || P.des) return;
  if (P.rota === 'B' && !cur && !P.dadoE && P.fim - P.s < Math.max(80, v * 9)) { P.dadoE = 1; fala('estB', 2); } if (fim) return;
  let alvo = cur && (!sin || ns || cur.s < sin.s) ? cur : sin; if (alvo && alvo === sin && sin.dado && cur && cur.no - sin.s < 90 && sin.s - fr < 70) alvo = cur; if (!alvo || alvo.dado) return; const d = (alvo === cur ? cur.no - 6 : sin.s) - fr;
  if (alvo === cur) { if (cur.w[5]) { if (d < 95) { cur.dado = 1; cur.t0 = T; } return; } if (d > (troca(cur) ? Math.max(205, v * 18) : ns ? Math.max(130, v * 13) : Math.max(100, v * 11))) return; const t = textoO(cur, ns); dado(cur, fala(/estacionamento$/.test(t) ? (P.R.fim === 'frente' ? 'fimF' : 'fimR') : cur.w[6] || VOZK[t] || t + '.', 2)); }
  else if (d < (P.rota === 'A' ? Math.max(205, v * 18) : Math.max(110, v * 12))) { sin.dado = 1; sin.t0 = fala('semF', 2); sin.sd = P.s; }
}
// dica falada: uma por vez, sem atropelar a ordem
const diz = (e, k, id) => { if (op.modo !== 'treino' || !e || e['f' + k]) return; if (fala(id, 1)) e['f' + k] = 1; };
function instrui(fr, fim, v) {
  let t = '', d = null, ic = 0, dica = '', muda = 0; const px = P.ev.filter(e => !e.ok && e.s - fr > -3), cs = P.ev.filter(e => !e.ok && e.t === 'curva' && e.no > fr - 3), cur = cs[0], sin = px.find(e => e.t === 'sinal'), pr = px.find(e => e.t !== 'curva'), ns = !!(cur && sin && Math.abs(sin.s - cur.s) < 14);
  ordena(fr, fim, v, cur, sin, ns); const vale = cur && cur.dado && !(sin && !ns && sin.s < cur.s), cedo = e => T > (e.t0 || 0) + .3;
  if (fim) {
    t = P.rota === 'A' ? (P.R.fim === 'frente' ? 'Estacione de frente na vaga livre' : 'Estacione de ré na vaga livre, à direita') : 'Estacione na vaga à direita, entre os carros'; ic = P.R.fim === 'frente' ? 0 : 1; const g = vagaOk(), perto = g.perto && v < .1;
    dica = perto ? 'Puxe o freio de mão e desligue o motor para encerrar.' : P.R.fim === 'frente' ? 'A vaga verde está logo à frente. Entre devagar e centralize.' : P.R.fim === 're' ? 'Seta para a direita. Passe da vaga verde, puxe para a esquerda e entre de ré.' : 'Seta para a direita. Pode ir de frente ou de ré e ajustar quantas vezes quiser.'; if (perto && g.bem) diz(P, 'enc', 'encerra'); else if (P.R.fim === 'frente') diz(P, 'est', 'vagaF'); else if (P.R.fim === 're') diz(P, 'est', 'vagaR');
  } else if (vale) {
    d = Math.max(0, cur.no - 6 - fr); ic = cur.lado; t = textoO(cur, ns); if (cur.w[5]) { if (op.modo === 'treino') { dica = 'Aqui o examinador pode não falar nada. Em frente é contramão: vire à direita.'; diz(cur, 'mudo', 'mudo'); } }
    if (troca(cur) && naReta() && P.lat > -.4 && d < 165 && d > 12 && cedo(cur)) { muda = 1; dica = C.seta !== -1 ? 'Ligue a seta para a esquerda: você vai mudar de faixa.' : P.R.seg.filter(q => q[0] <= P.s + .1).pop()[3] === 'duas' ? 'Olhe o retrovisor. Se estiver livre, passe para a faixa da esquerda.' : 'Seta ligada. Quando a rua abrir em duas faixas, passe para a da esquerda.'; diz(cur, 'muda', 'muda'); }
    else if (C.seta !== ic && d < Math.max(75, v * 8) && cedo(cur)) { dica = `Ligue a seta para a ${ic > 0 ? 'direita' : 'esquerda'}.`; if (!cur.w[5] && d > 14) diz(cur, 'seta', ic > 0 ? 'setaD' : 'setaE'); }
    else if (C.seta === ic && d < Math.max(24, v * 3.4) && d > 3 && v > 1 && !(pr && pr.esp) && (!pr || pr.s > cur.no || (pr.t === 'sinal' && W.estado(pr.i, T) === 'g'))) diz(cur, 'vira', ic > 0 ? 'viraD' : 'viraE');
  } else if (sin && sin.dado) { t = 'No semáforo, siga em frente'; d = Math.max(0, sin.s - fr); const g = P.R.seg.filter(q => q[0] <= P.s + .1).pop(); if (g[3] === 'duas' && cedo(sin) && naReta()) { dica = P.lat < -.4 ? 'Volte para a faixa da direita: a da esquerda só vira à esquerda.' : 'Para seguir em frente, fique na faixa da direita.'; diz(sin, 'reto', 'reto'); } } else t = 'Siga em frente';
  const alvoN = vale ? cs[1] : cs[0]; let px2 = null; if (!fim) { if (alvoN) px2 = [alvoN.lado, (vale ? 'Depois: ' : 'Em ' + Math.round((alvoN.no - fr) / 10) * 10 + ' m: ') + (alvoN.lado > 0 ? 'direita' : 'esquerda')]; else px2 = [0, 'Depois: estacionar']; }
  // parada, trilho, semáforo e faixa: avisa com espaço para frear com calma
  if (!fim && pr && op.modo === 'treino') {
    const e = pr.s - fr, seta1 = dica.startsWith('Ligue') && e > Math.max(26, v * 3.2), lon = Math.max(60, v * 7);
    if (e > -1 && !seta1) {
      if (pr.t === 'pare' && e < lon) { dica = pr.parou ? conta(pr, 'Olhe os dois lados e avance quando estiver livre.') : 'Parada obrigatória à frente: pare antes da linha branca e conte 3 segundos.'; if (!pr.parou) diz(pr, 'av', 'pare'); else if (pr.tp >= 3) diz(pr, 'ok', 'livre'); }
      else if (pr.t === 'trem' && e < lon + 20) { dica = pr.parou ? conta(pr, 'Olhe os dois lados da linha e siga.') : 'Passagem de nível à frente: passe o X, pare antes dos trilhos e conte 3 segundos.'; if (!pr.parou) diz(pr, 'av', 'trem'); else if (pr.tp >= 3) diz(pr, 'ok', 'livre'); }
      else if (pr.t === 'sinal' && e < Math.max(90, v * 8)) { const c = W.estado(pr.i, T); if (c !== 'g') { if (!muda || e < Math.max(26, v * 3.2)) { dica = c === 'y' ? 'Sinal amarelo: prepare para parar antes da linha branca.' : 'Sinal fechado à frente: pare antes da linha branca.'; if (c === 'r' && e > 6) diz(pr, 'av', 'verm'); } if (v < .2 && e < 14) pr.esp = 1; } else if (pr.esp) diz(pr, 'ok', 'verde'); }
    }
  }
  const fecha = pr && pr.t === 'sinal' && W.estado(pr.i, T) !== 'g'; for (const p of peds) if (!fecha && p.f === 1 && p.na && p.s - fr > 0 && p.s - fr < Math.max(45, v * 5)) { dica = 'Pedestre na faixa: pare antes da linha e só siga quando ele subir na calçada.'; diz(p, 'av', 'ped'); } if (cicl && cicl.on && cicl.s - fr > -3 && cicl.s - fr < 36 && !dica) { dica = 'Ciclista à frente: passe com 1,5 m de distância ou espere atrás.'; diz(cicl, 'av', 'cicl'); }
  if (!dica && !fim) { const f = P.faixas.find(f => f.s - fr > 6 && f.s - fr < Math.max(45, v * 5) && !P.R.sig.some(k => Math.abs(f.s - k[0]) < 30)); if (f) { dica = 'Faixa de pedestre à frente: reduza e olhe os dois lados.'; diz(f, 'av', 'faixa'); } }
  const fr2 = ais.find(o => o.fila && !o.sumiu && o.v < 1 && (() => { const x = o.x - C.x, z = o.z - C.z, f = x * Math.sin(C.h) - z * Math.cos(C.h), l = x * Math.cos(C.h) + z * Math.sin(C.h); return (f > 0 && f < 34 && Math.abs(l) < 3) || (!o.r.alvo && P.s > 10 && P.s < 34 && Math.hypot(x, z) < 24); })()); if (fr2 && !fim && op.modo === 'treino') diz(fr2, 'av', fr2.r.alvo ? 'filaP' : 'fila'); if (fr2 && !fim) dica = fr2.r.alvo ? 'Carro no PARE: espere antes da faixa, para não parar em cima dela.' : 'Carro à frente: pare atrás, espere ele sair e pare de novo na linha.';
  if (!dica && v * 3.6 > P.lim) dica = `Reduza: o limite aqui é ${P.lim} km/h.`; if (!dica && op.vinte === 'sim' && P.rota === 'A' && v * 3.6 > 21) dica = 'Seu instrutor pediu até 20 km/h. A placa aqui permite 40.';
  if (!P.ini) { const man = op.cambio !== 'auto', q = [[C.cinto, 'Coloque o cinto'], [C.on, op.cambio === 'assist' ? 'Toque em Motor para ligar' : man ? 'Pise na embreagem e ligue o motor' : 'Toque em Motor para ligar'], [C.seta === -1 || op.rota === 'V', P.rota === 'A' ? 'Ligue a seta para a esquerda: a saída fica desse lado' : 'Ligue a seta para a esquerda'], [C.marcha === 1, op.cambio === 'assist' ? 'Deslize a alavanca para cima e engate a 1ª' : man ? 'Engate a 1ª com a embreagem no fundo' : 'Toque em Frente'], [!C.hb, 'Solte o freio de mão']].find(k => !k[0]); { const id = !q ? (man ? 0 : 'sai') : q[1].startsWith('Coloque') ? 'cinto' : /otor/.test(q[1]) ? (op.cambio === 'manual' ? 'motorM' : 'motor') : q[1].startsWith('Ligue a seta') ? 'setaE' : q[1].startsWith('Solte') ? 'solta' : 0; if (id) diz(P, id, id); } dica = q ? q[1] + '.' : op.cambio === 'assist' ? 'Acelere de leve para sair.' : man ? 'Acelere de leve e toque na embreagem para soltar.' : 'Solte o freio e acelere de leve.'; if (op.rota !== 'V') t = 'Prepare a saída'; ic = 0; d = null; muda = 0; }
  if (muda && op.modo === 'treino') { const ln = Math.max(0, cur.no - 36 - fr); if (ln > 0) { t = 'Passe para a faixa da esquerda'; d = ln; } } $('insT').textContent = t; $('insD').textContent = d === null ? '' : Math.round(d / 5) * 5 + ' m'; $('seta').setAttribute('class', muda && op.modo === 'treino' && t[0] === 'P' ? 'muda' : ic > 0 ? 'dir' : ic < 0 ? 'esq' : 'reto'); { const m = P.ini && px2 && op.rota !== 'V' ? px2 : null; $('prox').hidden = !m; if (m) { const c = m[0] > 0 ? 'dir' : m[0] < 0 ? 'esq' : 'reto'; if ($('seta2').getAttribute('class') !== c) $('seta2').setAttribute('class', c); if ($('proxT').textContent !== m[1]) $('proxT').textContent = m[1]; } } const h = $('dica'), mo = op.modo === 'treino' ? dica : ''; if (h.textContent !== mo) h.textContent = mo; h.hidden = !mo;
  $('kmh').textContent = Math.round(v * 3.6); $('lim').textContent = P.lim || 30; $('lim').classList.toggle('passou', v * 3.6 > P.lim + 3); P.parado = v < .12 ? (P.parado || 0) + 1 / 60 : 0; document.body.classList.toggle('andando', P.ini && C.on && !C.hb && P.parado < .6); document.body.classList.toggle('re', C.marcha < 0 || (fim && P.R.fim !== 'frente')); $('mar').textContent = $('mar2').textContent = nomeM(); const man2 = op.modo === 'treino' && op.cambio !== 'auto' && C.on && P.ini && C.marcha > 0 && !C.troca; $('cUp').classList.toggle('pisca', (man2 && C.marcha < 5 && C.w > 330) || (op.modo === 'treino' && !P.ini && C.on && C.marcha < 1)); $('cDn').classList.toggle('pisca', man2 && C.marcha > 1 && C.w < 112);
}
function encerrar(motivo) {
  estado = 'fim'; document.body.className = ''; som.para(); voz.para(); const n = pontos(), ok = !motivo && n <= 10; fala(ok ? 'passou' : 'nao', 2); $('fim').hidden = false; $('fim').className = 'tela ' + (ok ? 'ok' : 'nao'); $('rT').textContent = motivo ? 'Prova interrompida' : ok ? 'Passou na prova' : 'Não passou desta vez'; $('rP').textContent = n; $('rX').textContent = motivo ? motivo + '. Situação de risco interrompe o exame, sem nota.' : ok ? (n ? 'Dentro do limite de 10 pontos.' : 'Nenhuma falta. Percurso limpo.') : 'O limite é de 10 pontos.';
  $('rR').textContent = P.rota === 'A' && op.rota !== 'V' ? `Percurso: ${NOMEP[P.R.modo]}, ${km(P.R.len)}.` : ''; const g = {}; for (const f of P.faltas) g[f.c] = (g[f.c] || 0) + 1; const u = $('rL'); u.replaceChildren(); for (const c of Object.keys(g).sort((a, b) => FALTA[b][2] * g[b] - FALTA[a][2] * g[a])) { const f = FALTA[c], li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), p = document.createElement('p'); b.textContent = f[0] + (g[c] > 1 ? ` (${g[c]} vezes)` : ''); s.textContent = '+' + f[2] * g[c]; p.textContent = f[3] + ' ' + f[1][0].toUpperCase() + f[1].slice(1) + '.'; li.append(b, s, p); u.append(li); } $('fim').scrollTop = 0; $('deNovo').focus({ preventScroll: true });
}
function voltar() { const s = Math.max(P.s0, P.s - 6), q = P.l.suave(s, P.R.seg.filter(k => k[0] <= s + .1).pop()[2] / 4, 2); Object.assign(C, { x: q.x, z: q.z, h: q.h, v: 0, st: 0 }); IN.tv = null; P.des = 0; }

// ---------- som e voz ----------
const som = { ctx: null, liga() { if (!op.som) return; try { if (!this.ctx) { const c = this.ctx = new (window.AudioContext || webkitAudioContext)(); this.g = c.createGain(); this.g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; this.f = f; this.o = [1, .5, 1.51].map((m, i) => { const o = c.createOscillator(); o.type = i ? 'sawtooth' : 'square'; o.m = m; o.connect(f); o.start(); return o; }); f.connect(this.g); this.g.connect(c.destination); const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = u * .96 + (Math.random() * 2 - 1) * .04; d[i] = u * 6; } const r = c.createBufferSource(); r.buffer = b; r.loop = true; this.rf = c.createBiquadFilter(); this.rf.type = 'bandpass'; this.rf.Q.value = .4; this.rg = c.createGain(); this.rg.gain.value = 0; r.connect(this.rf); this.rf.connect(this.rg); this.rg.connect(c.destination); r.start(); } this.ctx.resume(); } catch (e) { } }, para() { if (this.g) this.g.gain.value = this.rg.gain.value = 0; }, motor() { if (!this.ctx) return; const t = this.ctx.currentTime; this.g.gain.setTargetAtTime(op.som && C.on ? (.025 + IN.ac * .035) * (op.voz && T < voz.ate ? .45 : 1) : 0, t, .08); for (const o of this.o) o.frequency.setTargetAtTime(Math.max(12, C.w * 9.55 / 60 * 2) * o.m, t, .04); this.f.frequency.setTargetAtTime(260 + C.w * 1.4, t, .1); const v = Math.abs(C.v); this.rg.gain.setTargetAtTime(op.som ? Math.min(.22, v * .012) * (1 + (P.fora || 0) * .5) : 0, t, .12); this.rf.frequency.setTargetAtTime(180 + v * 38, t, .12); }, bip(f, d, v = .06, tp = 'sine') { if (!this.ctx || !op.som) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tp; o.frequency.value = f; g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + d); }, falta() { this.bip(330, .25, .09); setTimeout(() => this.bip(220, .4, .09), 160); }, morreu() { this.bip(60, .5, .2, 'triangle'); }, bate() { this.bip(70, .5, .3, 'square'); }, buzina() { this.bip(420, .6, .08, 'square'); this.bip(500, .6, .08, 'square'); } };
// fala gravada em português do Brasil (falas.mp3, trechos em voz.js); a voz do aparelho só entra se for pt-BR e a gravação faltar
const VOZK = {}; for (const k in VOZ) if (VOZ[k].k) VOZK[VOZ[k].k] = k;
// as posições das falas contam a partir do áudio: pula o cabeçalho ID3, se o arquivo tiver um
const semCabeca = (m) => { const b = new Uint8Array(m, 0, 10); return b[0] === 73 && b[1] === 68 && b[2] === 51 ? m.slice(10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9])) : m; };
const voz = { ctx: null, buf: {}, mp3: null, no: null, fila: [], ate: 0, prio: 0,
  liga() { if (!op.voz) return; try { if (!this.ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } this.ctx = new (window.AudioContext || webkitAudioContext)(); this.g = this.ctx.createGain(); this.g.gain.value = 1; this.g.connect(this.ctx.destination); } this.ctx.resume(); } catch (e) { } this.carrega(); },
  carrega() { if (!this.mp3) this.mp3 = fetch('falas.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(semCabeca).catch(() => { this.mp3 = null; return null; }); return this.mp3; },
  async som(id) { if (this.buf[id]) return this.buf[id]; const m = await this.carrega(), k = VOZ[id]; if (!m || !this.ctx) return null; return this.buf[id] = await new Promise((s, n) => this.ctx.decodeAudioData(m.slice(k.o, k.o + k.l), s, n)); },
  async toca(id) { const n = this.vez = (this.vez || 0) + 1, t0 = performance.now(); let b = null; try { b = await this.som(id); } catch (e) { } if (this.vez !== n || performance.now() - t0 > 2500) return; if (!b) return reserva(VOZ[id].t); this.corta(); const o = this.ctx.createBufferSource(); o.buffer = b; o.connect(this.g); o.start(); this.no = o; },
  corta() { try { if (this.no) this.no.stop(); } catch (e) { } this.no = null; },
  para() { this.vez = (this.vez || 0) + 1; this.corta(); this.fila = []; this.ate = 0; this.prio = 0; if (window.speechSynthesis) speechSynthesis.cancel(); },
  anda() { if (this.fila.length && T >= this.ate) { const id = this.fila.shift(); this.prio = 2; this.ate = T + VOZ[id].d + .5; if (op.voz) this.toca(id); } } };
function reserva(t) { if (!window.speechSynthesis) return; try { const v = speechSynthesis.getVoices().find(k => k.lang.replace('_', '-') === 'pt-BR'); if (!v) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.voice = v; u.rate = .95; speechSynthesis.speak(u); } catch (e) { } }
// prio 2 = ordem (interrompe dica, espera outra ordem) e devolve a hora em que termina; prio 1 = dica (só entra no silêncio)
function fala(id, prio) {
  const k = VOZ[id]; if (!k) { if (op.voz) reserva(id); return T + 3; }
  if (T < voz.ate) { if (prio < 2) return 0; if (voz.prio === 2) { voz.fila.push(id); let t = voz.ate; for (const f of voz.fila) t += VOZ[f].d + .5; return t; } }
  voz.prio = prio; voz.ate = T + k.d + (prio === 2 ? .5 : .9); if (op.voz) voz.toca(id); return voz.ate;
}

// ---------- comandos ----------
const ACAO = {
  motor() { if (C.on) { C.on = false; if (op.cambio === 'auto') C.w = 0; } else if (op.cambio === 'manual' && C.marcha && IN.em < .6) { C.v += .5 * Math.sign(C.marcha); aviso('Carro engatado', 'Pise na embreagem ou ponha em ponto morto antes de ligar.', 'info'); } else { C.on = true; C.w = 95; som.bip(90, .5, .12, 'sawtooth'); } },
  cinto() { C.cinto = !C.cinto; som.bip(900, .05); }, freio() { C.hb = !C.hb; som.bip(180, .08, .08, 'square'); },
  setaE() { C.seta = C.seta === -1 ? 0 : -1; P && (P.armou = 0); }, setaD() { C.seta = C.seta === 1 ? 0 : 1; P && (P.armou = 0); },
  frente() { marcha(1); }, re() { marcha(-1); }, sobe() { marcha(C.marcha + 1); }, desce() { marcha(C.marcha - 1); }, volta() { voltar(); }, pausa() { pausa(); }, buz() { som.buzina(); },
};
function marcha(n) {
  if (op.cambio === 'auto') n = n > C.marcha ? 1 : -1; n = lim(n, -1, 5); if (n === C.marcha) return;
  if (op.cambio === 'assist') { if (C.on && Math.abs(C.v) * (n < 0 ? RE : REL[n]) * DIF / RAIO > 560) { aviso('Rápido demais para essa marcha', 'Freie um pouco antes de reduzir.', 'info'); return; } if (n) C.troca = .4; } else if (op.cambio === 'manual' && n && IN.em < .6 && C.on) { aviso('Pise na embreagem', 'Toque em Embreagem antes de trocar a marcha.', 'info'); som.bip(120, .2, .1, 'sawtooth'); return; }
  if (n < 0 && C.v > .5 || n > 0 && C.v < -.5) { aviso('Pare antes de trocar', 'Para mudar entre frente e ré, o carro precisa estar parado.', 'info'); return; } C.marcha = n; som.bip(240, .05, .07, 'square');
}
function pinta() { $('bFrente').setAttribute('aria-pressed', C.marcha > 0); $('bRe').setAttribute('aria-pressed', C.marcha < 0); const p = T * 1.5 % 1 < .5; $('bE').classList.toggle('on', C.seta < 0 && p); $('bD').classList.toggle('on', C.seta > 0 && p); $('bM').setAttribute('aria-pressed', C.on); $('bC').setAttribute('aria-pressed', C.cinto); $('bF').setAttribute('aria-pressed', C.hb); }
function pausa() { if (estado === 'dirigindo') { estado = 'pausa'; $('pausa').hidden = false; som.para(); voz.para(); $('segue').focus(); } else if (estado === 'pausa') { estado = 'dirigindo'; $('pausa').hidden = true; } }
const tec = {}, mapaT = { KeyI: 'motor', KeyB: 'cinto', Space: 'freio', KeyQ: 'setaE', KeyE: 'setaD', KeyR: 'sobe', KeyF: 'desce', Backspace: 'volta', KeyP: 'pausa', Escape: 'pausa', KeyH: 'buz' };
addEventListener('keydown', e => { if (estado === 'menu' || estado === 'fim' || estado === 'aula') return; if (/^Arrow|Space|Backspace/.test(e.code)) e.preventDefault(); if (e.repeat) return; tec[e.code] = 1; if (mapaT[e.code] && (estado === 'dirigindo' || mapaT[e.code] === 'pausa')) { ACAO[mapaT[e.code]](); pinta(); } });
addEventListener('keyup', e => { tec[e.code] = 0; }); addEventListener('blur', () => { for (const k in tec) tec[k] = 0; });
document.querySelectorAll('[data-a]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); if (estado === 'dirigindo') { ACAO[b.dataset.a](); pinta(); } }); b.addEventListener('keydown', e => { if (e.code === 'Enter') { ACAO[b.dataset.a](); pinta(); } }); b.tabIndex = -1; });
const ped = {}; let embT = false;
{ // pedais: um polegar só, deslizando entre freio e acelerador
  const z = $('peds'), fr = $('pFr'), ac = $('pAc'), ids = new Map(), poe = () => { ped.fr = ped.ac = 0; for (const [k, v] of ids.values()) ped[k] = Math.max(ped[k], v); fr.style.setProperty('--f', ped.fr); ac.style.setProperty('--f', ped.ac); };
  const m = e => { const a = ac.getBoundingClientRect(), k = e.clientX < a.left - 4 ? 'fr' : 'ac', r = (k === 'fr' ? fr : ac).getBoundingClientRect(), t = lim(1 - (e.clientY - r.top) / r.height, 0, 1); ids.set(e.pointerId, [k, k === 'fr' ? lim(.22 + t * .95, .22, 1) : lim(.16 + t * 1.0, .16, 1)]); poe(); };
  z.addEventListener('pointerdown', e => { e.preventDefault(); z.setPointerCapture(e.pointerId); m(e); }); z.addEventListener('pointermove', e => { if (ids.has(e.pointerId)) m(e); }); const s = e => { ids.delete(e.pointerId); poe(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, s); }
{ // alavanca: deslizar para cima ou para baixo troca uma marcha
  const c = $('cx'), m = $('mar2'); let id = null, y = 0, fez = 0; c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture(e.pointerId); id = e.pointerId; y = e.clientY; fez = 0; });
  c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = e.clientY - y; m.style.setProperty('--d', lim(d, -34, 34) + 'px'); if (Math.abs(d) > (fez ? 46 : 20) && estado === 'dirigindo') { ACAO[d < 0 ? 'sobe' : 'desce'](); pinta(); fez = 1; y = e.clientY; } });
  const s = () => { id = null; m.style.setProperty('--d', '0px'); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, s); }
$('bEmb').addEventListener('pointerdown', e => { e.preventDefault(); if (estado === 'dirigindo') embT = !embT; });
// volante no toque: suave no centro, mais rápido no fim, e mais firme com o carro rápido. Aceita arrastar para os lados ou girar o dedo em volta dele
const VOL = { leve: .78, normal: 1, firme: 1.4 }, ganhoV = (tv, v) => (.5 + 1.256 * Math.abs(tv)) / (lim(innerWidth * .075, 56, 84) * (VOL[op.volante] || 1) * (1 + .03 * v + .016 * v * v));
let volR = null; function gira(dx, dy, px, py) {
  let d = dx; if (volR) {
    const rx = px - volR.x, ry = py - volR.y, R = Math.hypot(rx, ry) || 1; volR.ax += dx; volR.ay += dy; if (!volR.modo && Math.hypot(volR.ax, volR.ay) > 9) volR.modo = R > volR.r * .5 && Math.abs(volR.ay) > Math.abs(volR.ax) * 1.3 ? 'giro' : 'lado';
    if (volR.modo === 'giro') d = (dy * rx - dx * ry) / R; else if (Math.abs(dy) > Math.abs(dx) && R > volR.r * .5) d += dy * rx / R;
  }
  const n = Math.max(1, Math.ceil(Math.abs(d) / 4)); for (let i = 0; i < n; i++) IN.tv = lim(IN.tv + d / n * ganhoV(IN.tv, Math.abs(C.v)), -1, 1);
}
{ // volante: um polegar
  const v = $('zonaV'); let id = null, x = 0, y = 0; v.addEventListener('pointerdown', e => { e.preventDefault(); v.setPointerCapture(e.pointerId); id = e.pointerId; x = e.clientX; y = e.clientY; IN.tv = C.st; const r = $('vol').getBoundingClientRect(); volR = r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width * .4, ax: 0, ay: 0 } : null; }); v.addEventListener('pointermove', e => { if (e.pointerId !== id) return; gira(e.clientX - x, e.clientY - y, e.clientX, e.clientY); x = e.clientX; y = e.clientY; }); const s = () => { id = null; IN.tv = null; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) v.addEventListener(n, s); }
// embreagem assistida: mede o giro e solta o pé sozinha; nunca deixa o motor morrer
function assistida(dt) {
  C.troca = Math.max(0, (C.troca || 0) - dt); const roda = Math.abs(C.v * (C.marcha < 0 ? RE : REL[C.marcha]) * DIF / RAIO); let al = 0;
  if (!C.on || !C.marcha || C.troca > .22) al = 1; else if (roda < 105 && (IN.fr > .06 || C.hb)) al = 1; else if (roda < 105) al = .78 - .55 * Math.pow(lim((C.w - 70) / 60, 0, 1), .7);
  if (C.troca > 0) IN.ac *= .2; IN.em += lim(al - IN.em, -dt * (roda < 105 ? 6 : 3.2), dt * 12);
}
for (const [i, d] of [['oT', 2]]) { const b = $(i); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); IN.ob = d; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => IN.ob = 0); }
{ const t = $('tela3d'); let id = null, x, y; t.addEventListener('pointerdown', e => { if (estado !== 'dirigindo') return; id = e.pointerId; x = e.clientX; y = e.clientY; t.setPointerCapture(id); }); t.addEventListener('pointermove', e => { if (e.pointerId !== id) return; IN.livre = lim(IN.livre + (e.clientX - x) * .010, -2.4, 2.4); IN.livreY = lim(IN.livreY - (e.clientY - y) * .003, -.6, .4); x = e.clientX; y = e.clientY; }); const s = () => id = null; t.addEventListener('pointerup', s); t.addEventListener('pointercancel', s); IN.preso = () => id !== null; }
function comandos(dt) {
  const k = (...a) => a.some(c => tec[c]), sv = (at, al, su, de) => at + lim(al - at, -de * dt, su * dt); IN.dir = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0); IN.ac = sv(IN.ac, Math.max(k('KeyW', 'ArrowUp') ? 1 : 0, ped.ac || 0), 1.5, 5); IN.fr = sv(IN.fr, Math.max(k('KeyS', 'ArrowDown') ? 1 : 0, ped.fr || 0), 2.2, 6);
  if (op.cambio === 'assist') assistida(dt); else { const em = Math.max(k('ShiftLeft', 'ShiftRight') ? 1 : 0, embT ? 1 : 0); IN.em = em > IN.em ? sv(IN.em, em, 7, 1) : sv(IN.em, em, 1, IN.em > .8 ? 2.2 : IN.em > .25 ? .42 : 2); $('bEmb').classList.toggle('on', embT); $('bEmb').style.setProperty('--e', IN.em); const tx = embT ? 'no fundo: toque para soltar' : IN.em > .12 ? 'soltando devagar' : 'tocar para pisar'; if ($('embTx').textContent !== tx) $('embTx').textContent = tx; } $('emN').style.width = (1 - IN.em) * 100 + '%';
  const o = IN.ob || (k('KeyZ') ? -1 : k('KeyX') ? 1 : k('KeyC') ? 2 : 0), al = o === 2 ? 2.75 : o * 1.05; if (!IN.preso()) { IN.livre -= IN.livre * Math.min(1, dt * 2.2); IN.livreY -= IN.livreY * Math.min(1, dt * 2.2); } IN.olhar += (al - IN.olhar) * Math.min(1, dt * 9);
}

// ---------- desenho ----------
// encaixe na tela: TL é a parte da página que se vê de verdade. No link, o jogo roda dentro de outra página, e a barra do navegador pode cobrir um pedaço
const TL = { x: 0, y: 0, w: innerWidth, h: innerHeight, corte: [0, 0, 0, 0] };
function mede() {
  const r = document.documentElement, q = $('mede'), W0 = q.clientWidth || innerWidth, H0 = q.clientHeight || innerHeight, [a, b, c, d] = TL.corte, L = Math.max(screen.width, screen.height), l = Math.min(screen.width, screen.height), poeV = (k, v) => v ? r.style.setProperty(k, v) : r.style.removeProperty(k);
  TL.x = d; TL.y = a; TL.w = W0 - b - d; TL.h = H0 - a - c; ['--ct', '--cr', '--cb', '--cl'].forEach((k, i) => poeV(k, TL.corte[i] ? TL.corte[i] + 'px' : '')); poeV('--vh', a + c ? TL.h / 100 + 'px' : '');
  // iPhone com recorte na tela, página de ponta a ponta e navegador que não informa a margem: afasta os controles da borda
  poeV('--rec', /iPhone/.test(navigator.userAgent) && W0 > H0 && L > l * 2 && W0 >= L - 1 && !parseFloat(getComputedStyle(q).paddingLeft) ? '44px' : ''); r.classList.toggle('b330', TL.h <= 330); r.classList.toggle('b345', TL.h <= 345);
}
let olho; function olha() {
  if (!toque || window.top === window || !window.IntersectionObserver) return; if (olho) olho.disconnect();
  olho = new IntersectionObserver(es => { const e = es[es.length - 1], a = e.boundingClientRect, i = e.intersectionRect; if (document.hidden || i.width < a.width * .5 || i.height < a.height * .5) return; const c = [i.top - a.top, a.right - i.right, a.bottom - i.bottom, i.left - a.left].map(v => v < 3 ? 0 : Math.round(v)); if (c.some((v, k) => Math.abs(v - TL.corte[k]) > 2)) { TL.corte = c; tamanho(); } }, { threshold: [.5, .6, .7, .8, .85, .9, .93, .96, .98, .99, 1] }); olho.observe($('mede'));
}
// ao girar, o Safari avisa antes de terminar: confere de novo logo depois
function ajusta() { tamanho(); olha(); for (const t of [120, 400, 1000]) setTimeout(() => { const q = $('mede'); if (q.clientWidth - TL.corte[1] - TL.corte[3] !== TL.w || q.clientHeight - TL.corte[0] - TL.corte[2] !== TL.h) tamanho(); olha(); }, t); }
let mir = 0; function tamanho() { mede(); const w = TL.w, h = TL.h; rend.setPixelRatio(dpr); rend.setSize(w, h, false); const a = w / h, fv = a > 1.25 ? 60 : a > .8 ? 68 : 80; for (const c of [cam, camC]) { c.aspect = a; c.fov = fv; c.updateProjectionMatrix(); } const th = Math.tan(fv * Math.PI / 360) * a; for (const e of espelhos) { const z = -.03 - e.z; e.k.position.x = e.n === 'c' ? Math.min(e.x, -.36 + th * z * (toque ? .42 : .55)) : e.n === 'e' ? Math.max(e.x, -.36 - th * z + .1) : Math.min(e.x, -.36 + th * z - .1); if (a < 1) { e.k.position.y = e.n === 'c' ? 1.39 : 1.06; e.k.scale.setScalar(e.n === 'c' ? .9 : .72); } else { e.k.position.y = e.y + (toque && e.n !== 'c' ? .135 : 0); e.k.scale.setScalar(1); } } }
const eY = new THREE.Euler(0, 0, 0, 'YXZ'), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), vA = new THREE.Vector3();
// longe do carro: peças pequenas somem e os carros usam um modelo mais leve
const cEc = new THREE.Vector3(), vEc = new THREE.Vector3(); let nEc = 0;
function economiza() {
  if (nEc++ % 10) return; cena.traverse(k => {
    if (!k.isMesh || !k.frustumCulled) return; const u = k.userData; if (u.r === undefined) { if (!k.geometry.boundingSphere) k.geometry.computeBoundingSphere(); u.r = k.geometry.boundingSphere.radius; u.c = k.geometry.boundingSphere.center.clone(); }
    if (u.r > 4) return; const d = cEc.copy(u.c).applyMatrix4(k.matrixWorld).distanceTo(vEc.set(C.x, 1, C.z)); if (u.g) { const g = u.g[d > (k.geometry === u.g[0] ? 40 : 36) ? 1 : 0]; if (k.geometry !== g) k.geometry = g; }
    k.layers.set(d < (k.material === sombraM ? 90 : u.r < .9 ? 190 : u.r < 1.6 ? 230 : 340) ? 0 : 5);
  });
}
// ---------- caminho: linha no chão e mapa pequeno (só no treino) ----------
const lado = (s) => { if (P.rota === 'B') { const g = W.vagaB; if (s > g.s - g.meia - 15) return .6; } const g = P.R.seg.filter(q => q[0] <= s + .1).pop() || P.R.seg[0]; if (g[3] === 'lote') return g[2] === 6 && s > 10 ? 1.3 : 0; if (g[3] === 'duas') { const f = P.R.seg.find(q => q[0] > g[0] + 1), c = P.R.turns.find(t => f && Math.abs(t[0] - f[0]) < 6); if (!c || c[1] > 0) return 2; if (entrouE(g)) return -2; const k = lim((s - g[0] - 7) / 34, 0, 1); return 2 - 4 * k * k * (3 - 2 * k); } return g[1] ? (g[3] === 'primary' || g[3] === 'secondary' ? 1.7 : 1.2) : g[2] / 4; };
let trilha = null, NT = 44; function fazTrilha() {
  const g = new THREE.BufferGeometry(), n = NT + 1, uv = new Float32Array(n * 4), co = new Float32Array(n * 8), ix = []; for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0], i * 4); if (i < NT) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const f = Math.min(1, i / 5) * Math.min(1, (NT - i) / 14); co.set([1, 1, 1, f, 1, 1, 1, f], i * 8); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 4)); g.setIndex(ix);
  const t = textura(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = 'rgba(40,190,255,.42)'; c.fillRect(6, 0, 52, 64); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(14, 44); c.lineTo(32, 22); c.lineTo(50, 44); c.stroke(); }); t.wrapT = THREE.RepeatWrapping;
  trilha = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })); trilha.frustumCulled = false; trilha.renderOrder = 2; cena.add(trilha);
}
function pintaTrilha() {
  if (!trilha) fazTrilha(); const on = trilha.visible = op.linha === 'sim' && op.modo === 'treino' && estado !== 'menu' && !P.des; if (!on) return; const p = trilha.geometry.attributes.position.array, u = trilha.geometry.attributes.uv.array, fim = P.rota === 'A' ? P.R.len - (P.R.fim === 're' ? 1 : .4) : P.fim, s0 = P.s + 3.2;
  for (let i = 0; i <= NT; i++) { const s = Math.min(fim, s0 + i * .9); let o = 0; for (const d of [-6, -3, 0, 3, 6]) o += lado(lim(s + d, 0, fim)) / 5; const q = P.l.suave(s, o, 2.6), y = W.altura(q.x, q.z) + .045, w = .55; p.set([q.x + q.uz * w, y, q.z - q.ux * w, q.x - q.uz * w, y, q.z + q.ux * w], i * 6); u[i * 4 + 1] = u[i * 4 + 3] = s / 2.4; }
  trilha.geometry.attributes.position.needsUpdate = trilha.geometry.attributes.uv.needsUpdate = true;
}
let miniB = null, miniT = 0; function pintaMini() {
  if (op.mapa !== 'sim' || op.modo !== 'treino' || estado === 'menu' || T - miniT < .16 && T > miniT) return; miniT = T; const c = $('mini'), g = c.getContext('2d'), E = 1.4;
  if (!miniB) { miniB = document.createElement('canvas'); miniB.width = 980 * E; miniB.height = 820 * E; const b = miniB.getContext('2d'); b.setTransform(E, 0, 0, E, 390 * E, 320 * E); const cam = (r) => { for (let i = 0; i < r.length; i += 2) b[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]); b.closePath(); }; b.fillStyle = '#2d4a3a'; b.fillRect(-390, -320, 980, 820); b.fillStyle = '#4d86a0'; b.beginPath(); cam(D.real.lago); b.fill(); b.fillStyle = '#5a6a62'; for (const k of D.blds) { b.beginPath(); cam(k.slice(1)); b.fill(); } b.fillStyle = '#aab4b0'; for (const p of D.roads) { b.beginPath(); p.forEach(cam); b.fill('evenodd'); } }
  const z = P.rota === 'A' ? 1.25 : 1.0, W2 = c.width / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2d4a3a'; g.fillRect(0, 0, c.width, c.height); g.translate(W2, c.height * .66); g.rotate(-C.h); g.scale(z, z); g.translate(-C.x, -C.z); g.drawImage(miniB, -390, -320, 980, 820);
  const tr = (a, b, cr, w) => { g.strokeStyle = cr; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let s = a; ; s = Math.min(b, s + 4)) { const q = P.l.em(s); g[s === a ? 'moveTo' : 'lineTo'](q.x, q.z); if (s >= b) break; } g.stroke(); }; const f = Math.min(P.fim, P.l.len); tr(P.s, Math.min(f, P.s + 230), '#0d3324', 9); tr(P.s, Math.min(f, P.s + 230), '#29beff', 6); for (const e of P.ev) if (!e.ok && e.t !== 'curva' && e.s > P.s && e.s < P.s + 200) { const q = P.l.em(e.s); g.fillStyle = e.t === 'sinal' ? '#ffc72c' : '#e32219'; g.beginPath(); g.arc(q.x, q.z, 5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); }
  if (f - P.s < 200) { const q = P.l.em(f); g.fillStyle = '#28d17c'; g.beginPath(); g.arc(q.x, q.z, 6, 0, 7); g.fill(); }
  g.setTransform(1, 0, 0, 1, W2, c.height * .66); g.fillStyle = '#fff'; g.strokeStyle = '#0d1a13'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(13, 14); g.lineTo(0, 7); g.lineTo(-13, 14); g.closePath(); g.stroke(); g.fill();
}
function desenha() {
  if (estado === 'aula') { if (trilha) trilha.visible = false; if (aula.desenha()) return; }
  if (estado === 'aula') { } else if (estado !== 'menu') { pintaTrilha(); pintaMini(); } else if (trilha) trilha.visible = false;
  if (estado !== 'menu') economiza(); W.mata.ordena(cam.position.x, cam.position.z); W.perto(cam.position.x, cam.position.z);
  eY.set(C.pit, -C.h, -C.rol); qA.setFromEuler(eY); const ol = IN.olhar - IN.livre; eY.set(-.075 + IN.livreY, -ol, 0); qB.setFromEuler(eY); if (estado === 'menu') { W.ceu.position.set(C.x, 0, C.z); rend.setRenderTarget(null); rend.clear(); rend.render(cena, cam); return; } camC.position.set(-.36 + (Math.abs(ol) > 2 ? .22 : 0), 1.2, .02); camC.quaternion.copy(qB); cam.position.copy(vA.copy(camC.position).applyQuaternion(qA)).add(vA.set(C.x, C.y, C.z)); cam.quaternion.copy(qA).multiply(qB); W.ceu.position.set(C.x, 0, C.z);
  if (alta) { sol.position.set(C.x + SOL.x * 85, SOL.y * 85, C.z + SOL.z * 85); sol.target.position.set(C.x, 0, C.z); sol.target.updateMatrixWorld(); }
  const sa = rend.shadowMap.autoUpdate; mir++; const ms = estado === 'menu' || (leve && mir % 2) ? [] : alta ? espelhos : [espelhos[(leve ? mir >> 1 : mir) % 3]]; rend.outputEncoding = THREE.LinearEncoding; for (const e of ms) { eY.set(e.pit, Math.PI + e.yaw, 0); qB.setFromEuler(eY); e.cam.quaternion.copy(qA).multiply(qB); e.cam.position.copy(vA.set(e.cx, e.cy, e.cz).applyQuaternion(qA)).add(vA.set(C.x, C.y, C.z)); rend.setRenderTarget(e.rt); rend.clear(); rend.render(cena, e.cam); rend.shadowMap.autoUpdate = false; } rend.shadowMap.autoUpdate = sa; rend.setRenderTarget(null); rend.outputEncoding = THREE.sRGBEncoding;
  rend.clear(); rend.render(cena, cam); if (estado !== 'menu') { sombraAgora += (W.sombra(C.x, C.z) - sombraAgora) * .12; luzCab[0].intensity = .95 - .3 * sombraAgora; luzCab[1].intensity = 1.5 * (1 - .85 * sombraAgora); matCab.envMapIntensity = .55 - .3 * sombraAgora; volante.giro.rotation.z = -C.st * 7.2; rend.clearDepth(); rend.render(cabine, camC); }
}
let leve = false, ult = 0, qd = 0, lento = 0, nq = 0; function quadro(t) {
  requestAnimationFrame(quadro); const bruto = (t - ult) / 1000; ult = t; const dt = lim(bruto, .001, estado === 'aula' ? .6 : .05); passo(dt);
  if (estado === 'dirigindo' || estado === 'aula') { nq++; lento += bruto; if (nq === 90) { const m = lento / 90; if (m > .036 && dpr > .75) { dpr = Math.max(.75, dpr * .82); if (alta && dpr < 1) { alta = false; sol.castShadow = false; } tamanho(); } else if (m > .036 && !leve) { leve = true; W.capim.geometry.instanceCount >>= 1; cena.fog.far = 600; cam.far = 1600; }  nq = lento = 0; } }
  desenha();
}
function passo(dt) {
  if (estado !== 'pausa') T += dt; U.tempo.value = T % 600; W.luzes(T);
  if (estado === 'dirigindo') { comandos(dt); fisica(dt); if (estado === 'dirigindo') { transito(dt); pessoas(dt); prova(dt); } som.motor(); const pis = Math.floor(T * 3); if (pis !== qd) { qd = pis; if (C.seta) som.bip(pis % 2 ? 1300 : 1000, .03, .05, 'square'); pinta(); } if (painel) desenhaPainel(); $('vol').style.setProperty('--g', C.st * 200 + 'deg'); }
  else if (estado === 'aula') aula.passo(dt);
  else if (estado === 'menu') { const a = T * .035 + 2.2, x = -165, z = -80; const q = 118; cam.position.set(x + Math.sin(a) * q, 34, z + Math.cos(a) * q); cam.lookAt(x, 0, z); C.x = x; C.z = z; }
  if (trem && estado !== 'aula') { trem.s += dt * 14; if (trem.s > trem.l.len + 400) trem.s = 0; trem.ks.forEach((k, i) => { const s = trem.s - i * 17; k.visible = s > 0 && s < trem.l.len; const q = trem.l.suave(s, 0, 6); k.position.set(q.x, .3 + W.altura(q.x, q.z), q.z); k.rotation.y = -q.h; }); }
}

async function iniciar() {
  try {
    const r = await fetch('mapa.json'); if (!r.ok) throw new Error('mapa'); D = await r.json(); fazPercursos(); $('carga').textContent = 'Montando as ruas da Maraponga'; await new Promise(k => setTimeout(k, 30)); if (document.fonts) { try { await Promise.race([document.fonts.load('700 40px Overpass'), new Promise(k => setTimeout(k, 1500))]); } catch (e) { } }
    rend = new THREE.WebGLRenderer({ canvas: $('tela3d'), antialias: true, powerPreference: 'high-performance' }); rend.autoClear = false; rend.outputEncoding = THREE.sRGBEncoding; rend.shadowMap.enabled = alta; rend.shadowMap.type = THREE.PCFSoftShadowMap; cena = new THREE.Scene(); cena.fog = new THREE.Fog(0, 90, 900); cena.fog.color.copy(cor('#b3bcc8')); cena.background = cor('#a9b0bc'); rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.12; await carregaTexturas(p => $('carga').textContent = 'Carregando texturas ' + Math.round(p * 100) + '%'); preparaReflexo(rend);
    cena.add(new THREE.HemisphereLight('#c3d6ea', '#8f8068', .95)); sol = new THREE.DirectionalLight('#ffe7c2', 1.75); sol.position.copy(SOL).multiplyScalar(85); if (alta) { sol.castShadow = true; const s = sol.shadow; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 190 }); s.bias = -.0012; s.normalBias = .06; } cena.add(sol, sol.target); cam = new THREE.PerspectiveCamera(60, 1, .4, 1700);
    W = montarMundo(D, cena, alta); fazTransito(); fazCabine(); { const l = W.trilhos.sort((a, b) => b.len - a.len)[0]; if (l) { const m = new Malha(); m.caixa(0, .4, 0, 2.7, 3, 16.4, cor('#eef0f0')); m.caixa(0, 1.7, 0, 2.74, .9, 14.6, cor('#22313a')); m.caixa(0, .75, 0, 2.75, .3, 16.45, cor('#1d8a4e')); const g = m.fim(); trem = { l, s: 0, ks: [0, 1, 2, 3].map(() => { const k = new THREE.Mesh(g, W.matCor); cena.add(k); return k; }) }; } }
    ajusta(); addEventListener('resize', ajusta); addEventListener('orientationchange', ajusta); if (window.visualViewport) visualViewport.addEventListener('resize', ajusta); if (toque && window.top !== window) setInterval(olha, 2000); document.addEventListener('gesturestart', e => e.preventDefault()); $('carrega').hidden = true; $('menu').hidden = false; if (op.voz) voz.carrega(); P = { s: 0, parados: [] }; requestAnimationFrame(t => { ult = t; quadro(t); });
  } catch (e) { console.error(e); $('carga').textContent = window.WebGLRenderingContext ? 'Não foi possível abrir o mapa. Recarregue a página.' : 'Este navegador não abre gráficos 3D. Tente outro navegador.'; }
}
$('ir').onclick = () => comecar(); $('deNovo').onclick = () => comecar(); $('segue').onclick = () => pausa(); $('sai').onclick = () => { $('pausa').hidden = true; encerraMenu(); }; $('aoMenu').onclick = () => encerraMenu(); $('volta').onclick = () => voltar(); $('bP').onclick = () => pausa();
// escolha do percurso: desenho feito dos próprios dados do jogo
function fazPercursos() {
  const ls = m => { const v = D.patio.V.find(v => v.modo === m && v.fim === 'frente'), l = new Linha(v.p), t = v.turns.find(t => t[6]); l.meio = t ? t[0] : 0; return l; };
  const tr = (l, a, b, o) => { let d = ''; for (let s = a; ; s = Math.min(b, s + 5)) { const q = l.suave(s, o, 6); d += (d ? 'L' : 'M') + q.x.toFixed(0) + ' ' + q.z.toFixed(0); if (s >= b) return d; } }, base = ['curto', 'trem', 'liga'].map(m => { const l = ls(m); return tr(l, 95, l.len - 95, 0); }).join('');
  // setinhas do sentido; a segunda volta sai do outro lado da via, em branco
  const ponta = (l, s, o) => { const q = l.suave(s, o, 6), p = (a, b) => (q.x + q.ux * a - q.uz * b).toFixed(1) + ' ' + (q.z + q.uz * a + q.ux * b).toFixed(1); return `M${p(-9, -11)}L${p(7, 0)}L${p(-9, 11)}`; }, traco = (l, a, b, o, c) => { let f = ''; const n = Math.max(1, Math.round((b - a) / 150)); for (let i = 0; i < n; i++) f += ponta(l, a + (b - a) * (i + .5) / n, o); return `<path class="r ${c}" d="${tr(l, a, b, o)}"/><path class="p ${c}" d="${f}"/>`; };
  for (const b of document.querySelectorAll('#percs button')) { const m = b.dataset.v, l = m !== 'sorteio' && ls(m); b.querySelector('svg').innerHTML = `<path class="b" d="${base}"/>` + (!l ? '<text x="-187" y="-85">?</text>' : l.meio ? traco(l, l.meio, l.len - 95, -7, 'v2') + traco(l, 95, l.meio, 7, '') : traco(l, 95, l.len - 95, 6, '')); }
  const st = () => { $('percursos').hidden = op.rota !== 'A'; $('qualP').textContent = op.traj === 'sorteio' ? 'sorteado a cada vez' : NOMEP[op.traj] || ''; }; for (const b of document.querySelectorAll('[data-g=traj],[data-g=rota]')) b.addEventListener('click', st); st();
}
function encerraMenu() { estado = 'menu'; document.body.className = ''; som.para(); voz.para(); $('fim').hidden = true; $('menu').hidden = false; $('aviso').hidden = true; for (const p of peds) cena.remove(p.k); peds = []; if (cicl) { cena.remove(cicl.k); cicl = null; } }
for (const k of ['som', 'voz']) { const b = $('b_' + k), p = () => b.setAttribute('aria-pressed', op[k]); b.onclick = () => { op[k] = !op[k]; guarda(); p(); if (k === 'voz') op.voz ? voz.liga() : voz.para(); }; p(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && estado === 'dirigindo') pausa(); });

iniciar();
// celular por link: tela cheia deitada quando o navegador permite (o iPhone pode recusar, e o jogo segue igual)
for (const b of ['ir', 'assistir']) $(b).addEventListener('click', () => {
  if (!matchMedia('(pointer:coarse)').matches) return;
  try { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f || document.fullscreenElement) return;
    Promise.resolve(f.call(e)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { }); } catch (e) { }
});
// celular: dirigindo ou na aula, o toque não abre lupa, seleção nem menu de copiar (o iPhone mostra a lupa em dois toques seguidos, mesmo com texto não selecionável). Botões que funcionam por clique ficam de fora
if (toque) {
  // só no iPhone e no iPad: no Android isso mudaria a resposta do volante, e lá não há lupa
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) document.addEventListener('touchstart', e => { const t = e.target; if (e.cancelable && t.closest && (estado === 'dirigindo' ? !t.closest('#bP,#volta,.tela,a') : estado === 'aula' && !t.closest('button,#aulaB,#aulaF,#aulaL,.tela,a'))) e.preventDefault(); }, { passive: false });
  for (const n of ['selectstart', 'dragstart', 'contextmenu']) document.addEventListener(n, e => { if (!(e.target.closest && e.target.closest('a'))) e.preventDefault(); });
}
// som volta depois de ligação ou troca de aba
for (const n of ['pointerup', 'touchend']) addEventListener(n, () => { const q = voz.ctx; if (q && op.voz && q.state !== 'running') q.resume().catch(() => { }); const c = som.ctx; if (c && c.state !== 'running' && estado === 'dirigindo') c.resume().catch(() => { }); });
// se o celular liberar a memória do 3D, avisa em vez de ficar com a tela preta
$('tela3d').addEventListener('webglcontextlost', e => { e.preventDefault(); if (estado === 'dirigindo') pausa(); $('pausa').hidden = true; $('carga').textContent = 'O celular liberou a memória do jogo. Recarregue a página para continuar.'; $('carrega').hidden = false; });
