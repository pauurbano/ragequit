// Reglas del juego. No sabe nada de red: recibe acciones y cambia el estado.
'use strict';
const crypto = require('crypto');
const {MAPAS, CARTAS, crear} = require('./tablero');
let rnd = n => crypto.randomInt(n);
const die = () => rnd(6) + 1;
const MINCARTA = 3000; // ms que la carta está a la vista antes de poder seguir
let reloj = 0; // hora estimada en la que los jugadores terminan de ver las animaciones
const MANO = 2; // cartas secretas que se pueden guardar a la vez
const SALARIO = 200, INICIAL = 1500, FIANZA = 50;
const no = m => { throw new Error(m); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function nueva() {
  const s = {phase:'lobby', players:[], host:null, size:'auto', log:[], events:[], ev:0};
  prever(s); return s;
}
const tamano = s => s.size === 'auto' ? (s.players.length >= 6 ? 56 : s.players.length === 5 ? 48 : 40) : +s.size;
function prever(s) { s.tam = tamano(s); s.board = crear(s.tam); s.need = MAPAS[s.tam].grupos.reduce((a, b) => a + b); }

const P = (s, id) => s.players.find(p => p.id === id);
const vivos = s => s.players.filter(p => !p.out);
const cur = s => s.players[s.turn];
const say = (s, x) => { s.log.push(x); if (s.log.length > 80) s.log.shift(); };
const emit = (s, e) => { s.events.push({...e, n:++s.ev}); if (s.events.length > 30) s.events.shift(); };
const grupo = (s, i) => s.board.map((t, j) => j).filter(j => s.board[j].t === s.board[i].t && s.board[j].g === s.board[i].g);
const own = (s, i) => s.props[i];
const completo = (s, i) => grupo(s, i).every(j => own(s, j).owner === own(s, i).owner);
const stock = s => {
  let h = MAPAS[s.tam].mejoras, l = MAPAS[s.tam].leyendas;
  for (const o of Object.values(s.props)) o.lvl === 5 ? l-- : h -= o.lvl;
  return {h, l};
};
const hipoteca = (s, i) => s.board[i].price / 2;
const interes = (s, i) => Math.ceil(hipoteca(s, i) * .1);

function liquidez(s, p) {
  let c = p.cash;
  for (const [i, o] of Object.entries(s.props)) if (o.owner === p.id) c += o.lvl * (s.board[i].up || 0) / 2 + (o.mort ? 0 : hipoteca(s, i));
  return c;
}
// Dinero: cada jugador tiene una tarjeta con su saldo. Todo cobro o pago pasa por aquí y queda apuntado en sus movimientos
function din(p, x, w) { if (!x) return; p.cash += x; (p.movs ??= []).unshift([x, w]); if (p.movs.length > 8) p.movs.pop(); }
function pasa(s, de, a, amt, w) { if (amt <= 0) return; if (de) din(de, -amt, w); if (a) din(a, amt, w); emit(s, {k:'pay', p:de ? de.id : null, to:a ? a.id : null, amt, w}); }
function owe(s, p, to, amt, why) {
  if (amt <= 0 || p.out) return; culpa(s, p);
  s.debts.push({from:p.id, to:to ? to.id : null, amt, why});
}
// Cobra lo que se pueda y abre la siguiente subasta. Se paga por orden: una deuda bloqueada no deja colarse a las siguientes del mismo jugador
function pump(s, now) {
  for (let i = 0; i < s.debts.length;) {
    const d = s.debts[i], p = P(s, d.from), to = d.to && P(s, d.to); if (p.cash < d.amt || s.debts.slice(0, i).some(x => x.from === d.from)) { i++; continue; }
    s.debts.splice(i, 1); i = 0; say(s, `${p.name} paga ${d.amt} ${to ? 'a ' + to.name : 'a la banca'} (${d.why}).`); pasa(s, p, to, d.amt, d.why);
  }
  if (!s.debts.length && !s.auction && !s.mini && s.queue.length) {
    const i = s.queue.shift();
    s.auction = {i, bid:0, by:null, active:vivos(s).map(p => p.id), end:now + 25000};
    say(s, `Subasta: ${s.board[i].name}.`);
  }
}
function cerrarSubasta(s) {
  const a = s.auction; s.auction = null;
  if (a.by) {
    const p = P(s, a.by); din(p, -a.bid, s.board[a.i].name); own(s, a.i).owner = p.id; say(s, `${p.name} gana la subasta de ${s.board[a.i].name} por ${a.bid}.`); emit(s, {k:'buy', p:p.id, i:a.i, amt:a.bid});
  } else say(s, `Nadie puja por ${s.board[a.i].name}.`);
}
const precio = (s, i) => s.board[i].price / (s.rebaja ? 2 : 1);
function seguir(s) { s.stage = s.again && !cur(s).ban ? 'roll' : 'end'; }
// Un hater se lleva el mérito si su tomate hace que alguien pague o acabe baneado
function culpa(s, p) { if (s.culpa?.p === p.id) { const h = P(s, s.culpa.h); s.culpa = null; PT.punto(s, h, PT.HATER.tomate, `su tomate le sale caro a ${p.name}`); } }
const cae = (s, p) => { PT.cuenta(s, p.id, 'baneos'); PT.rabia(s, p, PT.RABIA.baneo); };
function banear(s, p) {
  culpa(s, p); cae(s, p);
  emit(s, {k:'ban', p:p.id, from:p.pos, to:s.tam / 4});
  p.pos = s.tam / 4; p.ban = 1; s.again = false; s.stage = 'end';
  say(s, `${p.name} queda baneado.`);
}
// Baneo fuera de turno (reporte falso): no se toca la jugada de quien esté jugando
function banearA(s, p) {
  cae(s, p);
  emit(s, {k:'ban', p:p.id, from:p.pos, to:s.tam / 4}); p.pos = s.tam / 4; p.ban = 1;
  if (cur(s) === p) { s.again = false; s.dbl = 0; }
  say(s, `${p.name} queda baneado.`);
}
const PT = require('./party')({rnd:n => rnd(n), shuffle, vivos, P, owe, din, pasa, say, emit, no, own, grupo, completo, cur, seguir, suelta, renta:cobraRenta, turno, MJ:() => MJ, nombre:k => MJ.nombre(k)});
const MJ = require('./minijuegos')({rnd:n => rnd(n), vivos, P, owe, pasa, say, emit, seguir, no, PT, salta:s => siguiente(s)});
// Alquiler: se debe, se apunta y sube la rabia de quien paga
function cobraRenta(s, p, i, r, sinAviso) { const d = P(s, own(s, i).owner); if (!sinAviso) emit(s, {k:'rent', p:p.id, to:d.id, amt:r, i}); PT.cuenta(s, p.id, 'alq', r); PT.rabia(s, p, r > PT.RABIA.desde ? PT.RABIA.caro : PT.RABIA.alquiler); owe(s, p, d, r, 'alquiler de ' + s.board[i].name); }
/* Cartas secretas: p.cartas guarda [mazo, número] */
const clase = ([d, id]) => CARTAS[d][id].mano;
function suelta(s, p, k) { const i = p.cartas.findIndex(c => clase(c) === k); if (i < 0) return false; const [[d, id]] = p.cartas.splice(i, 1); s.decks[d].push(id); return true; }
const NOMBRE = {ddos:'DDoS', lag:'Lag', reporte:'Reporte falso', hackeo:'Hackeo'};
function usar(s, p, a) {
  if (!NOMBRE[a.k]) no('Esa carta no se usa así.'); if (!p.cartas.some(c => clase(c) === a.k)) no('No tienes esa carta.');
  if (s.debts.length || s.auction || s.queue.length || s.card || s.mini || !['roll', 'end'].includes(s.stage)) no('Espera a que se resuelva la jugada.');
  const o = a.k === 'ddos' ? s.props[a.i] : null; if (a.k === 'ddos' && !o?.owner) no('Elige una propiedad de otro jugador.');
  const v = P(s, o ? o.owner : a.to); if (!v || v === p || v.out) no('Elige a otro jugador.');
  if (o && (o.mort || o.ddos)) no('Esa propiedad ya no está cobrando.');
  if (a.k === 'lag' && v.lag) no(`${v.name} ya tiene lag.`); if (a.k === 'reporte' && v.ban) no(`${v.name} ya está en el baneo.`); if (a.k === 'hackeo' && !v.cash) no(`${v.name} no tiene dinero.`);
  suelta(s, p, a.k); const esc = suelta(s, v, 'escudo'), que = NOMBRE[a.k];
  emit(s, {k:'truco', p:p.id, to:v.id, c:a.k, i:o ? a.i : null, esc});
  say(s, `${p.name} usa ${que} contra ${v.name}${o ? ` en ${s.board[a.i].name}` : ''}.`);
  if (esc) return say(s, `${v.name} tenía un escudo antitrampas: no pasa nada.`);
  if (a.k !== 'reporte') { PT.cuenta(s, p.id, 'traidor'); PT.rabia(s, v, PT.RABIA.ataque); }
  if (o) { o.ddos = vivos(s).length; say(s, `${s.board[a.i].name} no cobra alquiler durante una ronda.`); }
  if (a.k === 'lag') { v.lag = true; say(s, `${v.name} usará un solo dado en su próxima tirada.`); }
  if (a.k === 'hackeo') {
    const x = Math.min(v.cash, 10 * (2 + rnd(14))); say(s, `${p.name} le roba ${x} a ${v.name}.`); pasa(s, v, p, x, 'Hackeo');
  }
  if (a.k === 'reporte') { const d = die(); emit(s, {k:'dice', p:p.id, d:[d, 0]}); say(s, `${p.name} saca un ${d}${d === 6 ? ' y le sale mal' : ''}.`); if (d !== 6) { PT.cuenta(s, p.id, 'traidor'); PT.rabia(s, v, PT.RABIA.ataque); } banearA(s, d === 6 ? p : v); }
}
function caos(s, p, k) {
  if (k === 'rebaja') { s.rebaja = true; say(s, 'La próxima propiedad que se compre costará la mitad.'); emit(s, {k:'rebaja', p:p.id}); }
  if (k === 'servidor') {
    const l = s.players.filter(q => !q.out && !q.ban), m = l.map((q, i) => ({p:q.id, to:l[(i + 1) % l.length].pos}));
    if (l.length < 2) return say(s, 'No hay fichas que mover.'); for (const x of m) P(s, x.p).pos = x.to;
    say(s, 'Cambio de servidor: cada ficha pasa a la casilla del jugador siguiente.'); emit(s, {k:'servidor', m});
  }
  if (k === 'cruce') { // nunca toca grupos completos ni juegos mejorados
    const l = Object.keys(s.props).map(Number).filter(i => own(s, i).owner && !completo(s, i) && !grupo(s, i).some(j => own(s, j).lvl)), ds = shuffle([...new Set(l.map(i => own(s, i).owner))]);
    if (ds.length < 2) { emit(s, {k:'nada', x:'Nadie tiene nada que cruzar'}); return say(s, 'No hay dos jugadores con propiedades que se puedan cruzar.'); }
    const [i, j] = ds.slice(0, 2).map(id => { const q = l.filter(x => own(s, x).owner === id); return q[rnd(q.length)]; }); own(s, i).owner = ds[1]; own(s, j).owner = ds[0];
    say(s, `Cuentas cruzadas: ${P(s, ds[0]).name} cambia ${s.board[i].name} por ${s.board[j].name} de ${P(s, ds[1]).name}.`);
    emit(s, {k:'deal', p:ds[0], to:ds[1], give:[i], get:[j], sello:'Cuentas cruzadas'});
  }
}
function mover(s, p, to, back) {
  const from = p.pos, n = ((back ? from - to : to - from) + s.tam) % s.tam || s.tam;
  if (!back) PT.cuenta(s, p.id, 'pasos', n); reloj += (n > 13 ? 1900 : n * 200) + (!back && to <= from ? 1000 : 0);
  if (!back && to <= from) { say(s, `${p.name} pasa por el Spawn y cobra ${SALARIO}.`); }
  emit(s, {k:'move', p:p.id, from, to, back:!!back}); p.pos = to;
  if (!back && to <= from) pasa(s, null, p, SALARIO, 'Spawn');
}
function renta(s, i, esp) {
  const t = s.board[i], o = own(s, i), sum = s.dice[0] + s.dice[1];
  if (t.t === 'P') return t.rent[o.lvl] * (!o.lvl && completo(s, i) ? 2 : 1);
  const n = grupo(s, i).filter(j => own(s, j).owner === o.owner).length;
  if (t.t === 'S') return 25 * 2 ** (n - 1) * (esp ? 2 : 1);
  return sum * (esp ? 10 : [4, 10, 15][n - 1]);
}
function caer(s, p, esp) {
  const i = p.pos, t = s.board[i];
  if (s.props[i]) {
    const o = own(s, i);
    if (!o.owner) { s.stage = 'buy'; return; }
    seguir(s);
    if (o.owner === p.id) return;
    if (o.mort) { say(s, `${t.name} está en pausa: ${p.name} no paga.`); return; }
    if (o.ddos) { say(s, `${t.name} está caído por un DDoS: ${p.name} no paga.`); emit(s, {k:'nada', x:`${t.name}, caído: no se paga`}); return; }
    if (t.t === 'V' && esp) { s.dice = [die(), die()]; emit(s, {k:'dice', p:p.id, d:s.dice}); }
    const r = renta(s, i, esp) * PT.mult(s);
    if (p.nopago) { p.nopago = false; say(s, `${p.name} no paga los ${r} de ${t.name}: iba con toda la rabia.`); emit(s, {k:'nada', x:`${p.name} no piensa pagar`}); return; }
    if (PT.hayDuelo(s, p, i)) { s.stage = 'duelo'; s.duelo = {i, amt:r}; return; }
    cobraRenta(s, p, i, r); return;
  }
  if (t.t === 'afk') return MJ.abre(s, p);
  if (t.t === 'goban') return banear(s, p);
  if (t.t === 'T') owe(s, p, null, t.amt, t.name);
  if (t.t === 'L' || t.t === 'C') return carta(s, p, t.t);
  seguir(s);
}
// Lo que la carta le hace a este jugador, para enseñarlo entre paréntesis. Los viajes a un juego concreto no llevan nada
function efecto(s, p, c) {
  const sg = n => (n < 0 ? '−' : '+') + Math.abs(n) + ' créditos', riv = vivos(s).length - 1;
  if (c.mano) return p.cartas.length >= MANO ? `ya llevas ${MANO} cartas guardadas: esta vuelve al mazo` : c.mano === 'escudo' ? 'te lo guardas en secreto: para solo el primer ataque que recibas' : 'te la guardas en secreto y la usas cuando quieras';
  if (c.caos) return {cruce:'dos jugadores al azar se cambian una propiedad; no entran colores completos ni juegos mejorados', servidor:'cada ficha pasa a la casilla del jugador siguiente, sin cobrar ni pagar; los baneados no se mueven', rebaja:'la próxima propiedad que se compre, sea de quien sea, cuesta la mitad'}[c.caos];
  if (c.cash) return sg(c.cash);
  if (c.each) return `${sg(c.each * riv)}: ${Math.abs(c.each)} ${c.each > 0 ? 'de' : 'a'} cada rival`;
  if (c.fix) { let m = 0; for (const o of Object.values(s.props)) if (o.owner === p.id) m += o.lvl === 5 ? c.fix[1] : o.lvl * c.fix[0]; return `−${c.fix[0]} por mejora y −${c.fix[1]} por leyenda: ${m ? `en total ${sg(-m)}` : 'no tienes ninguna, no pagas nada'}`; }
  if (c.pardon) return '+1 carta de indulto';
  if (c.ban) return 'vas al baneo sin cobrar del Spawn';
  if (c.go === 'start') return `vas al Spawn: ${sg(SALARIO)}`;
  if (c.back) return `−${c.back} casillas: vas a ${s.board[(p.pos - c.back + s.tam) % s.tam].name}`;
  if (c.near) {
    let i = p.pos; do i = (i + 1) % s.tam; while (s.board[i].t !== c.near); const t = s.board[i], o = own(s, i), d = o.owner && P(s, o.owner);
    const q = !d ? `está libre por ${t.price}` : d === p ? 'es tuya, no pagas' : o.mort ? 'está en pausa, no pagas' : c.near === 'V' ? `pagas 10 veces los dados a ${d.name}` : `${sg(-50 * 2 ** (grupo(s, i).filter(j => own(s, j).owner === o.owner).length - 1))} para ${d.name}`;
    return `vas a ${t.name}: ${q}${i <= p.pos ? `, y ${sg(SALARIO)} por pasar por el Spawn` : ''}`;
  }
  return '';
}
// Se roba y se enseña a todos; el efecto espera a que el jugador pulse Continuar
function carta(s, p, d) {
  const id = s.decks[d].shift(), x = CARTAS[d][id].x, e = efecto(s, p, CARTAS[d][id]), sec = CARTAS[d][id].mano; // las que se guardan solo las lee quien las roba
  s.card = {n:s.ev + 1, d, id, x, e, p:p.id, sec, t:reloj + 900 + MINCARTA}; s.stage = 'card';
  emit(s, {k:'card', p:p.id, d, x, e, sec}); say(s, sec ? `${p.name} roba una carta secreta.` : `${p.name}: «${x}»${e ? ` (${e})` : ''}`);
}
function aplica(s, p) {
  const {d, id} = s.card, c = CARTAS[d][id]; s.card = null;
  if (c.pardon) p.pardons.push(d); else if (c.mano && p.cartas.length < MANO) p.cartas.push([d, id]); else s.decks[d].push(id);
  seguir(s);
  if (c.caos) return caos(s, p, c.caos);
  if (c.cash > 0) pasa(s, null, p, c.cash, d === 'L' ? 'Loot box' : 'Notas del parche');
  if (c.cash < 0) owe(s, p, null, -c.cash, 'carta');
  if (c.each) for (const q of vivos(s)) if (q !== p) c.each > 0 ? owe(s, q, p, c.each, 'carta') : owe(s, p, q, -c.each, 'carta');
  if (c.fix) {
    let m = 0; for (const o of Object.values(s.props)) if (o.owner === p.id) m += o.lvl === 5 ? c.fix[1] : o.lvl * c.fix[0];
    owe(s, p, null, m, 'mantenimiento');
  }
  if (c.ban) return banear(s, p);
  if (c.back) { mover(s, p, (p.pos - c.back + s.tam) % s.tam, true); return caer(s, p); }
  if (c.near) { let i = p.pos; do i = (i + 1) % s.tam; while (s.board[i].t !== c.near); mover(s, p, i); return caer(s, p, true); }
  if (c.go) {
    const ps = s.board.map((t, i) => i).filter(i => s.board[i].t === 'P');
    const to = {start:0, first:ps[0], last:ps[ps.length - 1], mid:ps[ps.length >> 1]}[c.go];
    mover(s, p, to); return caer(s, p);
  }
}
// Pasa el turno. Cuando se completa la vuelta, toca el minijuego de la ronda
function siguiente(s) {
  Object.assign(s, {card:null, mini:null, dbl:0, again:false, culpa:null, duelo:null, tira:null}); let t = s.turn;
  for (;;) { t = (t + 1) % s.players.length; if (t === s.ini) return vivos(s).length > 1 ? PT.abreRonda(s) : PT.final(s); if (!s.players[t].out) break; }
  turno(s, t);
}
function turno(s, t) {
  s.turn = t; const p = cur(s); for (const o of Object.values(s.props)) if (o.ddos && !--o.ddos) delete o.ddos;
  Object.assign(s, {card:null, mini:null, stage:'roll', dbl:0, again:false, culpa:null}); emit(s, {k:'turn', p:p.id});
  if (p.sinTirar) { p.sinTirar = false; say(s, `${p.name} tiene el mando roto y pierde el turno.`); emit(s, {k:'nada', x:`${p.name}, sin mando`}); siguiente(s); }
}
function quiebra(s, p, to, fuera) {
  p.antes = Object.keys(s.props).map(Number).filter(i => own(s, i).owner === p.id);
  if (s.card && s.card.p === p.id) { s.decks[s.card.d].push(s.card.id); s.card = null; }
  for (const [i, o] of Object.entries(s.props)) {
    if (o.owner !== p.id) continue;
    p.cash += o.lvl * (s.board[i].up || 0) / 2; o.lvl = 0; delete o.ddos;
    if (to) { o.owner = to.id; if (o.mort) owe(s, to, null, interes(s, i), 'interés de ' + s.board[i].name); }
    else { o.owner = null; o.mort = false; s.queue.push(+i); }
  }
  if (to) { din(to, p.cash, 'ragequit de ' + p.name); to.pardons.push(...p.pardons); } else p.pardons.forEach(d => devolver(s, d));
  for (const [d, id] of p.cartas) s.decks[d].push(id);
  p.cash = 0; p.pardons = []; p.cartas = []; p.lag = false; p.out = true; p.ban = 0; Object.assign(p, {rabia:0, nopago:false, sinTirar:false, tomate:null, pacto:null, rescate:false, fuera:!!fuera, hater:fuera ? null : {pts:0, desde:s.ronda, hecho:0, ap:null, ult:null}});
  for (const h of s.players) { if (h.hater?.ap === p.id) h.hater.ap = null; if (fuera && h.pacto === p.id) h.pacto = null; if (fuera && h.tomate === p.id) h.tomate = null; }
  s.debts = s.debts.filter(d => d.from !== p.id).map(d => d.to === p.id ? {...d, to:null} : d);
  s.trades = s.trades.filter(t => t.from !== p.id && t.to !== p.id);
  if (s.auction) {
    s.auction.active = s.auction.active.filter(x => x !== p.id);
    if (s.auction.by === p.id) { s.auction.by = null; s.auction.bid = 0; s.auction.active = vivos(s).map(q => q.id); }
  }
  say(s, `${p.name} hace ragequit${to ? ` y ${to.name} se queda con todo` : ''}.`); emit(s, {k:'out', p:p.id, h:!fuera});
  const v = vivos(s);
  if (v.length === 1) return PT.final(s);
  if (s.mini?.r) return MJ.sale(s, p.id, reloj);
  if (cur(s) === p) siguiente(s); else MJ.sale(s, p.id, reloj);
}
const devolver = (s, d) => s.decks[d].push(CARTAS[d].findIndex(c => c.pardon));

function tradeOk(s, t) {
  const a = P(s, t.from), b = P(s, t.to);
  if (!a || !b || a === b || a.out || b.out) no('Ese trato ya no es posible.');
  if (a.cash < t.giveCash || b.cash < t.getCash) no('No hay dinero suficiente para ese trato.');
  if (a.pardons.length < t.givePardon || b.pardons.length < t.getPardon) no('Falta el indulto.');
  for (const [l, p] of [[t.give, a], [t.get, b]]) for (const i of l) {
    if (!s.props[i] || own(s, i).owner !== p.id) no('Esa propiedad ya no es suya.');
    if (s.board[i].t === 'P' && grupo(s, i).some(j => own(s, j).lvl)) no('Hay que vender antes las mejoras de ese color.');
  }
}

function empezar(s) {
  if (s.players.length < 4 || s.players.length > 6) no('Hacen falta entre 4 y 6 jugadores.');
  prever(s); s.phase = 'play'; s.props = {};
  s.board.forEach((t, i) => { if (t.price) s.props[i] = {owner:null, lvl:0, mort:false}; });
  for (const p of s.players) Object.assign(p, {cash:INICIAL, movs:[], pos:0, ban:0, pardons:[], cartas:[], lag:false, out:false});
  s.decks = {L:shuffle(CARTAS.L.map((_, i) => i)), C:shuffle(CARTAS.C.map((_, i) => i))};
  Object.assign(s, {debts:[], queue:[], auction:null, card:null, mini:null, rebaja:false, trades:[], tid:0, dice:[1, 1], dbl:0, again:false, stage:'roll', winner:null, log:[]});
  PT.prepara(s); let c = s.players.map((_, i) => i);
  while (c.length > 1) {
    const r = c.map(() => die() + die()), m = Math.max(...r);
    say(s, 'Tirada inicial: ' + c.map((i, k) => `${s.players[i].name} ${r[k]}`).join(', ') + '.');
    c = c.filter((_, k) => r[k] === m);
  }
  s.turn = s.ini = c[0]; say(s, `Empieza ${cur(s).name}.`); emit(s, {k:'turn', p:cur(s).id});
}

const anda = (s, p, n) => { mover(s, p, (p.pos + n) % s.tam); caer(s, p); };
// Irse del todo: ni jugador ni hater
function abandona(s, p) { if (!p.out) return quiebra(s, p, null, true); p.fuera = true; p.hater = null; for (const q of s.players) { if (q.pacto === p.id) { q.pacto = null; if (s.stage === 'pacto' && cur(s) === q) { const n = s.tira; s.tira = null; anda(s, q, n); } } if (q.tomate === p.id) q.tomate = null; } if (s.mini?.r) MJ.sale(s, p.id, reloj); }
const int = x => Number.isInteger(x) && x >= 0 ? x : no('Número no válido.');
function actuar(s, id, a, now = Date.now()) { for (const p of s.players) p.cartas ??= []; return hacer(s, id, a, now); }
function hacer(s, id, a, now) {
  const p = P(s, id); if (!p) no('No estás en esta partida.'); reloj = now;
  const host = () => id === s.host || no('Solo puede hacerlo quien creó la sala.');
  if (s.phase === 'lobby') {
    if (a.type === 'config') {
      host();
      if (a.size !== undefined) s.size = ['auto','40','48','56'].includes(a.size) ? a.size : no('Tamaño no válido.');
      return prever(s);
    }
    if (a.type === 'kick') { host(); if (a.id === id) no('No puedes expulsarte.'); s.players = s.players.filter(q => q.id !== a.id); return prever(s); }
    if (a.type === 'start') { host(); return empezar(s); }
    no('La partida no ha empezado.');
  }
  if (a.type === 'again') { host(); if (s.phase !== 'over') no('La partida sigue en marcha.'); s.phase = 'lobby'; return prever(s); }
  if (s.phase === 'over') no('La partida ha terminado.');
  if (a.type === 'kick') { host(); const q = P(s, a.id); if (!q || q.fuera) no('Ese jugador ya no está.'); abandona(s, q); return s.phase === 'play' && pump(s, now); }
  if (p.out && !(PT.puede(s, p) && ['hater', 'mini', 'resign'].includes(a.type))) no('Ya estás fuera de la partida.');
  const libre = !s.debts.length && !s.auction, mio = () => {
    if (cur(s) !== p) no('No es tu turno.');
    if (s.debts.length) no('Hay un pago pendiente.'); if (s.auction || s.queue.length) no('Hay una subasta en marcha.');
  };
  const prop = () => { const o = s.props[a.i]; if (!o || o.owner !== id) no('Esa propiedad no es tuya.'); return o; };
  const t = s.board[a.i];
  if (s.card && !s.debts.length && ['build', 'sell', 'sellset', 'mort', 'unmort', 'accept'].includes(a.type)) no('Espera a que se resuelva la carta.');
  switch (a.type) {
    case 'roll': {
      mio(); if (s.stage !== 'roll') no('Ahora no toca tirar.');
      const d = s.dice = [die(), p.lag ? 0 : die()], dob = d[0] === d[1]; reloj += 1500;
      emit(s, {k:'dice', p:id, d}); say(s, p.lag ? `${p.name} tiene lag y saca un ${d[0]} con un solo dado.` : `${p.name} saca ${d[0]} y ${d[1]}.`); p.lag = false; s.again = false;
      if (p.ban) {
        if (dob) { p.ban = 0; say(s, `¡Dobles! ${p.name} sale del baneo.`); }
        else if (p.ban < 3) { p.ban++; s.stage = 'end'; break; }
        else { p.ban = 0; owe(s, p, null, FIANZA, 'levantar el baneo'); }
      } else if (dob) {
        if (++s.dbl === 3) { say(s, 'Tres dobles seguidos: sospechoso.'); banear(s, p); break; }
        s.again = true;
      }
      let n = d[0] + d[1]; s.culpa = null; if (p.tomate) { s.culpa = {p:id, h:p.tomate}; p.tomate = null; n = Math.max(1, n - 2); say(s, `El tomate le resta 2: ${p.name} avanza ${n}.`); }
      if (p.pacto) { s.stage = 'pacto'; s.tira = n; break; }
      anda(s, p, n); break;
    }
    case 'pacto': { mio(); if (s.stage !== 'pacto') no('No tienes ningún pacto.'); if (![-1, 0, 1].includes(a.v) || s.tira + a.v < 1) no('Ese movimiento no vale.'); const h = P(s, p.pacto), n = s.tira + a.v; p.pacto = null; s.tira = null;
      if (a.v) { say(s, `${p.name} acepta el pacto de ${h.name} y avanza ${n}.`); PT.punto(s, h, PT.HATER.pacto, `${p.name} acepta su pacto`); } else say(s, `${p.name} rechaza el pacto de ${h.name}.`); anda(s, p, n); break; }
    case 'duelo': { mio(); if (s.stage !== 'duelo') no('No hay ningún duelo.'); const {i, amt} = s.duelo, b = P(s, own(s, i).owner); s.duelo = null; if (!a.v) { seguir(s); cobraRenta(s, p, i, amt); break; }
      p.duelos++; say(s, `${p.name} se juega ${s.board[i].name} en un duelo contra ${b.name}.`); MJ.duelo(s, {r:'duelo', p:id, b:b.id, i, amt}); break; }
    case 'poder': PT.poder(s, p, a); break;
    case 'hater': PT.hater(s, p, a); break;
    case 'rescate': PT.rescata(s, p, a.i); break;
    case 'card': mio(); if (!s.card) no('No hay ninguna carta.'); if (now < s.card.t) no('Deja que los demás lean la carta.'); aplica(s, p); break;
    case 'usar': usar(s, p, a); break;
    case 'mini': MJ.accion(s, p, a, now); break;
    case 'bail': mio(); if (!p.ban || s.stage !== 'roll') no('Ahora no puedes.'); if (p.cash < FIANZA) no('No te llega.');
      p.ban = 0; say(s, `${p.name} paga ${FIANZA} y sale del baneo.`); pasa(s, p, null, FIANZA, 'salir del baneo'); break;
    case 'pardon': mio(); if (!p.ban || s.stage !== 'roll' || !p.pardons.length) no('Ahora no puedes.');
      devolver(s, p.pardons.shift()); p.ban = 0; say(s, `${p.name} usa un indulto.`); break;
    case 'buy': { mio(); if (s.stage !== 'buy') no('No hay nada que comprar.'); const b = s.board[p.pos], c = precio(s, p.pos);
      if (p.cash < c) no('No te llega: pausa algo o ve a subasta.');
      din(p, -c, b.name); own(s, p.pos).owner = id; say(s, `${p.name} compra ${b.name} por ${c}${s.rebaja ? ', a mitad de precio' : ''}.`); s.rebaja = false; emit(s, {k:'buy', p:id, i:p.pos, amt:c}); PT.cuenta(s, id, 'compras'); seguir(s); break; }
    case 'decline': mio(); if (s.stage !== 'buy') no('No hay nada que subastar.'); s.queue.push(p.pos); seguir(s); break;
    case 'end': mio(); if (s.stage !== 'end') no('Aún no puedes terminar.'); siguiente(s); break;
    case 'bid': { const u = s.auction; if (!u || !u.active.includes(id)) no('No estás en la subasta.'); int(a.amt);
      if (u.by === id) no('Ya vas ganando.'); if (a.amt <= u.bid) no('Puja más alto.'); if (a.amt > p.cash) no('No tienes tanto dinero.');
      u.bid = a.amt; u.by = id; u.end = Math.max(u.end, now + 12000); if (u.active.length === 1) cerrarSubasta(s); break; }
    case 'pass': { const u = s.auction; if (!u || !u.active.includes(id)) no('No estás en la subasta.'); if (u.by === id) no('Vas ganando: no puedes retirarte.');
      u.active = u.active.filter(x => x !== id); if (!u.active.length || (u.active.length === 1 && u.by)) cerrarSubasta(s); break; }
    case 'build': { const o = prop(); if (!libre || ['buy', 'duelo'].includes(s.stage)) no('Espera a que se resuelva la jugada.');
      if (t.t !== 'P' || !completo(s, a.i)) no('Necesitas todos los juegos de ese color.');
      const g = grupo(s, a.i).map(j => own(s, j)); if (g.some(x => x.mort)) no('Hay un juego en pausa en ese color.');
      if (o.lvl === 5) no('Ya es una leyenda.'); if (g.some(x => x.lvl < o.lvl)) no('Hay que mejorar por igual todo el color.');
      const k = stock(s); if (o.lvl === 4 ? !k.l : !k.h) no('La banca se ha quedado sin piezas.'); if (p.cash < t.up) no('No te llega.');
      pasa(s, p, null, t.up, 'mejorar ' + t.name); o.lvl++; say(s, `${p.name} mejora ${t.name}${o.lvl === 5 ? ' a leyenda' : ` (nivel ${o.lvl})`}.`); emit(s, {k:'build', p:id, i:a.i}); break; }
    case 'sell': { const o = prop(); if (!o.lvl) no('No tiene mejoras.');
      if (grupo(s, a.i).some(j => own(s, j).lvl > o.lvl)) no('Hay que vender por igual todo el color.');
      if (o.lvl === 5 && stock(s).h < 4) no('No quedan mejoras para bajar la leyenda: usa «Vender todas».');
      o.lvl--; pasa(s, null, p, t.up / 2, 'vender mejora de ' + t.name); say(s, `${p.name} vende una mejora de ${t.name}.`); break; }
    case 'sellset': { prop(); let m = 0; for (const j of grupo(s, a.i)) { m += (own(s, j).lvl || 0) * (t.up || 0) / 2; own(s, j).lvl = 0; }
      if (!m) no('No hay mejoras.'); pasa(s, null, p, m, 'vender mejoras'); say(s, `${p.name} vende todas las mejoras de ese color por ${m}.`); break; }
    case 'mort': { const o = prop(); if (s.stage === 'duelo') no('Decide antes si pagas o te bates en duelo.'); if (o.mort) no('Ya está en pausa.'); if (t.t === 'P' && grupo(s, a.i).some(j => own(s, j).lvl)) no('Vende antes las mejoras de ese color.');
      o.mort = true; pasa(s, null, p, hipoteca(s, a.i), 'pausar ' + t.name); say(s, `${p.name} pone ${t.name} en pausa.`); break; }
    case 'unmort': { const o = prop(), c = hipoteca(s, a.i) + interes(s, a.i); if (!libre) no('Espera a que se resuelva la jugada.');
      if (!o.mort) no('No está en pausa.'); if (p.cash < c) no('No te llega.'); pasa(s, p, null, c, 'reactivar ' + t.name); o.mort = false; say(s, `${p.name} reactiva ${t.name} por ${c}.`); break; }
    case 'trade': {
      const ids = l => Array.isArray(l) ? [...new Set(l.map(int))] : [];
      const n = {id:++s.tid, from:id, to:a.to, give:ids(a.give), get:ids(a.get), giveCash:int(a.giveCash), getCash:int(a.getCash), givePardon:Math.min(2, int(a.givePardon)), getPardon:Math.min(2, int(a.getPardon))};
      if (!(n.give.length + n.get.length + n.giveCash + n.getCash + n.givePardon + n.getPardon)) no('El trato está vacío.');
      tradeOk(s, n); s.trades = s.trades.filter(x => !(x.from === id && x.to === n.to)); s.trades.push(n);
      say(s, `${p.name} propone un trato a ${P(s, n.to).name}.`); break; }
    case 'accept': { const n = s.trades.find(x => x.id === a.id && x.to === id); if (!n) no('Ese trato ya no existe.');
      if (s.auction) no('Espera a que acabe la subasta.'); if (s.stage === 'duelo' || s.mini) no('Espera a que se resuelva la jugada.'); tradeOk(s, n); const f = P(s, n.from);
      const x = n.giveCash - n.getCash; din(f, -x, 'trato con ' + p.name); din(p, x, 'trato con ' + f.name);
      for (let k = n.givePardon; k--;) p.pardons.push(f.pardons.shift()); for (let k = n.getPardon; k--;) f.pardons.push(p.pardons.shift());
      for (const [l, q] of [[n.give, p], [n.get, f]]) for (const i of l) { own(s, i).owner = q.id; if (own(s, i).mort) owe(s, q, null, interes(s, i), 'interés de ' + s.board[i].name); }
      s.trades = s.trades.filter(x => x !== n); say(s, `Trato cerrado entre ${f.name} y ${p.name}.`); emit(s, {k:'deal', p:f.id, to:p.id, give:n.give, get:n.get, giveCash:n.giveCash, getCash:n.getCash, givePardon:n.givePardon, getPardon:n.getPardon}); break; }
    case 'reject': { const n = s.trades.find(x => x.id === a.id && (x.to === id || x.from === id)); if (!n) no('Ese trato ya no existe.');
      s.trades = s.trades.filter(x => x !== n); say(s, n.to === id ? `${p.name} rechaza el trato.` : `${p.name} retira su trato.`); break; }
    case 'bankrupt': { const d = s.debts.find(x => x.from === id); if (!d) no('No tienes deudas.');
      if (liquidez(s, p) >= d.amt) no('Aún puedes pagar vendiendo mejoras o pausando juegos.'); quiebra(s, p, d.to && P(s, d.to)); break; }
    case 'resign': abandona(s, p); break;
    default: no('Acción desconocida.');
  }
  if (s.phase === 'play') pump(s, now);
}
function tick(s, now = Date.now(), conectado) {
  if (s.phase !== 'play') return false; reloj = now;
  for (const p of s.players) p.cartas ??= [];
  if (MJ.tick(s, now, conectado)) { pump(s, now); return true; }
  if (!s.auction || now < s.auction.end) return false;
  cerrarSubasta(s); pump(s, now); return true;
}
// Lo que ve cada jugador: las cartas secretas de los demás y los secretos de los minijuegos no salen del servidor
function vista(s, me, now = Date.now()) {
  const {decks, secretas, ...v} = s, tapa = o => { if (!o.sec) return o; const {sec, ...q} = o; return o.p === me ? {...q, sec:1} : {...q, sec:1, x:'Carta secreta', e:'solo la ve quien la ha robado'}; };
  if (s.phase !== 'lobby') {
    v.events = s.events.map(tapa); v.players = s.players.map(p => ({...p, cartas:p.id === me ? (p.cartas || []).map(clase) : undefined, ncartas:(p.cartas || []).length, movs:p.id === me ? p.movs : undefined, st:undefined, m:{mini:p.st?.mini || 0, traidor:p.st?.traidor || 0, hater:p.st?.hater || 0}, antes:undefined, resc:p.id === me && !p.out ? PT.rescatables(s, p) : undefined, ultimo:s.phase === 'play' && !p.out && PT.vaUltimo(s, p), reto:p.id === me && !!p.hater && PT.vuelta(s, p) && s.ronda - p.hater.desde >= PT.HATER.duelo, vuelve:!!p.hater && PT.vuelta(s, p)}));
    v.mult = PT.mult(s); v.stock = stock(s); v.liq = Object.fromEntries(s.players.map(p => [p.id, liquidez(s, p)]));
    if (s.card) { const {t, id, ...c} = s.card; v.card = {...tapa(c), left:Math.max(0, t - Date.now())}; }
    if (s.stage === 'buy') { v.precio = precio(s, cur(s).pos); }
    
    if (s.auction) v.auction = {...s.auction, left:Math.max(0, s.auction.end - Date.now())};
    v.mini = MJ.vista(s, me, now);
  }
  return v;
}
module.exports = {nueva, prever, actuar, tick, vista, liquidez, _rng:f => { rnd = f; }};
