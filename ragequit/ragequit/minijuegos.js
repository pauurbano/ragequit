// Los 8 minijuegos de la casilla de la ruleta. Aquí están los premios, los tiempos y las reglas.
'use strict';
const LISTA = ['rabia', 'cofre', 'solitario', 'traicion', 'bomba', 'caja', 'subasta', 'minoria'];
const NOMBRE = {rabia:'Aguanta la rabia', cofre:'El cofre trampa', solitario:'El número solitario', traicion:'Traición', bomba:'La bomba', caja:'La caja envenenada', subasta:'Subasta a ciegas', minoria:'La minoría'};
// Minijuegos de ronda: se juegan en la pantalla de cada uno con el mismo reto (semilla) y aquí solo se ordenan los resultados. Segundos que dura cada uno:
const DURA = {speedrun:25, bugs:40, punteria:26, borde:32, torre:35, hoyo:25, combo:26, laberinto:40, crono:20, ojo:18, semaforo:35, cirujano:35, cable:25, cuerda:40, topos:20, esqui:40, nave:40, escalada:25, drift:45, catapulta:40, triple:40, sniper:20, curling:35, impostor:40, hackeo:45, mochila:50};
const LISTA2 = Object.keys(DURA);
Object.assign(NOMBRE, {speedrun:'Speedrun', bugs:'Lluvia de bugs', punteria:'Puntería', borde:'Al borde', torre:'Torre de cajas', hoyo:'Hoyo en uno', combo:'Combo', laberinto:'Laberinto', crono:'Cronómetro ciego', ojo:'A ojo', semaforo:'Semáforo', cirujano:'Pulso de cirujano', cable:'Cortar el cable', cuerda:'Equilibrista', topos:'Topos', esqui:'Cuesta abajo', nave:'Nave en el túnel', escalada:'Escalada', drift:'Drift', catapulta:'Catapulta', triple:'Triple', sniper:'Francotirador', curling:'Curling', impostor:'El impostor', hackeo:'Hackeo', mochila:'Mochila'});
const GIRO = 6200, CUENTA = 3400, ELIGE = 15000, GRACIA = 300; // ms: ruleta, 3-2-1, tiempo para decidir y margen para la conexión
const COFRES = [150, 90, 60], TRAMPA = 50, SOLO = 100, MINORIA = 60, APUESTA = 25, POR_SEGUNDO = 5, EXPLOTA = 100, RABIA = 50, CAJA = [100, -50];
const PLATA = ['PC', 'PlayStation', 'Nintendo Switch'];
const premio = seg => Math.max(10, Math.round(10 * Math.exp(.25 * seg) / 5) * 5);

module.exports = ({rnd, vivos, P, owe, pasa, say, emit, seguir, no, PT, salta}) => {
  const nom = (s, id) => P(s, id).name, entre = (a, b) => a + rnd(b - a + 1);
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1);

  function abre(s, p) {
    s.stage = 'mini'; s.mini = {n:s.ev + 1, p:p.id, fase:'ruleta'}; emit(s, {k:'mini', p:p.id}); say(s, `${p.name} cae en la ruleta de minijuegos.`);
  }
  // Minijuego de la ronda: gira la ruleta quien va último. Los duelos van directos a la carta
  function ronda(s, p) { s.mini = {n:s.ev + 1, p:p.id, r:'ronda', fase:'ruleta'}; emit(s, {k:'mini', p:p.id, r:'ronda'}); say(s, `Fin de la ronda ${s.ronda}: ${p.name}, que va último, gira la ruleta.`); }
  function duelo(s, x) { s.stage = 'mini'; s.mini = {n:s.ev + 1, ...x, fase:'carta', k:LISTA2[rnd(LISTA2.length)]}; emit(s, {k:'mini', p:x.p, r:x.r}); }
  function gira(s, now) { const m = s.mini, l = m.r ? LISTA2 : LISTA; m.k = l[rnd(l.length)]; m.fase = 'gira'; m.giro = entre(-38, 38) / 100; m.t = now + GIRO; }
  function para(s) {
    const m = s.mini; say(s, `La ruleta elige: ${NOMBRE[m.k]}.`);
    m.fase = 'carta'; // la presentación sale siempre, hasta que quien ha caído pulse empezar
  }
  function empieza(s, now) {
    const m = s.mini, k = m.k; if (m.r) return void Object.assign(m, {fase:'juego', js:m.r === 'ronda' ? vivos(s).map(p => p.id) : [m.p, m.b], el:{}, va:{}, ini:now + 3800, sem:rnd(2 ** 31), manchas:[], env:now});
    Object.assign(m, {fase:'juego', js:vivos(s).map(p => p.id), el:{}, ini:now, fin:now + ELIGE});
    if (k === 'rabia') { m.ini = now + CUENTA; m.fin = null; m.boom = m.ini + entre(3000, 14000); }
    if (k === 'bomba') { m.ini = now + CUENTA; m.fin = null; m.boom = m.ini + entre(8000, 20000); m.h = m.js[rnd(m.js.length)]; m.desde = m.ini; m.gan = Object.fromEntries(m.js.map(id => [id, 0])); }
    if (k === 'traicion') m.sub = 'reta';
    if (k === 'caja') { m.sub = 'ofrece'; m.v = CAJA[rnd(2)]; m.fin += 5000; }
    if (k === 'subasta') { m.v = rnd(21) * 10; m.pista = Object.fromEntries(m.js.map(id => [id, rnd(2) ? [1, Math.max(0, m.v - 10 * entre(1, 8))] : [0, Math.min(200, m.v + 10 * entre(1, 8))]])); }
  }
  // banca: lo que gana o pierde cada uno con la banca. pagos: de un jugador a otro
  function cierra(s, r, banca = {}, pagos = []) {
    const m = s.mini, g = {...banca}; for (const x of pagos) { g[x.de] = (g[x.de] || 0) - x.amt; g[x.a] = (g[x.a] || 0) + x.amt; }
    s.mini = null; emit(s, {k:'minifin', m:m.n, j:m.k, js:m.js, g, r}); seguir(s);
    for (const [id, x] of Object.entries(banca)) if (x > 0) pasa(s, null, P(s, id), x, NOMBRE[m.k]);
    for (const [id, x] of Object.entries(banca)) if (x < 0) owe(s, P(s, id), null, -x, NOMBRE[m.k]);
    for (const [id, x] of Object.entries(g)) if (x < 0) PT.rabia(s, P(s, id), PT.RABIA.mini);
    for (const x of pagos) owe(s, P(s, x.de), P(s, x.a), x.amt, NOMBRE[m.k]);
  }
  const cobra = (m, now) => { m.gan[m.h] += Math.max(0, now - m.desde) * POR_SEGUNDO / 1000; m.desde = Math.max(m.desde, now); };

  // Se acaba el minijuego: porque todos han jugado o porque se ha agotado el tiempo
  const FIN = {
    rabia(s, m) {
      const banca = {}; for (const id of m.js) banca[id] = m.el[id] ?? -RABIA; const caen = m.js.filter(id => m.el[id] === undefined);
      say(s, caen.length ? `La rabia explota: ${lista(caen.map(id => nom(s, id)))} ${caen.length > 1 ? 'pierden' : 'pierde'} ${RABIA}.` : 'Todos se plantan antes de que explote la rabia.');
      cierra(s, {pl:m.el, tope:premio((m.boom - m.ini) / 1000)}, banca);
    },
    cofre(s, m) {
      const tr = m.el[m.p] ?? rnd(3), banca = {}, pagos = [], el = {}; for (const id of m.js) if (id !== m.p && m.el[id] !== undefined) el[id] = m.el[id];
      COFRES.forEach((v, i) => { const q = Object.keys(el).filter(id => el[id] === i); for (const id of q) if (i === tr) { pagos.push({de:id, a:m.p, amt:TRAMPA}); PT.cuenta(s, m.p, 'traidor'); } else banca[id] = Math.floor(v / q.length); });
      say(s, pagos.length ? `La trampa estaba en el cofre de ${COFRES[tr]}: ${lista(pagos.map(x => nom(s, x.de)))} ${pagos.length > 1 ? 'caen' : 'cae'}.` : `La trampa estaba en el cofre de ${COFRES[tr]} y no ha caído nadie.`);
      cierra(s, {tr, jefe:m.p, el}, banca, pagos);
    },
    solitario(s, m) {
      let win = null; for (let i = 0; i < 6 && !win; i++) { const q = m.js.filter(id => m.el[id] === i); if (q.length === 1) win = q[0]; }
      say(s, win ? `${nom(s, win)} gana ${SOLO} con el ${m.el[win] + 1}, el más bajo sin repetir.` : 'Nadie tiene un número sin repetir.');
      cierra(s, {el:m.el, win}, win ? {[win]:SOLO} : {});
    },
    traicion(s, m) {
      if (m.sub === 'reta') { const l = m.js.filter(id => id !== m.p); return reta(s, m, l[rnd(l.length)]); }
      const a = m.p, b = m.b, x = m.el[a] || 0, y = m.el[b] || 0, res = x && y ? 2 : x || y ? 1 : 0, banca = res === 2 ? {[a]:-50, [b]:-50} : res === 0 ? {[a]:75, [b]:75} : {[x ? a : b]:150}, ap = {};
      for (const id of m.js) if (id !== a && id !== b && m.el[id] !== undefined) { ap[id] = m.el[id]; if (ap[id] === res) banca[id] = APUESTA; }
      say(s, res === 2 ? `${nom(s, a)} y ${nom(s, b)} se roban a la vez: pierden 50 cada uno.` : res === 0 ? `${nom(s, a)} y ${nom(s, b)} comparten: 75 para cada uno.` : `${nom(s, x ? a : b)} traiciona a ${nom(s, x ? b : a)} y se lleva 150.`);
      if (res === 1) { PT.cuenta(s, x ? a : b, 'traidor'); PT.rabia(s, P(s, x ? b : a), PT.RABIA.ataque); }
      cierra(s, {a, b, da:x, db:y, res, ap}, banca);
    },
    bomba(s, m, now) {
      cobra(m, now); const o = m.js.filter(id => id !== m.h), x = Math.floor(EXPLOTA / o.length), gan = Object.fromEntries(m.js.map(id => [id, Math.floor(m.gan[id])]));
      say(s, `La bomba le explota a ${nom(s, m.h)}, que paga ${x} a cada rival.`); cierra(s, {h:m.h, gan, x}, {...gan}, o.map(a => ({de:m.h, a, amt:x})));
    },
    caja(s, m) {
      if (m.sub === 'ofrece') { const l = m.js.filter(id => id !== m.p); return ofrece(s, m, l[rnd(l.length)], m.v > 0); }
      const si = !!m.el[m.b], id = si ? m.b : m.p; say(s, `${nom(s, m.b)} ${si ? 'acepta' : 'rechaza'} la caja de ${nom(s, m.p)}: ${nom(s, id)} ${m.v > 0 ? 'gana' : 'pierde'} ${Math.abs(m.v)}.`);
      cierra(s, {a:m.p, b:m.b, v:m.v, dice:m.dice, si}, {[id]:m.v});
    },
    subasta(s, m) {
      const q = Object.fromEntries(m.js.map(id => [id, Math.min(m.el[id] || 0, Math.floor(P(s, id).cash / 10) * 10)])), mx = Math.max(...Object.values(q)), l = mx ? m.js.filter(id => q[id] === mx) : [], win = l.length ? l[rnd(l.length)] : null;
      say(s, win ? `${nom(s, win)} paga ${mx} por una loot box que vale ${m.v}.` : `Nadie puja por la loot box, que valía ${m.v}.`); cierra(s, {v:m.v, q, win, mx, emp:l.length > 1}, win ? {[win]:m.v - mx} : {});
    },
    minoria(s, m) {
      const t = PLATA.map((_, i) => m.js.filter(id => m.el[id] === i).length), v = t.filter(Boolean), mn = Math.min(...v), hay = v.length > 1 && v.some(x => x > mn), gana = hay ? [0, 1, 2].filter(i => t[i] === mn) : [], banca = {};
      for (const id of m.js) if (gana.includes(m.el[id])) banca[id] = MINORIA;
      say(s, hay ? `La minoría estaba en ${lista(gana.map(i => PLATA[i]))}: ${lista(Object.keys(banca).map(id => nom(s, id)))} ${Object.keys(banca).length > 1 ? 'ganan' : 'gana'} ${MINORIA}.` : 'No hay ninguna minoría: no gana nadie.');
      cierra(s, {el:m.el, gana}, banca);
    }
  };
  const acaba = (s, now) => s.mini.r ? ordena(s) : FIN[s.mini.k](s, s.mini, now);
  function ordena(s) { const m = s.mini, l = m.js.map(id => ({id, v:m.el[id] ?? m.va[id] ?? null})); for (const x of l) x.pos = 1 + l.filter(y => (y.v ?? -Infinity) > (x.v ?? -Infinity)).length; l.sort((a, b) => a.pos - b.pos); s.mini = null; PT.resuelto(s, m, l); }
  function reta(s, m, b, now) { Object.assign(m, {b, sub:'decide', el:{}, fin:(now ?? m.fin) + ELIGE}); }
  function ofrece(s, m, b, dice, now) { Object.assign(m, {b, dice, sub:'decide', el:{}, fin:(now ?? m.fin) + ELIGE}); }
  // Quién tiene que decidir algo en este momento
  const toca = m => m.k === 'traicion' && m.sub === 'reta' || m.k === 'caja' && m.sub === 'ofrece' ? [m.p] : m.k === 'caja' ? [m.b] : m.js;
  const completo = m => toca(m).every(id => m.el[id] !== undefined);

  function accion(s, p, a, now) {
    const m = s.mini; if (!m) no('El minijuego ya ha terminado.');
    if (a.x === 'gira') { if (m.fase !== 'ruleta') no('La ruleta ya ha girado.'); if (p.id !== m.p) no('La gira quien ha caído en la casilla.'); return gira(s, now); }
    if (a.x === 'empieza') { if (m.fase !== 'carta') no('Ahora no toca empezar.'); if (p.id !== m.p) no('Lo empieza quien ha caído en la casilla.'); return empieza(s, now); }
    if (m.r) {
      if (m.fase !== 'juego' || !m.js.includes(p.id)) no('Ahora no te toca jugar.'); if (now < m.ini) no('Aún no ha empezado.'); if (m.el[p.id] !== undefined) no('Ya has terminado.');
      if (!Number.isFinite(a.v) || Math.abs(a.v) > 1e7) no('Resultado no válido.'); const v = Math.round(a.v * 1000) / 1000; m.va[p.id] = v; m.sucio = true; if (a.x === 'fin') { m.el[p.id] = v; if (completo(m)) acaba(s, now); } else if (a.x !== 'va') no('Acción desconocida.'); return;
    }
    if (a.x !== 'juega' || m.fase !== 'juego') no('Ahora no se puede jugar.'); if (now < m.ini) no('Aún no ha empezado.'); if (!toca(m).includes(p.id)) no('Ahora no te toca.');
    if (m.fin && now > m.fin + GRACIA) no('Se ha acabado el tiempo.');
    const rival = id => m.js.includes(id) && id !== p.id ? id : no('Elige a otro jugador.');
    if (m.k === 'bomba') { if (m.h !== p.id) no('No tienes la bomba.'); const b = rival(a.a); cobra(m, now); m.h = b; m.desde = now; return; }
    if (m.el[p.id] !== undefined) no('Ya has elegido.');
    if (m.k === 'rabia') { if (now >= m.boom) return acaba(s, now); m.el[p.id] = premio((now - m.ini) / 1000); }
    else if (m.k === 'traicion' && m.sub === 'reta') return reta(s, m, rival(a.a), now);
    else if (m.k === 'caja' && m.sub === 'ofrece') return ofrece(s, m, rival(a.a), !!a.v, now);
    else if (m.k === 'subasta') { if (!Number.isInteger(a.v) || a.v < 0 || a.v > 200 || a.v % 10) no('Esa puja no vale.'); if (a.v > p.cash) no('No tienes tanto dinero.'); m.el[p.id] = a.v; }
    else { const n = {cofre:3, solitario:6, minoria:3, caja:2, traicion:p.id === m.p || p.id === m.b ? 2 : 3}[m.k]; if (!Number.isInteger(a.v) || a.v < 0 || a.v >= n) no('Esa opción no existe.'); m.el[p.id] = a.v; }
    if (completo(m)) acaba(s, now);
  }
  // Un jugador se va a mitad del minijuego (si era su turno, el turno pasa y el minijuego se cierra solo)
  function sale(s, id, now) {
    const m = s.mini; if (!m) return;
    if (m.r) { // si se va alguien del duelo, gana el otro por incomparecencia; en la ronda se sigue sin él
      if (m.r !== 'ronda') { if (![m.p, m.b].includes(id)) return; s.mini = null; emit(s, {k:'minifin', m:m.n, j:m.k, js:[m.p, m.b], g:{}, r:{nada:1}}); s.stage = m.antes || 'end'; if (m.r === 'duelo') { seguir(s); if (s.players[s.turn].out) salta(s); } return; }
      if (m.fase !== 'juego') { if (m.p === id) m.p = vivos(s)[0].id; return; } m.js = m.js.filter(x => x !== id); delete m.el[id]; delete m.va[id]; if (completo(m)) acaba(s, now); return;
    }
    if (m.fase !== 'juego') return; m.js = m.js.filter(x => x !== id); delete m.el[id];
    if (id === m.b) return cierra(s, {nada:1}); if (m.k === 'bomba') { delete m.gan[id]; if (m.h === id) { m.h = m.js[rnd(m.js.length)]; m.desde = Math.max(now, m.ini); } return; }
    if (completo(m)) acaba(s, now);
  }
  function tick(s, now, conectado = () => true) {
    const m = s.mini; if (!m) return false;
    if (m.fase === 'gira') { if (now < m.t) return false; para(s); return true; }
    if (m.fase !== 'juego') { if (conectado(m.p)) return false; m.fase === 'ruleta' ? gira(s, now) : empieza(s, now); return true; } // solo si quien debe pulsar se ha caído
    if (m.r) { if (now > m.ini + DURA[m.k] * 1000 + 7000) { acaba(s, now); return true; } if (m.sucio && now - m.env > 1000) { m.sucio = false; m.env = now; return true; } return false; }
    if (m.k === 'rabia' ? now >= m.boom : m.k === 'bomba' ? now >= m.boom && (now - m.desde > 900 || now > m.boom + 6000) : now > m.fin + GRACIA) { acaba(s, now); return true; }
    return false;
  }
  // Lo que puede ver cada jugador: ni la mecha, ni el valor de la caja, ni lo que eligen los demás
  function vista(s, me, now) {
    const m = s.mini; if (!m) return null; const v = {n:m.n, p:m.p, fase:m.fase, k:m.k, giro:m.giro, sub:m.sub, b:m.b, js:m.js};
    if (m.r) Object.assign(v, {r:m.r, i:m.i, amt:m.amt, dura:DURA[m.k]}); if (m.t) v.t = m.t - now; if (m.fase !== 'juego') return v;
    if (m.r) return Object.assign(v, {ini:m.ini - now, sem:m.sem, va:m.va, hecho:Object.keys(m.el), manchas:m.manchas, toca:m.js});
    v.ini = m.ini - now; if (m.fin) v.fin = m.fin - now; v.toca = toca(m); v.hecho = Object.keys(m.el); v.mia = m.el[me];
    if (m.k === 'rabia') v.pl = m.el;
    if (m.k === 'bomba') Object.assign(v, {h:m.h, gan:m.gan, desde:m.desde - now});
    if (m.k === 'caja') { if (me === m.p) v.v = m.v; if (m.sub === 'decide') v.dice = m.dice; }
    if (m.k === 'subasta') v.pista = m.pista[me];
    return v;
  }
  return {abre, ronda, duelo, accion, tick, vista, sale, nombre:k => NOMBRE[k]};
};
module.exports.LISTA = LISTA; module.exports.LISTA2 = LISTA2;
