// Lo que convierte la partida en un party game: rondas, rabia, haters, duelos y copas. Todos los números para ajustar están aquí arriba.
'use strict';
const RONDAS = 15, FINAL = 14, SUBE = [6, 11]; // rondas de la partida, desde cuál ya no se vuelve del público y en cuáles sube todo (x2 y x3)
const RABIA = {alquiler:10, caro:25, desde:200, mini:10, ultimoMini:20, ataque:20, baneo:15, ultimo:10};
const PREMIOS = [200, 100, 50];
const HATER = {vuelve:3, tomate:2, apuesta:2, pacto:1, dinero:300, rabia:50, duelo:2}, DUELOS = 2;
const SECRETAS = [
  ['baneos', 'Carne de baneo', 'Más veces en el baneo'], ['alq', 'Mecenas', 'Más alquiler pagado'], ['rabia', 'Teclado roto', 'Más poderes de rabia usados'], ['compras', 'Dedo fácil', 'Más propiedades compradas'],
  ['pasos', 'Nómada', 'Más casillas recorridas'], ['ultimo', 'Farolillo rojo', 'Más rondas acabadas en último lugar'], ['peor', 'Manco oficial', 'Más veces último en un minijuego']];

module.exports = H => {
  const {rnd, vivos, P, owe, din, pasa, say, emit, no, own, grupo, completo, cur, shuffle} = H;
  const mult = s => 1 + SUBE.filter(r => s.ronda >= r).length, libre = s => !s.debts.length && !s.auction && !s.queue.length && !s.card && !s.mini && ['roll', 'end'].includes(s.stage);
  const patrimonio = (s, p) => { let c = p.cash; for (const [i, o] of Object.entries(s.props)) if (o.owner === p.id) c += s.board[i].price * (o.mort ? .5 : 1) + o.lvl * (s.board[i].up || 0); return c; };
  const orden = s => vivos(s).map(p => [patrimonio(s, p), p]).sort((a, b) => b[0] - a[0]);
  const lider = s => orden(s)[0][1], ultimo = s => orden(s).at(-1)[1], vaUltimo = (s, p) => { const l = orden(s); return l.length > 1 && l.at(-1)[1] === p && l.at(-1)[0] < l.at(-2)[0]; };
  const cuenta = (s, id, k, n = 1) => { const p = P(s, id); if (p) p.st[k] = (p.st[k] || 0) + n; };
  function rabia(s, p, n) { if (!p || p.out || p.rabia >= 100) return; p.rabia = Math.min(100, p.rabia + n); if (p.rabia === 100) { say(s, `${p.name} tiene la rabia al máximo.`); emit(s, {k:'furia', p:p.id}); } }
  function prepara(s) {
    for (const p of s.players) Object.assign(p, {rabia:0, st:{}, hater:null, vuelto:false, fuera:false, antes:[], rescate:false, duelos:0, nopago:false, sinTirar:false, volcado:false, tomate:null, pacto:null});
    Object.assign(s, {ronda:1, rondas:RONDAS, secretas:shuffle(SECRETAS.map((_, i) => i)), final:null, culpa:null, duelo:null, tira:null});
  }
  /* Poderes de rabia */
  function poder(s, p, a) {
    if (p.rabia < 100) no('Tu rabia aún no ha llegado al máximo.'); if (!libre(s)) no('Espera a que se resuelva la jugada.');
    const v = ['mando', 'robo'].includes(a.x) ? P(s, a.to) : null; if (['mando', 'robo'].includes(a.x) && (!v || v === p || v.out)) no('Elige a otro jugador.');
    if (a.x === 'nopago') { if (p.nopago) no('Ya lo tienes activado.'); }
    else if (a.x === 'mando') { if (v.sinTirar) no(`${v.name} ya va a perder su tirada.`); }
    else if (a.x === 'robo') { if (!v.cartas.length) no(`${v.name} no tiene cartas secretas.`); if (p.cartas.length >= 2) no('Ya llevas dos cartas secretas: usa una antes.'); }
    else if (a.x === 'volcar') { if (p.volcado) no('Solo puedes volcar la mesa una vez por partida.'); }
    else no('Ese poder no existe.');
    p.rabia = 0; cuenta(s, p.id, 'rabia'); emit(s, {k:'poder', p:p.id, to:v ? v.id : null, x:a.x});
    if (v && H.suelta(s, v, 'escudo')) { emit(s, {k:'nada', x:`${v.name} tenía un escudo`}); return say(s, `${p.name} suelta su rabia contra ${v.name}, pero tenía un escudo antitrampas.`); }
    if (a.x === 'nopago') { p.nopago = true; say(s, `${p.name} no piensa pagar el próximo alquiler.`); }
    if (a.x === 'mando') { v.sinTirar = true; cuenta(s, p.id, 'traidor'); rabia(s, v, RABIA.ataque); say(s, `${p.name} le rompe el mando a ${v.name}: pierde su próximo turno.`); }
    if (a.x === 'robo') { p.cartas.push(v.cartas.splice(rnd(v.cartas.length), 1)[0]); cuenta(s, p.id, 'traidor'); rabia(s, v, RABIA.ataque); say(s, `${p.name} le roba una carta secreta a ${v.name}.`); }
    if (a.x === 'volcar') { p.volcado = true; const m = vivos(s).filter(q => !q.ban).map(q => ({p:q.id, to:rnd(s.tam)})); for (const x of m) P(s, x.p).pos = x.to; say(s, `${p.name} vuelca la mesa: las fichas acaban en cualquier sitio.`); emit(s, {k:'servidor', m, vuelco:1}); }
  }
  /* Haters */
  const puede = (s, h) => h.hater && !h.fuera, activo = s => s.players.filter(p => puede(s, p));
  const vuelta = (s, h) => !h.vuelto && s.ronda < FINAL;
  function punto(s, h, n, x) { if (!h?.hater) return; h.hater.pts += n; cuenta(s, h.id, 'hater', n); say(s, `${h.name} gana ${n} ${n > 1 ? 'puntos' : 'punto'} de hater: ${x}.`); emit(s, {k:'hater', p:h.id, n, x}); }
  function hater(s, h, a) {
    if (!puede(s, h)) no('No estás entre los haters.'); const m = s.mini;
    if (a.x === 'mancha') { if (!m?.r || m.fase !== 'juego') no('Ahora no hay a quién manchar.'); m.manchas ??= []; if (m.js.includes(h.id) || m.manchas.some(x => x.h === h.id)) no('Ya has lanzado tu tomate.'); if (!m.js.includes(a.to)) no('Elige a alguien que esté jugando.'); m.manchas.push({h:h.id, to:a.to}); return; }
    if (a.x === 'reto') {
      if (!vuelta(s, h)) no('Ya no puedes volver a la mesa.'); if (s.ronda - h.hater.desde < HATER.duelo) no('Aún no puedes retar al líder.'); if (!libre(s)) no('Espera a que se resuelva la jugada.');
      const b = lider(s); say(s, `${h.name} reta a ${b.name} para volver a la mesa.`); return H.MJ().duelo(s, {r:'regreso', p:h.id, b:b.id, antes:s.stage});
    }
    if (h.hater.hecho === s.ronda) no('Ya has hecho tu jugada de esta ronda.'); const v = P(s, a.to); if (!v || v.out) no('Elige a alguien que siga en la mesa.');
    if (a.x === 'tomate') { if (v.tomate) no(`${v.name} ya lleva un tomate encima.`); v.tomate = h.id; say(s, `${h.name} le tira un tomate a ${v.name}: restará 2 a su próxima tirada.`); emit(s, {k:'tomate', p:h.id, to:v.id}); }
    else if (a.x === 'apuesta') { if (m?.r === 'ronda' && m.fase === 'juego') no('El minijuego ya ha empezado.'); h.hater.ap = v.id; say(s, `${h.name} apuesta por ${v.name} en el minijuego de la ronda.`); }
    else if (a.x === 'pacto') { if (h.hater.ult === v.id) no('No puedes pactar dos veces seguidas con la misma persona.'); if (v.pacto) no(`${v.name} ya tiene un pacto.`); v.pacto = h.id; h.hater.ult = v.id; say(s, `${h.name} le ofrece un pacto a ${v.name}.`); emit(s, {k:'pacto', p:h.id, to:v.id}); }
    else no('Esa jugada no existe.'); h.hater.hecho = s.ronda;
  }
  function regresa(s, h) {
    Object.assign(h, {out:false, hater:null, vuelto:true, cash:0, pos:0, ban:0, rabia:HATER.rabia, duelos:0, rescate:true}); din(h, HATER.dinero, 'volver a la mesa');
    say(s, `¡${h.name} vuelve a la mesa con ${HATER.dinero}!`); emit(s, {k:'vuelve', p:h.id});
  }
  const rescatables = (s, p) => p.rescate ? p.antes.filter(i => own(s, i).owner !== p.id && !grupo(s, i).some(j => own(s, j).lvl) && !(own(s, i).owner && s.board[i].t === 'P' && completo(s, i))) : [];
  function rescata(s, p, i) {
    if (!libre(s)) no('Espera a que se resuelva la jugada.'); if (!rescatables(s, p).includes(i)) no('Esa propiedad no se puede rescatar.');
    const o = own(s, i), d = o.owner && P(s, o.owner), t = s.board[i]; o.owner = p.id; o.mort = false; delete o.ddos; p.rescate = false; say(s, `${p.name} rescata ${t.name}${d ? ` y la banca le paga ${t.price} a ${d.name}` : ''}.`);
    s.trades = s.trades.filter(x => ![...x.give, ...x.get].includes(i)); emit(s, {k:'rescate', p:p.id, i}); if (d) pasa(s, null, d, t.price, 'rescate de ' + t.name);
  }
  /* Duelo por una propiedad */
  const hayDuelo = (s, p, i) => { const o = own(s, i); return p.duelos < DUELOS && (p.vuelto || vaUltimo(s, p)) && !grupo(s, i).some(j => own(s, j).lvl) && !(s.board[i].t === 'P' && completo(s, i)) && !P(s, o.owner).out; };
  /* Fin del minijuego de ronda o de un duelo. pos: [{id, v, pos}] del primero al último */
  function resuelto(s, m, pos) {
    const g = {}, peor = Math.max(...pos.map(x => x.pos)), igual = pos.every(x => x.pos === 1), k = mult(s);
    if (m.r === 'ronda') for (const x of pos) { if (x.v !== null && !(x.pos === peor && !igual)) g[x.id] = (PREMIOS[x.pos - 1] || 0) * k; if (x.pos === 1 && x.v !== null) cuenta(s, x.id, 'mini'); if (x.pos === peor && !igual) cuenta(s, x.id, 'peor'); }
    const gana = m.r !== 'ronda' && pos.find(x => x.id === m.p)?.pos === 1 && pos.length > 1 && pos.find(x => x.id === m.b).pos > 1; emit(s, {k:'minifin', m:m.n, j:m.k, js:m.js, g, r:{r:m.r, ro:s.ronda, pos, gana, i:m.i, amt:m.amt, p:m.p, b:m.b}});
    if (m.r === 'ronda') {
      say(s, `${H.nombre(m.k)}: ${pos.map(x => `${x.pos}.º ${P(s, x.id).name}`).join(', ')}.`); for (const [id, x] of Object.entries(g)) if (x) pasa(s, null, P(s, id), x, H.nombre(m.k));
      if (!igual) for (const x of pos) if (x.pos === peor) rabia(s, P(s, x.id), RABIA.ultimoMini);
      for (const h of activo(s)) if (h.hater.ap) { if (pos.some(x => x.id === h.hater.ap && x.pos === 1 && x.v !== null)) punto(s, h, HATER.apuesta, 'acierta su apuesta'); h.hater.ap = null; }
      return acabaRonda(s);
    }
    const p = P(s, m.p), b = P(s, m.b);
    if (m.r === 'regreso') { s.stage = m.antes; if (gana) regresa(s, p); else { p.hater.desde = s.ronda - 1; say(s, `${p.name} pierde el duelo de regreso contra ${b.name}.`); } return; }
    H.seguir(s); const t = s.board[m.i];
    if (gana) { own(s, m.i).owner = p.id; s.trades = s.trades.filter(x => ![...x.give, ...x.get].includes(m.i)); cuenta(s, p.id, 'traidor'); rabia(s, b, RABIA.ataque); say(s, `${p.name} gana el duelo y le quita ${t.name} a ${b.name}.`); emit(s, {k:'deal', p:b.id, to:p.id, give:[m.i], get:[], sello:'Duelo ganado'}); }
    else { say(s, `${p.name} pierde el duelo por ${t.name}: paga el doble.`); H.renta(s, p, m.i, m.amt * 2, 1); }
  }
  /* Rondas */
  const abreRonda = s => { const p = ultimo(s); s.stage = 'mini'; H.MJ().ronda(s, p); };
  function acabaRonda(s) {
    const u = ultimo(s); if (vivos(s).length > 1) { cuenta(s, u.id, 'ultimo'); rabia(s, u, RABIA.ultimo); }
    if (s.ronda >= RONDAS) return final(s); s.ronda++;
    for (const h of activo(s)) if (h.hater.pts >= HATER.vuelve && vuelta(s, h)) regresa(s, h);
    say(s, `Ronda ${s.ronda} de ${RONDAS}${SUBE.includes(s.ronda) ? `: desde ahora, alquileres y premios x${mult(s)}` : ''}.`); emit(s, {k:'ronda', x:s.ronda, sube:SUBE.includes(s.ronda) ? mult(s) : 0, ultima:s.ronda === RONDAS});
    let t = s.ini; while (s.players[t].out) t = (t + 1) % s.players.length; H.turno(s, t);
  }
  /* Copas */
  function final(s) {
    const js = s.players.filter(p => !p.fuera), pat = Object.fromEntries(js.map(p => [p.id, p.out ? 0 : patrimonio(s, p)])), props = p => Object.entries(s.props).filter(([, o]) => o.owner === p.id);
    const col = p => { const g = new Set(props(p).filter(([i]) => s.board[i].t === 'P' && completo(s, +i)).map(([i]) => s.board[i].g)); return g.size; }, hayCol = js.some(p => col(p) > 0), st = k => p => p.st[k] || 0, copas = [];
    const da = (id, n, d, v, f, sec, min = 1) => { const mx = Math.max(...js.map(f)), gan = mx >= min ? js.filter(p => f(p) === mx).map(p => p.id) : []; copas.push({id, n, d, v, sec:!!sec, gan, val:mx}); };
    da('magnate', 'Magnate', 'Más dinero y propiedades', 2, p => pat[p.id]); hayCol ? da('color', 'Coleccionista', 'Más colores completos', 1, col) : da('color', 'Coleccionista', 'Más propiedades: nadie ha completado un color', 1, p => props(p).length);
    da('rey', 'Rey del minijuego', 'Más minijuegos de ronda ganados', 2, st('mini')); da('traidor', 'Traidor', 'Más ataques y traiciones', 1, st('traidor')); da('hater', 'Hater', 'Más puntos desde el público', 1, st('hater'));
    const sec = s.secretas.filter(i => js.some(p => st(SECRETAS[i][0])(p) > 0)).slice(0, 2); for (const i of sec) da('s' + i, SECRETAS[i][1], SECRETAS[i][2], 1, st(SECRETAS[i][0]), true);
    const tabla = js.map(p => ({id:p.id, c:copas.reduce((t, c) => t + (c.gan.includes(p.id) ? c.v : 0), 0), mini:p.st.mini || 0, pat:pat[p.id]})).sort((a, b) => b.c - a.c || b.mini - a.mini || b.pat - a.pat);
    Object.assign(s, {final:{copas, tabla}, winner:tabla[0].id, phase:'over', auction:null, mini:null, queue:[], debts:[], card:null}); say(s, `¡${P(s, s.winner).name} gana la partida con ${tabla[0].c} ${tabla[0].c === 1 ? 'copa' : 'copas'}!`); emit(s, {k:'final'});
  }
  return {prepara, mult, rabia, cuenta, poder, hater, punto, rescata, rescatables, hayDuelo, resuelto, abreRonda, final, vaUltimo, patrimonio, puede, vuelta, RABIA, HATER, libre};
};
