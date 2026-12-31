// Juega partidas completas al azar y comprueba que las cuentas cuadran.
'use strict';
const M = require('./motor'), {CARTAS} = require('./tablero');
let seed = 1; const R = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; }; M._rng(R);
// Juega el minijuego en marcha con respuestas al azar, trampas incluidas, y comprueba el reparto
const minis = {}, dif = {};
function minijuego(s, go, ahora, pon) {
  const m = s.mini, mal = t => { throw new Error(`${m.k || m.fase}: ${t}`); }, otro = s.players.find(p => p.id !== m.p && !p.out), J = {type:'mini', x:'juega'};
  if (m.r && m.fase === 'juego') return ronda(s, m, go, ahora, pon, mal);
  if (m.fase === 'ruleta') { if (go(otro.id, {type:'mini', x:'gira'})) mal('gira quien no debe'); if (go(m.p, {type:'end'}) || go(m.p, {type:'roll'})) mal('se salta la ruleta'); if (M.tick(s, ahora() + 9e6)) mal('gira sola'); if (R(5) === 0) { if (!M.tick(s, ahora(), () => false)) mal('se atasca si se desconecta'); return; } if (!go(m.p, {type:'mini', x:'gira'})) mal('no gira'); return; }
  if (m.fase === 'gira') { if (M.tick(s, m.t - 1)) mal('para antes'); pon(m.t); if (!M.tick(s, ahora())) mal('no para'); if (s.mini.fase !== 'carta') mal('no sale la carta'); return; }
  if (m.fase === 'carta') { if (go(otro.id, {type:'mini', x:'empieza'})) mal('empieza quien no debe'); if (M.tick(s, ahora() + 9e6)) mal('la carta pasa sola'); if (!go(m.p, {type:'mini', x:'empieza'})) mal('no empieza'); return; }
  const antes = Object.fromEntries(s.players.map(p => [p.id, p.cash])), deuda = s.debts.length, ev = s.ev; if (ahora() < m.ini) { if (go(m.js[0], {...J, v:0, a:otro.id})) mal('juega antes de tiempo'); pon(m.ini + 50); }
  for (const id of [null, ...m.js]) { const t = JSON.stringify(M.vista(s, id, ahora()).mini); if (/"boom"/.test(t)) mal('se ve la mecha'); const v = JSON.parse(t); if (v.el || (m.k === 'caja' && 'v' in v && id !== m.p) || (m.k === 'subasta' && 'v' in v)) mal('se ve un secreto'); }
  let q = 0; while (s.mini === m && q++ < 300) {
    pon(ahora() + 100 + R(500)); const l = m.k === 'bomba' ? [m.h] : m.js.filter(id => m.el[id] === undefined);
    if (R(40) === 0 && s.players.filter(p => !p.out).length > 3) { const x = pick(m.js); go(x, {type:'resign'}); salidas++; return; }
    if (R(3) === 0 && l.length) { const id = pick(l), a = pick(m.js); if (go(id, {...J, v:-1, a:'nadie'}) && !['rabia'].includes(m.k)) mal('acepta basura'); if (s.mini === m) go(id, {...J, a, v:m.k === 'subasta' ? R(21) * 10 : R(m.k === 'solitario' ? 6 : 3)}); }
    if (s.mini === m) M.tick(s, ahora());
  }
  if (s.mini) mal('no termina'); if (!['roll', 'end'].includes(s.stage)) mal('turno atascado en ' + s.stage);
  const e = s.events.find(e => e.k === 'minifin' && e.n > ev); if (!e) mal('sin resultado'); minis[m.k] = (minis[m.k] || 0) + 1; for (const x of Object.values(e.g)) { if (!Number.isInteger(x)) mal('importe raro ' + x); dif[m.k] ??= [0, 0]; dif[m.k][0] = Math.min(dif[m.k][0], x); dif[m.k][1] = Math.max(dif[m.k][1], x); }
  if (!deuda) for (const p of s.players) { const x = p.cash - antes[p.id] + s.debts.reduce((t, d) => t + (d.to === p.id ? d.amt : 0) - (d.from === p.id ? d.amt : 0), 0); if (!p.out && x !== (e.g[p.id] || 0)) mal(`cobra ${x} y debía ser ${e.g[p.id] || 0}`); }
}
const rm = {}, hechos = {};
function ronda(s, m, go, ahora, pon, mal) {
  const A = {type:'mini'}, dl = s.stage, ronda = s.ronda; if (go(m.js[0], {...A, x:'fin', v:5})) mal('puntúa antes de tiempo'); pon(m.ini + 10); if (go(m.js[0], {...A, x:'fin', v:'9'}) || go(m.js[0], {...A, x:'fin', v:Infinity})) mal('acepta basura'); const h = s.players.find(p => p.hater && !m.js.includes(p.id)); if (h && !go(h.id, {type:'hater', x:'mancha', to:m.js[0]})) mal('no deja manchar'); if (h && go(h.id, {...A, x:'fin', v:9e6})) mal('puntúa un hater');
  if (R(30) === 0 && s.players.filter(p => !p.out).length > 3) { go(pick(m.js), {type:'resign'}); salidas++; } const ev = s.ev, antes = Object.fromEntries(s.players.map(p => [p.id, p.cash])), v = {}; if (s.mini !== m) return;
  for (const id of [...m.js]) if (R(12)) { go(id, {...A, x:'va', v:1}); v[id] = R(6) * 10 - 20; if (!go(id, {...A, x:'fin', v:v[id]})) mal('no admite el resultado'); } if (s.mini === m) { if (M.tick(s, m.ini + 5000) && s.mini !== m) mal('acaba antes de tiempo'); pon(m.ini + 60000); if (!M.tick(s, ahora())) mal('no termina'); }
  if (s.mini === m) mal('sigue abierto'); rm[m.r] = (rm[m.r] || 0) + 1; rm[m.k] = (rm[m.k] || 0) + 1; const e = s.events.find(e => e.k === 'minifin' && e.n > ev); if (!e) mal('sin resultado'); const l = e.r.pos; for (let i = 1; i < l.length; i++) if ((l[i].v ?? -1e9) > (l[i - 1].v ?? -1e9) || (l[i].v === l[i - 1].v) !== (l[i].pos === l[i - 1].pos)) mal('orden');
  if (m.r === 'ronda') { if (s.phase === 'play' && s.ronda !== ronda + 1) mal('no pasa de ronda'); for (const p of s.players) if (!p.out && m.js.includes(p.id) && !p.vuelto && s.phase === 'play' && p.cash - antes[p.id] !== (e.g[p.id] || 0)) mal('premio'); }
}
let salidas = 0; const pick = a => a[R(a.length)]; let fin = 0, tot = 0, pasos = 0; let vueltas = 0, mag = 0, arru = 0; const rds = {}, copasG = {}; const vistas = new Set(), usos = {};
for (let g = 0; g < (+process.argv[2] || 300); g++) {
  const s = M.nueva(), n = 4 + g % 3; let now = 0;
  for (let i = 0; i < n; i++) s.players.push({id:'p' + i, name:'P' + i, piece:i}); s.host = 'p0'; M.prever(s);
  if (s.tam !== [40, 48, 56][n - 4] || s.board.length !== s.tam) throw 'tamaño';
  const go = (id, a) => { try { M.actuar(s, id, a, now); vistas.add(a.type); return true; } catch (e) { if (e.constructor !== Error) throw e; return false; } };
  go('p0', {type:'start'}); let k = 0;
  for (; k < 30000 && s.phase === 'play'; k++) {
    now += 100; const c = s.players[s.turn], mine = id => Object.keys(s.props).filter(i => s.props[i].owner === id).map(Number);
    if (s.debts.length) { const d = s.debts[0]; if (s.players.find(p => p.id === d.from).cash >= d.amt) throw new Error('deuda sin cobrar'); if (!go(d.from, {type:'bankrupt'})) { const m = mine(d.from); let ok = false; for (const t of ['sell', 'sellset', 'mort']) for (const i of m) if (!ok) ok = go(d.from, {type:t, i}); if (!ok) throw new Error('deuda atascada'); } }
    else if (s.mini) minijuego(s, go, () => now, x => { now = x; });
    else if (s.auction) { const id = pick(s.auction.active); if (!(R(2) && go(id, {type:'bid', amt:s.auction.bid + 10})) && !go(id, {type:'pass'})) { now += 30000; M.tick(s, now); } }
    else {
      if (R(3) === 0) { const m = mine(c.id); if (m.length) go(c.id, {type:pick(['build', 'build', 'build', 'unmort', 'mort', 'sell']), i:pick(m)}); }

      for (const p of s.players) for (const [d, id] of [...p.cartas]) if (!p.out && R(5) === 0 && s.phase === 'play') { const k = CARTAS[d][id].mano, v = pick(s.players.filter(q => q !== p && !q.out)), i = pick(mine(v?.id)), n = (v?.cartas || []).filter(c => CARTAS[c[0]][c[1]].mano === 'escudo').length, a = [v?.cash, v?.ban, v?.lag];
        if (v && go(p.id, {type:'usar', k, to:v.id, i})) { usos[k] = (usos[k] || 0) + 1; if (k === 'escudo') throw new Error('el escudo no se usa'); if (n) { usos.parados = (usos.parados || 0) + 1; if (v.cash !== a[0] || v.ban !== a[1] || v.lag !== a[2] || (i && s.props[i].ddos && k === 'ddos')) throw new Error('el escudo no para'); } else if (k === 'hackeo' && v.cash >= a[0]) throw new Error('hackeo'); else if (k === 'lag' && !v.lag) throw new Error('lag'); else if (k === 'reporte' && !v.ban && !p.ban) throw new Error('reporte'); } }
      if (R(9) === 0) { const o = pick(s.players), b = R(c.cash + 1); if (o !== c && go(c.id, {type:'trade', to:o.id, give:[], get:[], giveCash:b, getCash:0, givePardon:0, getPardon:0})) go(o.id, {type:'accept', id:s.tid}); }
      if (R(8) === 0) { const o = pick(s.players), a = mine(c.id), b = mine(o.id); if (a.length && b.length && go(c.id, {type:'trade', to:o.id, give:[pick(a)], get:[pick(b)], giveCash:R(50), getCash:0, givePardon:c.pardons.length, getPardon:0})) go(o.id, {type:'accept', id:s.tid}); }
      for (const p of s.players) { const o = pick(s.players), x = pick(['tomate', 'apuesta', 'pacto', 'reto', 'mancha']); if (p.hater && R(6) === 0 && go(p.id, {type:'hater', x, to:o.id})) hechos[x] = (hechos[x] || 0) + 1; if (p.hater && (go(p.id, {type:'roll'}) || go(p.id, {type:'buy'}))) throw new Error('un hater juega'); const y = pick(['nopago', 'mando', 'robo', 'volcar']), rb = p.rabia; if (!p.out && R(4) === 0 && s.phase === 'play' && !s.mini && go(p.id, {type:'poder', x:y, to:o.id})) { hechos[y] = (hechos[y] || 0) + 1; if (rb < 100) throw new Error('poder sin rabia'); } if (p.rescate && !p.out && !s.mini) { const l = M.vista(s, p.id).players.find(q => q.id === p.id).resc; if (l.length && go(p.id, {type:'rescate', i:pick(l)})) hechos.rescate = (hechos.rescate || 0) + 1; } }
      if (s.mini || s.auction || s.players[s.turn] !== c) continue;
      if (s.stage === 'pacto') { if (go(c.id, {type:'pacto', v:2})) throw new Error('pacto raro'); if (!go(c.id, {type:'pacto', v:pick([-1, 0, 1])}) && !go(c.id, {type:'pacto', v:0})) throw new Error('pacto atascado'); continue; }
      if (s.stage === 'duelo') { hechos.duelos = (hechos.duelos || 0) + 1; if (go(c.id, {type:'end'})) throw new Error('se salta el duelo'); if (!go(c.id, {type:'duelo', v:!!R(3)})) throw new Error('duelo atascado'); continue; }
      if (!s.debts.length && s.phase === 'play') { if (s.stage === 'card') { if (now < s.card.t && go(c.id, {type:'card'})) throw new Error('carta sin esperar'); now += 9000; if (s.stage === 'card' && !go(c.id, {type:'card'})) throw new Error('carta atascada'); } else if (c.ban && s.stage === 'roll') go(c.id, {type:pick(['pardon', 'bail', 'roll'])}); else if (s.stage === 'buy') { const z = M.vista(s).precio, antes = c.cash; if (c.cash >= z) { if (!go(c.id, {type:'buy'})) throw new Error('compra rechazada'); if (c.cash !== antes - z) throw new Error('precio'); } else go(c.id, {type:'decline'}); } else go(c.id, {type:s.stage === 'roll' ? 'roll' : 'end'}); }
    }
    for (const p of s.players) if (p.movs.length > 8 || p.movs.some(([x, w]) => !Number.isInteger(x) || !x || !w)) throw new Error('movimientos');
    for (const p of s.players) if (p.cartas.length > 2) throw new Error('cartas de más');
    for (const e of s.events) if (e.k === 'deal' && e.sello) { usos.cruce = 1; } else if (e.k === 'servidor') usos.servidor = 1; else if (e.k === 'rebaja') usos.rebaja = 1;
    for (const p of s.players) if (p.cash < 0 || !Number.isInteger(p.cash)) throw new Error('dinero raro ' + p.cash);
    const st = M.vista(s).stock; if (st && (st.h < 0 || st.l < 0)) throw new Error('piezas de más');
    if (s.phase === 'play') { for (const d of ['L', 'C']) if (s.decks[d].length + s.players.flatMap(p => p.pardons).filter(x => x === d).length + s.players.flatMap(p => p.cartas).filter(x => x[0] === d).length + (s.card && s.card.d === d ? 1 : 0) !== CARTAS[d].length) throw new Error('mazo');
      for (const i in s.props) { const o = s.props[i], t = s.board[i]; if (t.t !== 'P') continue; const l = s.board.map((x, j) => j).filter(j => s.board[j].g === t.g && s.board[j].t === 'P').map(j => s.props[j].lvl); if (Math.max(...l) - Math.min(...l) > 1) throw new Error('mejoras desiguales'); } }
  }
  tot++; pasos += k; if (s.phase === 'over') { fin++; rds[s.ronda] = (rds[s.ronda] || 0) + 1; const f = s.final; if (f.tabla[0].id !== s.winner || f.copas.length < 5 || f.tabla.some((x, i) => i && x.c > f.tabla[i - 1].c)) throw new Error('copas'); if (s.players.some(p => p.vuelto)) vueltas++; copasG[f.tabla[0].c] = (copasG[f.tabla[0].c] || 0) + 1; if (f.copas[0].gan.includes(s.winner)) mag++; for (const p of s.players) if (p.hater || p.vuelto) arru++; } else throw new Error('partida sin final en la ronda ' + s.ronda + ' ' + s.stage);
}
console.log(`${tot} partidas, ${fin} terminadas con ganador, ${Math.round(pasos / tot)} jugadas de media. Acciones probadas: ${[...vistas].join(', ')}`);
console.log('Cartas secretas usadas:', usos);
console.log('Minijuegos jugados:', minis, 'peor y mejor resultado:', dif, 'abandonos a mitad:', salidas);
console.log('Acaban en la ronda', rds, '· copas del ganador', copasG, `· el Magnate gana ${mag} · partidas con alguien de vuelta ${vueltas} · arruinados ${arru}`);
console.log('Party:', hechos, 'rondas:', rm);
