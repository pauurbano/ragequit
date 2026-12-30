// Vista 3D del tablero. Lee el estado y las utilidades de juego.js (st, puesto, COL, portada, ico…).
import * as T from './lib/three.module.min.js';
const E = 1.75, NEG = '#241030', PAPEL = '#fff3e2', { PI, sin, cos, min, max, random, abs, exp } = Math;

export function crear(caja) {
  const r = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'}), movil = innerWidth < 860; r.setPixelRatio(min(devicePixelRatio || 1, movil ? 1.5 : 1.75)); r.shadowMap.enabled = !movil; r.shadowMap.type = T.PCFSoftShadowMap; caja.append(r.domElement);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 120), ani = r.capabilities.getMaxAnisotropy(); esc.background = new T.Color('#4a1a4f'); esc.fog = new T.Fog('#4a1a4f', 14, 42);
  // reflejos para los metales: una habitación mínima con focos de color
  { const h = new T.Scene(), luz = (c, x, y, z, w, a) => { const m = new T.Mesh(new T.BoxGeometry(w, a, .1), new T.MeshBasicMaterial({color:c, side:T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); h.add(m); }; h.background = new T.Color('#5a4566'); luz('#fff', 0, 6, 1, 7, 7); luz('#ffd9b0', 6, 2, 3, 3, 6); luz('#ff9fc4', -6, 1, -2, 3, 6); luz('#fff', 0, 2, 7, 5, 2); esc.environment = new T.PMREMGenerator(r).fromScene(h, .03).texture; }
  esc.add(new T.HemisphereLight('#fff4e6', '#8a4a78', .95)); const sol = new T.DirectionalLight('#fff3e0', 1.35); sol.position.set(6, 13, 7); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, {left:-13, right:13, top:13, bottom:-13, far:40}); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; esc.add(sol);

  /* Texturas */
  const imgs = {}, img = u => imgs[u] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  const svg = s => 'data:image/svg+xml,' + encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = ani; return t; };
  const cubre = (g, i, x, y, w, h, dentro) => { if (!i) return; const k = (dentro ? min : max)(w / i.width, h / i.height), a = i.width * k, b = i.height * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(i, x + (w - a) / 2, y + (h - b) / 2, a, b); g.restore(); };
  const rotulo = (g, t, x, y, an, px, f = 'DM Sans') => { g.font = `700 ${px}px "${f}",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = []; for (const w of t.split(' ')) { const u = ls.at(-1); if (u && g.measureText(u + ' ' + w).width < an) ls[ls.length - 1] += ' ' + w; else ls.push(w); } const k = min(1, an / max(...ls.map(l => g.measureText(l).width))); g.font = `700 ${px * k}px "${f}",sans-serif`; ls.forEach((l, i) => g.fillText(l, x, y + i * px * 1.08)); return ls.length * px * 1.08; };

  const patron = lienzo(512, 512, (g, w) => { g.fillStyle = '#e24a80'; g.fillRect(0, 0, w, w); g.fillStyle = '#ea5a8d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, 0); g.lineTo(0, w / 2); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w, w / 2); g.lineTo(w / 2, w); g.lineTo(0, w); g.fill(); }); patron.wrapS = patron.wrapT = T.RepeatWrapping; patron.repeat.set(16, 16);
  const suelo = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({map:patron, roughness:.85})); suelo.rotation.x = -PI / 2; suelo.position.y = -.32; suelo.receiveShadow = true; esc.add(suelo);

  /* Trofeos originales: copa arcade con corazón de píxeles (mejora) y corona con gema (leyenda) */
  const oro = new T.MeshStandardMaterial({color:'#ffc02e', metalness:.85, roughness:.24, emissive:'#7a4a00', emissiveIntensity:.55}), oscuro = new T.MeshStandardMaterial({color:'#2b1238', metalness:.3, roughness:.35}), rosa = new T.MeshStandardMaterial({color:'#ff4f86', metalness:.2, roughness:.3, emissive:'#7a1238', emissiveIntensity:.5}), gema = new T.MeshStandardMaterial({color:'#d8ff3e', metalness:.1, roughness:.08, emissive:'#8fae12', emissiveIntensity:.75, flatShading:true});
  const pza = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
  const G = {base:new T.BoxGeometry(.2, .05, .2), base2:new T.BoxGeometry(.15, .035, .15), copa:new T.LatheGeometry([[0, 0], [.05, 0], [.022, .03], [.018, .08], [.05, .11], [.085, .16], [.095, .23], [.082, .23], [.06, .15], [0, .13]].map(p => new T.Vector2(...p)), 20), asa:new T.TorusGeometry(.038, .011, 8, 14), px:new T.BoxGeometry(.021, .021, .021),
    b1:new T.CylinderGeometry(.27, .31, .09, 8), b2:new T.CylinderGeometry(.19, .23, .08, 8), fuste:new T.CylinderGeometry(.075, .13, .3, 8), aro:new T.CylinderGeometry(.2, .17, .09, 8, 1, true), punta:new T.ConeGeometry(.052, .17, 4), bola:new T.SphereGeometry(.026, 10, 8), gema:new T.OctahedronGeometry(.125)};
  const oro2 = oro.clone(); oro2.side = T.DoubleSide;
  function copa() { const g = new T.Group(); g.add(pza(G.base, oscuro, 0, .025), pza(G.base2, oro, 0, .067), pza(G.copa, oro2, 0, .085), pza(G.asa, oro, .105, .265), pza(G.asa, oro, -.105, .265)); ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'].forEach((f, y) => [...f].forEach((c, x) => c === 'x' && g.add(pza(G.px, rosa, (x - 2) * .021, .425 - y * .021)))); return g; }
  function leyenda() { const g = new T.Group(); g.add(pza(G.b1, oscuro, 0, .045), pza(G.b2, oro, 0, .13), pza(G.fuste, oscuro, 0, .32), pza(G.aro, oro2, 0, .51)); for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = sin(a) * .185, z = cos(a) * .185; const c = pza(G.punta, oro, x, .63, z); g.add(c, pza(G.bola, i % 2 ? rosa : gema, x, .73, z)); } const j = pza(G.gema, gema, 0, .78); j.name = 'gema'; g.add(j); return g; }

  /* Tablero */
  let mundo = null, firmaT = '', N = 11, U = 12.5, losas = [], fich = {}, dado = [], activa = false, quien = null;
  const eje = c => (c === 0 ? E / 2 : c === N - 1 ? U - E / 2 : E + c - .5) - U / 2;
  const lugar = i => { const [x, y] = pos(i), s = Math.floor(i / (N - 1)); return {x:eje(x), z:eje(y), s, esq:i % (N - 1) === 0, ang:-PI / 2 * s}; };
  const giro = i => { const l = lugar(i); return l.ang + (l.esq ? PI / 4 : 0); }; // desde dónde se mira la casilla
  async function pintaLosa(i) {
    const L = losas[i], t = st.board[i], jug = st.phase !== 'lobby', o = jug && st.props?.[i], d = o && o.owner && J(o.owner), f = JSON.stringify([t.name, !!conFoto(t), d ? d.piece : -1, o ? [o.mort, o.lvl] : 0]); if (L.f === f) return; L.f = f; const esq = L.l.esq;
    const foto = conFoto(t) ? await img(portada(t.name)) : null, ic = foto ? null : await img(svg(icoDe(i))); if (L.f !== f || losas[i] !== L) return;
    const w = esq ? 448 : 256, h = 448, tx = lienzo(w, h, g => {
      g.fillStyle = PAPEL; g.fillRect(0, 0, w, h); g.fillStyle = NEG;
      if (esq) { g.drawImage(ic, w * .22, h * .13, w * .56, h * .56); rotulo(g, t.name, w / 2, h * .82, w * .84, 40, 'Press Start 2P'); }
      else { const y0 = t.t === 'P' ? 58 : 0, y1 = t.price || t.amt ? h - 56 : h;
        if (t.t === 'P') { cubre(g, foto, 0, y0, w, y1 - y0); g.fillStyle = t.color; g.fillRect(0, 0, w, y0); g.fillStyle = NEG; g.fillRect(0, y0 - 5, w, 6); }
        else { if (foto) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, y1); g.fillStyle = NEG; } const a = rotulo(g, t.name, w / 2, 44, w * .9, 38); foto ? cubre(g, foto, 14, 30 + a, w - 28, y1 - a - 44, true) : g.drawImage(ic, w * .19, 60 + a, w * .62, w * .62); }
        if (o && o.mort) { g.fillStyle = '#1a0a24c8'; g.fillRect(0, y0, w, y1 - y0); g.fillStyle = '#fff'; g.fillRect(w * .34, h * .36, 28, 110); g.fillRect(w * .55, h * .36, 28, 110); }
        if (y1 < h) { g.fillStyle = d ? COL[d.piece] : PAPEL; g.fillRect(0, y1, w, h - y1); g.fillStyle = d ? '#fff' : NEG; rotulo(g, String(t.price || '−' + t.amt), w / 2, h - 27, w * .9, 40); } } });
    L.m.material.map?.dispose(); L.m.material.map = tx; L.m.material.color.set('#fff'); L.m.material.needsUpdate = true;
    // cartel del dueño, detrás de la casilla
    if (L.c) { L.g.remove(L.c); L.c.material.map.dispose(); L.c.material.dispose(); L.c = null; }
    if (d) { const p = await img(`fichas/${d.piece + 1}.png`); if (L.f !== f) return; const m = new T.Mesh(new T.PlaneGeometry(.86, .86), new T.MeshStandardMaterial({transparent:true, alphaTest:.4, side:T.DoubleSide, roughness:.6, map:lienzo(256, 256, g => { g.fillStyle = COL[d.piece]; g.beginPath(); g.moveTo(8, 256); g.lineTo(28, 150); g.quadraticCurveTo(34, 126, 60, 126); g.lineTo(196, 126); g.quadraticCurveTo(222, 126, 228, 150); g.lineTo(248, 256); g.fill(); g.beginPath(); g.arc(128, 92, 88, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 92, 76, 0, 7); g.fill(); g.save(); g.clip(); cubre(g, p, 58, 24, 140, 140, true); g.restore(); })})); m.position.set(0, .43, -E / 2 - .05); m.castShadow = true; L.g.add(m); L.c = m; }
    trofeos(i, o ? o.lvl : 0);
  }
  function trofeos(i, n) { const L = losas[i]; if (L.n === n) return; if (L.t) L.g.remove(L.t); L.n = n; L.t = new T.Group(); L.t.position.set(0, .01, -E / 2 + .13); if (n === 5) L.t.add(leyenda()); else for (let k = 0; k < n; k++) { const c = copa(); c.position.x = (k - (n - 1) / 2) * .24; L.t.add(c); } L.g.add(L.t); }
  function ciudad(R) { // en el centro, una ciudad de servidores
    const g = new T.Group(), ven = lienzo(64, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 5; x < w; x += 12) if (random() < .62) { c.fillStyle = ['#d8ff3e', '#ff5d8f', '#4cc3ff', '#ffe9c2'][Math.floor(random() ** 2 * 4)]; c.fillRect(x, y, 7, 5); } });
    const q = []; for (let x = -R; x <= R + .01; x += .62) for (let z = -R; z <= R + .01; z += .62) { const d = Math.hypot(x, z) / R; if (d < 1.12 && random() < .86) q.push([x + (random() - .5) * .14, z + (random() - .5) * .14, .3 + max(0, 1.12 - d) * (.6 + random() * .95), .34 + random() * .16]); }
    const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({color:'#fff', roughness:.45, metalness:.25, emissive:'#fff', emissiveMap:ven, emissiveIntensity:.95}), q.length), M = new T.Matrix4(), C = new T.Color(); q.forEach(([x, z, h, w], i) => { M.makeScale(w, h, w).setPosition(x, h / 2, z); m.setMatrixAt(i, M); m.setColorAt(i, C.set(['#4b2a86', '#2c3f9b', '#1c6f86', '#6a2a7a'][i % 4])); }); m.castShadow = m.receiveShadow = true; g.add(m);
    const lg = lienzo(1024, 256, (c, w, h) => { c.fillStyle = NEG; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff5d8f'; c.lineWidth = 14; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = '#ff5d8f'; rotulo(c, 'Ragequit', w / 2, h / 2 + 8, w * .86, 110, 'Press Start 2P'); }), la = new T.MeshBasicMaterial({map:lg}), ne = new T.MeshBasicMaterial({color:NEG}), car = new T.Mesh(new T.BoxGeometry(2, .5, 2), [la, la, ne, ne, la, la]); car.position.y = 2.2; car.name = 'cartel'; g.add(car, pza(new T.CylinderGeometry(.05, .05, 2.2, 8), oscuro, 0, 1.1)); return g;
  }
  function mazo(k, c, x, z) { const g = new T.Group(); for (let i = 0; i < 9; i++) { const m = pza(new T.BoxGeometry(.8, .025, 1.1), new T.MeshStandardMaterial({color:i % 2 ? PAPEL : c, roughness:.7}), 0, .02 + i * .028); m.rotation.y = (random() - .5) * .09; g.add(m); } const t = new T.Mesh(new T.PlaneGeometry(.78, 1.08), new T.MeshStandardMaterial({color:c, roughness:.7})); t.rotation.x = -PI / 2; t.position.y = .262; g.add(t); img(svg(ico(k))).then(i => { t.material.map = lienzo(256, 354, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.strokeStyle = PAPEL; q.lineWidth = 12; q.strokeRect(6, 6, w - 12, h - 12); q.drawImage(i, 58, 70, 140, 140); q.fillStyle = PAPEL; rotulo(q, k === 'L' ? 'Loot box' : 'Notas del parche', w / 2, 252, w * .8, 38); }); t.material.color.set('#fff'); t.material.needsUpdate = true; }); g.position.set(x, 0, z); g.rotation.y = Math.atan2(x, z); return g; }
  function monta() {
    const f = st.tam + st.board.map(t => t.name).join(); if (f === firmaT) return; firmaT = f; if (mundo) { esc.remove(mundo); mundo.traverse(o => { o.material?.map?.dispose?.(); }); } mundo = new T.Group(); esc.add(mundo); N = st.tam / 4 + 1; U = 2 * E + N - 2; fich = {}; losas = [];
    const canto = pza(new T.BoxGeometry(U + .3, .3, U + .3), new T.MeshStandardMaterial({color:'#180a20', roughness:.5}), 0, -.165); canto.receiveShadow = true; const centro = new T.Mesh(new T.PlaneGeometry(N - 2, N - 2), new T.MeshStandardMaterial({color:'#4b2360', roughness:.9})); centro.rotation.x = -PI / 2; centro.receiveShadow = true; mundo.add(canto, centro);
    st.board.forEach((t, i) => { const l = lugar(i), g = new T.Group(); g.position.set(l.x, 0, l.z); g.rotation.y = l.ang; const m = new T.Mesh(new T.PlaneGeometry(l.esq ? E - .06 : .94, E - .06), new T.MeshStandardMaterial({color:PAPEL, roughness:.75})); m.rotation.x = -PI / 2; m.position.y = .004; m.receiveShadow = true; m.userData.i = i; g.add(m); mundo.add(g); losas.push({g, m, l, n:0}); });
    const h = (N - 2) / 2; mundo.add(ciudad(h - 2)); const k = h - .95; mundo.add(mazo('L', '#6a3a80', -k, k), mazo('C', '#16606e', k, k), mazo('L', '#6a3a80', k, -k), mazo('C', '#16606e', -k, -k));
    const mats = [3, 4, 1, 6, 2, 5].map(v => new T.MeshStandardMaterial({roughness:.35, map:lienzo(128, 128, g => { g.fillStyle = PAPEL; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d8b797'; g.lineWidth = 6; g.strokeRect(0, 0, 128, 128); g.fillStyle = NEG; for (const p of PIPS[v]) { g.beginPath(); g.arc(30 + p % 3 * 34, 30 + Math.floor(p / 3) * 34, 12, 0, 7); g.fill(); } })}));
    dado = [0, 1].map(() => { const m = new T.Mesh(new T.BoxGeometry(.5, .5, .5), mats); m.castShadow = true; m.visible = false; mundo.add(m); return m; });
    losas.forEach((_, i) => pintaLosa(i));
  }

  /* Fichas: el personaje recortado sobre una peana de su color */
  function nueva(p) { const g = new T.Group(); g.add(pza(new T.CylinderGeometry(.26, .3, .09, 28), new T.MeshStandardMaterial({color:COL[p.piece], roughness:.35, metalness:.2}), 0, .05)); const m = new T.Mesh(new T.PlaneGeometry(.88, .88), new T.MeshStandardMaterial({transparent:true, alphaTest:.5, side:T.DoubleSide, roughness:.8})); m.position.y = .53; m.castShadow = true; g.add(m); img(`fichas/${p.piece + 1}.png`).then(i => { m.material.map = lienzo(360, 360, c => c.drawImage(i, 0, 0)); m.material.needsUpdate = true; }); g.userData.cara = m; mundo.add(g); return g; }
  function hueco(id) { const i = puesto[id] ?? J(id).pos, l = lugar(i), js = st.players.filter(p => !p.out && (puesto[p.id] ?? p.pos) === i), k = js.findIndex(p => p.id === id), m = js.length, x = m > 1 ? (k % 3 - (min(m, 3) - 1) / 2) * (l.esq ? .52 : .34) : 0, z = m > 3 ? (k < 3 ? .3 : -.28) : -.16; return [l.x + cos(l.ang) * x + sin(l.ang) * z, l.z - sin(l.ang) * x + cos(l.ang) * z]; }
  function coloca(salvo) { if (!mundo || st.phase === 'lobby') { for (const k in fich) mundo?.remove(fich[k]); fich = {}; return; } for (const p of st.players) { if (p.out) { if (fich[p.id] && !fich[p.id].userData.cae) { mundo.remove(fich[p.id]); delete fich[p.id]; } continue; } const f = fich[p.id] ??= nueva(p); if (p.id === salvo) continue; const [x, z] = hueco(p.id); f.position.set(x, 0, z); } }

  /* Cámara: baja y por fuera del tablero, detrás de la ficha que juega; al girar la esquina gira con ella */
  const c = {x:0, z:0, a:0, y:.45, listo:false}, mano = {a:0, h:0, d:1}; let tiembla = 0;
  const dif = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
  function camara(dt) {
    const f = quien && fich[quien], lob = !f; let x = 0, z = 0, a = lob ? performance.now() / 14000 : 0, dist = 4.1, alto = 2.75, y = .5; if (f) { x = f.position.x; z = f.position.z; a = giro(puesto[quien] ?? 0); } else { dist = U * .95; alto = U * .62; y = 0; }
    const k = c.listo ? 1 - exp(-dt * 5.5) : 1, k2 = c.listo ? 1 - exp(-dt * 3.2) : 1; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.a += dif(c.a, a) * k2; c.d = c.d ? c.d + (dist - c.d) * k2 : dist; c.h = c.h ? c.h + (alto - c.h) * k2 : alto; c.y += (y - c.y) * k2; c.listo = true;
    const A = c.a + mano.a, D = c.d * mano.d, H = max(.7, c.h * mano.d + mano.h), t = tiembla * (random() - .5) * .02; tiembla *= exp(-dt * 7); cam.position.set(c.x + sin(A) * D + t, H + t, c.z + cos(A) * D); const den = f ? 1.15 : 0; cam.lookAt(c.x - sin(A) * den, c.y, c.z - cos(A) * den); cam.updateMatrixWorld();
  }

  /* Bucle y tweens */
  const tw = new Set(); let ult = 0, W = 0, H = 0;
  const tween = (ms, f) => new Promise(ok => { const t = {t0:performance.now(), ms:max(1, ms), f, fin:() => { if (!tw.delete(t)) return; f(1); ok(); }}; tw.add(t); setTimeout(t.fin, ms + 120); });
  function cuadro(ah) {
    if (!activa) return; requestAnimationFrame(cuadro); if (!st || !mundo) return; const dt = min(.1, (ah - ult) / 1000 || .016); ult = ah; const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    for (const t of [...tw]) { const u = (performance.now() - t.t0) / t.ms; u >= 1 ? t.fin() : t.f(u); } camara(dt);
    for (const k in fich) { const q = fich[k]; if (!q.userData.cae) q.rotation.y = Math.atan2(cam.position.x - q.position.x, cam.position.z - q.position.z); }
    if (!quieto.matches) { mundo.getObjectByName('cartel').rotation.y = ah / 9000; for (const L of losas) if (L.n === 5) { const j = L.t.getObjectByName('gema'); if (j) { j.rotation.y = ah / 700; j.position.y = .78 + sin(ah / 500) * .02; } } } r.render(esc, cam);
  }
  const v = new T.Vector3(), pant = (x, y, z) => { const b = caja.getBoundingClientRect(); v.set(x, y, z).project(cam); const m = 24, X = b.left + (v.x + 1) / 2 * b.width, Y = b.top + (1 - v.y) / 2 * b.height; return v.z > 1 ? [b.left + b.width / 2, b.bottom - m] : [min(b.right - m, max(b.left + m, X)), min(b.bottom - m, max(b.top + m, Y))]; };

  /* Arrastrar gira, rueda acerca, tocar una casilla abre su información, doble clic recoloca */
  const lz = r.domElement, ray = new T.Raycaster(), pt = new T.Vector2(); let tira = null;
  lz.onpointerdown = e => { tira = {x:e.clientX, y:e.clientY, a:mano.a, h:mano.h, m:0}; lz.setPointerCapture(e.pointerId); };
  lz.onpointermove = e => { if (!tira) return; const dx = e.clientX - tira.x, dy = e.clientY - tira.y; tira.m = max(tira.m, abs(dx) + abs(dy)); if (tira.m < 6) return; mano.a = tira.a - dx / 200; mano.h = min(9, max(-1.9, tira.h + dy / 70)); };
  lz.onpointerup = e => { const t = tira; tira = null; if (!t || t.m > 6) return; const b = lz.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(pt, cam); const q = ray.intersectObjects(losas.map(l => l.m))[0]; if (q) detalle(q.object.userData.i); }; lz.onpointercancel = () => { tira = null; };
  lz.addEventListener('wheel', e => { e.preventDefault(); mano.d = min(2.8, max(.6, mano.d * (1 + e.deltaY / 900))); }, {passive:false}); lz.ondblclick = () => Object.assign(mano, {a:0, h:0, d:1});

  const api = {
    get activa() { return activa; },
    activar(x) { const antes = activa; activa = x; if (x && !antes) { c.listo = false; if (st) monta(); requestAnimationFrame(cuadro); } },
    tablero() { if (activa) monta(); }, casilla(i) { if (activa && losas[i]) pintaLosa(i); }, fichas() { if (activa) coloca(); },
    sigue(id) { if (quien !== id) { quien = id; Object.assign(mano, {a:0, h:0}); } }, sacude(p) { if (!quieto.matches) tiembla = p; },
    async salto(id, i, ms, alto) { const f = fich[id]; if (!f) return; const a = f.position.clone(), [x, z] = hueco(id), h = alto * .75; coloca(id); await tween(ms, u => { f.position.set(a.x + (x - a.x) * u, sin(u * PI) * h, a.z + (z - a.z) * u); const s = u < .12 || u > .88 ? .88 : 1.05; f.scale.set(2 - s, s, 2 - s); }); f.scale.set(1, 1, 1); const L = losas[i]; if (L && ms > 80) tween(200, u => { L.g.position.y = -.05 * sin(u * PI); }); },
    async lanza(d) {
      const i = puesto[quien] ?? 0, l = lugar(i), a = giro(i), ux = sin(a), uz = cos(a), D = l.esq ? 1.95 : 1.5, NOR = {3:[1, 0, 0], 4:[-1, 0, 0], 1:[0, 1, 0], 6:[0, -1, 0], 2:[0, 0, 1], 5:[0, 0, -1]}, up = new T.Vector3(0, 1, 0);
      await Promise.all(dado.map((m, k) => { const s = k ? 1 : -1, x = l.x - ux * D + uz * s * .78, z = l.z - uz * D - ux * s * .78, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(...NOR[d[k]]), up).premultiply(new T.Quaternion().setFromAxisAngle(up, a + (random() - .5) * .7)), e = new T.Vector3(random() - .5, random() - .5, random() - .5).normalize(), g = new T.Quaternion(); m.visible = true; const x0 = l.x + ux * 1.6 + uz * s * 1.4, z0 = l.z + uz * 1.6 - ux * s * 1.4;
        return tween(quieto.matches ? 1 : (1050 + k * 130) * vel, u => { const v = 1 - (1 - u) ** 2, b = u < .55 ? 1.9 * (1 - (u / .55) ** 2) + sin(u / .55 * PI) * .7 : u < .8 ? sin((u - .55) / .25 * PI) * .5 : sin((u - .8) / .2 * PI) * .15; m.position.set(x0 + (x - x0) * v, .25 + max(0, b), z0 + (z - z0) * v); m.quaternion.copy(q).multiply(g.setFromAxisAngle(e, (1 - v) * 17)); }); }));
    },
    mejora(i) { const L = losas[i]; if (!activa || !L) return; trofeos(i, st.props[i].lvl); const t = L.t.children.at(-1); if (t && !quieto.matches) tween(620, u => { const b = u < .6 ? 2.2 * (1 - (u / .6) ** 2) : sin((u - .6) / .4 * PI) * .22; t.position.y = b; t.rotation.y = (1 - u) * 9; }); },
    cae(id) { const f = fich[id]; if (!activa || !f) return; f.userData.cae = true; tween(900, u => { f.position.y = sin(u * PI) * 1.6 - u * u * 3; f.rotation.z = u * 5; }).then(() => { mundo.remove(f); delete fich[id]; }); },
    medio(el) { if (!activa || !mundo || !el) return null; if (/^c\d+$/.test(el.id)) { const l = lugar(+el.id.slice(1)); return pant(l.x, .1, l.z); } if (el.classList?.contains('f')) { const f = fich[el.dataset.p]; return f && pant(f.position.x, .6, f.position.z); } if (el.id === 'dados') return dado[0]?.visible ? pant((dado[0].position.x + dado[1].position.x) / 2, .3, (dado[0].position.z + dado[1].position.z) / 2) : null; return null; },
    _pinta() { camara(1); r.render(esc, cam); }, _info: () => r.info.render
  };
  return api;
}
