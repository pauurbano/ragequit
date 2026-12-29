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

/* Estado y animaciones */
function recibe(f) {
  st = f.s; me = f.me; on = f.online; url = f.url; if (st.auction) finSub = Date.now() + st.auction.left;
  const nv = st.events.filter(e => e.n > ultimo), primera = ultimo < 0; ultimo = st.ev;
  if (!primera && nv.length < 15) cola.push(...nv); if (!ocupado) corre();
}
async function corre() {
  ocupado = true; if (cola.length) $('accion').querySelectorAll('button').forEach(b => b.disabled = true);
  try { while (cola.length) await anima(cola.shift()); } catch (e) { console.error(e); }
  ocupado = false; pinta();
}
const J = id => st.players.find(p => p.id === id);
async function anima(e) {
  if (st.phase === 'lobby' || !$('dados')) return;
  if (e.k === 'dice') { $('carta').textContent = ''; dados(e.d, true); pip([220, .05], [300, .05], [260, .08]); await zz(650); }
  else if (e.k === 'move') { const n = st.tam; let i = e.from, pasos = 0; const d = e.back ? -1 : 1, largo = ((e.to - e.from) * d + n) % n || n;
    while (i !== e.to || !pasos) { i = (i + d + n) % n; puesto[e.p] = i; fichas(); if (!(pasos++ % 2)) pip([500, .03]); await zz(largo > 14 ? 45 : 120); if (pasos > n) break; } }
  else if (e.k === 'card') { $('carta').textContent = e.x; pip([600, .08], [800, .12]); await zz(1900); }
  else if (e.k === 'ban') { puesto[e.p] = e.to; fichas(); pip([200, .2], [140, .35]); aviso(`${J(e.p)?.name} queda baneado`); await zz(500); }
  else if (e.k === 'rent') { aviso(`${J(e.p)?.name} debe ${e.amt} a ${J(e.to)?.name}`); pip([330, .1], [250, .15]); await zz(400); }
  else if (e.k === 'buy' || e.k === 'build') pip([523, .08], [659, .08], [784, .14]);
  else if (e.k === 'turn') { $('carta').textContent = ''; if (e.p === me) { pip([660, .1], [880, .18]); aviso('¡Te toca!'); } }
  else if (e.k === 'out') { aviso(`${J(e.p)?.name} hace ragequit`); pip([300, .15], [200, .2], [100, .4]); await zz(600); }
}
const PIPS = {1:[4], 2:[0, 8], 3:[0, 4, 8], 4:[0, 2, 6, 8], 5:[0, 2, 4, 6, 8], 6:[0, 2, 3, 5, 6, 8]};
const dados = (d, g) => { $('dados').innerHTML = d.map(v => `<div class="dado ${g ? 'gira' : ''}" role="img" aria-label="${v}">${Array.from({length:9}, (_, i) => `<i class="${PIPS[v].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`).join(''); };
const lado = () => st.tam / 4 + 1;
function pos(i) { const k = lado() - 1, s = Math.floor(i / k), o = i % k; return [[o, 0], [k, o], [k - o, k], [0, k - o]][s]; }
const corto = n => n.replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).map((w, _, a) => a.length > 1 ? w[0] : w.slice(0, 3)).join('').slice(0, 3).toUpperCase();
const dato = t => t.price || (t.t === 'T' ? '−' + t.amt : t.t === 'start' ? '+200' : '');
function tablero() {
  const f = st.tam + JSON.stringify(st.board.map(t => t.name)); if (f === firma) return; firma = f; const n = lado(), T = $('tablero');
  T.style.gridTemplate = `repeat(${n},minmax(0,1fr))/repeat(${n},minmax(0,1fr))`; T.style.setProperty('--f', (13.2 / n).toFixed(2) + 'cqw'); T.style.setProperty('--fc', (26 / n).toFixed(2) + 'cqw'); T.style.setProperty('--w', (42 / n).toFixed(2) + 'cqw');
  T.innerHTML = st.board.map((t, i) => { const [x, y] = pos(i); return `<button class="c ${t.name && 'PSVTLC'.includes(t.t) ? t.t : 'X'}" id="c${i}" data-i="${i}" lang="es" style="grid-area:${y + 1}/${x + 1};--k:${t.color || ''}"><span class="nom">${esc(t.name)}</span><span class="cor">${t.t === 'L' ? '?' : t.t === 'C' ? '!' : t.t === 'T' ? '−' : esc(corto(t.name))}</span><span class="pips"></span><small>${dato(t)}</small></button>`; }).join('')
    + `<div id="centro" style="grid-area:2/2/${n}/${n}"><div class="logo">Ragequit</div><div id="dados"></div><div id="carta"></div></div>`;
}
$('tablero').onclick = e => { const b = e.target.closest('.c'); if (b) detalle(+b.dataset.i); };
function fichas() {
  const T = $('tablero'), n = lado(), en = {}; T.querySelectorAll('.f').forEach(x => { const p = J(x.dataset.p); if (!p || p.out || st.phase === 'lobby') x.remove(); });
  if (st.phase === 'lobby') return;
  for (const p of st.players) if (!p.out) (en[puesto[p.id] ?? p.pos] ??= []).push(p);
  for (const i in en) en[i].forEach((p, k) => { let x = T.querySelector(`[data-p="${p.id}"]`); if (!x) { x = document.createElement('div'); x.className = 'f'; x.dataset.p = p.id; x.innerHTML = fig(p.piece); T.append(x); }
    const [cx, cy] = pos(+i), m = en[i].length, dx = m > 1 ? (k % 3 - 1) * .27 : 0, dy = m > 3 ? (k < 3 ? -.18 : .22) : .1; x.style.left = (cx + .5 + dx) / n * 100 + '%'; x.style.top = (cy + .5 + dy) / n * 100 + '%'; });
}
const grupo = i => st.board.map((_, j) => j).filter(j => st.board[j].t === st.board[i].t && st.board[j].g === st.board[i].g);
const nivel = o => o.lvl === 5 ? 'leyenda' : o.lvl ? `nivel ${o.lvl}` : '';
const B = (a, x, c = '', off = false) => `<button class="${c}" data-a="${esc(JSON.stringify(a))}" ${off ? 'disabled' : ''}>${x}</button>`;
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; b.disabled = true; const ok = await act(JSON.parse(b.dataset.a)); if (ok && b.closest('dialog')) $('dlg').close(); if (!ok) b.disabled = false; });

function pinta() {
  if (!st) return; const lob = st.phase === 'lobby', yo = J(me); tablero();
  for (const p of st.players) puesto[p.id] = p.pos ?? 0; fichas();
  if (lob) { $('dados').innerHTML = ''; $('carta').textContent = ''; } else if (!$('dados').innerHTML || !$('dados').querySelector('.gira')) dados(st.dice);
  st.board.forEach((t, i) => { const c = $('c' + i), o = !lob && st.props[i], d = o && o.owner ? J(o.owner) : null; c.classList.toggle('own', !!d); c.classList.toggle('mort', !!(o && o.mort)); c.style.setProperty('--d', d ? COL[d.piece] : '');
    c.classList.toggle('aqui', !lob && st.players[st.turn].pos === i); c.querySelector('.pips').innerHTML = o ? o.lvl === 5 ? '<i class="ley">MAX</i>' : '<i></i>'.repeat(o.lvl) : '';
    c.setAttribute('aria-label', `${t.name}${t.price ? ', ' + t.price : ''}${d ? ', de ' + d.name : ''}`); });
  $('sala').textContent = 'Sala ' + ses.room; accion(yo, lob);
  const h = me === st.host; $('ajustes').hidden = !lob || !h;
  if (lob && h) { if (document.activeElement !== $('tam')) $('tam').value = st.size; if (!$('lista').dataset.ok) { $('lista').value = st.games.join('\n'); $('lista').dataset.ok = 1; } cuenta(); }
  $('jugadores').innerHTML = st.players.map((p, i) => { const q = !lob && !p.out && Object.values(st.props).filter(o => o.owner === p.id).length; return `<div class="j ${!lob && i === st.turn ? 'turno' : ''} ${p.out ? 'fuera' : ''}">${fig(p.piece)}<div><b>${esc(p.name)}${p.id === me ? ' (tú)' : ''}</b><span class="nota">${lob ? p.id === st.host ? 'Anfitrión' : 'Listo' : p.out ? 'Ragequit' : `${q} ${q === 1 ? 'propiedad' : 'propiedades'}${p.ban ? ', baneado' : ''}${p.pardons.length ? ', con indulto' : ''}`}${on[p.id] ? '' : ', desconectado'}</span></div><span class="pasta">${lob ? '' : p.cash}</span><span class="fila">${st.phase === 'play' && p.id !== me && !p.out && !yo.out ? `<button data-t="${p.id}">Trato</button>` : ''}${h && p.id !== me && !p.out && (lob || !on[p.id]) ? `<button data-k="${p.id}">Echar</button>` : ''}</span></div>`; }).join('');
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
  h += '<table>' + row('Precio', t.price);
  if (t.t === 'P') h += row('Alquiler', t.rent[0], d && !o.lvl) + row('Con todo el color', t.rent[0] * 2) + [1, 2, 3, 4].map(n => row(`Nivel ${n}`, t.rent[n], o?.lvl === n)).join('') + row('Leyenda', t.rent[5], o?.lvl === 5) + row('Cada mejora', t.up);
  if (t.t === 'S') h += [25, 50, 100, 200].map((r, n) => row(`Con ${n + 1} plataforma${n ? 's' : ''}`, r)).join('');
  if (t.t === 'V') h += [4, 10, 15].slice(0, grupo(i).length).map((r, n) => row(`Con ${n + 1} servicio${n ? 's' : ''}`, `dados × ${r}`)).join('');
  h += row('Al ponerlo en pausa recibes', t.price / 2) + row('Dueño', d ? esc(d.name) + (o.mort ? ' (en pausa)' : '') : 'Nadie') + '</table>'; let b = '';
  if (d && d.id === me) { const g = grupo(i), todo = t.t === 'P' && g.every(j => st.props[j].owner === me);
    if (todo && !o.mort && o.lvl < 5) b += B({type:'build', i}, `Mejorar por ${t.up}`, 'fuerte');
    if (o.lvl) b += B({type:'sell', i}, `Vender mejora (+${t.up / 2})`) + B({type:'sellset', i}, 'Vender todas las del color');
    b += o.mort ? B({type:'unmort', i}, `Reactivar por ${t.price / 2 + Math.ceil(t.price / 20)}`, 'fuerte') : g.some(j => st.props[j].lvl) ? '' : B({type:'mort', i}, `Poner en pausa (+${t.price / 2})`);
    if (todo) h += `<p class="nota" style="color:#6b4a78;margin-bottom:10px">Quedan en la banca ${st.stock.h} mejoras y ${st.stock.l} leyendas.</p>`; }
  muestra(h + pie(b));
}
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
$('invitar').onclick = async () => { const l = (url || location.origin) + '/?sala=' + ses.room; if (!url && /^(localhost|127\.)/.test(location.hostname)) aviso('El enlace de Cloudflare aún no está listo: este solo sirve en tu PC.');
  try { await navigator.clipboard.writeText(l); if (url || !/^(localhost|127\.)/.test(location.hostname)) aviso('Invitación copiada'); } catch { muestra(`<h2>Invitación</h2><p style="margin-bottom:12px;overflow-wrap:anywhere">${esc(l)}</p>${cerrar}`); } };
const ps = () => { $('sonido').textContent = 'Sonido: ' + (son ? 'sí' : 'no'); $('sonido').setAttribute('aria-pressed', son); }; $('sonido').onclick = () => { son = !son; LS.set('rq-son', son); ps(); }; ps();
