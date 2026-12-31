'use strict';
const $ = id => document.getElementById(id), esc = x => String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), zz = ms => new Promise(r => setTimeout(r, ms));
const COL = ['#3d8f5f', '#cc632f', '#c4649a', '#7b58b5', '#3b74b8', '#7a8088'], NOMBRES = ['Sr. Rana', 'Charlie', 'Pim', 'Glep', 'Alan', 'El Jefe'];
const fig = n => `<span class="fig" style="--c:${COL[n]}"><img alt="" src="fichas/${n + 1}.png?v=2"></span>`;
let ses = null, st = null, me = null, on = {}, url = null, ver = 0, ultimo = -1, cola = [], ocupado = false, puesto = {}, firma = '', ficha = Math.floor(Math.random() * 6), finSub = 0, vivo = 0;
const LS = {get:k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
let son = LS.get('rq-son') !== false, ac, vfx = LS.get('rq-vfx') ?? .7, vmu = LS.get('rq-vmu') ?? .35;
const audio = () => { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; };
// Notas suaves, como teclas de madera: pip([frecuencia, duración], …)
function pip(...n) { if (!son || !vfx) return; try { audio(); n.forEach(([f, d], i) => [[1, .11], [3.93, .018]].forEach(([m, v]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .085, l = d * 1.7 / Math.sqrt(m); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * vfx * 1.4, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .03 + l); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + l + .06); })); } catch {} }
// Golpes de madera sobre el tablero: pasos de las fichas y dados
let golpe = null;
function madera(ms = 0, tono = 1, v = 1) { if (!son || !vfx) return; try { audio(); if (!golpe) { golpe = ac.createBuffer(1, ac.sampleRate * .09, ac.sampleRate); const b = golpe.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .009)); } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = golpe; s.playbackRate.value = tono; f.type = 'bandpass'; f.frequency.value = 1150 * tono; f.Q.value = 1.8; g.gain.value = 1.3 * v * vfx; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + ms / 1000); } catch {} }
// Aplausos del público (vista 3D): muchas palmadas sueltas de ruido
function aplauso(seg = 1.4) { if (!son || !vfx || !V3?.activa) return; try { audio(); madera(0, 1, 0); for (let i = 0; i < seg * 60; i++) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), k = Math.random(); s.buffer = golpe; s.playbackRate.value = 1.5 + Math.random() * 1.6; f.type = 'highpass'; f.frequency.value = 900 + Math.random() * 900; g.gain.value = .22 * vfx * Math.sin(Math.min(1, k * 1.15) * Math.PI) * (.4 + Math.random() * .6); s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + k * seg); } } catch {} }
const ruedan = () => [0, 90, 210, 390, 455, 590, 680, 800, 880, 960].forEach((t, i) => madera(t, .9 + Math.random() * .7, 1 - i * .075));
// Campana de turno: más fuerte y larga que los demás efectos, y suena aunque la pestaña esté en segundo plano
function campana() { if (!son || !vfx) return; try { audio(); [[659.3, 0], [880, .16], [1318.5, .34]].forEach(([f, d]) => [[1, .24], [2.76, .06]].forEach(([m, v]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * (.4 + vfx * .9), t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1 / m); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.2); })); } catch {} }
for (const x of ['pointerdown', 'keydown']) addEventListener(x, () => { try { audio(); Musica.arranca(ac); } catch {} });
let ta; const aviso = x => { const a = $('aviso'); a.textContent = x; try { if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } catch {} clearTimeout(ta); ta = setTimeout(() => $('aviso').textContent = '', 3500); };
async function api(p, b) {
  const r = await fetch('/api/' + p, {method:b ? 'POST' : 'GET', headers:{'content-type':'application/json', 'x-token':ses?.token || ''}, body:b && JSON.stringify(b)});
  const j = await r.json().catch(() => ({error:'Sin conexión con la partida.'})); if (!r.ok) throw Object.assign(new Error(j.error), {code:r.status}); return j;
}
const act = async a => { try { await api('act', {room:ses.room, a}); return true; } catch (e) { aviso(e.message); return false; } };

/* Entrada */
const salaUrl = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
$('codigo').value = salaUrl; $('nombre').value = LS.get('rq-nombre') || '';
let cogidas = {}, firmaF = '', enCurso = false;
function pintaFichas() {
  if (cogidas[ficha] && !enCurso) { const l = COL.findIndex((_, i) => !cogidas[i]); if (l >= 0) ficha = l; }
  const f = JSON.stringify([ficha, cogidas]); if (f === firmaF) return; firmaF = f; const foco = document.activeElement?.parentElement === $('fichas') && document.activeElement.dataset.n;
  $('fichas').innerHTML = COL.map((_, i) => `<button type="button" role="radio" aria-checked="${i === ficha && !cogidas[i]}" aria-label="${NOMBRES[i]}${cogidas[i] ? `, no disponible, la tiene ${esc(cogidas[i])}` : ''}" data-n="${i}" ${cogidas[i] ? 'disabled' : ''}>${fig(i)}${cogidas[i] ? `<em>${ui('candado')}<span>${esc(cogidas[i])}</span></em>` : ''}</button>`).join('');
  if (foco) $('fichas').querySelector(`[data-n="${foco}"]`)?.focus(); $('entrada').style.setProperty('--b', COL[ficha]);
  if ($('elegida').dataset.n !== String(ficha)) { $('elegida').dataset.n = ficha; $('elegida').innerHTML = `${fig(ficha)}<div><small>Tu ficha</small><b>${NOMBRES[ficha]}</b></div>`; $('elegida').firstChild.animate([{transform:'translateY(18%) scale(.9)', opacity:0}, {transform:'none', opacity:1}], {duration:420, easing:'cubic-bezier(.2,1.3,.4,1)'}); }
}
$('fichas').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; ficha = +b.dataset.n; pintaFichas(); pip([520, .05], [780, .08]); const x = $('escena').querySelector(`[data-s="${ficha}"] .fig`); x?.animate([{transform:'none'}, {transform:'translateY(-60%) scale(1.15)'}, {transform:'none'}], {duration:480, easing:'cubic-bezier(.3,.7,.4,1)'}); }; pintaFichas();
// Mientras se elige, se pregunta a la sala qué fichas están ya cogidas
async function miraSala() {
  if ($('puerta').hidden) return; const c = $('codigo').value.trim().toUpperCase(); let t = 'Deja el código vacío para crear una sala nueva.', q = {}; enCurso = false;
  if (c.length === 4) try { const r = await api('sala?room=' + encodeURIComponent(c)); if ($('codigo').value.trim().toUpperCase() !== c) return; q = r.cogidas; const n = Object.keys(q).length; enCurso = r.phase !== 'lobby'; t = enCurso ? 'La partida ya ha empezado. Si estabas dentro, entra con el mismo nombre.' : n >= 6 ? 'La sala está llena.' : `En la sala ${c} hay ${n} de 6 jugadores.`; } catch (e) { t = e.code === 404 || e.code === 400 ? 'No existe ninguna sala con ese código.' : 'No se puede conectar con el servidor.'; }
  else if (c) t = 'El código tiene 4 letras.';
  cogidas = q; if ($('infosala').textContent !== t) $('infosala').textContent = t; pintaFichas();
}
setInterval(miraSala, 2000);
const txtBoton = () => $('entrar').textContent = $('codigo').value.trim() ? 'Entrar en la sala' : 'Crear sala'; $('codigo').oninput = () => { txtBoton(); miraSala(); }; txtBoton();
$('entrada').onsubmit = async e => { e.preventDefault(); const name = $('nombre').value, room = $('codigo').value.trim().toUpperCase(); LS.set('rq-nombre', name);
  try { abrir({...await api(room ? 'join' : 'create', {name, room, piece:ficha}), name}); } catch (x) { aviso(x.message); miraSala(); } };
const prev = LS.get('rq-ses'); if (prev && (!salaUrl || salaUrl === prev.room)) { $('volver').hidden = false; $('volver').textContent = `Volver a la sala ${prev.room} como ${prev.name}`; $('volver').onclick = () => abrir(prev); }
function abrir(s) { ses = s; LS.set('rq-ses', s); try { sessionStorage.setItem('rq', JSON.stringify(s)); } catch {} history.replaceState(null, '', '?sala=' + s.room); $('puerta').hidden = true; $('escena').innerHTML = ''; $('mesa').hidden = false; document.querySelector('aside header').append($('audio')); ver = 0; ultimo = -1; bucle(++vivo); }
try { const s = JSON.parse(sessionStorage.getItem('rq')); if (s && (!salaUrl || s.room === salaUrl)) abrir(s); } catch {}
async function bucle(id) {
  while (id === vivo) try { const f = await api(`state?room=${ses.room}&v=${ver}`); if (id !== vivo) return; if (f.v !== ver) recibe(f); ver = f.v; }
  catch (e) { if (e.code === 403 || e.code === 404) { vivo++; try { sessionStorage.removeItem('rq'); } catch {} LS.set('rq-ses', null); $('mesa').hidden = true; $('puerta').hidden = false; $('puerta').append($('audio')); $('volver').hidden = true; $('tablero').innerHTML = ''; firma = ''; escena(); miraSala(); return aviso(e.message); } aviso('Reconectando…'); await zz(2000); }
}

/* Estado */
let V3 = null, cartaN = 0, finCarta = 0, finSrv = 0, repinta = null, caps = {}, dinero = {}, vel = 1;
// Las plataformas llevan foto si existe en public/portadas; si no, su icono
const conFoto = t => t.t === 'P' || !!(t.price && caps[slug(t.name)]);
const dentro = i => { const t = st.board[i]; return t.t === 'P' ? `<img alt="" src="${esc(portada(t.name))}">` : `<span class="nom">${esc(t.name)}</span>${conFoto(t) ? `<img class="plat" alt="" src="${esc(portada(t.name))}">` : icoDe(i)}`; };
const portada = n => caps[slug(n)] || dibuja(n);
function recibe(f) {
  st = f.s; me = f.me; on = f.online; url = f.url; caps = f.caps || {}; if (st.card) finSrv = Date.now() + st.card.left; if (st.auction) finSub = Date.now() + st.auction.left; if (MD.open) mini();
  const nv = st.events.filter(e => e.n > ultimo), primera = ultimo < 0; ultimo = st.ev;
  if (!primera && nv.length < 25) cola.push(...nv); if (!ocupado) corre();
}
async function corre() {
  ocupado = true; if (cartaN && st.card?.n !== cartaN) await guarda(); if (cola.length) $('accion').querySelectorAll('button').forEach(b => b.disabled = true);
  while (cola.length) { vel = document.hidden ? 0 : cola.length > 12 ? .4 : 1; try { await anima(cola.shift()); } catch (e) { console.error(e); } }
  ocupado = false; pinta();
}
const J = id => st.players.find(p => p.id === id);

/* Animaciones (Web Animations) */
const quieto = matchMedia('(prefers-reduced-motion:reduce)'), BOTE = 'cubic-bezier(.3,1.6,.5,1)', SAL = 'cubic-bezier(.2,.8,.2,1)';
const mueve = (el, kf, ms, o = {}) => { const d = quieto.matches || !vel ? 1 : ms * vel; return Promise.race([el.animate(kf, {duration:d, easing:SAL, fill:'both', ...o, delay:(o.delay || 0) * vel}).finished.catch(() => {}), zz(d + (o.delay || 0) + 200)]); };
const pausa = ms => zz(quieto.matches ? ms * .6 : ms * vel);
const capa = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; $('capa').append(e); return e; };
const medio = el => { const q = V3?.medio(el); if (q) return q; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const pieza = id => $('tablero').querySelector(`.f[data-p="${id}"]`);
const sitio = id => id === me && !$('cartera').hidden ? medio($('cartera')) : id && document.querySelector(`[data-j="${id}"]`) ? medio(document.querySelector(`[data-j="${id}"]`)) : id ? medio(pieza(id) || $('centro')) : medio($('dados'));
// Cinta de aviso: entra, respira y se va; con la ficha del jugador si la hay
function banner(t, c, ms = 700, ficha) { const b = capa('banner', `${ficha === undefined ? '' : fig(ficha)}<span></span>`); b.lastElementChild.textContent = t; mueve(b.lastElementChild, [{transform:'translateX(36px)', opacity:0}, {transform:'none', opacity:1}], 460); if (ficha !== undefined) mueve(b.firstElementChild, [{transform:'translateX(-36px)', opacity:0}, {transform:'none', opacity:1}], 460); return mueve(b, [{clipPath:'inset(50% 0)', opacity:0}, {clipPath:'inset(-10% 0)', opacity:1, offset:.24}, {clipPath:'inset(-10% 0)', opacity:1, offset:.8}, {clipPath:'inset(50% 0)', opacity:0}], ms + 600, {easing:'ease-in-out'}).then(() => b.remove()); }
function sacude(px = 9) { V3?.sacude(px); return mueve($('tablero'), [0, -1, 1, -.7, .6, -.3, 0].map(k => ({transform:`translate(${k * px * .5}px,${-k * px * .25}px)`})), 420, {fill:'none', easing:'linear'}); }
function chispas([x, y], n = 18, cs = ['#d9c092', '#f1e9d8', '#a98a55']) { if (quieto.matches || !vel) return;
  for (let i = 0; i < n; i++) { const e = capa('conf'), a = Math.random() * 6.28, r = 60 + Math.random() * 110; e.style.cssText = `left:${x}px;top:${y}px;background:${cs[i % cs.length]}`; mueve(e, [{transform:'translate(-50%,-50%)', opacity:1}, {transform:`translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 40}px) rotate(${a * 200}deg) scale(.3)`, opacity:0}], 700 + Math.random() * 300).then(() => e.remove()); } }
function confeti() { if (quieto.matches) return; for (let i = 0; i < 130; i++) { const e = capa('conf'), x = Math.random() * innerWidth; e.style.cssText = `left:${x}px;top:-30px;background:${['#d9c092', '#f1e9d8', '#a98a55', '#2b5a4a', '#faf6ed'][i % 5]}`; e.animate([{transform:'none'}, {transform:`translate(${Math.random() * 200 - 100}px,${innerHeight + 60}px) rotate(${Math.random() * 1400}deg)`}], {duration:2200 + Math.random() * 2200, delay:Math.random() * 1200, easing:'ease-in', fill:'both'}).finished.then(() => e.remove(), () => {}); } }
/* Tarjetas y lector. saldos es lo que se ve en pantalla: va cambiando con cada operación y al final coincide con el real */
const saldos = {}, saldoDe = id => saldos[id] ?? J(id)?.cash ?? 0, mayus = t => t ? t[0].toUpperCase() + t.slice(1) : '';
const tarjetaDe = id => { const p = J(id); return tarjeta(p.piece, esc(p.name), saldoDe(id), COL[p.piece]); };
function cuenta(els, a, z, ms = 420) { const l = els.filter(Boolean); if (quieto.matches || !vel) return l.forEach(e => { e.textContent = miles(z); }); const t0 = performance.now(); (function paso(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)); l.forEach(e => { e.textContent = miles(Math.round(a + (z - a) * (1 - (1 - k) ** 3))); }); if (k < 1) requestAnimationFrame(paso); })(t0); }
function apunta(id, x, el) { const a = saldoDe(id), z = a + x; saldos[id] = dinero[id] = z; cuenta([el?.querySelector('.tj-s b'), id === me ? document.querySelector('#tarjeta .tj-s b') : null, document.querySelector(`[data-c="${id}"]`)], a, z); }
const dLector = (t, x, c) => `<div class="lec ${c}"><i class="lec-r"></i><div class="lec-p"><small>${esc(mayus(t))}</small><b>${x}</b><span>Procesando…</span></div><div class="lec-k">${'<i></i>'.repeat(9)}</div></div>`;
const signoD = (n, c = n) => (c > 0 ? '+' : c < 0 ? '−' : '') + miles(Math.abs(n));
// Mesa donde ocurre la operación: el lector en el centro del tablero y las tarjetas que llegan desde su sitio
function caja(ancho) { const z = $('zona').getBoundingClientRect(), cw = Math.min(ancho, z.width * .5, innerWidth * .56), c = capa('caja'); c.style.cssText = `left:${z.left + z.width / 2}px;top:${Math.min(innerHeight * .5, Math.max(cw * .95, z.top + z.height / 2))}px;--tj:${cw}px`; c.cx = parseFloat(c.style.left); c.cy = parseFloat(c.style.top); c.cw = cw; return c; }
const pieza2 = (c, html, cls) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; c.append(e); return e; }, T2 = (x, y, s = 1, r = 0, ry = 0) => `translate(-50%,-50%) translate(${x}px,${y}px) perspective(900px) rotateY(${ry}deg) rotate(${r}deg) scale(${s})`;
const desde = (c, id) => { const [x, y] = sitio(id); return [x - c.cx, y - c.cy]; };
const vale = (l, ok = 'Aprobado') => { l.firstElementChild.classList.add('ok'); l.querySelector('.lec-p span').textContent = ok; pip([1319, .06], [1760, .16]); };
async function pasaTarjeta(c, t, l, id, w) { // vuela al lector, se desliza por la ranura y el saldo baja
  const o = desde(c, id), y = -w * .5; pip([523, .04]); await mueve(t, [{transform:T2(...o, .4), opacity:.3}, {transform:T2(-w * .62, y, 1, -4), opacity:1}], 300); madera(0, 1.9, .7); await mueve(t, [{transform:T2(-w * .62, y, 1, -4)}, {transform:T2(w * .62, y, 1, 3)}], 300, {easing:'cubic-bezier(.5,0,.3,1)'}); return o;
}
async function cobro(e) {
  const c = caja(210), w = c.cw, mia = e.p === me ? -1 : e.to === me ? 1 : 0, l = pieza2(c, dLector(e.w || (e.p ? 'Pago' : 'Ingreso'), signoD(e.amt, mia), mia < 0 ? 'sale' : mia > 0 ? 'entra' : ''), 'cj cj-l'), y = w * .2; mueve(l, [{transform:T2(0, y + 40, .8), opacity:0}, {transform:T2(0, y), opacity:1}], 200);
  const de = e.p && pieza2(c, tarjetaDe(e.p), 'cj cj-t'), a = e.to && pieza2(c, tarjetaDe(e.to), 'cj cj-a'), ya = w * 1.02; let o, d;
  if (a) { d = desde(c, e.to); a.style.opacity = 0; }
  if (de) o = await pasaTarjeta(c, de, l, e.p, w); else { pip([523, .04]); await mueve(a, [{transform:T2(...d, .4), opacity:.3}, {transform:T2(w * .1, y + w * .08, .92, -8), opacity:1}], 330); }
  vale(l); if (de) apunta(e.p, -e.amt, de);
  if (a) { if (de) await mueve(a, [{transform:T2(...d, .4), opacity:.3}, {transform:T2(0, ya, .92), opacity:1}], 280); else mueve(a, [{transform:T2(w * .1, y + w * .08, .92, -8)}, {transform:T2(0, ya, .92)}], 260); a.classList.add('brilla'); apunta(e.to, e.amt, a); pip([784, .06], [1047, .12]); }
  await pausa(520); mueve(l, [{transform:T2(0, y), opacity:1}, {transform:T2(0, y + 30, .85), opacity:0}], 200);
  await Promise.all([de && mueve(de, [{transform:T2(w * .62, -w * .5, 1, 3), opacity:1}, {transform:T2(...o, .4), opacity:.2}], 260, {easing:'ease-in'}), a && mueve(a, [{transform:T2(0, ya, .92), opacity:1}, {transform:T2(...d, .4), opacity:.2}], 260, {easing:'ease-in'})]); c.remove();
}
// Varios movimientos seguidos (minijuegos, cartas para todos): se liquidan juntos en una sola operación
async function cobros(l) {
  if (l.length === 1) return cobro(l[0]); const g = {}; for (const e of l) { if (e.p) g[e.p] = (g[e.p] || 0) - e.amt; if (e.to) g[e.to] = (g[e.to] || 0) + e.amt; } const ids = Object.keys(g).filter(J), c = caja(ids.length > 3 ? 150 : 180), w = c.cw, n = Math.min(ids.length, innerWidth < 620 ? 2 : 3), f = Math.ceil(ids.length / n), le = pieza2(c, dLector(l[0].w || 'Movimientos', g[me] ? signoD(g[me]) : ids.length + ' cuentas', g[me] < 0 ? 'sale' : g[me] > 0 ? 'entra' : ''), 'cj cj-l'), y0 = -w * .32 * f - w * .2;
  mueve(le, [{transform:T2(0, y0 + 40, .8), opacity:0}, {transform:T2(0, y0), opacity:1}], 200); const ts = ids.map((id, i) => { const t = pieza2(c, tarjetaDe(id) + `<b class="cj-x ${g[id] < 0 ? 'sale' : 'entra'}">${signoD(g[id])}</b>`, 'cj cj-t'), q = Math.min(n, ids.length - Math.floor(i / n) * n), z = [(i % n - (q - 1) / 2) * w * 1.1, y0 + w * .98 + Math.floor(i / n) * w * .9]; t.z = z; t.o = desde(c, id); return t; });
  pip([523, .05], [659, .05]); await Promise.all(ts.map((t, i) => mueve(t, [{transform:T2(...t.o, .4), opacity:.2}, {transform:T2(...t.z), opacity:1}], 340, {delay:i * 45}))); vale(le, 'Liquidado'); ids.forEach((id, i) => { if (g[id] > 0) ts[i].classList.add('brilla'); apunta(id, g[id], ts[i]); });
  await pausa(950); mueve(le, [{opacity:1}, {opacity:0}], 200); await Promise.all(ts.map(t => mueve(t, [{transform:T2(...t.z), opacity:1}, {transform:T2(...t.o, .4), opacity:.2}], 280, {easing:'ease-in'}))); c.remove();
}
// Un paso: la ficha salta en arco y la casilla se hunde al caer
async function salto(id, i, ms, alto = .75) {
  if (V3?.activa && vel) { puesto[id] = i; const v = V3.salto(id, i, ms, alto); fichas(true); return v; }
  const el = pieza(id), T = $('tablero'); if (!el) return; const a = [parseFloat(el.style.left), parseFloat(el.style.top)]; puesto[id] = i; fichas(); if (!vel) return;
  const k = T.clientWidth / 100, dx = (a[0] - parseFloat(el.style.left)) * k, dy = (a[1] - parseFloat(el.style.top)) * k, h = el.offsetHeight * alto;
  await mueve(el, [{transform:`translate(${dx}px,${dy}px) scale(1.12,.85)`, easing:'cubic-bezier(.2,.7,.5,1)'}, {transform:`translate(${dx / 2}px,${dy / 2 - h}px) scale(1.12)`, easing:'cubic-bezier(.5,0,.8,.4)'}, {transform:'translate(0,0) scale(1)'}], ms, {fill:'none', easing:'linear'});
  mueve($('c' + i), [{filter:'brightness(1.18)', scale:'.965'}, {filter:'none', scale:'1'}], 240, {fill:'none'});
}
async function lanza(d) {
  dados(d); ruedan(); if (V3?.activa) { await V3.lanza(d); if (d[0] === d[1]) { chispas(medio($('dados')), 22); pip([700, .08], [900, .12]); } return pausa(250); }
  await Promise.all([...$('dados').children].map((e, i) => { const [x, y] = CARA[d[i]], s = i ? -1 : 1, w = $('centro').clientWidth, f = (px, py, r) => `translate3d(${px * w * s}px,${py * w}px,0) rotateX(${x + r}deg) rotateY(${y + r * s}deg)`;
    return mueve(e, [{transform:f(-.55, .5, -1080), easing:'cubic-bezier(.2,.6,.5,1)'}, {transform:f(-.1, -.28, -540), offset:.4, easing:'cubic-bezier(.5,0,.9,.5)'}, {transform:f(.02, .04, -200), offset:.66, easing:'ease-out'}, {transform:f(.02, -.06, -80), offset:.82, easing:'ease-in'}, {transform:f(0, 0, 0)}], 1150 + i * 120, {easing:'linear'}); }));
  if (d[0] === d[1]) { chispas(medio($('dados')), 22); pip([700, .08], [900, .12]); } await pausa(180);
}
// La carta se queda a la vista de todos hasta que el jugador pulsa Continuar (mínimo 3 s)
const parent = e => e ? `<em class="efecto">(${esc(e)})</em>` : '';
function ponCarta(d, x, p, n, e, sec) {
  const c = $('carta'); cartaN = n; c.getAnimations().forEach(a => a.cancel()); c.style.visibility = 'visible';
  c.innerHTML = `<div class="rev" style="--k:${d === 'L' ? '#1b1d1f' : '#0f241d'}">${ico(d)}</div><div class="fr ${sec ? 'sec' : ''}">${sec && p !== me ? ui('candado') : ico(d)}<span>${esc(x)}</span>${parent(e)}${p === me ? `<button class="sigue" data-a='{"type":"card"}' disabled>Continuar</button>` : `<small>Carta de ${esc(J(p)?.name || '')}</small>`}</div>`;
}
async function guarda() { const c = $('carta'); cartaN = 0; if (!c) return; if (vel) await mueve(c, [{transform:'none', opacity:1}, {transform:'translateY(-40%) scale(.7)', opacity:0}], 260); c.style.visibility = 'hidden'; c.innerHTML = ''; }
async function roba(e) {
  const c = $('carta'), m = $('mazo' + e.d), [mx, my] = medio(m), [cx, cy] = medio($('centro')), x = mx - cx, y = my - cy, s = m.offsetWidth / c.offsetWidth, r = e.d === 'L' ? -5 : 4;
  ponCarta(e.d, e.x, e.p, e.n, e.e, e.sec); finCarta = Infinity; pip([400, .06], [600, .08], [850, .14]);
  await mueve(c, [{transform:`perspective(1200px) translate(${x}px,${y}px) rotate(${r}deg) scale(${s}) rotateY(180deg)`}, {transform:`perspective(1200px) translate(${x * .4}px,${y * .3 - 50}px) scale(.9) rotateY(120deg)`, offset:.45}, {transform:'perspective(1200px) rotateY(0deg) scale(1.08)', offset:.85}, {transform:'perspective(1200px) rotateY(0deg)'}], 850, {easing:'ease-in-out'});
  finCarta = Math.max(Date.now() + 3000, finSrv);
}
// Chispas de soldadura: trazos con gravedad que rebotan abajo, en un lienzo a pantalla completa
function soldador() {
  const c = capa('', '', 'canvas'), g = c.getContext('2d'), d = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight; c.width = W * d; c.height = H * d; g.scale(d, d); g.lineCap = 'round';
  const ps = []; let vive = true, t0 = performance.now(), emite = null;
  const suelta = (x, y, n, f = 1, ang = null) => { for (let i = 0; i < n * .55 && ps.length < 420; i++) { const a = ang === null ? Math.random() * 6.283 : ang + (Math.random() - .5) * 1.3, v = (180 + Math.random() * 720) * f; ps.push({x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 160 * f, l:0, m:.45 + Math.random() * .75, w:.7 + Math.random() * 1.5, h:Math.random()}); } };
  (function pinta(t) {
    const dt = Math.min(.034, Math.max(0, (t - t0) / 1000)); t0 = t; if (emite) emite(dt); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let i = ps.length; i--;) { const p = ps[i]; p.l += dt; if (p.l > p.m) { ps.splice(i, 1); continue; } p.vy += 1150 * dt; p.vx *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > H - 4 && p.vy > 0) { p.vy *= -.45; p.y = H - 4; }
      const k = 1 - p.l / p.m; g.strokeStyle = k > .75 ? '#fffbe0' : k > .4 ? (p.h > .25 ? '#e9cf98' : '#f1e9d8') : '#b98a4a'; g.globalAlpha = Math.min(1, k * 1.6); g.lineWidth = p.w * (.4 + k); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .028, p.y - p.vy * .028); g.stroke(); }
    if (vive || ps.length) requestAnimationFrame(pinta); else c.remove();
  })(t0);
  return {suelta, emite:f => { emite = f; }, fin:() => { vive = false; emite = null; }};
}
// Compra: la tarjeta pasa por el lector y el lector imprime la propiedad, que gira y se va con su dueño
async function compra(e) {
  const p = J(e.p), mia = e.p === me, amt = e.amt ?? st.board[e.i].price; casilla(e.i);
  const te = capa('telon'), c = caja(250), w = c.cw, y = w * .62, ch = soldador(), l = pieza2(c, dLector(st.board[e.i].name, signoD(amt, mia ? -1 : 0), mia ? 'sale' : ''), 'cj cj-l'), t = pieza2(c, tarjetaDe(e.p), 'cj cj-t'), n = pieza2(c, `<div class="canje-c vuela" style="--cw:${w * .62}px;--b:${COL[p.piece]}"><div class="canto"></div>${naipe(e.i)}<div class="dorso">${LOGO}</div></div>`, 'cj cj-n'), v = n.firstElementChild; c.style.zIndex = 1; n.style.opacity = 0;
  mueve(te, [{opacity:0}, {opacity:.86}], 260); await mueve(l, [{transform:T2(0, y + 60, .8), opacity:0}, {transform:T2(0, y), opacity:1}], 240);
  const o = desde(c, e.p), yt = y - w * .7; pip([523, .04]); await mueve(t, [{transform:T2(...o, .4), opacity:.3}, {transform:T2(-w * .62, yt, 1, -4), opacity:1}], 320); madera(0, 1.9, .7); await mueve(t, [{transform:T2(-w * .62, yt, 1, -4)}, {transform:T2(w * .62, yt, 1, 3)}], 320, {easing:'cubic-bezier(.5,0,.3,1)'});
  vale(l, `Aprobado, ${mia ? '¡es tuyo!' : 'vendido'}`); apunta(e.p, -amt, t); await pausa(260); mueve(t, [{transform:T2(w * .62, yt, 1, 3), opacity:1}, {transform:T2(...o, .4), opacity:.2}], 380, {easing:'ease-in'});
  const Y = -w * .52, N = (y, s, r) => `translate(-50%,-50%) translateY(${y}px) perspective(1000px) rotateY(${r}deg) scale(${s})`; if (!quieto.matches) ch.emite(() => { const q = v.getBoundingClientRect(); for (const x of [q.left, q.right]) for (let i = 0; i < 3; i++) ch.suelta(x, q.top + Math.random() * q.height, 1, .6, x === q.left ? Math.PI : 0); }); pip([392, .1], [523, .1], [659, .1], [784, .16]); n.style.opacity = 1;
  await mueve(n, [{transform:N(y * .55, .5, 0)}, {transform:N(Y * .4, .9, 260), offset:.45}, {transform:N(Y, 1.25, 720)}], 1050, {easing:'cubic-bezier(.3,0,.2,1)'}); ch.emite(null); ch.suelta(c.cx, c.cy + Y, 90, 1); V3?.ola(mia ? 1 : .6); pip([784, .1], [1047, .1], [1319, .3]); await pausa(mia ? 750 : 550);
  let q = [...desde(c, e.p), .2, .3]; if (mia) { biblio(e.i); $('mios').scrollIntoView({block:'nearest'}); const d = $('abanico').querySelector(`[data-i="${e.i}"]`), A = $('abanico').getBoundingClientRect(); if (d) q = [A.left + +d.dataset.px + d.offsetWidth / 2 - c.cx, A.top + 10 + d.offsetHeight / 2 - c.cy, d.offsetWidth / v.offsetWidth, 1]; }
  mueve(te, [{opacity:.86}, {opacity:0}], 380); mueve(l, [{transform:T2(0, y), opacity:1}, {transform:T2(0, y + 40, .85), opacity:0}], 240); await mueve(n, [{transform:`translate(-50%,-50%) translate(0px,${Y}px) scale(1.25)`, opacity:1}, {transform:`translate(-50%,-50%) translate(${q[0]}px,${q[1]}px) scale(${q[2]})`, opacity:q[3]}], 460, {easing:'cubic-bezier(.6,0,.9,.6)'}); ch.fin(); te.remove(); c.remove(); if (mia) biblio();
}

/* Biblioteca: cartas enteras si caben; si no, apiladas en abanico */
const alquiler = i => { const t = st.board[i], o = st.props[i]; if (o.mort) return 'En pausa'; if (o.ddos) return 'DDoS'; const mu = st.mult || 1; if (t.t === 'P') return 'Alq. ' + mu * t.rent[o.lvl] * (!o.lvl && grupo(i).every(j => st.props[j].owner === o.owner) ? 2 : 1); const n = grupo(i).filter(j => st.props[j].owner === o.owner).length; return t.t === 'S' ? 'Alq. ' + mu * 25 * 2 ** (n - 1) : 'Dados ×' + mu * [4, 10, 15][n - 1]; };
// Los indultos son cartas propias: se numeran a partir de 1000
// y las cartas secretas a partir de 2000, en el orden en que las tienes
const TRUCO = {
  ddos:{n:'DDoS', pie:'Sin alquiler', t:'Elige una propiedad rival: no cobra alquiler durante una ronda completa.'},
  lag:{n:'Lag', pie:'Un solo dado', t:'Elige a un rival: en su próxima tirada solo usa un dado. Con un dado no hay dobles.'},
  reporte:{n:'Reporte falso', pie:'Con un 6, tú', t:'Elige a un rival y se tira un dado: se va al baneo. Si sale un 6, el baneado eres tú.'},
  hackeo:{n:'Hackeo', pie:'Hasta 150', t:'Elige a un rival y le robas de la tarjeta una cantidad al azar, entre 20 y 150.'},
  escudo:{n:'Escudo antitrampas', pie:'Salta solo', t:'No tienes que hacer nada: para el primer DDoS, lag, reporte falso o hackeo que te lancen, y se gasta.'}};
const esMano = i => i >= 2000, truDe = i => J(me).cartas[i - 2000], naipeMano = (k, tag = 'div', at = '') => `<${tag} class="naipe secreta ${k}" ${at}><span class="banda"></span><span class="cara">${ico(k)}<span class="nom">${TRUCO[k].n}</span></span><span class="pie"><span>${TRUCO[k].pie}</span></span></${tag}>`;
const esInd = i => i >= 1000, nombreDe = i => esMano(i) ? TRUCO[truDe(i)].n + ', carta secreta' : esInd(i) ? 'Indulto' : st.board[i].name, indultos = p => p.pardons.map((_, k) => 1000 + k);
function naipe(i, tag = 'div', at = '') {
  if (esMano(i)) return naipeMano(truDe(i), tag, at);
  if (esInd(i)) return `<${tag} class="naipe indulto" ${at} style="--k:#d9c092"><span class="banda"></span><span class="cara"><span class="nom">Indulto</span>${ico('P')}</span><span class="pie"><span>Sales del baneo</span></span></${tag}>`;
  const t = st.board[i], o = st.props[i]; return `<${tag} class="naipe ${o.mort ? 'mort' : o.ddos ? 'mort ddos' : ''}" ${at} style="--k:${t.color || '#3a3f43'}"><span class="banda">${o.lvl === 5 ? '<i class="ley"></i>' : '<i></i>'.repeat(o.lvl || 0)}</span><span class="cara ${t.t !== 'P' && conFoto(t) ? 'blanca' : ''}">${dentro(i)}<span class="pau">${o.ddos && !o.mort ? 'DDoS' : 'En pausa'}</span></span><span class="pie"><span>${t.price}</span><span>${alquiler(i)}</span></span></${tag}>`;
}
let firmaB = '';
// Un abanico guarda en A._a la carta levantada. nueva = carta que aún está volando hacia él
function llena(A, ids, nueva = -1, no = () => false, pista = 'ver información') {
  const antes = new Map([...A.children].map(x => [+x.dataset.i, x.style.transform])), foco = document.activeElement?.parentElement === A && document.activeElement.dataset.i; if (!ids.includes(A._a)) A._a = -1;
  A.innerHTML = ids.map(i => naipe(i, 'button', `type="button" data-i="${i}" aria-label="${esc(nombreDe(i))}, ${pista}"`)).join('');
  for (const x of A.children) { const i = +x.dataset.i; if (i === nueva) x.classList.add('nueva'); if (no(i)) x.classList.add('no'); if (antes.has(i)) x.style.transform = antes.get(i); } A.offsetWidth; if (foco) A.querySelector(`[data-i="${foco}"]`)?.focus({preventScroll:true});
  coloca(A);
}
function biblio(nueva = -1) {
  const A = $('abanico'), jug = st.phase !== 'lobby' && !J(me)?.out, mis = jug ? Object.keys(st.props).map(Number).filter(i => st.props[i].owner === me).concat(indultos(J(me)), (J(me).cartas || []).map((_, k) => 2000 + k)) : []; $('mios').hidden = !jug; cartera(jug);
  $('ncartas').textContent = mis.length ? `${mis.length} ${mis.length === 1 ? 'carta' : 'cartas'}` : 'Aún no tienes propiedades';
  const f = JSON.stringify([mis.map(i => esMano(i) ? truDe(i) : esInd(i) ? i : [i, st.props[i].lvl, st.props[i].mort, alquiler(i)]), mis.length, caps, nueva]); if (f !== firmaB) { firmaB = f; llena(A, mis, nueva); } else coloca(A);
}
function coloca(A) {
  const cs = [...A.children], n = cs.length; if (!n) return; const W = cs[0].offsetParent ? A.clientWidth - 2 * (parseFloat(getComputedStyle(A).paddingLeft) || 0) : A.clientWidth, w = cs[0].offsetWidth, paso = n > 1 ? Math.min(w + 8, (W - w) / (n - 1)) : 0, k = cs.findIndex(c => +c.dataset.i === A._a), monta = paso < w, o = parseFloat(getComputedStyle(A).paddingLeft) || 0;
  cs.forEach((c, j) => { let x = j * paso; if (monta && k >= 0 && j > k) { const a = k * paso + w + 6, z = Math.max(W - w, a), r = n - k - 2; x = r > 0 ? a + (z - a) * (j - k - 1) / r : a; if (r > 0 && (z - a) / r < 14) x = a + (j - k - 1) * 14; }
    x += o; c.dataset.px = x; c.classList.toggle('sale', j === k); c.style.zIndex = j + 1; c.style.transform = `translate(${x}px,${j === k ? -8 : 0}px)${j === k && !quieto.matches ? ' perspective(520px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))' : ''}`; });
}
function abanico(A, alClic) {
  A._a = -1; const pon = i => { if (i !== A._a) { A._a = i; coloca(A); } };
  A.onpointermove = e => { if (e.pointerType !== 'mouse') return; const R = A.getBoundingClientRect(), x = e.clientX - R.left, cs = [...A.children].filter(c => c.dataset.i), w = cs[0]?.offsetWidth; let a = cs.find(c => +c.dataset.i === A._a);
    if (!(a && x >= +a.dataset.px && x <= +a.dataset.px + w)) { a = cs.filter(c => x >= +c.dataset.px && x <= +c.dataset.px + w).pop(); pon(a ? +a.dataset.i : -1); }
    if (a) { a.style.setProperty('--ry', ((x - a.dataset.px) / w - .5) * 34 + 'deg'); a.style.setProperty('--rx', (.5 - (e.clientY - R.top) / R.height) * 26 + 'deg'); } };
  A.onpointerleave = () => pon(-1); A.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) pon(+e.target.dataset.i); }); A.addEventListener('focusout', () => pon(-1));
  A.onclick = e => { const b = e.target.closest('[data-i]'); if (b) alClic(+(e.detail && A._a >= 0 ? A._a : b.dataset.i)); }; const ro = new ResizeObserver(() => st && coloca(A)); ro.observe(A);
}
abanico($('abanico'), i => amplia(i));
/* Mi tarjeta: el saldo y los últimos movimientos */
const listaM = (l, n) => (l || []).slice(0, n).map(([x, w]) => `<li class="${x > 0 ? 'entra' : 'sale'}"><span>${esc(mayus(w))}</span><b>${signoD(x)}</b></li>`).join('') || '<li class="nada">Aún no hay movimientos</li>';
function cartera(jug) {
  $('cartera').hidden = !jug; if (!jug) return; if (!ocupado) for (const p of st.players) saldos[p.id] = p.cash; const p = J(me), T = $('tarjeta'), f = p.piece + p.name; if (T._f !== f) { T._f = f; T.innerHTML = tarjeta(p.piece, esc(p.name), saldoDe(me), COL[p.piece], 'button', 'type="button" aria-label="Ver mi cuenta"'); }
  if (!ocupado) { T.querySelector('.tj-s b').textContent = miles(p.cash); const m = listaM(p.movs, 4); if ($('movs')._m !== m) { $('movs')._m = m; $('movs').innerHTML = m; } }
}
$('tarjeta').onclick = () => { const p = J(me), r = $('tarjeta').getBoundingClientRect(); muestra(`<h2>Mi cuenta</h2><div class="gtj">${tarjeta(p.piece, esc(p.name), p.cash, COL[p.piece])}</div><ul class="movs">${listaM(p.movs, 8)}</ul><div class="fila">${cerrar}</div>`); if (quieto.matches) return; const g = dlg.querySelector('.tj'), z = g.getBoundingClientRect(); pip([500, .05], [750, .09]); g.animate([{transform:`perspective(900px) translate(${r.left + r.width / 2 - z.left - z.width / 2}px,${r.top + r.height / 2 - z.top - z.height / 2}px) scale(${r.width / z.width})`}, {transform:'perspective(900px) rotateY(180deg) scale(.9)', offset:.55}, {transform:'perspective(900px) rotateY(360deg)'}], {duration:620, easing:'cubic-bezier(.3,.1,.2,1)'}); };
$('tarjeta').onpointermove = e => { const t = $('tarjeta').firstElementChild; if (!t || e.pointerType !== 'mouse' || quieto.matches) return; const r = $('tarjeta').getBoundingClientRect(); t.style.transform = `perspective(700px) rotateY(${((e.clientX - r.left) / r.width - .5) * 22}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 18}deg)`; t.style.setProperty('--x', (e.clientX - r.left) / r.width * 100 + '%'); }; $('tarjeta').onpointerleave = () => { const t = $('tarjeta').firstElementChild; if (t) t.style.transform = ''; };
// La carta crece desde la biblioteca, da la vuelta y enseña toda la información
function amplia(i) {
  const r = $('abanico').querySelector(`[data-i="${i}"]`).getBoundingClientRect(); detalle(i); const d = $('dlg'); d.classList.add('carta3d'); if (quieto.matches) return; const z = d.getBoundingClientRect(), x = r.left + r.width / 2 - z.left - z.width / 2, y = r.top + r.height / 2 - z.top - z.height / 2; pip([500, .05], [750, .09]);
  d.animate([{transform:`perspective(1400px) translate(${x}px,${y}px) scale(${r.width / z.width},${r.height / z.height}) rotateY(-180deg)`, opacity:.4}, {transform:`perspective(1400px) translate(${x * .3}px,${y * .3}px) scale(.75) rotateY(-60deg)`, opacity:1, offset:.55}, {transform:'perspective(1400px)', opacity:1}], {duration:520, easing:'cubic-bezier(.3,.1,.2,1)'});
}
// Trato cerrado: lo de cada jugador a un lado, se cruza en 3D y cada lote se va con su nuevo dueño
async function canje(e) {
  if (!e.give) return; const dado = e.to === me; // si participo, mi lado es siempre el izquierdo
  const ind = n => Array.from({length:n || 0}, (_, k) => 1000 + k), A = {id:e.p, c:[...e.give, ...ind(e.givePardon)], d:e.giveCash}, Z = {id:e.to, c:[...e.get, ...ind(e.getPardon)], d:e.getCash}, [L, R] = dado ? [Z, A] : [A, Z];
  L.txt = R.txt = ['da', 'recibe']; await intercambio(L, R, {sello:e.sello || '¡Trato completado!'}); [...L.c, ...R.c].filter(i => !esInd(i)).forEach(casilla); biblio();
}
// Mesa de intercambio común a tratos y compras: dos lados que se cruzan en 3D
async function intercambio(L, R, {sello, giro, destino, prisa}) {
  const W = innerWidth, H = innerHeight, an = Math.min(W * .43, 540), cw = Math.min(170, H * .24, an * .62), cy = H * .47, T = (x, y, s = 1, ry = 0, rz = 0) => `translate(-50%,-50%) perspective(1000px) translate3d(${x}px,${y}px,0) scale(${s}) rotateY(${ry}deg) rotateZ(${rz}deg)`;
  const telon = capa('telon'), ch = soldador(), todo = [telon], pon = (cls, html, x, y) => { const el = capa(cls, html); el.style.left = x + 'px'; el.style.top = y + 'px'; todo.push(el); return el; };
  [L, R].forEach((l, k) => { const p = l.banca ? {name:'La banca'} : J(l.id), n = l.c.length, dx = n > 1 ? Math.min(cw + 10, (an - cw) / (n - 1)) : 0; l.p = p; l.x = W * (k ? .75 : .25); l.s = k ? 1 : -1;
    l.rot = pon('canje-n', `${l.banca ? ico('T') : fig(p.piece)}<span>${esc(p.name)} ${l.txt[0]}</span>`, l.x, cy - cw * .76 - 52); l.rot.style.setProperty('--b', l.banca ? '#1f2224' : COL[p.piece]);
    l.els = l.c.map((i, j) => { const el = pon(giro ? 'canje-c vuela' : 'canje-c', giro ? `<div class="canto"></div>${naipe(i)}<div class="dorso">${LOGO}</div>` : naipe(i), l.x + (j - (n - 1) / 2) * dx, cy); el.style.setProperty('--cw', cw + 'px'); if (giro) el.style.setProperty('--b', giro); return el; });
    const ex = []; if (l.d) ex.push(importe(l.d)); if (!n && !ex.length) ex.push('Nada a cambio');
    ex.forEach((t, j) => l.els.push(pon(`canje-d ${n ? '' : 'solo'}`, t, l.x, n ? cy + cw * .76 + 52 + j * 54 : cy + (j - (ex.length - 1) / 2) * 70))); });
  const cada = f => Promise.all([L, R].flatMap(l => l.els.map((el, j) => f(l, el, j))));
  mueve(telon, [{opacity:0}, {opacity:.9}], 350); pip([330, .08], [440, .1]);
  for (const l of [L, R]) mueve(l.rot, [{transform:T(l.s * W * .6, 0)}, {transform:T(0, 0)}], 450, {easing:BOTE});
  await cada((l, el, j) => mueve(el, [{transform:T(l.s * W * .6, 0, .8, l.s * -70)}, {transform:T(0, 0)}], 520, {delay:j * 70})); await pausa(prisa ? 500 : giro ? 800 : 1100);
  // cruce: el lote izquierdo pasa por arriba y el derecho por abajo
  pip([392, .1], [523, .1], [659, .1], [784, .16]); const D = R.x - L.x;
  setTimeout(() => ch.suelta(W / 2, cy, 110, 1.1), 430 * vel);
  if (giro && !quieto.matches) ch.emite(() => { const q = R.els[0].getBoundingClientRect(); for (const x of [q.left, q.right]) for (let i = 0; i < 3; i++) ch.suelta(x, q.top + Math.random() * q.height, 1, .6, x === q.left ? Math.PI : 0); });
  await cada((l, el, j) => mueve(el, [{transform:T(0, 0)}, {transform:T(-l.s * D / 2, l.s * H * .13, giro && l === R ? 1.4 : 1.12, l.s * -180, l.s * 6), offset:.5}, {transform:T(-l.s * D, 0, 1, l.s * -360)}], giro ? 1150 : 950, {delay:j * 60, easing:'cubic-bezier(.45,0,.25,1)'})); ch.emite(null);
  for (const l of [L, R]) { l.rot.lastElementChild.textContent = `${l.p.name} ${l.txt[1]}`; mueve(l.rot, [{transform:T(0, 0)}, {transform:T(0, 0, 1.15)}, {transform:T(0, 0)}], 300); ch.suelta(l.x, cy, 45, .8); }
  const se = pon('canje-s', sello, W / 2, H * .14); pip([784, .1], [1047, .1], [1319, .3]); await mueve(se, [{transform:T(0, 26, .94), opacity:0}, {transform:T(0, 0), opacity:1}], 420); await pausa(prisa ? 450 : giro ? 850 : 1500);
  // cada lote vuela a su nuevo dueño
  const fin = l => { const o = l === L ? R : L, q = !o.id ? $('dados') : o.id === me && !$('mios').hidden ? $('mios') : document.querySelector(`[data-j="${o.id}"]`); return q ? medio(q) : [o.x, H + 200]; };
  mueve(telon, [{opacity:.9}, {opacity:0}], 480); for (const x of [se, L.rot, R.rot]) mueve(x, [{opacity:1}, {opacity:0}], 220);
  await cada((l, el, j) => { const [x, y, z = .15, op = .3] = destino?.(l, el, j) || fin(l); return mueve(el, [{transform:T(-l.s * D, 0), opacity:1}, {transform:T(x - parseFloat(el.style.left), y - parseFloat(el.style.top), z), opacity:op}], 480, {delay:j * 40, easing:'cubic-bezier(.6,0,.9,.6)'}); });
  ch.fin(); todo.forEach(x => x.remove());
}
/* Carta para putear: sale de quien la usa y va contra el rival; si tiene escudo, rebota */
async function truco(e) {
  const p = J(e.p), v = J(e.to), t = capa('telon'), b = capa('truco', `<div>${fig(p.piece)}<b>${esc(p.name)}</b></div><div class="tc">${naipeMano(e.c)}</div><div class="tv">${fig(v.piece)}<b>${esc(v.name)}</b>${e.esc ? `<i>${ico('escudo')}</i>` : ''}</div><p>${esc(e.c === 'ddos' ? st.board[e.i].name : TRUCO[e.c].n)}</p>`), [A, C, R] = b.children, x = b.lastElementChild, es = b.querySelector('i'), dx = R.offsetLeft - C.offsetLeft;
  if (es) es.style.opacity = 0; pip([330, .08], [311, .08], [294, .16]); mueve(t, [{opacity:0}, {opacity:.88}], 300); mueve(A, [{transform:'translateX(-60px)', opacity:0}, {transform:'none', opacity:1}], 380); mueve(R, [{transform:'translateX(60px)', opacity:0}, {transform:'none', opacity:1}], 380); mueve(x, [{opacity:0}, {opacity:1}], 400);
  await mueve(C, [{transform:'perspective(900px) translateY(60px) rotateY(180deg) scale(.6)', opacity:0}, {transform:'perspective(900px)', opacity:1}], 560); await pausa(850);
  await mueve(C, [{transform:'none'}, {transform:'translateX(-24px) rotate(-5deg)', offset:.4}, {transform:`translateX(${dx * .72}px) rotate(9deg) scale(.8)`}], 420, {easing:'ease-in'});
  if (e.esc) { x.textContent = 'Escudo antitrampas'; pip([784, .06], [1175, .06], [1568, .22]); chispas(medio(R), 26); mueve(es, [{transform:'scale(.4)', opacity:0}, {transform:'scale(1)', opacity:1}], 260, {easing:BOTE}); await mueve(C, [{transform:`translateX(${dx * .72}px) rotate(9deg) scale(.8)`, opacity:1}, {transform:`translate(${-dx * .3}px,70vh) rotate(-240deg) scale(.7)`, opacity:0}], 700, {easing:'ease-in'}); }
  else { madera(0, .6, 1.4); mueve(C, [{opacity:1}, {opacity:0}], 160, {composite:'replace'}); chispas(medio(R), 20, ['#e08a74', '#f1e9d8', '#a98a55']); await mueve(R, [0, -1, 1, -.6, .4, 0].map(k => ({transform:`translateX(${k * 14}px)`})), 420, {easing:'linear'}); }
  await pausa(500); await Promise.all([t, b].map(q => mueve(q, [{opacity:q === t ? .88 : 1}, {opacity:0}], 260))); t.remove(); b.remove(); if (e.c === 'ddos') casilla(e.i);
}
async function anima(e) {
  if (e.k === 'turn' && e.p === me) campana();
  if (st.phase === 'lobby' || !$('dados') || !vel) { if (e.k === 'move' || e.k === 'ban') puesto[e.p] = e.to; return; }
  const p = e.p && J(e.p), col = p ? COL[p.piece] : ''; if (p && ['dice', 'move', 'ban', 'turn', 'card'].includes(e.k)) V3?.sigue(e.p);
  if (e.k === 'dice') await lanza(e.d);
  else if (e.k === 'move') { const n = st.tam, d = e.back ? -1 : 1, largo = ((e.to - e.from) * d + n) % n || n, ms = largo > 13 ? Math.max(55, 1700 / largo) : 185; let i = e.from;
    for (let k = 0; k < largo; k++) { i = (i + d + n) % n; await salto(e.p, i, ms, ms < 100 ? .4 : .8); madera(0, 1 + k % 2 * .12, .8); } await pausa(180); }
  else if (e.k === 'card') await roba(e);
  else if (e.k === 'pay') { const l = [e]; while (cola[0]?.k === 'pay') l.push(cola.shift()); for (const x of l) if (x.p) V3?.tiembla(x.p); await cobros(l); }
  else if (e.k === 'ban') { pip([200, .2], [140, .35]); sacude(12); await banner('Baneado', '', 600, p.piece); await salto(e.p, e.to, 700, 5); await sacude(6); }
  else if (e.k === 'rent') { aviso(`${p.name} debe ${e.amt} a ${J(e.to)?.name}`); mueve($('c' + e.i), [{filter:'brightness(1)'}, {filter:'brightness(1.3)'}, {filter:'brightness(1)'}], 600, {fill:'none'}); await pausa(350); }
  else if (e.k === 'buy') await compra(e);
  else if (e.k === 'build') { casilla(e.i); V3?.mejora(e.i); const c = $('c' + e.i), ley = st.props[e.i].lvl === 5; pip([523, .06], [784, .1]); const x = c.querySelector('.banda').lastElementChild; if (x) mueve(x, [{transform:'translateY(-300%) scale(2.4)'}, {transform:'none'}], 380, {easing:BOTE, fill:'none'}); chispas(medio(c), ley ? 40 : 12, ley ? ['#d9c092', '#fff7e2', '#a98a55'] : undefined); if (ley) { V3?.ola(1.3); aplauso(1.6); sacude(7); await banner('Nueva leyenda', '', 600); } else await pausa(250); }
  else if (e.k === 'turn') { V3?.gira(e.p); await banner(e.p === me ? 'Tu turno' : p.name, col, e.p === me ? 600 : 320, p.piece); }
  else if (e.k === 'deal') await canje(e);
  else if (e.k === 'mini') mini();
  else if (e.k === 'minifin') await miniFin(e);
  else if (e.k === 'truco') await truco(e);
  else if (e.k === 'rebaja') { pip([659, .08], [784, .08], [1047, .18]); await banner('Rebajas: la próxima, a mitad de precio', '', 1100); }
  else if (e.k === 'nada') await banner(e.x, '', 800);
  else if (e.k === 'servidor') { pip([520, .06], [392, .06], [660, .06], [330, .18]); sacude(10); await banner('Cambio de servidor', '', 700); await Promise.all(e.m.map(x => salto(x.p, x.to, 900, 4))); madera(0, .8, 1.2); await pausa(350); }
  else if (e.k === 'out') { pip([300, .15], [200, .2], [100, .4]); V3?.cae(e.p); const x = pieza(e.p); if (x) { x.dataset.p = ''; mueve(x, [{transform:'none', opacity:1}, {transform:'translateY(-90%) rotate(-40deg)', offset:.25}, {transform:'translateY(700%) rotate(500deg)', opacity:0}], 1000, {easing:'ease-in'}).then(() => x.remove()); } sacude(12); await banner(`${p.name}: ragequit`, '', 900, p.piece); if (e.h) await banner(`${p.name} se une a los haters`, '', 900, p.piece); }
  else await animaParty(e);
}

/* Tablero */
const PIPS = {1:[4], 2:[0, 8], 3:[0, 4, 8], 4:[0, 2, 6, 8], 5:[0, 2, 4, 6, 8], 6:[0, 2, 3, 5, 6, 8]}, CARA = {1:[0, 0], 2:[0, -90], 3:[-90, 0], 4:[90, 0], 5:[0, 90], 6:[0, 180]}, PONE = {1:'', 2:'rotateY(90deg)', 3:'rotateX(90deg)', 4:'rotateX(-90deg)', 5:'rotateY(-90deg)', 6:'rotateY(180deg)'};
const cubo = v => `<div class="dado" role="img" aria-label="${v}" style="transform:rotateX(${CARA[v][0]}deg) rotateY(${CARA[v][1]}deg)">${[1, 2, 3, 4, 5, 6].map(n => `<b style="transform:${PONE[n]} translateZ(var(--dz,4cqw))">${Array.from({length:9}, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</b>`).join('')}</div>`;
const dados = d => { $('dados').innerHTML = d.filter(Boolean).map(cubo).join(''); };
const E = 1.75, lado = () => st.tam / 4 + 1;
// La salida está abajo a la derecha y se avanza en el sentido de las agujas del reloj
function pos(i) { const k = lado() - 1, s = Math.floor(i / k), o = i % k; return [[k - o, k], [0, k - o], [o, 0], [k, o]][s]; }
function icoDe(i) { const t = st.board[i], n = st.board.slice(0, i).filter(x => x.t === t.t).length; return ico(t.t === 'S' || t.t === 'V' ? t.t + n : t.t); }
function tablero(T = $('tablero')) {
  const f = st.tam + JSON.stringify([st.board.map(t => t.name), caps]); if (T.id && f === firma) return; if (T.id) firma = f; const n = lado(), u = (100 - .3 * (n - 1)) / (2 * E + n - 2), g = `${E}fr repeat(${n - 2},1fr) ${E}fr`;
  T.style.gridTemplate = `${g}/${g}`; T.style.setProperty('--u', u.toFixed(3) + 'cqw'); T.style.setProperty('--f', (u * .145).toFixed(2) + 'cqw'); T.style.setProperty('--w', (u * .86).toFixed(2) + 'cqw');
  T.innerHTML = st.board.map((t, i) => { const [x, y] = pos(i), esq = (i % (n - 1)) === 0, r = esq ? 0 : x === 0 ? 90 : x === n - 1 ? -90 : 0, pie = t.price ? t.price : t.t === 'T' ? '−' + t.amt : '';
    return `<button class="c ${esq ? 'x' : ''} ${!esq && y === 0 ? 'ar' : ''}" id="c${i}" data-i="${i}" lang="es" style="grid-area:${y + 1}/${x + 1};--k:${t.color || ''};--r:${r}deg"><span class="in">${esq ? `${icoDe(i)}<span class="nom">${esc(t.name)}</span>` : `${t.t === 'P' ? '<span class="banda"></span>' : ''}<span class="cara ${t.t !== 'P' && conFoto(t) ? 'blanca' : ''}">${dentro(i)}${t.price ? '<span class="pau">Pausa</span><span class="due" hidden></span>' : ''}</span>${pie ? `<span class="pre">${pie}</span>` : ''}`}</span></button>`; }).join('')
    + `<div id="centro" style="grid-area:2/2/${n}/${n}">${LOGO}<div id="dados"></div><div class="mazo" id="mazoL">${ico('L')}Loot box</div><div class="mazo" id="mazoC">${ico('C')}Notas del parche</div><div id="carta"></div></div>`;
}
$('tablero').onclick = e => { const b = e.target.closest('.c'); if (b) { $('lupa').hidden = true; detalle(+b.dataset.i); } };
$('tablero').onpointerover = e => { const b = e.target.closest('.c'), L = $('lupa'); if (!b || e.pointerType !== 'mouse') { L.hidden = true; return; } const t = st.board[b.dataset.i], o = st.props?.[b.dataset.i], d = st.phase !== 'lobby' && o?.owner && J(o.owner); if (!t.price) { L.hidden = true; return; }
  L.innerHTML = `${conFoto(t) ? `<img class="${t.t === 'P' ? '' : 'plat'}" alt="" src="${esc(portada(t.name))}">` : ''}<b>${esc(t.name)}</b><br>${t.nota ? `Steam: ${t.nota} % positivas<br>` : ''}${d ? `De ${esc(d.name)}${o.mort ? ', en pausa' : o.ddos ? ', caído por un DDoS' : t.t === 'V' ? `. Alquiler: ${alquiler(+b.dataset.i).toLowerCase()}` : `. Alquiler: ${alquiler(+b.dataset.i).slice(5)}`}` : `Libre por ${t.price}`}`; L.hidden = false; const r = b.getBoundingClientRect(), izq = r.left + r.width / 2 > $('tablero').getBoundingClientRect().left + $('tablero').offsetWidth / 2; L.style.left = Math.max(4, izq ? r.left - 206 : r.right + 10) + 'px'; L.style.top = Math.min(innerHeight - L.offsetHeight - 8, Math.max(8, r.top)) + 'px'; };
$('tablero').onpointerleave = () => $('lupa').hidden = true;
function fichas(sin3d) {
  if (!sin3d) V3?.fichas();
  const T = $('tablero'), n = lado(), U = 2 * E + n - 2, en = {}, eje = c => c === 0 ? E / 2 : c === n - 1 ? U - E / 2 : E + c - .5; T.querySelectorAll('.f').forEach(x => { if (!x.dataset.p) return; const p = J(x.dataset.p); if (!p || (p.out && !ocupado) || st.phase === 'lobby') x.remove(); });
  if (st.phase === 'lobby') return;
  for (const p of st.players) if (!p.out) (en[puesto[p.id] ?? p.pos] ??= []).push(p);
  for (const i in en) en[i].forEach((p, k) => { let x = pieza(p.id); if (!x) { x = document.createElement('div'); x.className = 'f'; x.dataset.p = p.id; x.innerHTML = fig(p.piece); T.append(x); }
    const [cx, cy] = pos(+i), m = en[i].length, dx = m > 1 ? (k % 3 - 1) * .3 : 0, dy = m > 3 ? (k < 3 ? -.22 : .28) : 0; x.style.left = (eje(cx) + dx) / U * 100 + '%'; x.style.top = (eje(cy) + dy) / U * 100 + '%'; });
}
function casilla(i) {
  const t = st.board[i], c = $('c' + i), o = st.phase !== 'lobby' && st.props[i], d = o && o.owner ? J(o.owner) : null; c.classList.toggle('own', !!d); c.classList.toggle('mort', !!(o && (o.mort || o.ddos))); c.classList.toggle('ddos', !!(o && o.ddos && !o.mort)); const pa = c.querySelector('.pau'); if (pa) pa.textContent = o && o.ddos && !o.mort ? 'DDoS' : 'Pausa'; c.style.setProperty('--d', d ? COL[d.piece] : '');
  const b = c.querySelector('.banda'); if (b) b.innerHTML = o ? o.lvl === 5 ? '<i class="ley"></i>' : '<i></i>'.repeat(o.lvl) : '';
  const u = c.querySelector('.due'); if (u) { u.hidden = !d; if (d && u.dataset.p !== String(d.piece)) { u.dataset.p = d.piece; u.innerHTML = `<img alt="" src="fichas/${d.piece + 1}.png?v=2">`; } }
  V3?.casilla(i); c.setAttribute('aria-label', `${t.name}${t.price ? ', ' + t.price : ''}${d ? ', de ' + d.name : ''}`);
}
const grupo = i => st.board.map((_, j) => j).filter(j => st.board[j].t === st.board[i].t && st.board[j].g === st.board[i].g);
const nivel = o => o.lvl === 5 ? 'leyenda' : o.lvl ? `nivel ${o.lvl}` : '';
const B = (a, x, c = '', off = false) => `<button class="${c}" data-a="${esc(JSON.stringify(a))}" ${off ? 'disabled' : ''}>${x}</button>`;
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; b.disabled = true; b.dataset.ya = 1; const ok = await act(JSON.parse(b.dataset.a)); if (ok && b.closest('dialog')) $('dlg').close(); if (!ok) { b.disabled = false; delete b.dataset.ya; } });

function pinta() {
  if (!st) return; const lob = st.phase === 'lobby', yo = J(me); tablero();
  V3?.tablero(); if (!lob) V3?.sigue(st.players[st.turn].id); for (const p of st.players) puesto[p.id] = p.pos ?? 0; fichas();
  if (lob) $('dados').innerHTML = ''; else if (!$('dados').innerHTML) dados(st.dice);
  st.board.forEach((t, i) => { casilla(i); $('c' + i).classList.toggle('aqui', st.phase === 'play' && st.players[st.turn].pos === i); });
  if (lob || !st.card) { if (cartaN) guarda(); } else if (cartaN !== st.card.n || !$('carta').innerHTML) { ponCarta(st.card.d, st.card.x, st.card.p, st.card.n, st.card.e, st.card.sec); finCarta = Math.max(Date.now() + 3000, finSrv); }
  document.title = st.phase === 'play' && st.players[st.turn].id === me ? '¡Te toca! Ragequit' : 'Ragequit'; repinta?.(); if (st.mini) mini(); else if (MD.open && !mFin) MD.close();
  $('sala').textContent = ses.room; $('invitar').setAttribute('aria-label', `Sala ${ses.room}. Copiar invitación`); accion(yo, lob); pintaParty(yo, lob);
  const h = me === st.host; $('ajustes').hidden = !lob || !h;
  if (lob && h) { if (document.activeElement !== $('tam')) $('tam').value = st.size; }
  $('jugadores').innerHTML = st.players.map((p, i) => {
    const suyas = lob || p.out ? [] : Object.keys(st.props).filter(k => st.props[k].owner === p.id), q = suyas.length, turno = !lob && st.phase === 'play' && i === st.turn;
    const nota = [lob ? p.id === st.host ? 'Anfitrión' : 'Listo' : p.out ? p.hater ? `Hater, ${p.hater.pts} de 3 puntos` : 'Ragequit' : q ? '' : 'Sin propiedades', !lob && p.ultimo ? 'Va último' : '', !lob && p.tomate ? 'Con tomate' : '', !lob && p.sinTirar ? 'Sin mando' : '', !lob && p.nopago ? 'No piensa pagar' : '', p.ban && !lob ? 'Baneado' : '', !lob && p.lag ? 'Con lag' : '', !lob && p.pardons.length ? 'Con indulto' : '', !lob && p.ncartas ? `${p.ncartas} ${p.ncartas === 1 ? 'carta secreta' : 'cartas secretas'}` : '', on[p.id] ? '' : 'Desconectado'].filter(Boolean).join(' · ');
    return `<div data-j="${p.id}" class="j ${turno ? 'turno' : ''} ${p.out ? 'fuera' : ''}">${fig(p.piece)}<div><b>${esc(p.name)}${p.id === me ? ' (tú)' : ''}${turno ? '<span class="eti">Turno</span>' : ''}</b>${nota ? `<span class="nota">${nota}</span>` : ''}${q ? `<span class="tiene" role="img" aria-label="${q} ${q === 1 ? 'propiedad' : 'propiedades'}">${suyas.map(k => `<i class="${st.props[k].mort ? 'mort' : ''}" style="--k:${st.board[k].color || '#f1e9d8'}"></i>`).join('')}</span>` : ''}${!lob && !p.out ? `<span class="rab ${p.rabia >= 100 ? 'llena' : ''}" role="img" aria-label="Rabia ${p.rabia} de 100"><i style="width:${p.rabia}%"></i></span>` : ''}</div><span class="pasta" data-c="${p.id}">${lob ? '' : miles(p.cash)}</span><span class="fila">${st.phase === 'play' && p.id !== me && !p.out && !yo.out ? `<button data-t="${p.id}">Trato</button>` : ''}${h && p.id !== me && !p.out && (lob || !on[p.id]) ? `<button data-k="${p.id}">Echar</button>` : ''}</span></div>`; }).join('');
  if (!lob) for (const p of st.players) { const a = dinero[p.id] ?? p.cash, z = p.cash, x = document.querySelector(`[data-c="${p.id}"]`); dinero[p.id] = z; if (a === z || quieto.matches) continue; x.classList.add(z > a ? 'sube' : 'baja'); const t0 = performance.now(); (function paso(t) { const k = Math.min(1, Math.max(0, (t - t0) / 600)); x.textContent = miles(Math.round(a + (z - a) * k)); if (k < 1 && x.isConnected) requestAnimationFrame(paso); else x.classList.remove('sube', 'baja'); })(t0); }
  $('tratos').innerHTML = lob ? '' : st.trades.filter(t => t.from === me || t.to === me).map(t => { const m = t.to === me, o = J(m ? t.from : t.to); return `<div class="t"><b>${m ? `${esc(o.name)} te propone un trato` : `Trato enviado a ${esc(o.name)}`}</b><span>${m ? 'Recibes' : 'Das'}: ${lote(t.give, t.giveCash, t.givePardon)}</span>${minis(t.give, t.givePardon, t.giveCash)}<span>${m ? 'Das' : 'Recibes'}: ${lote(t.get, t.getCash, t.getPardon)}</span>${minis(t.get, t.getPardon, t.getCash)}<div class="fila">${m ? B({type:'accept', id:t.id}, 'Aceptar', 'fuerte') : ''}${B({type:'reject', id:t.id}, m ? 'Rechazar' : 'Retirar')}</div></div>`; }).join('');
  biblio();
  historial(); $('rendirse').hidden = st.phase !== 'play' || (yo.out && !yo.hater);
}
// Historial: punto del color de quien actúa y cifras destacadas
let firmaL = '';
function historial() {
  const l = st.log.slice(-40), f = l.length + '|' + l.at(-1); if (f === firmaL) return; firmaL = f; const js = [...st.players].sort((a, b) => b.name.length - a.name.length);
  $('log').innerHTML = l.reverse().map(x => { const p = js.find(p => x.startsWith(p.name)); return `<li style="${p ? `--k:${COL[p.piece]}` : ''}">${x.split(/(\d+)/).map((t, i) => i % 2 ? `<b>${t}</b>` : esc(t)).join('')}</li>`; }).join('');
}
const minis = (l, p = 0, c = 0) => { const q = [...l, ...Array.from({length:p}, (_, k) => 1000 + k)]; return q.length || c ? `<div class="minis">${q.map(i => naipe(i)).join('')}${c ? importe(c) : ''}</div>` : ''; };
const lote = (l, c, p) => esc([...l.map(i => st.board[i].name + (st.props[i].mort ? ' (en pausa)' : '')), c ? c + ' créditos' : '', p ? p + ' indulto' + (p > 1 ? 's' : '') : ''].filter(Boolean).join(', ') || 'nada');
function accion(yo, lob) {
  const A = $('accion'), h = me === st.host, n = st.players.length, set = (t, p, b = '') => { const x = `<h2>${t}</h2>${p ? `<p>${p}</p>` : ''}${b ? `<div class="fila">${b}</div>` : ''}`; A.classList.toggle('mia', b.includes('fuerte')); if (A._x === x && !A.querySelector('[data-ya]') && [...A.querySelectorAll('button')].every(q => q.disabled === q.hasAttribute('data-off'))) return; A._x = x; A.innerHTML = x; A.querySelectorAll('button:disabled').forEach(q => q.setAttribute('data-off', '')); };
  if (lob) return set(n < 4 ? `Faltan ${4 - n} para empezar` : `${n} jugadores listos`, `Tablero de ${st.tam} casillas. ${h ? 'Copia la invitación y pásala al grupo.' : 'El anfitrión empieza la partida.'}`, h ? B({type:'start'}, 'Empezar partida', 'fuerte', n < 4) : '');
  if (st.phase === 'over') { const c = st.final?.tabla[0].c; return set(`Gana ${esc(J(st.winner).name)}`, st.final ? `Con ${c} ${c === 1 ? 'copa' : 'copas'}. En «Copas» tienes el reparto completo.` : '', h ? B({type:'again'}, 'Otra partida', 'fuerte') : ''); }
  const c = st.players[st.turn], mio = c.id === me, d = st.debts.find(x => x.from === me);
  if (d) return set(`Debes ${d.amt}`, `Por ${esc(d.why)}. Tienes ${yo.cash}. Vende mejoras, pausa juegos o cierra un trato; se paga solo en cuanto te llegue.`, B({type:'bankrupt'}, 'Hacer ragequit', '', st.liq[me] >= d.amt));
  if (st.debts.length) { const l = st.debts.filter((x, i) => st.debts.findIndex(y => y.from === x.from) === i); return set('Pago pendiente', l.map(x => `${esc(J(x.from).name)} está reuniendo ${x.amt}.`).join(' ')); }
  if (st.auction) { const a = st.auction, t = st.board[a.i], en = a.active.includes(me), g = a.by === me;
    return set(`Subasta: ${esc(t.name)}`, `${a.by ? `Va ganando ${esc(J(a.by).name)} con <b>${a.bid}</b>` : 'Sin pujas'}. Precio de tienda ${t.price}. <b id="reloj"></b>`, en ? [1, 10, 50, 100].map(x => B({type:'bid', amt:a.bid + x}, `Pujar ${a.bid + x}`, x === 10 ? 'fuerte' : '', g || yo.cash < a.bid + x)).join('') + B({type:'pass'}, 'Retirarse', '', g) : ''); }
  if (st.mini) return set(st.mini.r === 'ronda' ? `Fin de la ronda ${st.ronda}` : st.mini.r ? 'Duelo' : 'Minijuego', st.mini.r && st.mini.r !== 'ronda' ? 'Se lo juegan en un minijuego.' : 'La ruleta decide a cuál se juega.');
  const reb = st.rebaja ? 'Hay rebajas: la próxima propiedad que se compre cuesta la mitad.' : '', junta = (...x) => x.filter(Boolean).join(' ');
  if (st.card) return mio ? set(st.card.d === 'L' ? 'Loot box' : 'Notas del parche', esc(st.card.x) + parent(st.card.e), `<button class="fuerte sigue" data-a='{"type":"card"}' disabled>Continuar</button>`) : set(`Carta de ${esc(c.name)}`, esc(st.card.x) + parent(st.card.e));
  if (st.stage === 'pacto') { const h = J(c.pacto), en = v => esc(st.board[(c.pos + st.tira + v) % st.tam].name); return mio ? set(`${esc(h.name)} te ofrece un pacto`, `Te tocan ${st.tira}. Puedes mover una casilla más o una menos; si lo haces, ${esc(h.name)} gana un punto de hater.`, (st.tira > 1 ? B({type:'pacto', v:-1}, `${st.tira - 1}: ${en(-1)}`) : '') + B({type:'pacto', v:0}, `${st.tira}: ${en(0)}`, 'fuerte') + B({type:'pacto', v:1}, `${st.tira + 1}: ${en(1)}`)) : set(`Pacto de ${esc(h.name)}`, `${esc(c.name)} decide si mueve una casilla más o una menos.`); }
  if (st.stage === 'duelo') { const d = st.duelo, b = st.props[d.i].owner; return mio ? set(`${esc(st.board[d.i].name)}: ${d.amt} de alquiler`, `Puedes pagarlo o jugártelo contra ${esc(J(b).name)} en un minijuego. Si ganas, la propiedad es tuya. Si pierdes, pagas ${d.amt * 2}. Te ${2 - c.duelos === 1 ? 'queda 1 duelo' : `quedan ${2 - c.duelos} duelos`}.`, B({type:'duelo', v:1}, 'Batirme en duelo', 'fuerte') + B({type:'duelo', v:0}, `Pagar ${d.amt}`)) : set('Duelo a la vista', `${esc(c.name)} decide si paga ${d.amt} o se juega ${esc(st.board[d.i].name)}.`); }
  if (!mio) return set(`Turno de ${esc(c.name)}`, yo.out ? yo.hater ? 'Lo ves desde el público.' : 'Estás de espectador.' : junta(reb, 'Mientras tanto puedes proponer tratos y mejorar tus juegos.'));
  if (st.stage === 'buy') { const t = st.board[yo.pos], pr = st.precio ?? t.price; return set(`${esc(t.name)} está libre`, `${pr < t.price ? `Está de rebajas: cuesta ${pr} en vez de ${t.price}.` : `Cuesta ${pr}.`} Si no lo compras, sale a subasta para todos.`, B({type:'buy'}, `Comprar por ${pr}`, 'fuerte', yo.cash < pr) + B({type:'decline'}, 'Subastar')); }
  if (st.stage === 'roll') return yo.ban ? set('Estás baneado', `Intento ${yo.ban} de 3. ${yo.lag ? 'Tienes lag: con un solo dado no puedes sacar dobles.' : 'Saca dobles, paga 50 o usa un indulto.'}`, B({type:'roll'}, 'Buscar dobles', 'fuerte') + B({type:'bail'}, 'Pagar 50', '', yo.cash < 50) + (yo.pardons.length ? B({type:'pardon'}, 'Usar indulto') : '')) : set(st.dbl ? '¡Dobles! Tira otra vez' : 'Te toca', junta(yo.lag ? 'Tienes lag: esta vez tiras con un solo dado.' : '', st.dbl === 2 ? 'Si sacas otros dobles, te banean.' : '', reb), B({type:'roll'}, 'Tirar los dados', 'fuerte'));
  set('Jugada hecha', 'Mejora tus juegos o pasa el turno.', B({type:'end'}, 'Terminar turno', 'fuerte'));
}
setInterval(() => { const q = Math.ceil((finCarta - Date.now()) / 1000); if (st?.card) document.querySelectorAll('.sigue').forEach(b => { if (b.dataset.ya) return; b.disabled = q > 0; b.textContent = q > 0 && q < 60 ? `Continuar en ${q}` : 'Continuar'; }); const r = $('reloj'); if (r) r.textContent = `Quedan ${Math.max(0, Math.ceil((finSub - Date.now()) / 1000))} s`; }, 250);

/* Vista 2D o 3D: cada jugador elige la suya y se recuerda */
let cargando = false;
async function vista(en3d) {
  if (cargando) return; const b = $('vista'), Z = $('zona');
  if (en3d && !V3) { cargando = true; b.setAttribute('aria-busy', true); try { const m = await import('./vista3d.js'); await document.fonts.ready; V3 = m.crear($('vista3d')); camara(LS.get('rq-cam') !== 'ficha'); } catch (e) { console.error(e); aviso('Este dispositivo no puede mostrar la vista 3D'); en3d = false; } cargando = false; b.removeAttribute('aria-busy'); }
  b.setAttribute('aria-pressed', en3d); b.setAttribute('aria-label', en3d ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D');
  if (!en3d && V3?.activa && !quieto.matches) { cargando = true; await V3.despega(); cargando = false; } // la cámara sube hasta coincidir con el plano
  Z.classList.toggle('en3d', en3d); V3?.activar(en3d); $('lupa').hidden = true; LS.set('rq-3d', en3d); if (st && !ocupado) pinta();
}
const camara = x => { LS.set('rq-cam', x ? 'sitio' : 'ficha'); V3?.sentado(x); $('camara').textContent = x ? 'Seguir la ficha' : 'Ver desde mi sitio'; $('camara').dataset.x = x ? 1 : ''; };
$('camara').onclick = () => { camara(!$('camara').dataset.x); pip([520, .05], [700, .08]); };
$('vista').onclick = () => vista(!$('zona').classList.contains('en3d'));
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey && !e.altKey && !$('mesa').hidden && !dlg.open && !MD.open && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) $('vista').click(); });

/* Diálogos */
const dlg = $('dlg'), muestra = h => { dlg.innerHTML = equis + h; dlg.scrollTop = 0; dlg.classList.remove('carta3d', 'mesa-trato', 'pagar'); repinta = null; if (!dlg.open) dlg.showModal(); }; dlg.onclick = e => { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); };
const cerrar = '<button data-x>Cerrar</button>', equis = `<button type="button" class="equis" data-x aria-label="Cerrar">${ui('cerrar')}</button>`;
// Carta secreta: qué hace y contra quién se usa
function detalleMano(i) {
  const k = truDe(i), D = TRUCO[k], ve = () => ['roll', 'end'].includes(st.stage) && st.phase === 'play' && !st.debts.length && !st.auction && !st.queue.length && !st.card && !st.mini, riv = () => st.players.filter(p => p.id !== me && !p.out), f = () => JSON.stringify([ve(), J(me).cartas, riv().map(p => [p.id, p.lag, p.ban, p.cash]), st.props]);
  const caras = () => riv().map(p => { const no = k === 'lag' ? p.lag && 'Ya tiene lag' : k === 'reporte' ? p.ban && 'Ya está en el baneo' : !p.cash && 'No tiene dinero'; return `<button type="button" class="rival" data-a="${esc(JSON.stringify({type:'usar', k, to:p.id}))}" ${no || !ve() ? 'disabled' : ''}>${fig(p.piece)}<span>${esc(p.name)}<small>${no || `${miles(p.cash)} créditos`}</small></span></button>`; }).join('');
  const juegos = () => riv().map(p => { const l = Object.keys(st.props).map(Number).filter(j => st.props[j].owner === p.id && !st.props[j].mort && !st.props[j].ddos); return l.length ? `<h3>${esc(p.name)}</h3><div class="presas">${l.map(j => naipe(j, 'button', `type="button" aria-label="${esc(st.board[j].name)}, ${alquiler(j)}" data-a="${esc(JSON.stringify({type:'usar', k, i:j}))}" ${ve() ? '' : 'disabled'}`)).join('')}</div>` : ''; }).join('') || '<p class="queda">Ningún rival tiene propiedades que estén cobrando.</p>';
  muestra(`<div class="ficha mano1"><div style="--cw:150px">${naipeMano(k)}</div><div><h2>${D.n}</h2><p>${D.t}</p><p class="nota">Solo tú ves esta carta. Los demás solo saben cuántas guardas.</p>${k !== 'escudo' && !ve() ? '<p class="espera">Podrás usarla cuando se resuelva la jugada en marcha.</p>' : ''}</div></div>${k === 'escudo' ? '' : k === 'ddos' ? juegos() : `<div class="rivales">${caras()}</div>`}<div class="fila">${cerrar}</div>`);
  const f0 = f(); repinta = () => { if (!dlg.open) { repinta = null; return; } if (f() === f0) return; if (truDe(i) !== k || J(me).out) return dlg.close(); const g = dlg.classList.contains('carta3d'), y = dlg.scrollTop; detalleMano(i); dlg.classList.toggle('carta3d', g); dlg.scrollTop = y; };
}
function detalle(i) {
  if (esMano(i)) return detalleMano(i);
  if (esInd(i)) { const yo = J(me), ya = yo.ban && st.players[st.turn].id === me && st.stage === 'roll'; return muestra(`<div class="ficha" style="margin-bottom:14px"><div style="--cw:200px">${naipe(i)}</div><div><h2>Indulto</h2><p>Guárdalo hasta que lo necesites: te saca del baneo sin pagar ni buscar dobles. También puedes venderlo o cambiarlo en un trato.</p></div></div><div class="fila">${B({type:'pardon'}, ya ? 'Usar ahora' : 'Solo se usa estando baneado', 'fuerte', !ya)}${cerrar}</div>`); }
  const t = st.board[i], o = st.props?.[i], jug = st.phase === 'play', d = jug && o?.owner && J(o.owner), k = t.color || (t.price ? '#3a3f43' : '#17342b'), row = (a, b, y) => `<tr class="${y ? 'ya' : ''}"><td>${a}</td><td>${b}</td></tr>`;
  let h = `<h2 class="color" style="--k:${k}">${esc(t.name)}</h2>`; const pie = b => `<div class="fila">${b}${cerrar}</div>`;
  if (!t.price) return muestra(h + `<p class="queda">${{start:'Cobras 200 cada vez que pasas o caes aquí.', ban:'Si caes aquí de paso no ocurre nada: solo vienes a reírte de los baneados.', afk:'Giras la ruleta y sale uno de los 8 minijuegos. Jugáis todos y se puede ganar o perder dinero. Antes de empezar, una carta explica las reglas.', goban:'Vas directo al baneo, sin cobrar del Spawn.', T:`Pagas ${t.amt} a la banca.`, L:'Coges una carta de loot box.', C:'Coges una carta de notas del parche.'}[t.t]}</p>` + pie(''));
  const foto = conFoto(t); if (foto) h += `<div class="ficha"><div><img class="gran ${t.t === 'P' ? '' : 'plat'}" alt="Portada de ${esc(t.name)}" src="${esc(portada(t.name))}"></div><div>`;
  h += '<table>' + (t.nota ? row('Reseñas positivas en Steam', t.nota + ' %') : '') + row('Precio', t.price);
  if (t.t === 'P') h += row('Alquiler', t.rent[0], d && !o.lvl) + row('Con todo el color', t.rent[0] * 2) + [1, 2, 3, 4].map(n => row(`Nivel ${n}`, t.rent[n], o?.lvl === n)).join('') + row('Leyenda', t.rent[5], o?.lvl === 5) + row('Cada mejora', t.up);
  if (t.t === 'S') h += [25, 50, 100, 200].map((r, n) => row(`Con ${n + 1} plataforma${n ? 's' : ''}`, r)).join('');
  if (t.t === 'V') h += [4, 10, 15].slice(0, grupo(i).length).map((r, n) => row(`Con ${n + 1} servicio${n ? 's' : ''}`, `dados × ${r}`)).join('');
  h += row('Al ponerlo en pausa recibes', t.price / 2) + row('Dueño', d ? esc(d.name) + (o.mort ? ' (en pausa)' : '') : 'Nadie') + (o?.ddos ? row('Caído por un DDoS', `${o.ddos} ${o.ddos === 1 ? 'turno' : 'turnos'} más`) : '') + '</table>' + (foto ? '</div></div>' : ''); let b = '';
  if (d && d.id === me) { const g = grupo(i), todo = t.t === 'P' && g.every(j => st.props[j].owner === me);
    if (todo && !o.mort && o.lvl < 5) b += B({type:'build', i}, `Mejorar por ${t.up}`, 'fuerte', J(me).cash < t.up);
    if (o.lvl) b += B({type:'sell', i}, `Vender mejora (+${t.up / 2})`) + B({type:'sellset', i}, 'Vender todas las del color');
    b += o.mort ? B({type:'unmort', i}, `Reactivar por ${t.price / 2 + Math.ceil(t.price / 20)}`, 'fuerte', J(me).cash < t.price / 2 + Math.ceil(t.price / 20)) : g.some(j => st.props[j].lvl) ? '' : B({type:'mort', i}, `Poner en pausa (+${t.price / 2})`);
    if (todo) h += `<p class="nota queda">Quedan en la banca ${st.stock.h} mejoras y ${st.stock.l} leyendas.</p>`; }
  muestra(h + pie(b));
}
// Tratos: se cogen las cartas de cada biblioteca y vuelan a la mesa; tocándolas otra vez, vuelven
function trato(id) {
  const o = J(id), lados = [['g', me, 'Tú das', 'Toca tus cartas para ofrecerlas y elige cuánto dinero das'], ['r', id, `${esc(o.name)} da`, 'Toca sus cartas para pedirlas y elige cuánto dinero quieres']], sel = {g:new Set(), r:new Set()}, bil = {g:0, r:0};
  const no = i => !esInd(i) && grupo(i).some(j => st.props[j].lvl), de = p => Object.keys(st.props).map(Number).filter(i => st.props[i].owner === p).concat(indultos(J(p)));
  muestra(`<h2>Trato con ${esc(o.name)}</h2><div class="lados">${lados.map(([k, p, t, pista]) => `<section><b>${t}</b><div class="mesita"><p id="${k}n">${pista}</p><div class="abanico" id="${k}m"></div><span class="suma" id="${k}s"></span></div><div class="abanico mano" id="${k}l"></div><div class="dn"><label for="${k}d">Dinero <span class="nota" id="${k}v"></span></label><div><button type="button" data-q="-50" aria-label="Quitar 50">−50</button><button type="button" data-q="-10" aria-label="Quitar 10">−10</button><input id="${k}d" type="number" inputmode="numeric" min="0" step="1" value="0"><button type="button" data-q="10" aria-label="Añadir 10">+10</button><button type="button" data-q="50" aria-label="Añadir 50">+50</button></div></div></section>`).join('')}</div><div class="fila"><button class="fuerte" id="mandar">Enviar propuesta</button>${cerrar}</div>`); dlg.classList.add('mesa-trato');
  let firma = {};
  const plata = (k, p) => { const c = J(p).cash; bil[k] = Math.max(0, Math.min(c, Math.floor(bil[k]) || 0)); const t = bil[k], i = $(k + 'd'); i.max = c; if (document.activeElement !== i || +i.value > c) i.value = t; if (+$(k + 's').dataset.t !== t) { $(k + 's').dataset.t = t; $(k + 's').innerHTML = t ? importe(t) : ''; } $(k + 'v').textContent = `${p === me ? 'tienes' : 'tiene'} ${miles(c)}`; $(k + 'n').hidden = sel[k].size + t > 0; $(k + 'n').parentElement.classList.toggle('llena', sel[k].size + t > 0); };
  const pinta1 = (k, p, m = -1, l = -1) => { const mias = de(p); for (const i of sel[k]) if (!mias.includes(i) || no(i)) sel[k].delete(i); plata(k, p); const f = JSON.stringify([mias.map(i => [i, st.props[i], no(i)]), [...sel[k]], m, l]); if (f === firma[k]) return; firma[k] = f;
    llena($(k + 'm'), [...sel[k]], m, undefined, 'quitar del trato'); llena($(k + 'l'), mias.filter(i => !sel[k].has(i)), l, no, 'añadir al trato'); };
  const vuela = (html, r, z, sube, var1) => { const v = document.createElement('div'); v.innerHTML = html; const n = v.firstElementChild; n.classList.add('volando'); n.style.setProperty(var1, r.width + 'px'); n.style.left = r.left + 'px'; n.style.top = r.top + 'px'; dlg.append(n); const x = z[0] - r.left - r.width / 2, y = z[1] - r.top - r.height / 2, eje = var1 === '--cw' ? 'rotateY' : 'rotateX';
    return n.animate([{transform:'perspective(900px)'}, {transform:`perspective(900px) translate3d(${x * .5}px,${y * .5 - 30}px,120px) ${eje}(180deg) rotateZ(${sube ? 6 : -6}deg)`, offset:.5}, {transform:`perspective(900px) translate3d(${x}px,${y}px,0) scale(${z[2]}) ${eje}(360deg)`}], {duration:480, easing:'cubic-bezier(.4,0,.3,1)'}).finished.catch(() => {}).then(() => { n.remove(); pip([180, .06]); }); };
  const pasa = async (k, p, i, poner) => {
    if (poner && no(i)) return aviso2('Antes hay que vender las mejoras de ese color.'); const de1 = $(k + (poner ? 'l' : 'm')), a1 = $(k + (poner ? 'm' : 'l')), r = de1.querySelector(`[data-i="${i}"]`)?.getBoundingClientRect(); if (!r) return;
    poner ? sel[k].add(i) : sel[k].delete(i); de1._a = -1; if (quieto.matches) return pinta1(k, p); pinta1(k, p, poner ? i : -1, poner ? -1 : i); pip(poner ? [440, .05] : [330, .05], poner ? [660, .08] : [250, .08]);
    const z = a1.querySelector(`[data-i="${i}"]`), A = a1.getBoundingClientRect(); await vuela(naipe(i), r, [A.left + +z.dataset.px + z.offsetWidth / 2, A.top + 10 + z.offsetHeight / 2, z.offsetWidth / r.width], poner, '--cw'); a1.querySelector(`[data-i="${i}"]`)?.classList.remove('nueva');
  };
  const aviso2 = t => { if (!$('mandar')) return; $('mandar').textContent = t; clearTimeout(aviso2.t); aviso2.t = setTimeout(() => { if ($('mandar')) $('mandar').textContent = 'Enviar propuesta'; }, 2600); };
  for (const [k, p] of lados) { abanico($(k + 'l'), i => pasa(k, p, i, true)); abanico($(k + 'm'), i => pasa(k, p, i, false)); $(k + 'd').oninput = e => { bil[k] = +e.target.value; plata(k, p); }; $(k + 'd').onblur = () => { $(k + 'd').value = bil[k]; }; $(k + 'd').parentElement.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; bil[k] += +b.dataset.q; plata(k, p); $(k + 'd').value = bil[k]; pip([b.dataset.q > 0 ? 620 : 420, .05]); }; pinta1(k, p); }
  repinta = () => { if (!dlg.open || !$('mandar')) { repinta = null; return; } if (st.phase !== 'play' || J(id)?.out || J(me).out) return dlg.close(); for (const [k, p] of lados) pinta1(k, p); };
  $('mandar').onclick = async () => { const c = k => [...sel[k]].filter(i => !esInd(i)), n = k => [...sel[k]].filter(esInd).length, a = {type:'trade', to:id, give:c('g'), get:c('r'), giveCash:bil.g, getCash:bil.r, givePardon:n('g'), getPardon:n('r')}; try { await api('act', {room:ses.room, a}); dlg.close(); } catch (e) { aviso2(e.message); } };
}
const seguro = (t, a) => muestra(`<h2>${t}</h2><div class="fila">${B(a, 'Sí', 'fuerte')}${cerrar}</div>`);
$('jugadores').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) trato(b.dataset.t); if (b.dataset.k) seguro(`¿Echar a ${esc(J(b.dataset.k).name)}?`, {type:'kick', id:b.dataset.k}); };
$('rendirse').onclick = () => seguro('¿Abandonar? Tus propiedades salen a subasta.', {type:'resign'});
$('tam').onchange = () => act({type:'config', size:$('tam').value});
$('invitar').onclick = async () => { const l = (url || location.origin) + '/?sala=' + ses.room; if (!url && /^(localhost|127\.)/.test(location.hostname)) aviso('El enlace de Cloudflare aún no está listo: este solo sirve en tu PC.');
  try { await navigator.clipboard.writeText(l); if (url || !/^(localhost|127\.)/.test(location.hostname)) aviso('Invitación copiada'); } catch { muestra(`<h2>Invitación</h2><p class="queda" style="overflow-wrap:anywhere">${esc(l)}</p>${cerrar}`); } };
document.querySelector('#invitar .ic').innerHTML = ui('enlace');
/* Audio: música y efectos por separado, y se recuerda */
const ps = () => { $('sonido').textContent = 'Efectos: ' + (son ? 'activados' : 'silenciados'); $('sonido').setAttribute('aria-pressed', son);
  for (const [k, v] of [['musica', vmu], ['efectos', vfx]]) { const n = Math.round(v * 100); $('v' + k).value = n; $('v' + k).style.setProperty('--v', n + '%'); $('o' + k).textContent = n ? n + ' %' : 'Apagada'.slice(0, k === 'efectos' ? 0 : 7) || '0 %'; } $('audio').firstElementChild.innerHTML = ui(vmu ? 'audio' : 'mudo'); };
$('sonido').onclick = () => { son = !son; LS.set('rq-son', son); ps(); pip([660, .08]); };
$('vmusica').oninput = e => { vmu = e.target.value / 100; LS.set('rq-vmu', vmu); try { Musica.vol(vmu, audio()); } catch {} ps(); };
$('vefectos').oninput = e => { vfx = e.target.value / 100; LS.set('rq-vfx', vfx); ps(); }; $('vefectos').onchange = () => pip([523, .08], [784, .12]);
Musica.vol(vmu); ps();
addEventListener('pointerdown', e => { if ($('audio').open && !$('audio').contains(e.target)) $('audio').open = false; });

/* Pantalla de entrada: la mesa con el tablero, las fichas, las tarjetas y los dados */
async function escena() {
  if ($('puerta').hidden) return; let m; try { m = await api('muestra'); } catch { return; } if ($('puerta').hidden) return;
  const E0 = $('escena'), A = document.createElement('div'); st = {tam:40, board:m.board, phase:'lobby', players:[]}; caps = m.caps; tablero(A); st = null;
  const plano = A.innerHTML.replace(/<button/g, '<div').replace(/<\/button/g, '</div').replace(/ id="c\d+"/g, ''), U = 2 * E + 9, eje = c => c === 0 ? E / 2 : c === 10 ? U - E / 2 : E + c - .5;
  const EN = [[3, 10], [0, 7], [2, 0], [7, 0], [10, 3], [7, 10]], pie = [[-17, 22, 2, -20], [-14, 34, 0, 14], [38, 112, 4, 10], [60, 113, 1, -14], [113, 66, 3, -76], [25, -13, 5, 6]];
  E0.innerHTML = `<div class="giro"><div class="tabla">${[7, 6, 5, 4, 3, 2, 1].map(k => `<i class="canto" style="transform:translateZ(${-k * 3}px)"></i>`).join('')}<div class="tablon" style="${A.style.cssText}">${plano}</div>${pie.map(([x, y, d, r]) => `<div class="suelto" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) translateZ(-20px) rotate(${r}deg)">${tarjeta(d, NOMBRES[d], null, COL[d])}</div>`).join('')}<div class="dd" style="left:45%;top:52%"><div style="transform:rotateZ(18deg)">${cubo(5)}</div></div><div class="dd" style="left:57%;top:47%"><div style="transform:rotateZ(-24deg)">${cubo(6)}</div></div>${EN.map(([x, y], k) => `<i class="sombra" style="left:${eje(x) / U * 100}%;top:${eje(y) / U * 100}%"></i><div class="pie3d" data-s="${k}" style="left:${eje(x) / U * 100}%;top:${eje(y) / U * 100}%;--i:${k}"><div>${fig(k)}</div></div>`).join('')}</div></div>`;
  const g = E0.querySelector('.giro'); $('puerta').onpointermove = e => { if (e.pointerType === 'mouse' && !quieto.matches) g.style.transform = `rotateX(${(.5 - e.clientY / innerHeight) * 5}deg) rotateY(${(e.clientX / innerWidth - .5) * 6}deg)`; };
}
escena(); miraSala();
if (LS.get('rq-3d')) vista(true);
