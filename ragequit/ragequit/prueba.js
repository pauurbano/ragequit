// Juega partidas completas al azar y comprueba que las cuentas cuadran.
'use strict';
const M = require('./motor'), {CARTAS} = require('./tablero');
let seed = 1; const R = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; }; M._rng(R);
const pick = a => a[R(a.length)]; let fin = 0, tot = 0, pasos = 0; const vistas = new Set();
for (let g = 0; g < (+process.argv[2] || 300); g++) {
  const s = M.nueva(), n = 4 + g % 3; let now = 0;
  for (let i = 0; i < n; i++) s.players.push({id:'p' + i, name:'P' + i, piece:i}); s.host = 'p0'; M.prever(s);
  if (s.tam !== [40, 48, 56][n - 4] || s.board.length !== s.tam) throw 'tamaño';
  const go = (id, a) => { try { M.actuar(s, id, a, now); vistas.add(a.type); return true; } catch (e) { if (e.constructor !== Error) throw e; return false; } };
  go('p0', {type:'start'}); let k = 0;
  for (; k < 30000 && s.phase === 'play'; k++) {
    now += 100; const c = s.players[s.turn], mine = id => Object.keys(s.props).filter(i => s.props[i].owner === id).map(Number);
    if (s.debts.some(d => d.cambio)) { const d = s.debts.find(d => d.cambio); if (R(4)) { if (!go(d.from, {type:'cambiar'})) throw new Error('cambio rechazado'); } else { now = d.t + 1; if (!M.tick(s, now)) throw new Error('cambio automático'); } if (s.debts.includes(d)) throw new Error('no se pagó tras cambiar'); }
    else if (s.debts.length) { const d = s.debts[0]; if (!go(d.from, {type:'bankrupt'})) { const m = mine(d.from); let ok = false; for (const t of ['sell', 'sellset', 'mort']) for (const i of m) if (!ok) ok = go(d.from, {type:t, i}); if (!ok) throw new Error('deuda atascada'); } }
    else if (s.auction) { const id = pick(s.auction.active); if (!(R(2) && go(id, {type:'bid', amt:s.auction.bid + 10})) && !go(id, {type:'pass'})) { now += 30000; M.tick(s, now); } }
    else {
      if (R(3) === 0) { const m = mine(c.id); if (m.length) go(c.id, {type:pick(['build', 'build', 'build', 'unmort', 'mort', 'sell']), i:pick(m)}); }
      if (R(6) === 0) go(pick(s.players).id, {type:'change', d:pick([500, 100, 50, 20, 10, 5, 1]), mas:!R(2)});
      if (R(9) === 0) { const o = pick(s.players), b = {}; for (const d of [100, 20, 5]) if (c.bills[d]) b[d] = 1; if (o !== c && go(c.id, {type:'trade', to:o.id, give:[], get:[], giveBills:b, getBills:{}, giveCash:0, getCash:0, givePardon:0, getPardon:0})) go(o.id, {type:'accept', id:s.tid}); }
      if (R(8) === 0) { const o = pick(s.players), a = mine(c.id), b = mine(o.id); if (a.length && b.length && go(c.id, {type:'trade', to:o.id, give:[pick(a)], get:[pick(b)], giveCash:R(50), getCash:0, givePardon:c.pardons.length, getPardon:0})) go(o.id, {type:'accept', id:s.tid}); }
      if (!s.debts.length && s.phase === 'play') { if (s.stage === 'card') { if (now < s.card.t && go(c.id, {type:'card'})) throw new Error('carta sin esperar'); now += 9000; if (s.stage === 'card' && !go(c.id, {type:'card'})) throw new Error('carta atascada'); } else if (c.ban && s.stage === 'roll') go(c.id, {type:pick(['pardon', 'bail', 'roll'])}); else if (s.stage === 'buy') go(c.id, {type:'buy'}) || go(c.id, {type:'decline'}); else go(c.id, {type:s.stage === 'roll' ? 'roll' : 'end'}); }
    }
    for (const p of s.players) if (Object.entries(p.bills).reduce((t, [d, x]) => { if (x < 0) throw new Error('billetes negativos'); return t + d * x; }, 0) !== p.cash) throw new Error('los billetes no suman');
    for (const p of s.players) if (p.cash < 0 || !Number.isInteger(p.cash)) throw new Error('dinero raro ' + p.cash);
    const st = M.vista(s).stock; if (st && (st.h < 0 || st.l < 0)) throw new Error('piezas de más');
    if (s.phase === 'play') { for (const d of ['L', 'C']) if (s.decks[d].length + s.players.flatMap(p => p.pardons).filter(x => x === d).length + (s.card && s.card.d === d ? 1 : 0) !== CARTAS[d].length) throw new Error('mazo');
      for (const i in s.props) { const o = s.props[i], t = s.board[i]; if (t.t !== 'P') continue; const l = s.board.map((x, j) => j).filter(j => s.board[j].g === t.g && s.board[j].t === 'P').map(j => s.props[j].lvl); if (Math.max(...l) - Math.min(...l) > 1) throw new Error('mejoras desiguales'); } }
  }
  tot++; pasos += k; if (s.phase === 'over') fin++;
}
console.log(`${tot} partidas, ${fin} terminadas con ganador, ${Math.round(pasos / tot)} jugadas de media. Acciones probadas: ${[...vistas].join(', ')}`);
