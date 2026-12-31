// Aparência: texturas (Poly Haven, CC0), luz e sombra desenhadas no mapa, vegetação, carros e cabine.
const SOL = (() => { const e = 48.3 * Math.PI / 180; return new T3.Vector3(-.83 * Math.cos(e), Math.sin(e), .556 * Math.cos(e)).normalize(); })();
const X = {}, U = { tempo: { value: 0 }, longe: { value: 1 }, sombraC: { value: 0 } };
async function carregaTexturas(aviso) {
  const L = new T3.TextureLoader(), l = [['asfalto', 1], ['trinca', 1], ['grama', 1], ['areia', 1], ['calcada', 1], ['reboco', 1], ['telha', 1], ['metal', 1], ['solo'], ['ceu'], ['arvores', 0, 'webp'], ['capim', 0, 'webp']]; let n = 0;
  await Promise.all(l.map(async ([k, rep, e]) => { const arq = k + '.' + (e || (k === 'solo' ? 'png' : 'jpg')); let t; try { t = await L.loadAsync(arq); } catch (x) { const b = await createImageBitmap(await (await fetch(arq)).blob()), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); t = new T3.CanvasTexture(c); } if (k !== 'solo') t.encoding = T3.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = k === 'reboco' ? 2 : 6; } X[k] = t; aviso(++n / l.length); }));
  X.solo.generateMipmaps = false; X.solo.minFilter = T3.LinearFilter; X.ceu.wrapS = T3.RepeatWrapping; X.ceu.generateMipmaps = false; X.ceu.minFilter = T3.LinearFilter; X.arvores.anisotropy = 4;
  const d = new Uint8Array(128 * 128 * 4); for (let i = 0; i < d.length; i++) d[i] = rnd() * 256; const r = X.ruido = new T3.DataTexture(d, 128, 128, T3.RGBAFormat); r.wrapS = r.wrapT = T3.RepeatWrapping; r.magFilter = T3.LinearFilter; r.minFilter = T3.LinearMipmapLinearFilter; r.generateMipmaps = true; r.needsUpdate = true;
}

// ---- mapa de luz: vermelho = sombra do sol, verde = sujeira de borda, azul = trilha de pneu ----
const LZ = { x: -390, z: -320, w: 1000, h: 840, e: 2 };
function mapaDeLuz(D, alturas) {
  const { e } = LZ, c = document.createElement('canvas'); c.width = LZ.w * e; c.height = LZ.h * e; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(e, 0, 0, e, -LZ.x * e, -LZ.z * e); g.lineCap = g.lineJoin = 'round';
  const cam = (r) => { for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]); g.closePath(); };
  g.globalCompositeOperation = 'lighter';
  for (const w of [2.2, 1.3, .6]) { g.strokeStyle = 'rgb(0,52,0)'; g.lineWidth = w; for (const p of D.roads) { g.beginPath(); p.forEach(cam); g.stroke(); } g.lineWidth = w * 1.1; for (const b of D.blds) { g.beginPath(); cam(b.slice(1)); g.stroke(); } }
  g.strokeStyle = 'rgb(0,0,90)'; g.lineWidth = .55; for (const k of D.edges) { const l = new Linha(k.slice(4)); if (l.len < 8) continue; for (const o of [-1, 1]) for (const r of [-.75, .75]) { g.beginPath(); for (let s = 0; s <= l.len; s += 4) { const q = l.suave(s, o * k[1] / 4 + r); g[s ? 'lineTo' : 'moveTo'](q.x, q.z); } g.stroke(); } }
  g.globalCompositeOperation = 'lighten'; g.fillStyle = 'rgb(255,0,0)'; const vx = -SOL.x / SOL.y, vz = -SOL.z / SOL.y;
  D.blds.forEach((b, n) => { const h = alturas[n], p = b.slice(1), dx = vx * h, dz = vz * h; g.beginPath(); cam(p); g.fill(); for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; g.beginPath(); cam([p[i], p[i + 1], p[j], p[j + 1], p[j] + dx, p[j + 1] + dz, p[i] + dx, p[i + 1] + dz]); g.fill(); } });
  for (const c of D.real.cob) { const [ax, az, bx, bz, w, hh] = c, L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2, dx = vx * hh, dz = vz * hh; g.beginPath(); cam([ax + nx + dx, az + nz + dz, bx + nx + dx, bz + nz + dz, bx - nx + dx, bz - nz + dz, ax - nx + dx, az - nz + dz]); g.fill(); }
  for (const f of D.fences.concat(D.real.muro)) for (let i = 0; i + 3 < f.length; i += 2) { g.beginPath(); cam([f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 2] + vx * 2, f[i + 3] + vz * 2, f[i] + vx * 2, f[i + 1] + vz * 2]); g.fill(); }
  // árvores: a própria silhueta, deitada no chão no sentido oposto ao sol
  const im = X.arvores.image, cw = im.width / 4, k = document.createElement('canvas'); k.width = 1024; k.height = 768; const q = k.getContext('2d'); q.drawImage(im, 0, 0, 1024, 768); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgb(225,0,0)'; q.fillRect(0, 0, 1024, 768);
  const L = Math.hypot(vx, vz), ux = vx / L, uz = vz / L; for (const a of ARV.lista) { if (a.baixa) continue; g.save(); g.transform(-uz * a.S, ux * a.S, -vx * a.S, -vz * a.S, a.x, a.z); for (let i = 0; i < 3; i++) g.drawImage(k, a.c % 4 * 256, (a.c >> 2) * 256, 256, 256, -.5, -1, 1, 1); g.restore(); }
  const d = g.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4]; const W = c.width, H = c.height;
  X.luz = new T3.CanvasTexture(c); X.luz.flipY = false; X.luz.anisotropy = 4;
  return (x, z) => { const i = Math.floor((x - LZ.x) * e), j = Math.floor((z - LZ.z) * e); return i < 0 || j < 0 || i >= W || j >= H ? 0 : m[j * W + i] / 255; };
}

// ---- chão ----
const GLSL_CHAO = `
varying vec3 vMundo,vCam; uniform sampler2D tA, tB, tR, tL, tS;
vec3 lin(vec3 c){ return c*(c*(c*0.305306+0.682171)+0.012523); }
float rd(vec2 p){ return texture2D(tR,p/4100.).r*.5+texture2D(tR,p/1300.+.37).g*.3+texture2D(tR,p/330.+.71).b*.2; }
vec3 luzM(){ vec2 p=(vMundo.xz-vec2(${LZ.x}.,${LZ.z}.))/vec2(${LZ.w}.,${LZ.h}.); vec2 k=step(vec2(0.),p)*step(p,vec2(1.)); return texture2D(tL,p).rgb*k.x*k.y; }
`;
const CORPO = {
  asfalto: `vec3 a=texture2D(tA,w/3.4).rgb, b=texture2D(tB,w.yx/7.3).rgb; float m=smoothstep(.60,.70,n+.02)*.75; vec3 c=mix(mix(a,vec3(dot(a,vec3(.33))),.5)*1.06,b,m)*(.80+.34*n2); c*=mix(1.,.86,lz.b*.9); c=mix(c,vec3(.60,.53,.43)*(.7+.6*a.r),clamp((lz.g*1.15-.2+(n2-.5)*.9+(a.r-.45)*.5)*step(.02,lz.g),0.,.78)); diffuseColor.rgb*=lin(c*vec3(.955,.995,1.04))*.68;`,
  terra: `vec3 so=texture2D(tS,vec2((w.x+475.5)/840.,1.-(w.y+420.)/840.)).rgb; float v=so.r; float m=smoothstep(.36,.60,v*vV.x+vV.y+(n-.5)*.95+(n2-.5)*.5); vec3 a=texture2D(tA,w/2.7).rgb, b=texture2D(tB,w/3.9).rgb; float la=dot(a,vec3(.33)), lb=dot(b,vec3(.33)); float s1=smoothstep(.25,.75,so.g+(n2-.5)*.6), c1=smoothstep(.30,.60,so.b+(n-.5)*.5);
    vec3 seco=mix(vec3(.76,.555,.39),vec3(.62,.515,.34),smoothstep(.3,.7,n2))*(.38+.78*lb), terra=vec3(.66,.42,.30)*(.45+.80*lb), conc=vec3(.66,.655,.63)*(.62+.6*lb); vec3 c=mix(mix(seco,terra,s1),conc,c1)*(.82+.36*n);
    vec3 viva=mix(vec3(.56,.58,.31),vec3(.33,.45,.21),clamp(v*1.3+n2-.75,0.,1.))*(.30+1.15*la)*(.70+.5*n); c=mix(c,viva,m); float fz=smoothstep(380.,520.,max(abs(w.x+55.),abs(w.y))); c=mix(c,mix(vec3(.34,.40,.25),vec3(.56,.46,.36),smoothstep(.4,.6,n)),fz*.85); diffuseColor.rgb*=lin(c)*.92;`,
  calcada: `vec3 a=texture2D(tA,w/2.1).rgb; vec3 c=a*(.72+.5*n2); c=mix(c,vec3(.52,.45,.36),clamp(lz.g*.6+(n-.5)*.9,0.,.4)); diffuseColor.rgb*=lin(c)*.8;`,
  tinta: `float g=texture2D(tR,w/5.).g*.6+texture2D(tR,w/1.9).r*.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17),smoothstep(.62,.80,g)*.75+.10); diffuseColor.rgb*=.86+.2*n2;`,
};
function matChao(tipo, a, b, o) {
  const m = new T3.MeshLambertMaterial(Object.assign({ vertexColors: true, side: T3.DoubleSide }, o));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tA: { value: a || X.asfalto }, tB: { value: b || X.asfalto }, tR: { value: X.ruido }, tL: { value: X.luz }, tS: { value: X.solo } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo,vCam;' + (tipo === 'terra' ? 'attribute vec2 mist; varying vec2 vV;' : '')).replace('#include <project_vertex>', '#include <project_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz; vCam=-(viewMatrix[3].xyz*mat3(viewMatrix));' + (tipo === 'terra' ? 'vV=mist;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (tipo === 'terra' ? 'varying vec2 vV;' : '') + GLSL_CHAO)
      .replace('#include <map_fragment>', `${tipo === 'tinta' ? '#include <map_fragment>' : ''}\nvec2 w=vMundo.xz; float n=rd(w*18.), n2=rd(w*61.+300.); vec3 lz=luzM(); ${CORPO[tipo]}`)
      .replace('#include <aomap_fragment>', `reflectedLight.directDiffuse*=1.-lz.r*.94; reflectedLight.indirectDiffuse*=1.-lz.r*.16-lz.g*.12;`)
      .replace('#include <tonemapping_fragment>', tipo === 'asfalto' || tipo === 'tinta' ? `{ vec3 vd=normalize(vCam-vMundo); float f=pow(1.-max(vd.y,0.),7.); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.50,.55,.62),f*.30*(1.-lz.r*.7)); }\n#include <tonemapping_fragment>` : '#include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => 'chao-' + tipo; return m;
}

// ---- vegetação: imagens de modelos 3D detalhados, viradas para a câmera ----
// células: 0-1 copa miúda (nim, oiti), 2 copa rasa, 3-4 copa aberta, 5 coqueiro, 6-7 leve (leguminosas), 8 mangueira, 9 castanhola, 10 carnaúba, 11 cajueiro
const ARV = { lista: [], frac: [.70, .70, .49, .757, .757, .89, .77, .77, .80, .877, .923, .638],
  larg: [0.75, 0.74, 0.86, 0.97, 0.91, 0.71, 0.63, 0.94, 0.99, 0.98, 0.42, 0.95], alto: [0.71, 0.71, 0.5, 0.76, 0.77, 0.9, 0.78, 0.78, 0.81, 0.89, 0.93, 0.65] };   // recorte da imagem: só a parte com folha é desenhada
function sorteiaArvores(D) {   // [x, z, altura, célula, tipo]: 0 copa medida, 1 mata de altura aproximada, 2 moita
  for (let i = 0; i < D.trees.length; i += 5) {
    const [x, z, h0, c, k] = D.trees.slice(i, i + 5), h = k === 0 ? Math.max(2.8, h0 * .96) : h0, S = h / ARV.frac[c], f = rnd() < .5 ? -1 : 1;
    if (k === 2) ARV.lista.push({ x, z, h, c, S: S * 1.25, y: -S * .36, f, t: .84 + rnd() * .34, baixa: 1 }); else ARV.lista.push({ x, z, h, c, S, y: k ? -S * .06 : 0, f, t: (k ? .74 : .82) + rnd() * .3 });
  }
}
function placasVivas(l, tex, nx, ny, some, sombra, corte) {
  const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('uv', new T3.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(l.length * 4), b = new Float32Array(l.length * 4); l.forEach((o, i) => { a.set([o.x, o.y || 0, o.z, o.S], i * 4); b.set([o.c % nx, ny - 1 - Math.floor(o.c / nx), o.f, o.t * (sombra ? 1 - .5 * sombra(o.x, o.z) : 1)], i * 4); });
  const w = new Float32Array(l.length * 3); l.forEach((o, i) => w.set(corte ? [ARV.larg[o.c], ARV.alto[o.c], o.baixa ? 1 : 0] : [1, 1, 0], i * 3)); g.setAttribute('iR', new T3.InstancedBufferAttribute(w, 3));
  g.setAttribute('iP', new T3.InstancedBufferAttribute(a, 4)); g.setAttribute('iC', new T3.InstancedBufferAttribute(b, 4)); g.instanceCount = l.length;
  const m = new T3.MeshBasicMaterial({ map: tex, side: T3.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.tempo = U.tempo; s.uniforms.longe = U.longe;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iP,iC; attribute vec3 iR; uniform float tempo,longe; varying float vT;')
      .replace('#include <uv_vertex>', `vUv=(vec2(.5+(uv.x-.5)*iC.z*iR.x,uv.y*iR.y*.996+.002)+iC.xy)/vec2(${nx}.,${ny}.);`)
      .replace('#include <begin_vertex>', `vec3 cP=-(viewMatrix[3].xyz*mat3(viewMatrix)); vec2 dd=cP.xz-iP.xz; float ds=length(dd); dd/=max(ds,.01); float S=iP.w*${some ? `smoothstep(${some.toFixed(1)}*min(longe,2.2),${(some * .6).toFixed(1)}*min(longe,2.2),ds)` : '(iR.z>.5?smoothstep(150.*longe,105.*longe,ds):1.)'}; vec3 transformed=iP.xyz+vec3(dd.y,0.,-dd.x)*(position.x*iR.x*S+sin(tempo*1.3+iP.x*.7+iP.z)*.012*S*position.y*position.y)+vec3(0.,position.y*iR.y*S,0.); vT=iC.w*mix(.74,1.1,.5+.5*dot(dd,normalize(vec2(${SOL.x.toFixed(3)},${SOL.z.toFixed(3)}))));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT;').replace('#include <map_fragment>', `#include <map_fragment>\n{ vec2 px=fwidth(vUv)*vec2(textureSize(map,0)); float ld=max(0.,log2(max(px.x,px.y))); float al=diffuseColor.a*(1.+ld*.3); float cv=clamp((al-.42)/max(fwidth(al),.02)+.5,0.,1.); if(cv<.5&&al<.36) discard; diffuseColor=vec4(diffuseColor.rgb*vT,cv); }`);
  };
  m.customProgramCacheKey = () => 'viva-' + nx + some; const k = new T3.Mesh(g, m); k.frustumCulled = false;
  // as mais próximas primeiro: o que fica escondido atrás delas não gasta desenho
  if (corte) k.ordena = (x, z) => { if (Math.hypot(x - k.ox, z - k.oz) < 9) return; k.ox = x; k.oz = z; const n = l.length, d = new Float32Array(n), id = new Uint16Array(n); for (let i = 0; i < n; i++) { d[i] = (l[i].x - x) ** 2 + (l[i].z - z) ** 2; id[i] = i; } id.sort((p, q) => d[p] - d[q]);
    for (const [nm, src, t] of [['iP', a, 4], ['iC', b, 4], ['iR', w, 3]]) { const at = g.attributes[nm], o = at.array === src ? (at.array = new Float32Array(src)) : at.array; for (let i = 0; i < n; i++) for (let j = 0; j < t; j++) o[i * t + j] = src[id[i] * t + j]; at.needsUpdate = true; } };
  k.ox = 1e6; k.oz = 0; return k;
}
function capinzal(D, M) {   // capim alto do brejo ao lado do lago, só onde dá para ver da pista
  const brejo = D.real.capim.map(p => p), noBrejo = (x, z) => brejo.some(p => { let d = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) d = !d; return d; });
    // capim e arbustos perto do trajeto, onde o satélite mostra verde
  const c = document.createElement('canvas'), im = X.solo.image; c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, ver = (x, z) => { const i = Math.floor((x + 475.5) / 840 * c.width), j = Math.floor((z + 420) / 840 * c.height); return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4] / 255; };
  const l = [], v = D.patio.V[0], li = new Linha(v.p), vi = D.patio.V.map(k => new Linha(k.p)); const ja = new Set();
  for (const q of vi) for (let s = 0; s < q.len; s += 1.1) { const p = q.em(s), key = Math.round(p.x) + ',' + Math.round(p.z); if (ja.has(key)) continue; ja.add(key); for (let k = 0; k < 7; k++) { const o = (rnd() < .5 ? -1 : 1) * (3.2 + Math.pow(rnd(), 1.7) * 34), x = p.x - p.uz * o + rnd() * 2, z = p.z + p.ux * o + rnd() * 2, ve = ver(x, z); if (rnd() > ve * 1.25 - .1 || M.solo(x, z) !== 0) continue; const br = noBrejo(x, z); if (br) { for (let q = 0; q < 4; q++) { const bx = x + rnd() * 2.6 - 1.3, bz = z + rnd() * 2.6 - 1.3; if (M.solo(bx, bz) !== 0) continue; l.push({ x: bx, z: bz, y: -.1, S: 1.0 + rnd() * .8, c: rnd() < .5 ? 0 : 1, f: rnd() < .5 ? -1 : 1, t: 1.35 + rnd() * .5 }); } continue; } const r = rnd(), a = ve > .8 && Math.abs(o) > 6; l.push({ x, z, y: -.1, S: r > .965 ? 1.5 + rnd() : (a ? .75 : .42) + rnd() * .5, c: r > .965 ? 2 : r > .9 ? 3 : r > .45 ? 0 : 1, f: rnd() < .5 ? -1 : 1, t: (r > .965 ? .72 : 1.15) + rnd() * (r > .965 ? .2 : .45) }); } }
  // beira do lago: tufos soltos, sem cercar a água
  M.lago.forEach((p, i) => { for (let k = 0; k < 3; k++) { if (rnd() < .35) continue; const q = M.lago[(i + 1) % M.lago.length], t = rnd(), e = rnd() * 1.6, a = q[0] - p[0], b = q[1] - p[1], z = Math.hypot(a, b) || 1; let x = p[0] + a * t + b / z * e, y = p[1] + b * t - a / z * e; if (M.dentroLago(x, y)) { x -= 2 * b / z * e; y += 2 * a / z * e; } l.push({ x, z: y, y: -.1, S: .6 + rnd() * .9, c: rnd() < .5 ? 0 : 1, f: rnd() < .5 ? -1 : 1, t: 1.1 + rnd() * .5 }); } });
  for (const o of l) o.y += M.altura(o.x, o.z); return l.filter(o => !M.dentroLago(o.x, o.z));
}

// ---- carros ----
let matCarro;
function preparaReflexo(rend) {   // reflexo do céu na lataria e nos vidros
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#6d6a60'; g.fillRect(0, 0, 512, 256); g.drawImage(X.ceu.image, 0, 0, 512, 132); const k = g.createLinearGradient(0, 118, 0, 150); k.addColorStop(0, 'rgba(70,84,62,0)'); k.addColorStop(.35, 'rgba(62,74,54,.95)'); k.addColorStop(1, 'rgba(96,94,88,1)'); g.fillStyle = k; g.fillRect(0, 118, 512, 138);
  const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.mapping = T3.EquirectangularReflectionMapping; const p = new T3.PMREMGenerator(rend); X.reflexo = p.fromEquirectangular(t).texture; p.dispose(); matCarro = matBrilho();
}
function matBrilho(extra, grao) {   // atributo "bri": 0 fosco, 1 pintura, 2 vidro, 3 metal
  const m = new T3.MeshStandardMaterial(Object.assign({ vertexColors: true, envMap: X.reflexo, envMapIntensity: .8, side: T3.DoubleSide }, extra));
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bri; varying float vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bri;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vB<.5?.82:vB<1.5?.24:vB<2.5?.06:.34;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vB<1.5?0.:vB<2.5?.55:.85;');
    if (grao) { s.uniforms.tG = { value: X.ruido }; s.vertexShader = s.vertexShader.replace('varying float vB;', 'varying float vB; varying vec3 vO,vNo;').replace('vB=bri;', 'vB=bri; vO=position; vNo=normal;');
      s.fragmentShader = s.fragmentShader.replace('varying float vB;', 'varying float vB; varying vec3 vO,vNo; uniform sampler2D tG;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vB<.5){ vec3 an=abs(vNo); vec2 gp=an.y>an.x&&an.y>an.z?vO.xz:an.x>an.z?vO.zy:vO.xy; vec3 gt=texture2D(tG,gp*4.6).rgb+texture2D(tG,gp.yx*2.3+.31).rgb-1.; normal=normalize(normal+gt*.2); diffuseColor.rgb*=1.+gt.r*.15; }'); } };
  m.customProgramCacheKey = () => 'brilho' + !!grao; return m;
}
class MalhaB extends Malha {   // malha com brilho por peça e superfícies em grade com normal suave
  constructor() { super(); this.b = []; this.br = 0; }
  em(b) { while (this.b.length < this.p.length / 3) this.b.push(this.br); this.br = b; return this; }
  grade(P, pinta, fecha) {   // P[i][j] = [x,y,z]; pinta(i,j) devolve [cor, brilho]
    const I = P.length, J = P[0].length, N = P.map(l => l.map(() => new T3.Vector3())), v = (i, j) => new T3.Vector3(...P[i][j]), T = [];
    for (let i = 0; i < I - 1; i++) for (let j = 0; j < J - 1; j++) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1), n = new T3.Vector3().crossVectors(c.clone().sub(a), d.clone().sub(b)); for (const [p, q] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) N[p][q].add(n); T.push([i, j]); }
    N.forEach(l => l.forEach(n => n.normalize())); for (const [i, j] of T) { const r = pinta(i, j); if (!r) continue; this.em(r[1]); for (const [p, q] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { this.p.push(...P[p][q]); this.n.push(N[p][q].x, N[p][q].y, N[p][q].z); this.c.push(r[0].r, r[0].g, r[0].b); this.u.push(0, 0); } }
  }
  fim() { this.em(0); const g = super.fim(); g.setAttribute('bri', new T3.Float32BufferAttribute(this.b, 1)); return g; }
}
const suaviza = (l, n) => { const r = []; for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; r.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } r.push(l[l.length - 1]); return r; };
const cacheCarro = {};
function modeloCarro(c, autoescola, leve) {
  const ch = c + !!autoescola + !!leve; if (cacheCarro[ch]) return cacheCarro[ch]; const m = new MalhaB(), corpo = cor(c), pr = cor('#101214'), vid = cor('#0b1114'), am = cor('#f2bd00');
  // parte de baixo: nariz, capô, laterais e traseira
  const E = suaviza([[-1.96, .56, .27, .56], [-1.9, .71, .22, .67], [-1.72, .79, .2, .755], [-1.38, .828, .19, .84], [-.98, .842, .19, .905], [-.3, .848, .19, .925], [.6, .848, .19, .945], [1.3, .838, .19, .965], [1.68, .81, .2, .965], [1.87, .75, .24, .92], [1.95, .66, .3, .78]], leve ? 1 : 3);
  const S = E.map(([z, w, a, b]) => { const H = b - a, q = [[.0, 0], [.8, 0], [.95, .1], [.995, .34], [1, .5], [.985, .72], [.955, .86], [.88, .965], [.72, 1], [.36, 1.035], [0, 1.045]]; return [...q.map(([x, y]) => [x * w, a + y * H, z]), ...q.slice(0, -1).reverse().map(([x, y]) => [-x * w, a + y * H, z])]; });
  m.grade(S, (i, j) => { const y = Math.min(j, 19 - j); return y < 2 ? [pr, 0] : autoescola && (y === 3 || y === 4) && E[i][0] > -1.6 && E[i][0] < 1.6 ? [am, 1] : [corpo, 1]; });
  for (const s of [S[0], S[S.length - 1]]) { const z = s[0][2]; m.em(1); for (let j = 1; j < 10; j++) { const k = 20 - j, a = s[j], b = s[j + 1], d = s[k], e = s[k - 1] || s[k]; m.quad(a, b, e, d, [0, 0, Math.sign(z)], corpo); } }
  // cabine: para-brisa, teto, vidros e colunas
  const G = suaviza([[-1.02, .915, .70], [-.62, 1.2, .655], [-.26, 1.405, .62], [.25, 1.47, .61], [.85, 1.455, .60], [1.28, 1.385, .585], [1.56, 1.2, .61], [1.8, .965, .66]], leve ? 2 : 4), base = (z) => .925 + (z + .3) * .02;
  const R = G.map(([z, t, w]) => { const b = Math.min(base(z), t - .004), H = t - b, q = [[w * .55 + .36, 0], [w * .7 + .225, H * .32], [w * .86 + .095, H * .7], [w, H * .9], [w * .86, H * .975], [w * .5, H], [0, H * 1.012]]; return [...q.map(([x, y]) => [x, b + y, z]), ...q.slice(0, -1).reverse().map(([x, y]) => [-x, b + y, z])]; });
  m.grade(R, (i, j) => { const y = Math.min(j, 11 - j), z = (G[i][0] + G[i + 1][0]) / 2, lad = y < 3; if (lad) return z < -.8 || z > 1.42 || (z > .3 && z < .42) || (z > 1.12 && z < 1.2) ? [z > .2 && z < .5 ? pr : corpo, 1] : [vid, 2]; return (z < -.3 || z > 1.33) && y > 3 ? [vid, 2] : [corpo, 1]; });
  // rodas
  const pn = new T3.TorusGeometry(.235, .075, leve ? 5 : 10, leve ? 12 : 22), di = new T3.CylinderGeometry(.2, .2, .1, leve ? 10 : 20), ar = new T3.CylinderGeometry(.35, .35, .04, leve ? 12 : 24);
  for (const x of [-1, 1]) for (const z of [-1.24, 1.24]) { m.em(0); m.geo(ar.clone(), cor('#050607'), mat4(x * .822, .31, z, 0, 0, Math.PI / 2)); m.geo(pn.clone(), pr, mat4(x * .79, .305, z, 0, Math.PI / 2)); m.em(3); m.geo(di.clone(), cor('#33373a'), mat4(x * .79, .305, z, 0, 0, Math.PI / 2)); for (let k = 0; k < 5; k++) m.geo(new T3.BoxGeometry(.025, .2, .05), cor('#c3c7ca'), mat4(x * .85, .305, z).multiply(new T3.Matrix4().makeRotationX(k * 1.2566)).multiply(mat4(0, .1, 0))); m.geo(new T3.CylinderGeometry(.045, .045, .03, 12), cor('#c3c7ca'), mat4(x * .855, .305, z, 0, 0, Math.PI / 2)); }
  // faróis, lanternas, grade, placas, retrovisores e maçanetas
  const esf = (x, y, z, a, b, d, col, br) => { m.em(br); m.geo(new T3.SphereGeometry(1, leve ? 7 : 14, leve ? 5 : 10), col, new T3.Matrix4().makeTranslation(x, y, z).multiply(new T3.Matrix4().makeScale(a, b, d))); };
  for (const s of [-1, 1]) { esf(s * .6, .66, -1.76, .17, .07, .16, cor('#dfe6ea'), 2); m.em(1); m.geo(caixaR(.12, .2, .05, .03, .012), cor('#7d0a10'), mat4(s * .70, .80, 1.90, 0, s * .62)); m.geo(caixaR(.085, .05, .05, .015, .006), cor('#d8d4cf'), mat4(s * .705, .80, 1.905, 0, s * .62)); esf(s * .92, .985, -.62, .085, .065, .05, corpo, 1); m.em(2); m.geo(new T3.PlaneGeometry(.13, .09), cor('#8fa3ad'), mat4(s * .92, .985, -.568)); m.em(0); for (const z of [-.72, .36, 1.12]) m.caixa(s * .846, .3, z, .008, .62, .012, pr); m.em(3); for (const z of [.2, 1.0]) m.caixa(s * .853, .8, z, .02, .025, .13, cor(c)); }
  m.em(0); m.caixa(0, .32, -1.93, .95, .13, .05, pr); m.caixa(0, .52, -1.955, .62, .07, .03, pr); m.caixa(0, .27, 1.93, 1.0, .1, .05, pr); m.em(1); m.caixa(0, .4, -1.975, .4, .12, .015, cor('#e9e9e6')); m.caixa(0, .62, 1.945, .4, .12, .03, cor('#e9e9e6')); m.em(0); m.caixa(0, .5, 1.94, 1.2, .012, .03, pr); m.caixa(0, .90, 1.915, 1.0, .010, .03, pr); m.em(3); m.caixa(0, .72, 1.95, .34, .02, .02, cor('#aeb3b6'));
  if (autoescola) { m.em(1); m.caixa(0, 1.475, .3, .74, .17, .15, am); m.em(0); m.caixa(0, 1.525, .222, .6, .07, .004, pr); m.caixa(0, 1.525, .378, .6, .07, .004, pr); }
  return cacheCarro[ch] = m.fim();
}
const cachePessoa = {};
function modeloPessoa(camisa, calca, pele, fase = -1, longo = false) {   // fase 0 a 7 = passo da caminhada; -1 = parado
  const ch = [camisa, calca, pele, fase, longo].join(); if (cachePessoa[ch]) return cachePessoa[ch];
  const m = new MalhaB(), cc = cor(camisa), cl = cor(calca), pl = cor(pele), cb = cor('#1d1512'), sp = cor('#2b2724'), F = fase < 0 ? 0 : fase / 8 * Math.PI * 2, V = T3.Vector3;
  // anéis [x, y, z, raio lateral, raio frente/trás]
  const tubo = (l, c, n = 12) => m.grade(l.map(([x, y, z, a, b]) => { const q = []; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; q.push([x + Math.cos(t) * a, y, z + Math.sin(t) * b]); } return q; }), (i, j) => [typeof c === 'function' ? c(i, j) : c, 0]);
  const membro = (p, r, c) => { const d = new V().subVectors(p[p.length - 1], p[0]).normalize(), ex = new V(1, 0, 0), ez = new V().crossVectors(ex, d).normalize(); m.grade(p.map((q, i) => { const l = []; for (let k = 0; k <= 9; k++) { const t = k / 9 * Math.PI * 2; l.push([q.x + Math.cos(t) * r[i] * ex.x + Math.sin(t) * r[i] * ez.x, q.y + Math.sin(t) * r[i] * ez.y, q.z + Math.sin(t) * r[i] * ez.z]); } return l; }), (i) => [Array.isArray(c) ? c[i] : c, 0]); };
  const mix = (a, b, t) => a.clone().lerp(b, t);
  for (const s of [-1, 1]) {
    const f = F + (s > 0 ? Math.PI : 0), a = fase < 0 ? s * .03 : .44 * Math.sin(f), k = fase < 0 ? .03 : .12 + .75 * Math.max(0, Math.cos(f + .35)), b = a - k, qd = new V(s * .088, .92, 0), jo = qd.clone().add(new V(0, -.43 * Math.cos(a), -.43 * Math.sin(a))), to = jo.clone().add(new V(0, -.41 * Math.cos(b), -.41 * Math.sin(b)));
    membro([qd, mix(qd, jo, .35), mix(qd, jo, .8), jo, mix(jo, to, .3), mix(jo, to, .75), to], [.094, .088, .066, .06, .062, .05, .047], cl);
    const pe = (d, h, w) => [to.x, to.y + h, to.z + d, w]; m.grade([[.078, -.03, .002], [.074, -.03, .024], [.06, -.03, .036], [0, -.03, .04], [-.1, -.045, .046], [-.17, -.055, .036], [-.19, -.06, .01]].map(([d, h, w]) => { const l = [], [x, y, z] = pe(d, h, w); for (let q = 0; q <= 8; q++) { const t = q / 8 * Math.PI * 2; l.push([x + Math.cos(t) * w, y + Math.sin(t) * (d < -.05 ? .025 : .042), z]); } return l; }), () => [sp, 0]);
    const g = fase < 0 ? .02 : -.38 * Math.sin(f), co = fase < 0 ? .12 : .35, om = new V(s * .195, 1.41, .005), cv = om.clone().add(new V(s * .045, -.28 * Math.cos(g), -.28 * Math.sin(g))), ma = cv.clone().add(new V(s * .005, -.25 * Math.cos(g + co), -.25 * Math.sin(g + co))), pt = mix(cv, ma, 1.36);
    membro([mix(om, cv, -.12), om, mix(om, cv, .3), mix(om, cv, .72), mix(om, cv, .73), cv, mix(cv, ma, .35), ma, mix(ma, pt, .5), pt], [.02, .052, .056, .054, .042, .039, .04, .027, .04, .012], [cc, cc, cc, cc, pl, pl, pl, pl, pl]);
  }
  tubo([[0, .83, 0, .06, .06], [0, .86, .005, .155, .1], [0, .93, .01, .172, .118], [0, .99, .005, .16, .11]], cl);
  tubo([[0, .945, .008, .178, .124], [0, 1.0, .004, .168, .116], [0, 1.1, 0, .155, .107], [0, 1.22, -.004, .168, .116], [0, 1.33, 0, .186, .115], [0, 1.41, .005, .187, .092], [0, 1.45, .01, .125, .075], [0, 1.475, .012, .062, .058]], cc, 16);
  tubo([[0, 1.45, .012, .052, .054], [0, 1.53, .006, .05, .054], [0, 1.545, -.012, .05, .066], [0, 1.575, -.008, .064, .082], [0, 1.63, -.002, .074, .093], [0, 1.68, 0, .075, .094], [0, 1.73, .004, .064, .08], [0, 1.765, .006, .03, .04], [0, 1.772, .006, .002, .002]], pl, 16);
  tubo([...(longo ? [[0, 1.38, .085, .06, .02], [0, 1.4, .078, .085, .034], [0, 1.5, .055, .09, .056], [0, 1.58, .036, .087, .072]] : [[0, 1.535, .03, .05, .046], [0, 1.57, .024, .076, .062]]), [0, 1.63, .024, .084, .084], [0, 1.69, .014, .085, .094], [0, 1.745, .008, .072, .09], [0, 1.785, .008, .036, .046], [0, 1.793, .008, .002, .002]], cb, 16);
  m.geo(new T3.SphereGeometry(.013, 6, 5), pl, mat4(0, 1.632, -.098)); for (const s of [-1, 1]) m.geo(new T3.SphereGeometry(.018, 6, 5), pl, mat4(s * .076, 1.64, .004));
  return cachePessoa[ch] = m.fim();
}

// ---- cabine do carro da prova ----
const formaR = (w, h, r) => { const s = new T3.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
const caixaR = (w, h, p, r, b = .004) => { const g = new T3.ExtrudeGeometry(formaR(w - 2 * b, h - 2 * b, r), { depth: p, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -p - b); return g; };
function pecasCabine(cabine) {
  const m = new MalhaB(), e = cor('#2a2c2e'), e2 = cor('#17191b'), cl = cor('#a7a298'), lata = cor('#eef0f0'), pr = cor('#0b0c0d'), g = (geo, c, x, y, z, a = 0, b = 0, d = 0) => m.geo(geo, c, mat4(x, y, z, a, b, d));
  // painel: perfil curvo de porta a porta
  const pf = suaviza([[-1.06, .872], [-.9, .905], [-.74, .915], [-.635, .902], [-.585, .868], [-.575, .81], [-.6, .73], [-.655, .66], [-.72, .56], [-.8, .44]], 4), xs = []; for (let i = 0; i <= 14; i++) xs.push(-.8 + i * 1.6 / 14);
  m.grade(xs.map(x => pf.map(([z, y]) => [x, y - Math.pow(Math.abs(x) / .8, 4) * .035, z - (y < .9 ? 0 : 0) + Math.pow(Math.abs(x) / .8, 4) * .03])), (i, j) => [j < 17 ? e2 : j < 25 ? e : e2, 0]);
  m.em(3); g(new T3.BoxGeometry(.86, .006, .006), cor('#8d9296'), .36, .79, -.571);
  { const fio = (l) => { for (let i = 0; i + 1 < l.length; i++) { const a = new T3.Vector3(...l[i]), b = new T3.Vector3(...l[i + 1]), d = b.clone().sub(a), L = d.length(); m.geo(new T3.CylinderGeometry(.0016, .0016, L, 5), pr, new T3.Matrix4().compose(a.add(b).multiplyScalar(.5), new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()), new T3.Vector3(1, 1, 1))); } };
    const S = (x, k) => { const p = pf[k], q = Math.pow(Math.abs(x) / .8, 4); return [x, p[1] - q * .035 + .0006, p[0] + q * .03]; }; m.em(0); const y0 = 5, y1 = 11; fio([S(.3, y0), S(.45, y0), S(.6, y0), S(.68, y0)]); fio([S(.3, y1), S(.45, y1), S(.6, y1), S(.68, y1)]); for (const x of [.3, .68]) fio([S(x, 5), S(x, 7), S(x, 9), S(x, 11)]); const l = []; for (let i = 0; i <= 24; i++) l.push(S(-.78 + i * .065, 14)); fio(l); }
  // capela do painel de instrumentos
  const arco = (z, rx, ry, y0) => { const l = []; for (let k = 0; k <= 18; k++) { const a = Math.PI * (k / 18) * 1.16 - .08 * Math.PI; l.push([-.36 + Math.cos(a) * rx, y0 + Math.sin(a) * ry, z]); } return l; };
  m.grade([arco(-.92, .2, .03, .9), arco(-.8, .24, .115, .9), arco(-.68, .252, .14, .9), arco(-.575, .256, .146, .9), arco(-.562, .252, .141, .9), arco(-.572, .243, .133, .9), arco(-.69, .236, .126, .9)], () => [e2, 0]); m.em(0); g(new T3.ShapeGeometry(formaR(.44, .135, .062), 10), pr, -.36, .938, -.668, -.28);
  // central: tela, saídas de ar e botões
  g(caixaR(.33, .26, .07, .03, .008), e2, .06, .785, -.535, -.12); m.em(3); g(caixaR(.318, .064, .01, .02, .003), cor('#6d7377'), .06, .872, -.541, -.12); m.em(0); g(caixaR(.308, .054, .01, .017, .002), pr, .06, .872, -.537, -.12);
  for (const x of [-.02, .14]) for (let i = 0; i < 4; i++) g(new T3.BoxGeometry(.135, .0035, .012), cor('#34373a'), x, .8545 + i * .0115, -.532 - (i - 1.5) * .0014, .45); g(new T3.BoxGeometry(.006, .05, .012), e, .06, .872, -.533, -.12); m.em(3); for (const x of [-.02, .14]) g(new T3.BoxGeometry(.012, .012, .012), cor('#9da3a6'), x, .872, -.528, -.12);
  m.em(2); g(caixaR(.2, .105, .006, .008, .002), cor('#0a0e12'), .06, .775, -.518, -.12); m.em(0);
  for (const s of [-1, 1]) { m.em(0); g(new T3.CylinderGeometry(.052, .052, .04, 20), pr, s * .69, .815, -.572, Math.PI / 2 - .1); m.em(3); g(new T3.TorusGeometry(.052, .005, 8, 24), cor('#7f8589'), s * .69, .815, -.55, -.1); m.em(0); for (let i = -2; i <= 2; i++) g(new T3.BoxGeometry(.09, .004, .012), e, s * .69, .815 + i * .017, -.552, .3); }
  m.em(3); for (const x of [-.03, .06, .15]) g(new T3.CylinderGeometry(.021, .023, .025, 18), cor('#50565a'), x, .69, -.54, Math.PI / 2 - .1); m.em(0);
  // console, câmbio e freio de mão
  g(new T3.BoxGeometry(.21, .2, .85), e2, .03, .4, -.12); g(new T3.CylinderGeometry(.035, .075, .11, 14), pr, .03, .54, -.26, -.1); m.em(3); g(new T3.CylinderGeometry(.008, .008, .12, 8), cor('#c7cacc'), .035, .63, -.255, -.12); m.em(1); g(new T3.SphereGeometry(.031, 16, 12), pr, .04, .7, -.245); m.em(0); g(new T3.CylinderGeometry(.017, .02, .24, 10), e2, .09, .56, .1, 1.1);
  // capô com vincos
  const cp = []; for (let i = 0; i <= 12; i++) { const z = -1.02 - i * .092, l = []; for (let k = 0; k <= 16; k++) { const x = -.76 + k * .095, a = Math.abs(x); l.push([x * (1 - i * .006), .868 - .0085 * i - .0011 * i * i - Math.pow(a / .76, 5) * .075 + (a > .4 && a < .58 ? .01 : 0), z]); } cp.push(l); } m.grade(cp, () => [lata, 1]);
  m.em(0); for (const s of [0, 1]) g(new T3.BoxGeometry(.56, .012, .018), pr, -.32 + s * .55, .885, -1.03, 0, .04); g(new T3.BoxGeometry(1.56, .01, .08), pr, 0, .874, -1.03);
  // colunas, teto, para-sol, portas e bancos
  const pil = (s, a, b, w, c) => { const d = new T3.Vector3().subVectors(b, a), L = d.length(), q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); m.geo(new T3.CylinderGeometry(w * .85, w, L, 10), c, new T3.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new T3.Vector3(1, 1, 1.5))); };
  for (const s of [-1, 1]) { pil(s, new T3.Vector3(s * .79, .87, -1.0), new T3.Vector3(s * .66, 1.475, -.3), .021, cor('#3a3b3b')); pil(s, new T3.Vector3(s * .66, 1.47, -.32), new T3.Vector3(s * .66, 1.48, 1.0), .03, cl); pil(s, new T3.Vector3(s * .8, .9, .42), new T3.Vector3(s * .67, 1.48, .5), .045, cl); g(new T3.BoxGeometry(.075, .045, 1.75), e2, s * .8, .905, -.02); g(new T3.BoxGeometry(.05, .5, 1.75), e, s * .825, .65, -.02); g(new T3.BoxGeometry(.05, .05, .5), e2, s * .775, .72, -.02); m.em(3); g(new T3.BoxGeometry(.012, .025, .11), cor('#a9aeb1'), s * .775, .83, -.32); m.em(0); g(new T3.BoxGeometry(.36, .14, .012), cl, s * .33, 1.468, -.29, 1.32); }
  g(new T3.BoxGeometry(1.34, .04, .12), cl, 0, 1.49, -.32); g(new T3.BoxGeometry(1.4, .04, 1.6), cl, 0, 1.52, .5); g(new T3.BoxGeometry(1.4, .5, .12), e2, 0, .8, 1.2);
  g(new T3.BoxGeometry(.48, .6, .13), e2, .38, .82, .34, .15); g(new T3.BoxGeometry(.25, .17, .09), e2, .38, 1.23, .41); g(new T3.CylinderGeometry(.009, .009, .1, 8), e, .03, 1.44, -.47, .4);
  const mt = matBrilho({ envMapIntensity: .62 }, true); cabine.add(new T3.Mesh(m.fim(), mt)); return mt;
}
function pecasVolante() {
  const v = new MalhaB(), k = cor('#141517'); v.em(0); v.geo(new T3.TorusGeometry(.18, .0155, 14, 56), k); for (const s of [-1, 1]) { const t = new T3.TorusGeometry(.18, .0195, 12, 14, .7); v.geo(t, k, new T3.Matrix4().makeRotationZ(s > 0 ? -.05 : Math.PI - .65)); }
  const g = (P, c, b) => v.grade(P, () => [c, b]); const al = []; for (let i = 0; i <= 8; i++) { const l = []; for (let j = 0; j <= 20; j++) { const a = j / 20 * Math.PI * 2, r = .072 * Math.sin(i / 8 * Math.PI / 2), q = 1 + .16 * Math.pow(Math.abs(Math.sin(2 * a)), 2); l.push([Math.cos(a) * r * 1.12 * q, Math.sin(a) * r * q - .004, .014 + .026 * Math.cos(i / 8 * Math.PI / 2)]); } al.push(l); } g(al, cor('#1e2022'), 0);
  for (const [a, w] of [[.12, .042], [Math.PI - .12, .042], [-Math.PI / 2, .05]]) { v.em(0); v.geo(new T3.BoxGeometry(.12, w, .014), cor('#232527'), new T3.Matrix4().makeRotationZ(a).multiply(mat4(.115, 0, .004))); v.em(3); v.geo(new T3.BoxGeometry(.075, .006, .016), cor('#8f9599'), new T3.Matrix4().makeRotationZ(a).multiply(mat4(.115, w / 2 - .004, .005))); }
  v.em(3); v.geo(new T3.CylinderGeometry(.016, .016, .006, 18), cor('#b9bec1'), mat4(0, 0, .041, Math.PI / 2)); v.em(0); v.geo(new T3.BoxGeometry(.026, .008, .008), cor('#d9382c'), mat4(0, .18, .0145)); return v.fim();
}

// ---- muros: reboco manchado, pilaretes e pingadeira ----
function muros(cercas, RE, add, MAT) {
  const W = 1024, H = 256, t = textura(W, H, (g) => {
    g.drawImage(X.reboco.image, 0, 0, W, W); g.fillStyle = 'rgba(70,72,72,.16)'; g.fillRect(0, 0, W, H); { const k = g.createLinearGradient(0, 0, 0, 70); k.addColorStop(0, 'rgba(38,40,38,.62)'); k.addColorStop(1, 'rgba(38,40,38,0)'); g.fillStyle = k; g.fillRect(0, 0, W, 70); }
    for (let i = 0; i < 90; i++) { const x = rnd() * W, l = 30 + rnd() * 150, w = 3 + rnd() * 16, k = g.createLinearGradient(0, 0, 0, l); k.addColorStop(0, `rgba(62,58,48,${.12 + rnd() * .22})`); k.addColorStop(1, 'rgba(62,58,48,0)'); g.fillStyle = k; g.fillRect(x, 0, w, l); }
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, a = 18 + rnd() * 60; const k = g.createRadialGradient(x, y, 0, x, y, a); k.addColorStop(0, rnd() < .5 ? 'rgba(255,252,244,.28)' : 'rgba(120,108,88,.20)'); k.addColorStop(1, 'rgba(120,108,88,0)'); g.fillStyle = k; g.fillRect(x - a, y - a, 2 * a, 2 * a); }
    const k = g.createLinearGradient(0, H, 0, H - 95); k.addColorStop(0, 'rgba(104,76,48,.68)'); k.addColorStop(.35, 'rgba(110,84,56,.30)'); k.addColorStop(1, 'rgba(110,84,56,0)'); g.fillStyle = k; g.fillRect(0, H - 95, W, 95);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(84,86,52,${rnd() * .22})`; const h = 6 + rnd() * 26; g.fillRect(rnd() * W, H - h, 6 + rnd() * 26, h); } }, 1);
  t.anisotropy = 6; const m = new Malha(), c = cor('#d2d1ca'), cp = cor('#8d8c86'), h = 2.4;
  for (const f of cercas.concat(RE.muro)) { let u = 0; for (let i = 0; i + 3 < f.length; i += 2) {
    const ax = f[i], az = f[i + 1], bx = f[i + 2], bz = f[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L, rot = Math.atan2(bz - az, bx - ax);
    for (const s of [-1, 1]) { const o = s * .07, a = [ax + nx * o, -.1, az + nz * o], b = [bx + nx * o, -.1, bz + nz * o], u0 = u / 9, u1 = (u + L) / 9, q = [a, b, [b[0], h, b[2]], [a[0], h, a[2]]], uv = [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]; if (s < 0) { q.reverse(); uv.reverse(); } m.quad(...q, [nx * s, 0, nz * s], c, uv); }
    m.caixa((ax + bx) / 2, h - .16, (az + bz) / 2, L + .1, .2, .22, cp, rot); for (let k = 0; k <= L; k += 2.6) m.caixa(ax + (bx - ax) * k / L, -.1, az + (bz - az) * k / L, .22, h + .1, .21, c, rot); u += L; } }
  add(m.fim(), MAT({ map: t, side: T3.DoubleSide }), true, false);
}

// ---- prédios: paredes de reboco, janelas, beiral e telhado ----
function preparaPredios(D, alt3, casas) {
  D.blds.forEach((b, n) => {
    const p = []; for (let i = 1; i < b.length; i += 2) p.push(new T3.Vector2(b[i], b[i + 1])); let ar = T3.ShapeUtils.area(p); if (ar < 0) p.reverse(); ar = Math.abs(ar);
    const det = p[0].x < 85 && p[0].x > -215 && p[0].y > -140 && p[0].y < 215 && p[0].x < 105 - p[0].y * .3, gran = ar > 380, h = b[0] || (gran ? 5.5 + rnd() * 2 : rnd() < .3 ? 6 : 3.1 + rnd() * .6); alt3.push(h); casas.push({ p, ar, det, gran, h, tel: D.tel[n], cr: D.real.cor[n] });
  });
}
function predios(casas, add, MAT, alta, D, M) {
  const base = X.reboco.image, W = 512, H = 384;   // um módulo = 5 m x 3 m
  const fach = (f) => { const t = textura(W, H, (g) => { g.drawImage(base, 0, 0, W, W); f(g); }, 1); t.anisotropy = 4; return t; };
  const jan = (g, x, y, w, h, n = 2, grade) => {
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x - 5, y - 3, w + 14, h + 14); g.fillStyle = '#e4e1d9'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = '#b9b5ab'; g.fillRect(x - 9, y + h + 5, w + 18, 6);
    const k = g.createLinearGradient(x, y, x + w * .5, y + h); k.addColorStop(0, '#5d7683'); k.addColorStop(.45, '#2c3a42'); k.addColorStop(1, '#161d21'); g.fillStyle = k; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y, w, 7); g.fillRect(x, y, 5, h);
    g.fillStyle = 'rgba(196,212,220,.16)'; g.beginPath(); g.moveTo(x + w * .1, y + h); g.lineTo(x + w * .5, y); g.lineTo(x + w * .75, y); g.lineTo(x + w * .35, y + h); g.fill();
    g.strokeStyle = '#d9dadb'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4); for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(x + w * i / n, y); g.lineTo(x + w * i / n, y + h); g.stroke(); }
    if (grade) { g.strokeStyle = 'rgba(236,236,232,.85)'; g.lineWidth = 2; for (let i = 6; i < w; i += 11) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i, y + h); g.stroke(); } g.beginPath(); g.moveTo(x, y + h * .5); g.lineTo(x + w, y + h * .5); g.stroke(); }
    for (let i = 0; i < 3; i++) { const q = x + (i ? w : 0) - 3 + i; const s = g.createLinearGradient(0, y + h + 8, 0, y + h + 70); s.addColorStop(0, 'rgba(70,58,44,.22)'); s.addColorStop(1, 'rgba(70,58,44,0)'); g.fillStyle = s; g.fillRect(q, y + h + 10, 7, 62); } };
  const ar = (g, x, y) => { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 5, y + 6, 66, 44); g.fillStyle = '#d9d9d4'; g.fillRect(x, y, 66, 44); g.fillStyle = '#55595b'; g.beginPath(); g.arc(x + 25, y + 22, 17, 0, 7); g.fill(); g.strokeStyle = '#c9c9c4'; g.lineWidth = 2; for (let i = -14; i < 16; i += 5) { g.beginPath(); g.moveTo(x + 8, y + 22 + i); g.lineTo(x + 42, y + 22 + i); g.stroke(); } };
  const suj = (g) => { let k = g.createLinearGradient(0, H, 0, H - 80); k.addColorStop(0, 'rgba(92,72,50,.5)'); k.addColorStop(.4, 'rgba(92,72,50,.16)'); k.addColorStop(1, 'rgba(92,72,50,0)'); g.fillStyle = k; g.fillRect(0, H - 80, W, 80); for (let i = 0; i < 26; i++) { const x = rnd() * W, l = 30 + rnd() * 120; k = g.createLinearGradient(0, 0, 0, l); k.addColorStop(0, `rgba(70,64,54,${.05 + rnd() * .12})`); k.addColorStop(1, 'rgba(70,64,54,0)'); g.fillStyle = k; g.fillRect(x, 0, 3 + rnd() * 12, l); } };
  const F = [
    fach((g) => { jan(g, 46, 110, 128, 110, 2, 1); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(286, 104, 118, 280); g.fillStyle = '#ddd9d0'; g.fillRect(280, 100, 118, 284); g.fillStyle = '#5a3d28'; g.fillRect(290, 110, 98, 274); g.strokeStyle = 'rgba(20,10,4,.5)'; g.lineWidth = 3; for (const [x, y, w, h] of [[300, 122, 34, 100], [344, 122, 34, 100], [300, 240, 34, 124], [344, 240, 34, 124]]) g.strokeRect(x, y, w, h); g.fillStyle = '#c9b36a'; g.fillRect(376, 252, 6, 14); g.fillStyle = '#3a3a38'; g.fillRect(430, 130, 12, 20); suj(g); }),
    fach((g) => { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(40, 74, 440, 310); const k = g.createLinearGradient(0, 80, 0, H); k.addColorStop(0, '#8d9194'); k.addColorStop(1, '#a9adaf'); g.fillStyle = k; g.fillRect(48, 82, 420, 302); for (let y = 84; y < H; y += 11) { g.fillStyle = 'rgba(30,34,38,.4)'; g.fillRect(48, y, 420, 3); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(48, y + 4, 420, 2); } g.fillStyle = 'rgba(60,40,20,.12)'; for (let i = 0; i < 18; i++) g.fillRect(50 + rnd() * 400, 90 + rnd() * 200, 20 + rnd() * 60, 40); g.fillStyle = '#4b5053'; g.fillRect(245, H - 26, 26, 10); suj(g); }),
    fach((g) => { jan(g, 34, 100, 190, 118, 4); jan(g, 286, 100, 190, 118, 4); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, H - 7, W, 7); ar(g, 220, 280); suj(g); }),
    fach((g) => { g.fillStyle = 'rgba(0,0,0,.10)'; for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 3, H); g.fillStyle = 'rgba(80,70,55,.10)'; g.fillRect(0, H * .72, W, H * .28); suj(g); }),
    // apartamento: janelas e varanda por pavimento
    fach((g) => { jan(g, 28, 96, 104, 112, 2); g.fillStyle = '#1b2226'; g.fillRect(196, 60, 186, 250); jan(g, 214, 90, 150, 200, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(190, 56, 198, 20); g.fillStyle = 'rgba(214,226,230,.55)'; g.fillRect(186, 226, 206, 92); g.strokeStyle = '#e9ebeb'; g.lineWidth = 5; g.strokeRect(186, 226, 206, 92); g.fillStyle = '#d5d2c9'; g.fillRect(180, 318, 218, 16); jan(g, 432, 120, 50, 64, 1); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, H - 14, W, 5); }),
  ].map(t => ({ m: new Malha(), t }));
  const tz = new Malha(), tm = new Malha(), tc = new Malha(), tons = ['#f3e6cd', '#ffffff', '#ecc98c', '#dca186', '#bcd3cd', '#ead6b4', '#c9d6b0', '#e8ba72', '#ded7cd', '#a8c6d6', '#d9a99a', '#f5f1e6'].map(cor), telha = ['#ffffff', '#e8dcd2', '#cfc4bb'].map(cor);
  const S = [SOL.x, SOL.z];
  const todas = [...F.map(f => f.m), tz, tm, tc];
  for (const b of casas) {
    const ini = todas.map(m => m.p.length), hs = b.p.map(q => M.altura(q.x, q.y)), pe = Math.min(...hs), cota = hs.reduce((a, v) => a + v, 0) / hs.length;
    const { p, det, gran } = b, h = b.h, alto = h > 9, k = det ? (gran ? 3 : 2) : alto ? 4 : gran ? (rnd() < .5 ? 3 : 1) : rnd() < .6 ? 0 : rnd() < .6 ? 1 : 2, f = F[k].m, c = b.cr ? cor(b.cr[1]) : alto ? cor(['#f0e2c8', '#f2efe8', '#e9dcc4', '#efe9dc'][rnd() * 4 | 0]) : det ? cor(rnd() < .8 ? '#f4f4f0' : '#c4d8e2') : tons[Math.floor(rnd() * tons.length)].clone(); c.multiplyScalar(.86 + rnd() * .14);
    const chapa = b.cr && b.cr[0] !== 'telha', plati = b.cr ? chapa : gran || det || alto || b.tel !== 0 || b.ar < 26, top = plati ? h + .45 : h, comp = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], q = p[(i + 1) % p.length], L = a.distanceTo(q); if (L < .05) continue; const nx = (q.y - a.y) / L, nz = -(q.x - a.x) / L, u = Math.max(1, Math.round(L / 5)), v = k === 3 ? 1 : Math.max(1, Math.round(h / 3)), liso = L < 2; comp.push([L, nx, nz]);
      (liso ? F[3].m : f).quad([a.x, -.15, a.y], [q.x, -.15, q.y], [q.x, h, q.y], [a.x, h, a.y], [nx, 0, nz], c, [[0, 0], [liso ? L / 5 : u, 0], [liso ? L / 5 : u, v], [0, v]]);
      if (chapa) { const d = .55, A = [a.x + nx * d, h + .02, a.y + nz * d], Q = [q.x + nx * d, h + .02, q.y + nz * d], ct = cor(b.cr[0]); tm.quad([a.x, h + .1, a.y], [q.x, h + .1, q.y], Q, A, [0, 1, 0], ct, [[0, 0], [L / 4, 0], [L / 4, .15], [0, .15]]); F[3].m.quad([A[0], h - .16, A[2]], [Q[0], h - .16, Q[2]], Q, A, [nx, 0, nz], ct); }
      else if (plati) { F[3].m.quad([a.x, h, a.y], [q.x, h, q.y], [q.x, top, q.y], [a.x, top, a.y], [nx, 0, nz], c, [[0, .8], [L / 5, .8], [L / 5, .98], [0, .98]]); F[3].m.caixa((a.x + q.x) / 2 + nx * .03, top - .02, (a.y + q.y) / 2 + nz * .03, L + .12, .1, .24, cor('#cfcac0'), Math.atan2(q.y - a.y, q.x - a.x)); if (alto) for (let y = 3; y < h; y += 3) { const k = y * h / (Math.max(1, Math.round(h / 3)) * 3) - .1, d = .14, A = [a.x + nx * d, 0, a.y + nz * d], Q = [q.x + nx * d, 0, q.y + nz * d]; F[3].m.quad([A[0], k, A[2]], [Q[0], k, Q[2]], [Q[0], k + .16, Q[2]], [A[0], k + .16, A[2]], [nx, 0, nz], c); F[3].m.quad([a.x, k, a.y], [q.x, k, q.y], [Q[0], k, Q[2]], [A[0], k, A[2]], [0, -1, 0], c); } }
    }
    if (plati) for (const t of T3.ShapeUtils.triangulateShape(p, [])) (chapa || b.tel === 1 ? tm : tz).tri(...t.map(i => [p[i].x, h, p[i].y]), [0, 1, 0], cor(chapa ? b.cr[0] : b.tel === 1 ? '#f2f3f2' : '#b4b3b0'), ...t.map(i => [p[i].x / 4, p[i].y / 4]));
    else {   // telhado de duas águas, no eixo mais comprido
      comp.sort((a, d) => d[0] - a[0]); const nx = comp[0][1], nz = comp[0][2], ux = -nz, uz = nx; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of p) { const a = q.x * ux + q.y * uz, d = q.x * nx + q.y * nz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      const e = .45, la = b1 - b0, al = Math.min(1.7, la * .16), mb = (b0 + b1) / 2, P = (a, d, y) => [a * ux + d * nx, y, a * uz + d * nz], ct = telha[rnd() * 3 | 0], cz = cor('#b9a48f'); if (b.cr) ct.copy(cor('#ffffff')); a0 -= e; a1 += e; const yb = h - e * al * 2 / la, L = a1 - a0, w = Math.hypot(la / 2 + e, al);
      for (const s of [-1, 1]) { const o = mb + s * (la / 2 + e); let n = new T3.Vector3(nx * s * al, la / 2, nz * s * al).normalize(); const q = [P(a0, o, yb), P(a1, o, yb), P(a1, mb, h + al), P(a0, mb, h + al)]; tc.quad(...q, [n.x, n.y, n.z], ct, [[0, 0], [L / 3, 0], [L / 3, w / 3], [0, w / 3]]); F[3].m.quad(P(a0, o, yb - .14), P(a1, o, yb - .14), P(a1, o, yb), P(a0, o, yb), [nx * s, 0, nz * s], cz); F[3].m.quad(P(a0, o, yb - .02), P(a1, o, yb - .02), P(a1, mb + s * la / 2, h - .02), P(a0, mb + s * la / 2, h - .02), [0, -1, 0], cz); }
      for (const s of [a0 + e, a1 - e]) F[3].m.tri(P(s, b0, h), P(s, b1, h), P(s, mb, h + al - .02), [ux * (s > a0 + 1 ? 1 : -1), 0, uz * (s > a0 + 1 ? 1 : -1)], c, [0, .2], [la / 5, .2], [la / 10, .6]);
    }
    todas.forEach((m, q) => { for (let i = ini[q] + 1; i < m.p.length; i += 3) m.p[i] = m.p[i] < -.1 ? pe - .4 : m.p[i] + cota; });
  }
  for (const f of F) add(f.m.fim(), MAT({ map: f.t, side: T3.DoubleSide }), true, false, true); add(tz.fim(), MAT({ map: X.reboco, side: T3.DoubleSide }), false, false, true); if (tm.p.length) add(tm.fim(), MAT({ map: X.metal, side: T3.DoubleSide }), false, false, true); add(tc.fim(), MAT({ map: X.telha, side: T3.DoubleSide }), false, false, true);
}

// ---- cidade ao longe: só silhueta, para o horizonte não ficar vazio ----
function arredores(D, add, MAT) {
  const m = new Malha(), tons = ['#e2d3b8', '#efece4', '#cf9a78', '#d8c39a', '#c4cdc8'].map(cor), tl = ['#a9573a', '#b4613c', '#a8a59c'].map(cor), dentro = (x, z, f) => x > -380 - f && x < 560 + f && z > -330 - f && z < 520 + f;
  for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, r = 330 + Math.pow(rnd(), .8) * 560, x = 60 + Math.cos(a) * r * 1.15, z = 60 + Math.sin(a) * r; if (dentro(x, z, 12)) continue; const alto = r > 620 && rnd() < .05, w = alto ? 16 + rnd() * 12 : 9 + rnd() * 16, h = alto ? 18 + rnd() * 34 : 3.2 + rnd() * 3.6; m.caixa(x, 1.8, z, w, h, 8 + rnd() * 12, tons[rnd() * 5 | 0], .28 + (rnd() < .5 ? 1.571 : 0)); if (!alto) m.caixa(x, h + 1.7, z, w + .8, .7, 9 + rnd() * 10, tl[rnd() * 3 | 0], .28); }
  for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, r = 330 + Math.pow(rnd(), 1.4) * 480, x = 60 + Math.cos(a) * r * 1.15, z = 60 + Math.sin(a) * r; if (dentro(x, z, 4)) continue; const h = 8 + rnd() * 8, c = [0, 1, 3, 4, 5, 6, 8, 8, 9, 10][rnd() * 10 | 0]; ARV.lista.push({ x, z, h, c, S: h / ARV.frac[c], f: rnd() < .5 ? -1 : 1, t: .75 + rnd() * .25 }); }
  add(m.fim(), MAT({ side: T3.FrontSide }), false, false, true);
}
