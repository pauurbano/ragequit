// Vista 3D del tablero. Lee el estado y las utilidades de juego.js (st, puesto, COL, portada, ico…).
import * as T from './lib/three.module.min.js';
const E = 1.75, NEG = '#1a1b1c', PAPEL = '#f1e9d8', ORO = '#d9c092', { PI, sin, cos, min, max, random, abs, exp } = Math;
// Rendimiento: solo se dibuja cuando algo cambia, las sombras se recalculan con cuentagotas,
// las piezas repetidas van fundidas en una malla y la resolución baja sola si el equipo va justo.

export function crear(caja) {
  const r = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'}), movil = innerWidth < 860; let pr = min(devicePixelRatio || 1, movil ? 1.5 : 1.75); r.setPixelRatio(pr); r.shadowMap.enabled = true; r.shadowMap.type = movil ? T.PCFShadowMap : T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.16; caja.append(r.domElement);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 90), ani = min(8, r.capabilities.getMaxAnisotropy()); esc.background = new T.Color('#1a1f20'); esc.fog = new T.Fog('#1a1f20', 13, 34);
  // reflejos de estudio: ventanal cálido, contraluz frío y una franja alta
  { const h = new T.Scene(), luz = (c, x, y, z, w, a, k = 1) => { const m = new T.Mesh(new T.PlaneGeometry(w, a), new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k), side:T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); h.add(m); }; h.background = new T.Color('#23282a'); luz('#fff2da', 5, 5, 4, 5, 5, 3.2); luz('#c9dbe6', -7, 3, -4, 3, 7, 1.8); luz('#ffffff', 0, 7, 0, 9, 1.6, 2.4); luz('#d9c092', 0, 1.5, -8, 9, 1.5, 1.6); const g = new T.PMREMGenerator(r); esc.environment = g.fromScene(h, .02).texture; esc.environmentIntensity = .55; g.dispose(); }
  esc.add(new T.HemisphereLight('#fffaf0', '#33463e', 1.15)); const sol = new T.DirectionalLight('#fff4e4', 2.1); sol.position.set(7, 12, 6); sol.castShadow = true; sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048); Object.assign(sol.shadow.camera, {left:-11, right:11, top:11, bottom:-11, near:2, far:30}); sol.shadow.bias = -.0004; sol.shadow.normalBias = .025; sol.shadow.radius = 4; esc.add(sol); const contra = new T.DirectionalLight('#a9c6d8', .7); contra.position.set(-8, 6, -7); esc.add(contra);
  let sucio = 3, sombra = 2; const cambia = (n = 2) => { sucio = max(sucio, n); sombra = max(sombra, 1); };

  /* Geometría: esquinas redondeadas y fusión de piezas fijas */
  function redondo(w, h, d, q, s = 3) { const g = new T.BoxGeometry(w, h, d, s * 2, s * 2, s * 2), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(max(-w / 2 + q, min(w / 2 - q, v.x)), max(-h / 2 + q, min(h / 2 - q, v.y)), max(-d / 2 + q, min(d / 2 - q, v.z))); v.sub(c); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, i); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * q, c.y + v.y * q, c.z + v.z * q); } return g; }
  function funde(ms) { const P = [], Q = []; for (const m of ms) { m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); P.push(...g.attributes.position.array); Q.push(...g.attributes.normal.array); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); return g; }

  /* Texturas */
  const imgs = {}, img = u => imgs[u] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  const svg = (s, c = NEG) => 'data:image/svg+xml,' + encodeURIComponent(s.replace(/currentColor/g, c).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = ani; return t; };
  const cubre = (g, i, x, y, w, h, dentro) => { if (!i) return; const k = (dentro ? min : max)(w / i.width, h / i.height), a = i.width * k, b = i.height * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(i, x + (w - a) / 2, y + (h - b) / 2, a, b); g.restore(); };
  const rotulo = (g, t, x, y, an, px, f = 'DM Sans') => { g.font = `650 ${px}px "${f}",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = []; for (const w of t.split(' ')) { const u = ls.at(-1); if (u && g.measureText(u + ' ' + w).width < an) ls[ls.length - 1] += ' ' + w; else ls.push(w); } const k = min(1, an / max(...ls.map(l => g.measureText(l).width))); g.font = `650 ${px * k}px "${f}",sans-serif`; ls.forEach((l, i) => g.fillText(l, x, y + i * px * 1.08)); return ls.length * px * 1.08; };

  // el logotipo partido, igual que en la interfaz
  const logo = (g, x, y, an, c1, c2) => { g.save(); g.font = '800 100px Unbounded'; g.letterSpacing = '-4.5px'; const w0 = g.measureText('RAGEQUIT').width, px = 100 * an / w0; g.font = `800 ${px}px Unbounded`; g.letterSpacing = -.045 * px + 'px'; g.textAlign = 'left'; g.textBaseline = 'middle'; const L = x - an / 2; for (const [c, dx, dy, a, b, s] of [[c1, 0, 0, .18, -.14, -1], [c2, .075, .055, .18, -.14, 1]]) { g.save(); g.translate(dx * px, dy * px); g.beginPath(); g.moveTo(L - px, y + a * px); g.lineTo(L + an + px, y + b * px); g.lineTo(L + an + px, y + s * px * 2); g.lineTo(L - px, y + s * px * 2); g.clip(); g.fillStyle = c; g.fillText('RAGEQUIT', L, y); g.restore(); } g.restore(); };

  // mesa de madera oscura, dibujada a mano: tablones con veta
  const veta = lienzo(1024, 1024, (g, w) => { for (let k = 0; k < 4; k++) { const x = k * 256, l = 13 + random() * 5; g.fillStyle = `hsl(28 16% ${l}%)`; g.fillRect(x, 0, 256, w); for (let i = 0; i < 90; i++) { const a = x + random() * 256, o = random() * 9; g.strokeStyle = `hsl(28 ${10 + random() * 14}% ${l + (random() - .55) * 9}% / .5)`; g.lineWidth = .6 + random() * 2.4; g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(a + o, w * .3, a - o, w * .7, a, w); g.stroke(); } g.fillStyle = '#0008'; g.fillRect(x, 0, 2.5, w); } }); veta.wrapS = veta.wrapT = T.RepeatWrapping; veta.repeat.set(7, 7); veta.rotation = .5;
  const suelo = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({map:veta, roughness:.5, metalness:.05})); suelo.rotation.x = -PI / 2; suelo.position.y = -.4; suelo.receiveShadow = true; esc.add(suelo);

  /* Trofeos originales: copa arcade con corazón de píxeles (mejora) y corona con gema (leyenda) */
  const oro = new T.MeshStandardMaterial({color:'#e0b765', metalness:1, roughness:.26, emissive:'#5a3c10', emissiveIntensity:.35}), oscuro = new T.MeshStandardMaterial({color:'#191c1d', metalness:.35, roughness:.32}), rosa = new T.MeshStandardMaterial({color:'#b5423a', metalness:.1, roughness:.3, emissive:'#4a120e', emissiveIntensity:.5}), gema = new T.MeshStandardMaterial({color:'#4fae88', metalness:.15, roughness:.06, emissive:'#1f6b4d', emissiveIntensity:.8, flatShading:true});
  const pza = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
  const G = {base:new T.BoxGeometry(.2, .05, .2), base2:new T.BoxGeometry(.15, .035, .15), copa:new T.LatheGeometry([[0, 0], [.05, 0], [.022, .03], [.018, .08], [.05, .11], [.085, .16], [.095, .23], [.082, .23], [.06, .15], [0, .13]].map(p => new T.Vector2(...p)), 20), asa:new T.TorusGeometry(.038, .011, 8, 14), px:new T.BoxGeometry(.021, .021, .021),
    b1:new T.CylinderGeometry(.27, .31, .09, 8), b2:new T.CylinderGeometry(.19, .23, .08, 8), fuste:new T.CylinderGeometry(.075, .13, .3, 8), aro:new T.CylinderGeometry(.2, .17, .09, 8, 1, true), punta:new T.ConeGeometry(.052, .17, 4), bola:new T.SphereGeometry(.026, 10, 8), gema:new T.OctahedronGeometry(.125)};
  const oro2 = oro.clone(); oro2.side = T.DoubleSide;
  const pg = {}; // plantillas fundidas por material: cada trofeo son 3 o 4 mallas, no treinta
  const plantilla = (k, ps) => { if (!pg[k]) { const m = new Map(); for (const p of ps()) { m.has(p.material) || m.set(p.material, []); m.get(p.material).push(p); } pg[k] = [...m].map(([mat, l]) => [funde(l), mat]); } const g = new T.Group(); for (const [geo, mat] of pg[k]) { const x = new T.Mesh(geo, mat); x.castShadow = true; g.add(x); } return g; };
  const copa = () => plantilla('copa', () => [pza(G.base, oscuro, 0, .025), pza(G.base2, oro, 0, .067), pza(G.copa, oro2, 0, .085), pza(G.asa, oro, .105, .265), pza(G.asa, oro, -.105, .265), ...['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'].flatMap((f, y) => [...f].flatMap((c, x) => c === 'x' ? [pza(G.px, rosa, (x - 2) * .021, .425 - y * .021)] : []))]);
  function leyenda() { const g = plantilla('leyenda', () => [pza(G.b1, oscuro, 0, .045), pza(G.b2, oro, 0, .13), pza(G.fuste, oscuro, 0, .32), pza(G.aro, oro2, 0, .51), ...Array.from({length:8}, (_, i) => { const a = i * PI / 4, x = sin(a) * .185, z = cos(a) * .185; return [pza(G.punta, oro, x, .63, z), pza(G.bola, oro, x, .73, z)]; }).flat()]); const j = pza(G.gema, gema, 0, .78); j.name = 'gema'; g.add(j); return g; }

  /* Tablero */
  let mundo = null, firmaT = '', N = 11, U = 12.5, losas = [], fich = {}, dado = [], activa = false, quien = null;
  const eje = c => (c === 0 ? E / 2 : c === N - 1 ? U - E / 2 : E + c - .5) - U / 2;
  const lugar = i => { const [x, y] = pos(i), s = Math.floor(i / (N - 1)); return {x:eje(x), z:eje(y), s, esq:i % (N - 1) === 0, ang:-PI / 2 * s}; };
  const giro = i => { const l = lugar(i); return l.ang + (l.esq ? PI / 4 : 0); }; // desde dónde se mira la casilla
  async function pintaLosa(i) {
    const L = losas[i], t = st.board[i], jug = st.phase !== 'lobby', o = jug && st.props?.[i], d = o && o.owner && J(o.owner), f = JSON.stringify([t.name, !!conFoto(t), d ? d.piece : -1, o ? [o.mort, o.lvl, !!o.ddos] : 0]); if (L.f === f) return; L.f = f; const esq = L.l.esq;
    const foto = conFoto(t) ? await img(portada(t.name)) : null, ic = foto ? null : await img(svg(icoDe(i))); if (L.f !== f || losas[i] !== L) return;
    const w = esq ? 448 : 256, h = 448, tx = lienzo(w, h, g => {
      g.fillStyle = PAPEL; g.fillRect(0, 0, w, h); g.fillStyle = NEG;
      if (esq) { g.drawImage(ic, w * .26, h * .15, w * .48, h * .48); rotulo(g, t.name, w / 2, h * .79, w * .8, 42, 'Unbounded'); }
      else { const y0 = t.t === 'P' ? 58 : 0, y1 = t.price || t.amt ? h - 56 : h;
        if (t.t === 'P') { cubre(g, foto, 0, y0, w, y1 - y0); g.fillStyle = t.color; g.fillRect(0, 0, w, y0); g.fillStyle = NEG; g.globalAlpha = .5; g.fillRect(0, y0 - 4, w, 4); g.globalAlpha = 1; }
        else { if (foto) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, y1); g.fillStyle = NEG; } const a = rotulo(g, t.name, w / 2, 44, w * .9, 38); foto ? cubre(g, foto, 14, 30 + a, w - 28, y1 - a - 44, true) : g.drawImage(ic, w * .22, 76 + a, w * .56, w * .56); }
        if (o && (o.mort || o.ddos)) { g.fillStyle = '#0e0f10c4'; g.fillRect(0, y0, w, y1 - y0); g.fillStyle = PAPEL; rotulo(g, o.mort ? 'En pausa' : 'DDoS', w / 2, h * .47, w * .8, 46); }
        if (y1 < h) { g.fillStyle = d ? COL[d.piece] : PAPEL; g.fillRect(0, y1, w, h - y1); g.fillStyle = d ? '#fff' : NEG; rotulo(g, String(t.price || '−' + t.amt), w / 2, h - 27, w * .9, 40); } } });
    L.m.material.map?.dispose(); L.m.material.map = tx; L.m.material.color.set('#fff'); L.m.material.needsUpdate = true; cambia();
    // cartel del dueño, detrás de la casilla
    if (L.c) { L.g.remove(L.c); L.c.material.map.dispose(); L.c.material.dispose(); L.c = null; }
    if (d) { const p = await img(`fichas/${d.piece + 1}.png?v=2`); if (L.f !== f) return; const m = new T.Mesh(new T.PlaneGeometry(.86, .86), new T.MeshStandardMaterial({transparent:true, alphaTest:.4, side:T.DoubleSide, roughness:.6, map:lienzo(256, 256, g => { g.fillStyle = COL[d.piece]; g.beginPath(); g.moveTo(8, 256); g.lineTo(28, 150); g.quadraticCurveTo(34, 126, 60, 126); g.lineTo(196, 126); g.quadraticCurveTo(222, 126, 228, 150); g.lineTo(248, 256); g.fill(); g.beginPath(); g.arc(128, 92, 88, 0, 7); g.fill(); g.fillStyle = PAPEL; g.beginPath(); g.arc(128, 92, 77, 0, 7); g.fill(); g.save(); g.clip(); cubre(g, p, 58, 24, 140, 140, true); g.restore(); })})); m.position.set(0, .43, -E / 2 - .05); m.castShadow = true; L.g.add(m); L.c = m; cambia(); }
    trofeos(i, o ? o.lvl : 0);
  }
  function trofeos(i, n) { const L = losas[i]; if (L.n === n) return; setTimeout(() => { ley = losas.some(q => q.n === 5); }); if (L.t) L.g.remove(L.t); L.n = n; L.t = new T.Group(); L.t.position.set(0, .01, -E / 2 + .13); if (n === 5) L.t.add(leyenda()); else for (let k = 0; k < n; k++) { const c = copa(); c.position.x = (k - (n - 1) / 2) * .24; L.t.add(c); } L.g.add(L.t); cambia(); }
  function ciudad(R) { // en el centro, una ciudad de servidores
    const g = new T.Group(), ven = lienzo(64, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 5; x < w; x += 12) if (random() < .4) { c.fillStyle = ['#ffdf9e', '#ffeccb', '#c99b52', '#8fc3a7'][Math.floor(random() ** 1.6 * 4)]; c.fillRect(x, y, 7, 5); } });
    const q = []; for (let x = -R; x <= R + .01; x += .62) for (let z = -R; z <= R + .01; z += .62) { const d = Math.hypot(x, z) / R; if (d < 1.12 && random() < .86) q.push([x + (random() - .5) * .14, z + (random() - .5) * .14, .3 + max(0, 1.12 - d) * (.6 + random() * .95), .34 + random() * .16]); }
    const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({color:'#fff', roughness:.38, metalness:.45, emissive:'#fff', emissiveMap:ven, emissiveIntensity:.8}), q.length), M = new T.Matrix4(), C = new T.Color(); q.forEach(([x, z, h, w], i) => { M.makeScale(w, h, w).setPosition(x, h / 2, z); m.setMatrixAt(i, M); m.setColorAt(i, C.set(['#2a2f32', '#1f2426', '#24443a', '#363b3e'][i % 4])); }); m.castShadow = m.receiveShadow = true; g.add(m);
    const lg = lienzo(1024, 256, (c, w, h) => { c.fillStyle = '#121415'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a98a55'; c.lineWidth = 5; c.strokeRect(16, 16, w - 32, h - 32); logo(c, w / 2 - 6, h / 2, w * .8, '#faf6ed', ORO); }), la = new T.MeshBasicMaterial({map:lg}), ne = oscuro, car = new T.Mesh(new T.BoxGeometry(2.1, .525, 2.1), [la, la, ne, ne, la, la]); car.position.y = 2.2; car.name = 'cartel'; g.add(car, pza(new T.CylinderGeometry(.045, .045, 2.2, 10), oro, 0, 1.1)); return g;
  }
  function mazo(k, c, x, z) { const g = new T.Group(), hojas = n => Array.from({length:5}, (_, i) => { const m = pza(new T.BoxGeometry(.8, .024, 1.1), oscuro, 0, .02 + (i * 2 + n) * .026); m.rotation.y = (random() - .5) * .07; return m; }); for (const [n, col] of [[0, c], [1, PAPEL]]) { const m = new T.Mesh(funde(hojas(n)), new T.MeshStandardMaterial({color:col, roughness:.7})); m.castShadow = m.receiveShadow = true; g.add(m); } const t = new T.Mesh(new T.PlaneGeometry(.79, 1.09), new T.MeshStandardMaterial({color:c, roughness:.6})); t.rotation.x = -PI / 2; t.position.y = .284; t.receiveShadow = true; g.add(t); img(svg(ico(k), ORO)).then(i => { t.material.map = lienzo(256, 354, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.strokeStyle = '#a98a55'; q.lineWidth = 3; q.strokeRect(15, 15, w - 30, h - 30); q.drawImage(i, 66, 84, 124, 124); q.fillStyle = ORO; rotulo(q, k === 'L' ? 'Loot box' : 'Notas del parche', w / 2, 254, w * .74, 32); }); t.material.color.set('#fff'); t.material.needsUpdate = true; cambia(); }); g.position.set(x, .01, z); g.rotation.y = Math.atan2(x, z); return g; }
  function monta() {
    const f = st.tam + st.board.map(t => t.name).join(); if (f === firmaT) return; firmaT = f; if (mundo) { esc.remove(mundo); mundo.traverse(o => { o.material?.map?.dispose?.(); }); } mundo = new T.Group(); esc.add(mundo); N = st.tam / 4 + 1; U = 2 * E + N - 2; fich = {}; losas = [];
    // bandeja lacada con filete de latón, y fieltro verde en el centro
    const laca = new T.MeshStandardMaterial({color:'#15181a', roughness:.3, metalness:.25}), base = new T.Mesh(redondo(U + .75, .36, U + .75, .12), laca); base.position.y = -.215; base.castShadow = base.receiveShadow = true; const F = U + .16, filete = new T.Mesh(funde([[0, -F / 2, F, .035], [0, F / 2, F, .035], [-F / 2, 0, .035, F], [F / 2, 0, .035, F]].map(([x, z, a, b]) => pza(new T.BoxGeometry(a, .03, b), oro, x, -.025, z))), oro);
    const fieltro = lienzo(256, 256, (g, w) => { g.fillStyle = '#1d4033'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { g.fillStyle = random() < .5 ? '#ffffff0a' : '#0000001c'; g.fillRect(random() * w, random() * w, 1 + random() * 2, 1); } }); fieltro.wrapS = fieltro.wrapT = T.RepeatWrapping; fieltro.repeat.set(5, 5); const centro = new T.Mesh(new T.PlaneGeometry(N - 2.06, N - 2.06), new T.MeshStandardMaterial({map:fieltro, roughness:1})); centro.rotation.x = -PI / 2; centro.position.y = -.02; centro.receiveShadow = true; mundo.add(base, filete, centro);
    const planos = [], cuerpos = [], carton = new T.MeshStandardMaterial({color:'#d3c6a9', roughness:.8});
    st.board.forEach((t, i) => { const l = lugar(i), g = new T.Group(); g.position.set(l.x, 0, l.z); g.rotation.y = l.ang; const an = l.esq ? E - .05 : .95, m = new T.Mesh(planos[+l.esq] ??= new T.PlaneGeometry(an, E - .05), new T.MeshStandardMaterial({color:PAPEL, roughness:.55})), k = new T.Mesh(cuerpos[+l.esq] ??= new T.BoxGeometry(an, .07, E - .05), carton); m.rotation.x = -PI / 2; m.position.y = .036; k.castShadow = k.receiveShadow = m.receiveShadow = true; m.userData.i = i; g.add(k, m); mundo.add(g); losas.push({g, m, l, n:0}); });
    const h = (N - 2) / 2; mundo.add(ciudad(h - 2)); const k = h - .95; mundo.add(mazo('L', '#1b1d1f', -k, k), mazo('C', '#0f241d', k, k), mazo('L', '#1b1d1f', k, -k), mazo('C', '#0f241d', -k, -k));
    const mats = [3, 4, 1, 6, 2, 5].map(v => new T.MeshStandardMaterial({roughness:.22, map:lienzo(128, 128, g => { g.fillStyle = '#f7f0df'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#17191a'; for (const p of PIPS[v]) { g.beginPath(); g.arc(30 + p % 3 * 34, 30 + Math.floor(p / 3) * 34, 12, 0, 7); g.fill(); } })}));
    let dadoG; dado = [0, 1].map(() => { const m = new T.Mesh(dadoG ??= redondo(.5, .5, .5, .085), mats); m.castShadow = true; m.visible = false; mundo.add(m); return m; });
    losas.forEach((_, i) => pintaLosa(i)); cambia(4);
  }

  /* Fichas: la imagen de cada jugador, plana, dentro de una plancha de acrílico cortada por su silueta */
  let peana, aro; const L0 = .9, placas = {};
  const acr = new T.MeshStandardMaterial({color:'#eef6f4', transparent:true, opacity:.2, roughness:.05, metalness:.1, depthWrite:false}), canto = new T.MeshStandardMaterial({color:'#f4fffb', transparent:true, opacity:.6, roughness:.12, metalness:.2, emissive:'#9fc9bd', emissiveIntensity:.18});
  function silueta(im) { // contorno de la imagen con un margen alrededor, como los soportes acrílicos de verdad
    const n = 84, b = 7, k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d', {willReadFrequently:true}); g.drawImage(im, b, b, n - 2 * b, n - 2 * b); const d = g.getImageData(0, 0, n, n).data, M = new Uint8Array(n * n), R = 4;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 90) for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (u * u + v * v <= R * R + 1) { const X = x + u, Y = y + v; if (X > 0 && Y > 0 && X < n - 1 && Y < n - 1) M[Y * n + X] = 1; }
    for (let y = n - b - 9; y < n - 3; y++) for (let x = Math.round(n * .33); x < n * .67; x++) M[y * n + x] = 1; // pestaña que encaja en la peana
    const F = new Uint8Array(n * n), q = [0]; F[0] = 1; while (q.length) { const c = q.pop(), x = c % n; for (const e of [x && c - 1, x < n - 1 && c + 1, c - n, c + n]) if (e !== false && e >= 0 && e < n * n && !F[e] && !M[e]) { F[e] = 1; q.push(e); } } // sin agujeros
    const D = (x, y) => x >= 0 && y >= 0 && x < n && y < n && !F[y * n + x], sig = new Map(), une = (a, z) => { sig.has(a) || sig.set(a, []); sig.get(a).push(z); }, id = (x, y) => y * (n + 1) + x;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (D(x, y)) { if (!D(x, y - 1)) une(id(x, y), id(x + 1, y)); if (!D(x + 1, y)) une(id(x + 1, y), id(x + 1, y + 1)); if (!D(x, y + 1)) une(id(x + 1, y + 1), id(x, y + 1)); if (!D(x - 1, y)) une(id(x, y + 1), id(x, y)); }
    let mejor = []; while (sig.size) { const a = sig.keys().next().value, l = []; let c = a; do { l.push(c); const z = sig.get(c), w = z.pop(); if (!z.length) sig.delete(c); c = w; } while (c !== a && sig.has(c)); if (l.length > mejor.length) mejor = l; }
    let pts = mejor.map(c => [c % (n + 1), Math.floor(c / (n + 1))]); for (let v = 0; v < 3; v++) pts = pts.map((_, i) => { const a = pts.at(i - 1), c = pts[i], z = pts[(i + 1) % pts.length]; return [(a[0] + c[0] * 2 + z[0]) / 4, (a[1] + c[1] * 2 + z[1]) / 4]; });
    const e = L0 / (n - 2 * b); return new T.Shape(pts.filter((_, i) => i % 2 === 0).map(([x, y]) => new T.Vector2((x - n / 2) * e, (n - b - y) * e))); // origen: centro de la base de la imagen
  }
  const placa = k => placas[k] ??= img(`fichas/${k + 1}.png?v=2`).then(i => { if (!i) return null; const geo = new T.ExtrudeGeometry(silueta(i), {depth:.05, bevelEnabled:true, bevelSize:.008, bevelThickness:.008, bevelSegments:1, steps:1}); geo.translate(0, 0, -.025); return {geo, map:lienzo(360, 360, c => c.drawImage(i, 0, 0))}; });
  function nueva(p) {
    const g = new T.Group(), f = new T.Group(); f.position.y = .185; g.userData.f = f;
    g.add(pza(peana ??= new T.LatheGeometry([[0, 0], [.31, 0], [.32, .012], [.32, .025], [.3, .035], [.3, .15], [.285, .165], [0, .165]].map(p => new T.Vector2(...p)), 40), new T.MeshStandardMaterial({color:COL[p.piece], roughness:.24, metalness:.55}), 0, .036), pza(aro ??= new T.TorusGeometry(.293, .008, 6, 40).rotateX(PI / 2), oro, 0, .198), f);
    const chapa = new T.Mesh(new T.CylinderGeometry(.304, .304, .102, 24, 1, true, -.85, 1.7), new T.MeshStandardMaterial({roughness:.35, metalness:.3, map:lienzo(512, 101, (c, w, h) => { c.fillStyle = '#15181a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a98a55'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = ORO; c.font = '700 66px Unbounded'; const k = min(1, (w - 40) / c.measureText(p.name).width); c.font = `700 ${66 * k}px Unbounded`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.name, w / 2, h / 2 + 3); })})); chapa.position.y = .128; g.add(chapa);
    placa(p.piece).then(a => { if (!a) return; const m = new T.Mesh(new T.PlaneGeometry(L0, L0), new T.MeshStandardMaterial({map:a.map, alphaTest:.5, side:T.DoubleSide, roughness:.5})), k = new T.Mesh(a.geo, [acr, canto]); m.position.y = L0 / 2; m.castShadow = true; k.renderOrder = 2; f.add(m, k); cambia(3); });
    mundo.add(g); return g;
  }
  // Balanceo amortiguado de la figura sobre su peana
  const mece = (id, a, ms, n = 3) => { const f = fich[id]?.userData.f; if (activa && f && !quieto.matches) tween(ms, u => { f.rotation.z = sin(u * PI * 2 * n) * a * (1 - u) ** 2; }); };
  function hueco(id) { const i = puesto[id] ?? J(id).pos, l = lugar(i), js = st.players.filter(p => !p.out && (puesto[p.id] ?? p.pos) === i), k = js.findIndex(p => p.id === id), m = js.length, x = m > 1 ? (k % 3 - (min(m, 3) - 1) / 2) * (l.esq ? .52 : .34) : 0, z = m > 3 ? (k < 3 ? .3 : -.28) : -.16; return [l.x + cos(l.ang) * x + sin(l.ang) * z, l.z - sin(l.ang) * x + cos(l.ang) * z]; }
  function coloca(salvo) { cambia(); if (!mundo || st.phase === 'lobby') { for (const k in fich) mundo?.remove(fich[k]); fich = {}; return; } for (const p of st.players) { if (p.out) { if (fich[p.id] && !fich[p.id].userData.cae) { mundo.remove(fich[p.id]); delete fich[p.id]; } continue; } const f = fich[p.id] ??= nueva(p); if (p.id === salvo) continue; const [x, z] = hueco(p.id); f.position.set(x, 0, z); } }

  /* Cámara: baja y por fuera del tablero, detrás de la ficha que juega; al girar la esquina gira con ella */
  const c = {x:0, z:0, a:0, y:0, d:.02, h:20, n:0}, mano = {a:0, h:0, d:1}; let tiembla = 0, arriba = false; const cp = new T.Vector3(), cq = new T.Quaternion();
  const dif = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; }, plano = () => (U / 2 + .5) / Math.tan(PI * 25 / 180); // altura a la que el 3D coincide con el 2D
  function camara(dt) {
    const f = quien && fich[quien]; let x = 0, z = 0, a = 0, dist = U * .82, alto = U * .62, y = 0, den = 0; if (f) { x = f.position.x; z = f.position.z; a = giro(puesto[quien] ?? 0); dist = 4.1; alto = 2.75; y = .5; den = 1.15; } if (arriba) { x = z = y = den = 0; a = Math.round(c.a / (2 * PI)) * 2 * PI; dist = .02; alto = plano(); }
    const q = arriba ? 7 : 3.4, k = 1 - exp(-dt * (arriba ? 7 : 5.5)), k2 = 1 - exp(-dt * q); c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.a += dif(c.a, a) * k2; c.d += (dist - c.d) * k2; c.h += (alto - c.h) * k2; c.y += (y - c.y) * k2; c.n += (den - c.n) * k2;
    const m = arriba ? 0 : 1, A = c.a + mano.a * m, D = c.d * mano.d, H = max(.7, c.h * mano.d + mano.h * m), t = tiembla * (random() - .5) * .012; tiembla = tiembla < .05 ? 0 : tiembla * exp(-dt * 7); cam.position.set(c.x + sin(A) * D + t, H + t, c.z + cos(A) * D); cam.lookAt(c.x - sin(A) * c.n, c.y, c.z - cos(A) * c.n); cam.updateMatrixWorld();
    const mueve = cp.distanceToSquared(cam.position) > 2e-6 || abs(cq.dot(cam.quaternion)) < 1 - 1e-7; if (mueve) { cp.copy(cam.position); cq.copy(cam.quaternion); } return mueve;
  }

  /* Bucle: dibuja solo si algo se mueve; en reposo, casi nada */
  const tw = new Set(); let ult = 0, W = 0, H = 0, nf = 0, lento = 0, medidos = 0, ley = false;
  const tween = (ms, f) => new Promise(ok => { const t = {t0:performance.now(), ms:max(1, ms), f, fin:() => { if (!tw.delete(t)) return; f(1); cambia(); ok(); }}; tw.add(t); setTimeout(t.fin, ms + 120); });
  function cuadro(ah) {
    if (!activa) return; requestAnimationFrame(cuadro); if (!st || !mundo) return; const bruto = ah - ult, dt = min(.05, bruto / 1000 || .016); ult = ah; nf++; const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cambia(); }
    const vivo = tw.size > 0; for (const t of [...tw]) { const u = (performance.now() - t.t0) / t.ms; u >= 1 ? t.fin() : t.f(u); } const mueve = camara(dt);
    if (ley && !quieto.matches && nf % 3 === 0) { for (const L of losas) if (L.n === 5) { const j = L.t.getObjectByName('gema'); if (j) { j.rotation.y = ah / 900; j.position.y = .78 + sin(ah / 600) * .018; } } sucio = max(sucio, 1); }
    if (!vivo && !mueve && !sucio) return; if (sucio) sucio--;
    if (mueve) for (const k in fich) { const q = fich[k]; if (!q.userData.cae) q.rotation.y = Math.atan2(cam.position.x - q.position.x, cam.position.z - q.position.z); }
    if (sombra || (vivo && nf % 2 === 0) || (mueve && nf % 6 === 0)) { r.shadowMap.needsUpdate = true; if (sombra) sombra--; }
    r.render(esc, cam);
    // calidad adaptativa: si los cuadros se alargan, menos resolución y, al final, sin sombras en vivo
    if ((vivo || mueve) && bruto > 0 && bruto < 250) { lento += bruto; if (++medidos === 45) { if (lento / medidos > 23 && pr > .8) { pr = max(.8, pr * .8); r.setPixelRatio(pr); W = 0; } medidos = lento = 0; } }
  }
  const v = new T.Vector3(), pant = (x, y, z) => { const b = caja.getBoundingClientRect(); v.set(x, y, z).project(cam); const m = 24, X = b.left + (v.x + 1) / 2 * b.width, Y = b.top + (1 - v.y) / 2 * b.height; return v.z > 1 ? [b.left + b.width / 2, b.bottom - m] : [min(b.right - m, max(b.left + m, X)), min(b.bottom - m, max(b.top + m, Y))]; };

  /* Arrastrar gira, rueda acerca, tocar una casilla abre su información, doble clic recoloca */
  const lz = r.domElement, ray = new T.Raycaster(), pt = new T.Vector2(); let tira = null;
  lz.onpointerdown = e => { tira = {x:e.clientX, y:e.clientY, a:mano.a, h:mano.h, m:0}; lz.setPointerCapture(e.pointerId); };
  lz.onpointermove = e => { if (!tira) return; const dx = e.clientX - tira.x, dy = e.clientY - tira.y; tira.m = max(tira.m, abs(dx) + abs(dy)); if (tira.m < 6) return; mano.a = tira.a - dx / 200; mano.h = min(9, max(-1.9, tira.h + dy / 70)); };
  lz.onpointerup = e => { const t = tira; tira = null; cambia(); if (!t || t.m > 6) return; const b = lz.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(pt, cam); const q = ray.intersectObjects(losas.map(l => l.m))[0]; if (q) detalle(q.object.userData.i); }; lz.onpointercancel = () => { tira = null; };
  lz.addEventListener('wheel', e => { e.preventDefault(); mano.d = min(2.8, max(.6, mano.d * (1 + e.deltaY / 900))); }, {passive:false}); lz.ondblclick = () => Object.assign(mano, {a:0, h:0, d:1});

  const api = {
    get activa() { return activa; },
    activar(x) { const antes = activa; activa = x; if (x && !antes) { if (st) monta(); arriba = false; Object.assign(c, {x:0, z:0, a:0, y:0, n:0, d:.02, h:plano()}); Object.assign(mano, {a:0, h:0, d:1}); if (quieto.matches) for (let i = 0; i < 90; i++) camara(.05); ult = performance.now(); cambia(4); requestAnimationFrame(cuadro); } },
    despega() { arriba = true; Object.assign(mano, {a:0, h:0, d:1}); cambia(); return new Promise(ok => setTimeout(ok, 620)); },
    tablero() { if (activa) monta(); }, casilla(i) { if (activa && losas[i]) pintaLosa(i); }, fichas() { if (activa) coloca(); },
    sigue(id) { if (quien !== id) { quien = id; Object.assign(mano, {a:0, h:0}); cambia(); } }, sacude(p) { if (!quieto.matches) tiembla = p; },
async salto(id, i, ms, alto) { const f = fich[id]; if (!f) return; const a = f.position.clone(), [x, z] = hueco(id), h = alto * .75, q = f.userData.f; coloca(id); const va = Math.sign((x - a.x) * cos(f.rotation.y) - (z - a.z) * sin(f.rotation.y)) || 1; await tween(ms, u => { f.position.set(a.x + (x - a.x) * u, sin(u * PI) * h, a.z + (z - a.z) * u); q.rotation.z = -va * sin(u * PI) * .16; }); if (ms > 80) mece(id, .07 * va, 420, 2); const L = losas[i]; if (L && ms > 80) tween(200, u => { L.g.position.y = -.05 * sin(u * PI); }); },
    tiembla(id) { mece(id, .11, 700, 5); }, gira(id) { const f = fich[id]?.userData.f; if (activa && f && !quieto.matches) tween(800, u => { f.rotation.y = 2 * PI * (1 - (1 - u) ** 3); }).then(() => { f.rotation.y = 0; }); },
    async lanza(d) {
      const i = puesto[quien] ?? 0, l = lugar(i), a = giro(i), ux = sin(a), uz = cos(a), D = l.esq ? 1.95 : 1.5, NOR = {3:[1, 0, 0], 4:[-1, 0, 0], 1:[0, 1, 0], 6:[0, -1, 0], 2:[0, 0, 1], 5:[0, 0, -1]}, up = new T.Vector3(0, 1, 0);
      await Promise.all(dado.map((m, k) => { if (!d[k]) { m.visible = false; return; } const s = k ? 1 : -1, x = l.x - ux * D + uz * s * .78, z = l.z - uz * D - ux * s * .78, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(...NOR[d[k]]), up).premultiply(new T.Quaternion().setFromAxisAngle(up, a + (random() - .5) * .7)), e = new T.Vector3(random() - .5, random() - .5, random() - .5).normalize(), g = new T.Quaternion(); m.visible = true; const x0 = l.x + ux * 1.6 + uz * s * 1.4, z0 = l.z + uz * 1.6 - ux * s * 1.4;
        return tween(quieto.matches ? 1 : (1050 + k * 130) * vel, u => { const v = 1 - (1 - u) ** 2, b = u < .55 ? 1.9 * (1 - (u / .55) ** 2) + sin(u / .55 * PI) * .7 : u < .8 ? sin((u - .55) / .25 * PI) * .5 : sin((u - .8) / .2 * PI) * .15; m.position.set(x0 + (x - x0) * v, .24 + max(0, b), z0 + (z - z0) * v); m.quaternion.copy(q).multiply(g.setFromAxisAngle(e, (1 - v) * 17)); }); }));
    },
    mejora(i) { const L = losas[i]; if (!activa || !L) return; trofeos(i, st.props[i].lvl); const t = L.t.children.at(-1); if (t && !quieto.matches) tween(620, u => { const b = u < .6 ? 2.2 * (1 - (u / .6) ** 2) : sin((u - .6) / .4 * PI) * .22; t.position.y = b; t.rotation.y = (1 - u) * 9; }); },
    cae(id) { const f = fich[id]; if (!activa || !f) return; f.userData.cae = true; tween(900, u => { f.position.y = sin(u * PI) * 1.6 - u * u * 3; f.rotation.z = u * 5; }).then(() => { mundo.remove(f); delete fich[id]; }); },
    medio(el) { if (!activa || !mundo || !el) return null; if (/^c\d+$/.test(el.id)) { const l = lugar(+el.id.slice(1)); return pant(l.x, .1, l.z); } if (el.classList?.contains('f')) { const f = fich[el.dataset.p]; return f && pant(f.position.x, .6, f.position.z); } if (el.id === 'dados') return dado[0]?.visible ? !dado[1].visible ? pant(dado[0].position.x, .3, dado[0].position.z) : pant((dado[0].position.x + dado[1].position.x) / 2, .3, (dado[0].position.z + dado[1].position.z) / 2) : null; return null; },
    _pinta() { camara(1); r.render(esc, cam); }, _info: () => r.info.render
  };
  return api;
}
