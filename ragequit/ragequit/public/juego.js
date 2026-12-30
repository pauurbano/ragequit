'use strict';
const $ = id => document.getElementById(id), esc = x => String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), zz = ms => new Promise(r => setTimeout(r, ms));
const COL = ['#e8284f', '#1769e0', '#0b8f6a', '#b8480b', '#7b2fd0', '#16606e'];
const FIG = [ // mando, auriculares, ratón, tecla, cartucho, palanca
  '<path d="M9 13h22q8 0 8 10t-6 10q-4 0-6-6H13q-2 6-6 6-6 0-6-10t8-10z"/><path d="M8 20h7M11.5 16.5v7" stroke="#fff" stroke-width="3"/><circle cx="28" cy="18" r="2" fill="#fff"/><circle cx="32" cy="22" r="2" fill="#fff"/>',
  '<path d="M6 25V20a14 14 0 0 1 28 0v5" fill="none" stroke="currentColor" stroke-width="5"/><rect x="2" y="21" width="10" height="15" rx="4"/><rect x="28" y="21" width="10" height="15" rx="4"/><path d="M7 25v7M33 25v7" stroke="#fff" stroke-width="2"/>',
  '<rect x="9" y="4" width="22" height="33" rx="11"/><path d="M9 17h22M20 4v13" stroke="#fff" stroke-width="2"/><rect x="18" y="8" width="4" height="7" rx="2" fill="#fff"/>',
  '<path d="M7 5h26l5 31H2z"/><rect x="10" y="8" width="20" height="18" rx="4" fill="#fff"/><path d="M15 21l5-8 5 8z"/>',
  '<path d="M5 4h30v26l-4 7H9l-4-7z"/><rect x="10" y="9" width="20" height="13" rx="2" fill="#fff"/><path d="M13 32h14" stroke="#fff" stroke-width="3" stroke-dasharray="2 2"/>',
  '<circle cx="20" cy="9" r="8"/><path d="M20 14v14" stroke="currentColor" stroke-width="5"/><path d="M4 27h32v10H4z"/><circle cx="17" cy="6" r="2" fill="#fff"/><circle cx="30" cy="32" r="2.5" fill="#fff"/>'];
const fig = n => `<svg viewBox="-2 0 44 40" style="color:${COL[n]}"><g fill="currentColor" stroke="none">` + `<g style="paint-order:stroke" stroke-linecap="round">${FIG[n]}</g></g></svg>`;
let ses = null, st = null, me = null, on = {}, url = null, ver = 0, ultimo = -1, cola = [], ocupado = false, puesto = {}, firma = '', ficha = Math.floor(Math.random() * 6), finSub = 0, vivo = 0;
const LS = {get:k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
let son = LS.get('rq-son') !== false, ac;
function pip(...n) { if (!son) return; try { ac ??= new AudioContext(); n.forEach(([f, d], i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }); } catch {} }
let ta; const aviso = x => { $('aviso').textContent = x; clearTimeout(ta); ta = setTimeout(() => $('aviso').textContent = '', 3500); };
async function api(p, b) {
  const r = await fetch('/api/' + p, {method:b ? 'POST' : 'GET', headers:{'content-type':'application/json', 'x-token':ses?.token || ''}, body:b && JSON.stringify(b)});
  const j = await r.json().catch(() => ({error:'Sin conexión con la partida.'})); if (!r.ok) throw Object.assign(new Error(j.error), {code:r.status}); return j;
}
const act = async a => { try { await api('act', {room:ses.room, a}); return true; } catch (e) { aviso(e.message); return false; } };

/* Entrada */
const salaUrl = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
$('codigo').value = salaUrl; $('nombre').value = LS.get('rq-nombre') || '';
$('desfile').innerHTML = COL.map((_, i) => fig(i)).join('');
function pintaFichas() { $('fichas').innerHTML = COL.map((_, i) => `<button type="button" role="radio" aria-checked="${i === ficha}" aria-label="Ficha ${i + 1}" data-n="${i}">${fig(i)}</button>`).join(''); }
$('fichas').onclick = e => { const b = e.target.closest('button'); if (b) { ficha = +b.dataset.n; pintaFichas(); } }; pintaFichas();
const txtBoton = () => $('entrar').textContent = $('codigo').value.trim() ? 'Entrar en la sala' : 'Crear sala'; $('codigo').oninput = txtBoton; txtBoton();
$('entrada').onsubmit = async e => { e.preventDefault(); const name = $('nombre').value, room = $('codigo').value.trim().toUpperCase(); LS.set('rq-nombre', name);
  try { abrir({...await api(room ? 'join' : 'create', {name, room, piece:ficha}), name}); } catch (x) { aviso(x.message); } };
const prev = LS.get('rq-ses'); if (prev && (!salaUrl || salaUrl === prev.room)) { $('volver').hidden = false; $('volver').textContent = `Volver a la sala ${prev.room} como ${prev.name}`; $('volver').onclick = () => abrir(prev); }
function abrir(s) { ses = s; LS.set('rq-ses', s); try { sessionStorage.setItem('rq', JSON.stringify(s)); } catch {} history.replaceState(null, '', '?sala=' + s.room); $('puerta').hidden = true; $('mesa').hidden = false; ver = 0; ultimo = -1; bucle(++vivo); }
try { const s = JSON.parse(sessionStorage.getItem('rq')); if (s && (!salaUrl || s.room === salaUrl)) abrir(s); } catch {}
async function bucle(id) {
  while (id === vivo) try { const f = await api(`state?room=${ses.room}&v=${ver}`); if (id !== vivo) return; if (f.v !== ver) recibe(f); ver = f.v; }
  catch (e) { if (e.code === 403 || e.code === 404) { vivo++; try { sessionStorage.removeItem('rq'); } catch {} LS.set('rq-ses', null); $('mesa').hidden = true; $('puerta').hidden = false; $('volver').hidden = true; return aviso(e.message); } aviso('Reconectando…'); await zz(2000); }
}

/* Estado */
let caps = {}, dinero = {}, vel = 1;
const portada = n => caps[slug(n)] || dibuja(n);
function recibe(f) {
  st = f.s; me = f.me; on = f.online; url = f.url; caps = f.caps || {}; if (st.auction) finSub = Date.now() + st.auction.left;
  const nv = st.events.filter(e => e.n > ultimo), primera = ultimo < 0; ultimo = st.ev;
  if (!primera && nv.length < 25) cola.push(...nv); if (!ocupado) corre();
}
async function corre() {
  ocupado = true; if (cola.length) $('accion').querySelectorAll('button').forEach(b => b.disabled = true);
  while (cola.length) { vel = document.hidden ? 0 : cola.length > 12 ? .4 : 1; try { await anima(cola.shift()); } catch (e) { console.error(e); } }
  ocupado = false; pinta();
}
const J = id => st.players.find(p => p.id === id);

/* Animaciones (Web Animations) */
const quieto = matchMedia('(prefers-reduced-motion:reduce)'), BOTE = 'cubic-bezier(.3,1.6,.5,1)', SAL = 'cubic-bezier(.2,.8,.2,1)';
const mueve = (el, kf, ms, o = {}) => { const d = quieto.matches || !vel ? 1 : ms * vel; return Promise.race([el.animate(kf, {duration:d, easing:SAL, fill:'both', ...o, delay:(o.delay || 0) * vel}).finished.catch(() => {}), zz(d + (o.delay || 0) + 200)]); };
const pausa = ms => zz(quieto.matches ? ms * .6 : ms * vel);
const capa = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; $('capa').append(e); return e; };
const medio = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const pieza = id => $('tablero').querySelector(`.f[data-p="${id}"]`);
const sitio = id => id ? medio(pieza(id) || $('centro')) : medio($('dados'));
function banner(t, c, ms = 700) { const b = capa('banner'); b.textContent = t; b.style.setProperty('--b', c); return mueve(b, [{transform:'translateX(-110%) skewX(-12deg)'}, {transform:'none', offset:.28}, {transform:'none', offset:.72}, {transform:'translateX(110%) skewX(-12deg)'}], ms + 500, {easing:'ease-in-out'}).then(() => b.remove()); }
function sacude(px = 9) { return mueve($('tablero'), [0, -1, 1, -.7, .6, -.3, 0].map(k => ({transform:`translate(${k * px}px,${-k * px / 2}px)`})), 420, {fill:'none', easing:'linear'}); }
function chispas([x, y], n = 18, cs = ['#d8ff3e', '#ff5d8f', '#fff3e2']) { if (quieto.matches || !vel) return;
  for (let i = 0; i < n; i++) { const e = capa('conf'), a = Math.random() * 6.28, r = 60 + Math.random() * 110; e.style.cssText = `left:${x}px;top:${y}px;background:${cs[i % cs.length]}`; mueve(e, [{transform:'translate(-50%,-50%)', opacity:1}, {transform:`translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 40}px) rotate(${a * 200}deg) scale(.3)`, opacity:0}], 700 + Math.random() * 300).then(() => e.remove()); } }
function confeti() { if (quieto.matches) return; for (let i = 0; i < 130; i++) { const e = capa('conf'), x = Math.random() * innerWidth; e.style.cssText = `left:${x}px;top:-30px;background:${['#d8ff3e', '#ff5d8f', '#4cc3ff', '#ffd21f', '#fff'][i % 5]}`; e.animate([{transform:'none'}, {transform:`translate(${Math.random() * 200 - 100}px,${innerHeight + 60}px) rotate(${Math.random() * 1400}deg)`}], {duration:2200 + Math.random() * 2200, delay:Math.random() * 1200, easing:'ease-in', fill:'both'}).finished.then(() => e.remove(), () => {}); } }
async function monedas(de, a, amt) {
  const A = sitio(de), Z = sitio(a), n = quieto.matches ? 0 : Math.min(12, 3 + Math.floor(amt / 40)); pip([988, .05], [1318, .12]);
  const txt = (p, t, c) => { const e = capa('cifra'); e.textContent = t; e.style.cssText = `left:${p[0]}px;top:${p[1]}px;color:${c}`; mueve(e, [{transform:'translate(-50%,-20%) scale(.4)', opacity:0}, {transform:'translate(-50%,-120%) scale(1.15)', opacity:1, offset:.25}, {transform:'translate(-50%,-190%)', opacity:0}], 1300).then(() => e.remove()); };
  if (de) txt(A, '−' + amt, '#ff8fb0');
  await Promise.all(Array.from({length:n}, (_, i) => { const e = capa('moneda'), mx = (Z[0] - A[0]) / 2 + (Math.random() - .5) * 120, my = (Z[1] - A[1]) / 2 - 90 - Math.random() * 60; e.style.cssText = `left:${A[0]}px;top:${A[1]}px`;
    return mueve(e, [{transform:'translate(-50%,-50%) scale(.3)'}, {transform:`translate(calc(${mx}px - 50%),calc(${my}px - 50%)) scale(1.2) rotateY(360deg)`}, {transform:`translate(calc(${Z[0] - A[0]}px - 50%),calc(${Z[1] - A[1]}px - 50%)) scale(.6) rotateY(720deg)`}], 620, {delay:i * 45, easing:'ease-in-out'}).then(() => e.remove()); }));
  if (a) { txt(Z, '+' + amt, '#d8ff3e'); const p = pieza(a); if (p) mueve(p, [{transform:'scale(1)'}, {transform:'scale(1.4)'}, {transform:'scale(1)'}], 260, {fill:'none'}); }
  await pausa(de && a ? 350 : 200);
}
// Un paso: la ficha salta en arco y la casilla se hunde al caer
async function salto(id, i, ms, alto = .75) {
  const el = pieza(id), T = $('tablero'); if (!el) return; const a = [parseFloat(el.style.left), parseFloat(el.style.top)]; puesto[id] = i; fichas(); if (!vel) return;
  const k = T.clientWidth / 100, dx = (a[0] - parseFloat(el.style.left)) * k, dy = (a[1] - parseFloat(el.style.top)) * k, h = el.offsetHeight * alto;
  await mueve(el, [{transform:`translate(${dx}px,${dy}px) scale(1.12,.85)`, easing:'cubic-bezier(.2,.7,.5,1)'}, {transform:`translate(${dx / 2}px,${dy / 2 - h}px) scale(1.12)`, easing:'cubic-bezier(.5,0,.8,.4)'}, {transform:'translate(0,0) scale(1)'}], ms, {fill:'none', easing:'linear'});
  mueve($('c' + i), [{filter:'brightness(1.5)', scale:'.93'}, {filter:'none', scale:'1'}], 240, {fill:'none'});
}
async function lanza(d) {
  dados(d); pip([180, .05], [240, .05], [200, .05], [300, .07]);
  await Promise.all([...$('dados').children].map((e, i) => { const [x, y] = CARA[d[i]], s = i ? -1 : 1, w = $('centro').clientWidth, f = (px, py, r) => `translate3d(${px * w * s}px,${py * w}px,0) rotateX(${x + r}deg) rotateY(${y + r * s}deg)`;
    return mueve(e, [{transform:f(-.55, .5, -1080), easing:'cubic-bezier(.2,.6,.5,1)'}, {transform:f(-.1, -.28, -540), offset:.4, easing:'cubic-bezier(.5,0,.9,.5)'}, {transform:f(.02, .04, -200), offset:.66, easing:'ease-out'}, {transform:f(.02, -.06, -80), offset:.82, easing:'ease-in'}, {transform:f(0, 0, 0)}], 1150 + i * 120, {easing:'linear'}); }));
  if (d[0] === d[1]) { chispas(medio($('dados')), 22); pip([700, .08], [900, .12]); } await pausa(180);
}
async function roba(e) {
  const c = $('carta'), m = $('mazo' + e.d), k = e.d === 'L' ? '#6a3a80' : '#16606e', [mx, my] = medio(m), [cx, cy] = medio($('centro')), x = mx - cx, y = my - cy, s = m.offsetWidth / c.offsetWidth, r = e.d === 'L' ? -8 : 7;
  c.innerHTML = `<div class="rev" style="--k:${k}">${ico(e.d)}</div><div class="fr">${ico(e.d)}<span>${esc(e.x)}</span></div>`; c.style.visibility = 'visible'; pip([400, .06], [600, .08], [850, .14]);
  await mueve(c, [{transform:`perspective(1200px) translate(${x}px,${y}px) rotate(${r}deg) scale(${s}) rotateY(180deg)`}, {transform:`perspective(1200px) translate(${x * .4}px,${y * .3 - 50}px) scale(.9) rotateY(120deg)`, offset:.45}, {transform:'perspective(1200px) rotateY(0deg) scale(1.08)', offset:.85}, {transform:'perspective(1200px) rotateY(0deg)'}], 850, {easing:'ease-in-out'});
  await zz(vel ? 1900 : 0); await mueve(c, [{transform:'none', opacity:1}, {transform:'translateY(-40%) scale(.7)', opacity:0}], 280); c.style.visibility = 'hidden';
}
async function compra(e) {
  const t = st.board[e.i], c = $('c' + e.i), p = J(e.p), col = COL[p.piece]; pip([523, .08], [659, .08], [784, .08], [1047, .2]);
  const im = capa(t.t === 'P' ? 'caratula' : 'caratula icono', '', 'img'); im.src = t.t === 'P' ? portada(t.name) : 'data:image/svg+xml,' + encodeURIComponent(icoDe(e.i).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/(viewBox="[^"]*")[^>]*>/, '$1><path fill="#fff3e2" d="M-50-50h200v200H-50z"/>'));
  const [bx, by] = medio($('centro')), [zx, zy] = medio(c); im.style.cssText = `left:${bx}px;top:${by}px;border-color:${col}`; const se = capa('sello'); se.textContent = p.name; se.style.cssText = `left:${bx}px;top:${by + 70}px;--b:${col}`; se.style.opacity = 0;
  await mueve(im, [{transform:'translate(-50%,-50%) scale(0) rotate(-25deg)'}, {transform:'translate(-50%,-50%) scale(1) rotate(-4deg)'}], 380, {easing:BOTE});
  await mueve(se, [{transform:'translate(-50%,-50%) rotate(-12deg) scale(3)', opacity:0}, {transform:'translate(-50%,-50%) rotate(-12deg) scale(1)', opacity:1}], 200, {easing:'ease-in'}); pip([150, .12]); await pausa(520);
  await Promise.all([[im, 0], [se, 70]].map(([x, d]) => mueve(x, [{opacity:1}, {transform:`translate(calc(${zx - bx}px - 50%),calc(${zy - by - d}px - 50%)) scale(.12)`, opacity:.6}], 420, {easing:'cubic-bezier(.6,0,.9,.6)'}))); im.remove(); se.remove(); casilla(e.i); chispas([zx, zy], 14, [col, '#fff', '#d8ff3e']);
}
async function anima(e) {
  if (st.phase === 'lobby' || !$('dados') || !vel) { if (e.k === 'move' || e.k === 'ban') puesto[e.p] = e.to; return; }
  const p = e.p && J(e.p), col = p ? COL[p.piece] : '';
  if (e.k === 'dice') await lanza(e.d);
  else if (e.k === 'move') { const n = st.tam, d = e.back ? -1 : 1, largo = ((e.to - e.from) * d + n) % n || n, ms = largo > 13 ? Math.max(55, 1700 / largo) : 185; let i = e.from;
    for (let k = 0; k < largo; k++) { i = (i + d + n) % n; pip([420 + k % 8 * 45, .03]); await salto(e.p, i, ms, ms < 100 ? .4 : .8); } await pausa(180); }
  else if (e.k === 'card') await roba(e);
  else if (e.k === 'pay') await monedas(e.p, e.to, e.amt);
  else if (e.k === 'ban') { pip([200, .2], [140, .35]); sacude(12); await banner('¡Baneado!', '#f0453a', 600); await salto(e.p, e.to, 700, 5); await sacude(6); }
  else if (e.k === 'rent') { aviso(`${p.name} debe ${e.amt} a ${J(e.to)?.name}`); mueve($('c' + e.i), [{filter:'brightness(1)'}, {filter:'brightness(1.7)'}, {filter:'brightness(1)'}], 500, {fill:'none'}); await pausa(350); }
  else if (e.k === 'buy') await compra(e);
  else if (e.k === 'build') { casilla(e.i); const c = $('c' + e.i), ley = st.props[e.i].lvl === 5; pip([523, .06], [784, .1]); const x = c.querySelector('.banda').lastElementChild; if (x) mueve(x, [{transform:'translateY(-300%) scale(2.4)'}, {transform:'none'}], 380, {easing:BOTE, fill:'none'}); chispas(medio(c), ley ? 40 : 12, ley ? ['#ffd21f', '#d8ff3e', '#fff'] : undefined); if (ley) { sacude(7); await banner('¡Leyenda!', '#a85f00', 500); } else await pausa(250); }
  else if (e.k === 'turn') { if (e.p === me) pip([660, .1], [880, .18]); await banner(e.p === me ? '¡Te toca!' : `Turno de ${p.name}`, col, e.p === me ? 550 : 250); }
  else if (e.k === 'deal') { pip([523, .1], [659, .1], [784, .15]); await banner('¡Trato hecho!', '#2f7d3b', 350); }
  else if (e.k === 'out') { pip([300, .15], [200, .2], [100, .4]); const x = pieza(e.p); if (x) { x.dataset.p = ''; mueve(x, [{transform:'none', opacity:1}, {transform:'translateY(-90%) rotate(-40deg)', offset:.25}, {transform:'translateY(700%) rotate(500deg)', opacity:0}], 1000, {easing:'ease-in'}).then(() => x.remove()); } sacude(12); await banner(`${p.name}: ragequit`, '#241030', 900); if (st.phase === 'over') confeti(); }
}

/* Tablero */
const PIPS = {1:[4], 2:[0, 8], 3:[0, 4, 8], 4:[0, 2, 6, 8], 5:[0, 2, 4, 6, 8], 6:[0, 2, 3, 5, 6, 8]}, CARA = {1:[0, 0], 2:[0, -90], 3:[-90, 0], 4:[90, 0], 5:[0, 90], 6:[0, 180]}, PONE = {1:'', 2:'rotateY(90deg)', 3:'rotateX(90deg)', 4:'rotateX(-90deg)', 5:'rotateY(-90deg)', 6:'rotateY(180deg)'};
const dados = d => { $('dados').innerHTML = d.map(v => `<div class="dado" role="img" aria-label="${v}" style="transform:rotateX(${CARA[v][0]}deg) rotateY(${CARA[v][1]}deg)">${[1, 2, 3, 4, 5, 6].map(n => `<b style="transform:${PONE[n]} translateZ(4cqw)">${Array.from({length:9}, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</b>`).join('')}</div>`).join(''); };
const E = 1.75, lado = () => st.tam / 4 + 1;
// La salida está abajo a la derecha y se avanza en el sentido de las agujas del reloj
function pos(i) { const k = lado() - 1, s = Math.floor(i / k), o = i % k; return [[k - o, k], [0, k - o], [o, 0], [k, o]][s]; }
function icoDe(i) { const t = st.board[i], n = st.board.slice(0, i).filter(x => x.t === t.t).length; return ico(t.t === 'S' || t.t === 'V' ? t.t + n : t.t); }
function tablero() {
  const f = st.tam + JSON.stringify([st.board.map(t => t.name), caps]); if (f === firma) return; firma = f; const n = lado(), T = $('tablero'), u = (100 - .3 * (n - 1)) / (2 * E + n - 2), g = `${E}fr repeat(${n - 2},1fr) ${E}fr`;
  T.style.gridTemplate = `${g}/${g}`; T.style.setProperty('--u', u.toFixed(3) + 'cqw'); T.style.setProperty('--f', (u * .145).toFixed(2) + 'cqw'); T.style.setProperty('--w', (u * .62).toFixed(2) + 'cqw');
  T.innerHTML = st.board.map((t, i) => { const [x, y] = pos(i), esq = (i % (n - 1)) === 0, r = esq ? 0 : x === 0 ? 90 : x === n - 1 ? -90 : 0, pie = t.price ? t.price : t.t === 'T' ? '−' + t.amt : '';
    return `<button class="c ${esq ? 'x' : ''} ${!esq && y === 0 ? 'ar' : ''}" id="c${i}" data-i="${i}" lang="es" style="grid-area:${y + 1}/${x + 1};--k:${t.color || ''};--r:${r}deg"><span class="in">${esq ? `${icoDe(i)}<span class="nom">${esc(t.name)}</span>` : `${t.t === 'P' ? '<span class="banda"></span>' : ''}<span class="cara">${t.t === 'P' ? `<img alt="" src="${esc(portada(t.name))}">` : `<span class="nom">${esc(t.name)}</span>${icoDe(i)}`}</span>${pie ? `<span class="pre">${pie}</span>` : ''}`}</span></button>`; }).join('')
    + `<div id="centro" style="grid-area:2/2/${n}/${n}"><div class="logo">Ragequit</div><div id="dados"></div><div class="mazo" id="mazoL">${ico('L')}Loot box</div><div class="mazo" id="mazoC">${ico('C')}Notas del parche</div><div id="carta"></div></div>`;
}
$('tablero').onclick = e => { const b = e.target.closest('.c'); if (b) { $('lupa').hidden = true; detalle(+b.dataset.i); } };
$('tablero').onpointerover = e => { const b = e.target.closest('.c'), L = $('lupa'); if (!b || e.pointerType !== 'mouse') { L.hidden = true; return; } const t = st.board[b.dataset.i], o = st.props?.[b.dataset.i], d = st.phase !== 'lobby' && o?.owner && J(o.owner); if (!t.price) { L.hidden = true; return; }
  L.innerHTML = `${t.t === 'P' ? `<img alt="" src="${esc(portada(t.name))}">` : ''}<b>${esc(t.name)}</b><br>${t.nota ? `Steam: ${t.nota} % positivas<br>` : ''}${d ? `De ${esc(d.name)}${o.mort ? ', en pausa' : ''}` : `Precio: ${t.price}`}`; L.hidden = false; const r = b.getBoundingClientRect(), izq = r.left + r.width / 2 > $('tablero').getBoundingClientRect().left + $('tablero').offsetWidth / 2; L.style.left = Math.max(4, izq ? r.left - 200 : r.right + 10) + 'px'; L.style.top = Math.min(innerHeight - L.offsetHeight - 8, Math.max(8, r.top)) + 'px'; };
$('tablero').onpointerleave = () => $('lupa').hidden = true;
function fichas() {
  const T = $('tablero'), n = lado(), U = 2 * E + n - 2, en = {}, eje = c => c === 0 ? E / 2 : c === n - 1 ? U - E / 2 : E + c - .5; T.querySelectorAll('.f').forEach(x => { if (!x.dataset.p) return; const p = J(x.dataset.p); if (!p || (p.out && !ocupado) || st.phase === 'lobby') x.remove(); });
  if (st.phase === 'lobby') return;
  for (const p of st.players) if (!p.out) (en[puesto[p.id] ?? p.pos] ??= []).push(p);
  for (const i in en) en[i].forEach((p, k) => { let x = pieza(p.id); if (!x) { x = document.createElement('div'); x.className = 'f'; x.dataset.p = p.id; x.innerHTML = fig(p.piece); T.append(x); }
    const [cx, cy] = pos(+i), m = en[i].length, dx = m > 1 ? (k % 3 - 1) * .3 : 0, dy = m > 3 ? (k < 3 ? -.22 : .28) : 0; x.style.left = (eje(cx) + dx) / U * 100 + '%'; x.style.top = (eje(cy) + dy) / U * 100 + '%'; });
}
function casilla(i) {
  const t = st.board[i], c = $('c' + i), o = st.phase !== 'lobby' && st.props[i], d = o && o.owner ? J(o.owner) : null; c.classList.toggle('own', !!d); c.classList.toggle('mort', !!(o && o.mort)); c.style.setProperty('--d', d ? COL[d.piece] : '');
  const b = c.querySelector('.banda'); if (b) b.innerHTML = o ? o.lvl === 5 ? '<i class="ley"></i>' : '<i></i>'.repeat(o.lvl) : '';
  c.setAttribute('aria-label', `${t.name}${t.price ? ', ' + t.price : ''}${d ? ', de ' + d.name : ''}`);
}
const grupo = i => st.board.map((_, j) => j).filter(j => st.board[j].t === st.board[i].t && st.board[j].g === st.board[i].g);
const nivel = o => o.lvl === 5 ? 'leyenda' : o.lvl ? `nivel ${o.lvl}` : '';
const B = (a, x, c = '', off = false) => `<button class="${c}" data-a="${esc(JSON.stringify(a))}" ${off ? 'disabled' : ''}>${x}</button>`;
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; b.disabled = true; const ok = await act(JSON.parse(b.dataset.a)); if (ok && b.closest('dialog')) $('dlg').close(); if (!ok) b.disabled = false; });

function pinta() {
  if (!st) return; const lob = st.phase === 'lobby', yo = J(me); tablero();
  for (const p of st.players) puesto[p.id] = p.pos ?? 0; fichas();
  if (lob) $('dados').innerHTML = ''; else if (!$('dados').innerHTML) dados(st.dice);
  st.board.forEach((t, i) => { casilla(i); $('c' + i).classList.toggle('aqui', st.phase === 'play' && st.players[st.turn].pos === i); });
  $('sala').textContent = 'Sala ' + ses.room; accion(yo, lob);
  const h = me === st.host; $('ajustes').hidden = !lob || !h;
  if (lob && h) { if (document.activeElement !== $('tam')) $('tam').value = st.size; const l = (st.games || st.board.filter(t => t.t === 'P').map(t => t.name)).join('\n'); if ($('lista').dataset.v !== l) { $('lista').value = l; $('lista').dataset.v = l; } $('auto').disabled = !st.games; cuenta(); } $('subir').hidden = !lob;
  $('jugadores').innerHTML = st.players.map((p, i) => { const q = !lob && !p.out && Object.values(st.props).filter(o => o.owner === p.id).length; return `<div class="j ${!lob && i === st.turn ? 'turno' : ''} ${p.out ? 'fuera' : ''}">${fig(p.piece)}<div><b>${esc(p.name)}${p.id === me ? ' (tú)' : ''}</b><span class="nota">${lob ? p.id === st.host ? 'Anfitrión' : 'Listo' : p.out ? 'Ragequit' : `${q} ${q === 1 ? 'propiedad' : 'propiedades'}${p.ban ? ', baneado' : ''}${p.pardons.length ? ', con indulto' : ''}`}${on[p.id] ? '' : ', desconectado'}</span></div><span class="pasta" data-c="${p.id}">${lob ? '' : p.cash}</span><span class="fila">${st.phase === 'play' && p.id !== me && !p.out && !yo.out ? `<button data-t="${p.id}">Trato</button>` : ''}${h && p.id !== me && !p.out && (lob || !on[p.id]) ? `<button data-k="${p.id}">Echar</button>` : ''}</span></div>`; }).join('');
  if (!lob) for (const p of st.players) { const a = dinero[p.id] ?? p.cash, z = p.cash, x = document.querySelector(`[data-c="${p.id}"]`); dinero[p.id] = z; if (a === z || quieto.matches) continue; x.classList.add(z > a ? 'sube' : 'baja'); const t0 = performance.now(); (function paso(t) { const k = Math.min(1, Math.max(0, (t - t0) / 600)); x.textContent = Math.round(a + (z - a) * k); if (k < 1 && x.isConnected) requestAnimationFrame(paso); else x.classList.remove('sube', 'baja'); })(t0); }
  $('tratos').innerHTML = lob ? '' : st.trades.filter(t => t.from === me || t.to === me).map(t => { const m = t.to === me, o = J(m ? t.from : t.to); return `<div class="t"><b>${m ? `${esc(o.name)} te propone un trato` : `Trato enviado a ${esc(o.name)}`}</b><span>${m ? 'Recibes' : 'Das'}: ${lote(t.give, t.giveCash, t.givePardon)}</span><span>${m ? 'Das' : 'Recibes'}: ${lote(t.get, t.getCash, t.getPardon)}</span><div class="fila">${m ? B({type:'accept', id:t.id}, 'Aceptar', 'fuerte') : ''}${B({type:'reject', id:t.id}, m ? 'Rechazar' : 'Retirar')}</div></div>`; }).join('');
  const mis = lob ? [] : Object.keys(st.props).filter(i => st.props[i].owner === me);
  $('mios').innerHTML = mis.length ? `<h2>Tu biblioteca</h2><p class="nota">Toca un juego para mejorarlo, venderlo o ponerlo en pausa.</p><div class="chips">${mis.map(i => `<button data-i="${i}" class="${st.props[i].mort ? 'mort' : ''}" style="--k:${st.board[i].color || '#fff'}">${esc(st.board[i].name)}${st.props[i].lvl ? ` · ${nivel(st.props[i])}` : ''}</button>`).join('')}</div>` : '';
  $('log').innerHTML = st.log.slice(-40).reverse().map(x => `<li>${esc(x)}</li>`).join(''); $('rendirse').hidden = st.phase !== 'play' || yo.out;
}
const lote = (l, c, p) => esc([...l.map(i => st.board[i].name + (st.props[i].mort ? ' (en pausa)' : '')), c ? c + ' créditos' : '', p ? p + ' indulto' + (p > 1 ? 's' : '') : ''].filter(Boolean).join(', ') || 'nada');
function accion(yo, lob) {
  const A = $('accion'), h = me === st.host, n = st.players.length, set = (t, p, b = '') => A.innerHTML = `<h2>${t}</h2>${p ? `<p>${p}</p>` : ''}${b ? `<div class="fila">${b}</div>` : ''}`;
  if (lob) return set(n < 4 ? `Faltan ${4 - n} para empezar` : `${n} jugadores listos`, `Tablero de ${st.tam} casillas. ${h ? 'Copia la invitación y pásala al grupo.' : 'El anfitrión empieza la partida.'}`, h ? B({type:'start'}, 'Empezar partida', 'fuerte', n < 4) : '');
  if (st.phase === 'over') return set(`Gana ${esc(J(st.winner).name)}`, 'El resto ha hecho ragequit.', h ? B({type:'again'}, 'Otra partida', 'fuerte') : '');
  const c = st.players[st.turn], mio = c.id === me, d = st.debts.find(x => x.from === me);
  if (d) return set(`Debes ${d.amt}`, `Por ${esc(d.why)}. Tienes ${yo.cash}. Vende mejoras, pausa juegos o cierra un trato; se paga solo en cuanto te llegue.`, B({type:'bankrupt'}, 'Hacer ragequit', '', st.liq[me] >= d.amt));
  if (st.debts.length) return set('Pago pendiente', `${esc(J(st.debts[0].from).name)} está reuniendo ${st.debts[0].amt}.`);
  if (st.auction) { const a = st.auction, t = st.board[a.i], en = a.active.includes(me), g = a.by === me;
    return set(`Subasta: ${esc(t.name)}`, `${a.by ? `Va ganando ${esc(J(a.by).name)} con <b>${a.bid}</b>` : 'Sin pujas'}. Precio de tienda ${t.price}. <b id="reloj"></b>`, en ? [1, 10, 50, 100].map(x => B({type:'bid', amt:a.bid + x}, `Pujar ${a.bid + x}`, x === 10 ? 'fuerte' : '', g || yo.cash < a.bid + x)).join('') + B({type:'pass'}, 'Retirarse', '', g) : ''); }
  if (!mio) return set(`Turno de ${esc(c.name)}`, yo.out ? 'Estás de espectador.' : 'Mientras tanto puedes proponer tratos y mejorar tus juegos.');
  if (st.stage === 'buy') { const t = st.board[yo.pos]; return set(`${esc(t.name)} está libre`, `Cuesta ${t.price}. Si no lo compras, sale a subasta para todos.`, B({type:'buy'}, `Comprar por ${t.price}`, 'fuerte', yo.cash < t.price) + B({type:'decline'}, 'Subastar')); }
  if (st.stage === 'roll') return yo.ban ? set('Estás baneado', `Intento ${yo.ban} de 3. Saca dobles, paga 50 o usa un indulto.`, B({type:'roll'}, 'Buscar dobles', 'fuerte') + B({type:'bail'}, 'Pagar 50', '', yo.cash < 50) + (yo.pardons.length ? B({type:'pardon'}, 'Usar indulto') : '')) : set(st.dbl ? '¡Dobles! Tira otra vez' : 'Te toca', st.dbl === 2 ? 'Si sacas otros dobles, te banean.' : '', B({type:'roll'}, 'Tirar los dados', 'fuerte'));
  set('Jugada hecha', 'Mejora tus juegos o pasa el turno.', B({type:'end'}, 'Terminar turno', 'fuerte'));
}
setInterval(() => { const r = $('reloj'); if (r) r.textContent = `Quedan ${Math.max(0, Math.ceil((finSub - Date.now()) / 1000))} s`; }, 250);

/* Diálogos */
const dlg = $('dlg'), muestra = h => { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); }; dlg.onclick = e => { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); };
const cerrar = '<button data-x>Cerrar</button>';
function detalle(i) {
  const t = st.board[i], o = st.props?.[i], jug = st.phase === 'play', d = jug && o?.owner && J(o.owner), k = t.color || (t.price ? '#e3d3ea' : ''), row = (a, b, y) => `<tr class="${y ? 'ya' : ''}"><td>${a}</td><td>${b}</td></tr>`;
  let h = `<h2 style="--k:${k}">${esc(t.name)}</h2>`; const pie = b => `<div class="fila">${b}${cerrar}</div>`;
  if (!t.price) return muestra(h + `<p style="margin-bottom:14px">${{start:'Cobras 200 cada vez que pasas o caes aquí.', ban:'Si caes aquí de paso no ocurre nada: solo vienes a reírte de los baneados.', afk:'Descanso. No pasa nada.', goban:'Vas directo al baneo, sin cobrar del Spawn.', T:`Pagas ${t.amt} a la banca.`, L:'Coges una carta de loot box.', C:'Coges una carta de notas del parche.'}[t.t]}</p>` + pie(''));
  const foto = t.t === 'P'; if (foto) h += `<div class="ficha"><div><img class="gran" alt="Portada de ${esc(t.name)}" src="${esc(portada(t.name))}"><div class="fila"><button type="button" id="cambia">Cambiar portada</button>${(caps[slug(t.name)] || '').startsWith('/api') ? '<button type="button" id="quita">Quitar</button>' : ''}</div><input class="oculto" type="file" id="una" accept="image/*" tabindex="-1" aria-hidden="true"></div><div>`;
  h += '<table>' + (t.nota ? row('Reseñas positivas en Steam', t.nota + ' %') : '') + row('Precio', t.price);
  if (t.t === 'P') h += row('Alquiler', t.rent[0], d && !o.lvl) + row('Con todo el color', t.rent[0] * 2) + [1, 2, 3, 4].map(n => row(`Nivel ${n}`, t.rent[n], o?.lvl === n)).join('') + row('Leyenda', t.rent[5], o?.lvl === 5) + row('Cada mejora', t.up);
  if (t.t === 'S') h += [25, 50, 100, 200].map((r, n) => row(`Con ${n + 1} plataforma${n ? 's' : ''}`, r)).join('');
  if (t.t === 'V') h += [4, 10, 15].slice(0, grupo(i).length).map((r, n) => row(`Con ${n + 1} servicio${n ? 's' : ''}`, `dados × ${r}`)).join('');
  h += row('Al ponerlo en pausa recibes', t.price / 2) + row('Dueño', d ? esc(d.name) + (o.mort ? ' (en pausa)' : '') : 'Nadie') + '</table>' + (foto ? '</div></div>' : ''); let b = '';
  if (d && d.id === me) { const g = grupo(i), todo = t.t === 'P' && g.every(j => st.props[j].owner === me);
    if (todo && !o.mort && o.lvl < 5) b += B({type:'build', i}, `Mejorar por ${t.up}`, 'fuerte');
    if (o.lvl) b += B({type:'sell', i}, `Vender mejora (+${t.up / 2})`) + B({type:'sellset', i}, 'Vender todas las del color');
    b += o.mort ? B({type:'unmort', i}, `Reactivar por ${t.price / 2 + Math.ceil(t.price / 20)}`, 'fuerte') : g.some(j => st.props[j].lvl) ? '' : B({type:'mort', i}, `Poner en pausa (+${t.price / 2})`);
    if (todo) h += `<p class="nota" style="color:#6b4a78;margin-bottom:10px">Quedan en la banca ${st.stock.h} mejoras y ${st.stock.l} leyendas.</p>`; }
  muestra(h + pie(b));
  if (foto) { $('cambia').onclick = () => $('una').click(); $('una').onchange = async () => { const f = $('una').files[0]; if (f && await sube(t.name, f)) dlg.close(); }; if ($('quita')) $('quita').onclick = async () => { await api('cover', {room:ses.room, g:t.name}).catch(e => aviso(e.message)); dlg.close(); }; }
}
// Portadas propias: se recortan a 3:4 y se reducen en el navegador antes de subirlas
async function sube(juego, f) {
  try { const b = await createImageBitmap(f), c = document.createElement('canvas'), w = c.width = 300, h = c.height = 400, k = Math.max(w / b.width, h / b.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(b, (w - b.width * k) / 2, (h - b.height * k) / 2, b.width * k, b.height * k);
    let q = .85, d; do d = c.toDataURL('image/jpeg', q).split(',')[1]; while (d.length > 14e4 && (q -= .15) > .1); await api('cover', {room:ses.room, g:juego, d}); return true; } catch (e) { aviso(e.code ? e.message : `No se puede leer ${f.name}`); return false; }
}
async function lote2(fs) {
  const js = st.board.filter(t => t.t === 'P').map(t => t.name), mal = []; let ok = 0;
  for (const f of fs) { const s = slug(f.name.replace(/\.\w+$/, '')), j = js.find(n => slug(n) === s) || (s.length > 2 && js.filter(n => s.includes(slug(n)) || slug(n).includes(s)).sort((a, b) => b.length - a.length)[0]); if (j && await sube(j, f)) ok++; else mal.push(f.name); }
  $('quefotos').textContent = `${ok} ${ok === 1 ? 'portada puesta' : 'portadas puestas'}.` + (mal.length ? ` No sé de qué juego son: ${mal.join(', ')}. Toca la casilla del juego y usa «Cambiar portada».` : '');
}
$('fotos').onchange = async e => { await lote2([...e.target.files]); e.target.value = ''; };
for (const k of ['dragover', 'dragleave', 'drop']) $('suelta').addEventListener(k, e => { e.preventDefault(); $('suelta').classList.toggle('encima', k === 'dragover'); if (k === 'drop') lote2([...e.dataTransfer.files]); });
function trato(id) {
  const o = J(id), yo = J(me), lista = (p, n) => `<div><b>${n === 'g' ? 'Tú das' : `${esc(p.name)} da`}</b><label class="n" for="${n}c">Créditos (${n === 'g' ? 'tienes' : 'tiene'} ${p.cash})<input id="${n}c" type="number" min="0" max="${p.cash}" value="0" inputmode="numeric"></label>${p.pardons.length ? `<label><input type="checkbox" id="${n}p">Indulto</label>` : ''}${Object.keys(st.props).filter(i => st.props[i].owner === p.id).map(i => { const x = grupo(+i).some(j => st.props[j].lvl); return `<label><input type="checkbox" class="${n}" value="${i}" ${x ? 'disabled' : ''}><i style="--k:${st.board[i].color || '#999'}"></i>${esc(st.board[i].name)}${st.props[i].mort ? ' (en pausa)' : x ? ' (color mejorado)' : ''}</label>`; }).join('')}</div>`;
  muestra(`<h2>Trato con ${esc(o.name)}</h2><div class="dos">${lista(yo, 'g')}${lista(o, 'r')}</div><div class="fila"><button class="fuerte" id="mandar">Enviar propuesta</button>${cerrar}</div>`);
  const m = c => [...dlg.querySelectorAll('.' + c + ':checked')].map(x => +x.value), v = c => Math.max(0, Math.floor(+$(c).value || 0));
  $('mandar').onclick = async () => { if (await act({type:'trade', to:id, give:m('g'), get:m('r'), giveCash:v('gc'), getCash:v('rc'), givePardon:$('gp')?.checked ? 1 : 0, getPardon:$('rp')?.checked ? 1 : 0})) dlg.close(); };
}
const seguro = (t, a) => muestra(`<h2>${t}</h2><div class="fila">${B(a, 'Sí', 'fuerte')}${cerrar}</div>`);
$('jugadores').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) trato(b.dataset.t); if (b.dataset.k) seguro(`¿Echar a ${esc(J(b.dataset.k).name)}?`, {type:'kick', id:b.dataset.k}); };
$('mios').onclick = e => { const b = e.target.closest('[data-i]'); if (b) detalle(+b.dataset.i); };
$('rendirse').onclick = () => seguro('¿Abandonar? Tus propiedades salen a subasta.', {type:'resign'});
$('tam').onchange = () => act({type:'config', size:$('tam').value});
const lineas = () => $('lista').value.split('\n').map(x => x.trim()).filter(Boolean);
function cuenta() { const n = new Set(lineas()).size, q = st.need; $('cuenta').textContent = `Este tablero usa ${q} juegos y tienes ${n}. ` + (n < q ? `Los ${q - n} que faltan se rellenan con juegos cutres inventados, en la parte barata.` : n > q ? 'Se saltarán algunos del medio; el peor y el mejor siempre entran.' : 'Entran todos.'); }
$('lista').oninput = cuenta; $('guardar').onclick = async () => { if (await act({type:'config', games:lineas()})) aviso('Lista guardada'); };
$('auto').onclick = async () => { if (await act({type:'config', games:null})) aviso('Ranking restaurado'); };
$('invitar').onclick = async () => { const l = (url || location.origin) + '/?sala=' + ses.room; if (!url && /^(localhost|127\.)/.test(location.hostname)) aviso('El enlace de Cloudflare aún no está listo: este solo sirve en tu PC.');
  try { await navigator.clipboard.writeText(l); if (url || !/^(localhost|127\.)/.test(location.hostname)) aviso('Invitación copiada'); } catch { muestra(`<h2>Invitación</h2><p style="margin-bottom:12px;overflow-wrap:anywhere">${esc(l)}</p>${cerrar}`); } };
const ps = () => { $('sonido').textContent = 'Sonido: ' + (son ? 'sí' : 'no'); $('sonido').setAttribute('aria-pressed', son); }; $('sonido').onclick = () => { son = !son; LS.set('rq-son', son); ps(); }; ps();
