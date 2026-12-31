'use strict';
/* Minijuegos: ruleta, carta de presentación, las 8 pantallas y sus resultados. Las reglas están en el servidor (minijuegos.js) */
const MD = document.getElementById('mini'), ORDEN = ['rabia', 'cofre', 'solitario', 'traicion', 'bomba', 'caja', 'subasta', 'minoria'], PLATAS = ['PC', 'PlayStation', 'Nintendo Switch'], COFRE = [150, 90, 60];
const MJ = {
  rabia:{n:'Aguanta la rabia', r:'Plántate antes de que la barra explote.', p:['La rabia sube y el premio crece con ella, cada vez más deprisa.', 'Cada uno se planta cuando quiere y se asegura lo que marque.', 'Explota en un momento secreto, entre los 3 y los 14 segundos.'], g:'Quien siga dentro cuando explote pierde 50'},
  cofre:{n:'El cofre trampa', r:'Uno de los tres cofres tiene una trampa.', p:['Quien ha caído en la casilla esconde la trampa en un cofre.', 'Los demás eligen cofre en secreto: 150, 90 o 60.', 'Si varios elegís el mismo, os repartís el premio.'], g:'Quien cae en la trampa paga 50 a quien la escondió'},
  solitario:{n:'El número solitario', r:'Gana el número más bajo que no repita nadie.', p:['Cada uno elige en secreto un número del 1 al 6.', 'Los números repetidos quedan eliminados.', 'De los que quedan, gana el más bajo.'], g:'El ganador se lleva 100'},
  traicion:{n:'Traición', r:'Dos jugadores: compartir o robar.', p:['Quien ha caído en la casilla reta a un rival, con 150 en juego.', 'Los dos deciden en secreto. Si comparten, 75 cada uno. Si solo roba uno, se lleva los 150.', 'Los demás apuestan qué va a pasar y ganan 25 si aciertan.'], g:'Si roban los dos, pierden 50 cada uno'},
  bomba:{n:'La bomba', r:'Que no te explote en las manos.', p:['Mientras tengas la bomba ganas 5 por segundo.', 'Pásasela a quien quieras tocando su ficha.', 'La mecha es secreta: dura entre 8 y 20 segundos.'], g:'A quien le explote paga 100, a repartir entre los demás'},
  caja:{n:'La caja envenenada', r:'¿Te crees lo que te cuentan?', p:['Quien ha caído en la casilla mira la caja: lleva +100 o −50.', 'Se la ofrece a un rival y le dice lo que quiera, verdad o mentira.', 'El rival la acepta o la rechaza.'], g:'Si la rechaza, se la queda quien la ofreció'},
  subasta:{n:'Subasta a ciegas', r:'Puja sin saber cuánto vale.', p:['Sale una loot box que vale entre 0 y 200.', 'Cada uno recibe una pista distinta y puja en secreto.', 'La puja más alta paga y se la lleva.'], g:'Solo paga quien gana la subasta'},
  minoria:{n:'La minoría', r:'Elige lo que creas que elegirán menos.', p:['PC, PlayStation o Nintendo Switch: elegís en secreto.', 'Ganan los grupos más pequeños. Si empatan dos, ganan los dos.', 'Una plataforma que no elige nadie no cuenta.'], g:'60 para cada uno de la minoría. Si todos los grupos son iguales, nada'}};
let mi = null, mK = '', mT = {}, mFin = false, mMia, mRival, mAF = 0, mSalta = null, mGiro = null, mPaso = 0;
const Q$ = s => MD.querySelector(s), QQ = s => [...MD.querySelectorAll(s)], seg = t => (t - Date.now()) / 1000, premioR = t => Math.max(10, Math.round(10 * Math.exp(.25 * t) / 5) * 5);
const signo = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0', nomJ = id => id === me ? 'Tú' : esc(J(id)?.name || ''), pon1 = (s, t) => { const e = Q$(s); if (e && e.textContent !== t) e.textContent = t; };
const caras = ids => `<span class="caras">${ids.map(id => `<span title="${esc(J(id).name)}">${fig(J(id).piece)}</span>`).join('')}</span>`;
const jugaM = a => act({type:'mini', x:'juega', ...a});
MD.addEventListener('cancel', e => e.preventDefault()); MD.addEventListener('close', () => { if (st?.mini && !mFin && st.phase === 'play') { mK = ''; mini(); } });

/* Dibujos propios: cofre y bomba */
const dCofre = (ab, trampa) => `<svg viewBox="0 0 160 130" aria-hidden="true"><ellipse cx="80" cy="120" rx="66" ry="8" fill="#0006"/>${ab ? `<path d="M22 50L34 12h92l12 38z" fill="#23272a" stroke="#d9c092" stroke-width="3"/><path d="M32 50l8-28h80l8 28z" fill="#0c0d0e"/><path d="M34 60q46-34 92 0z" fill="${trampa ? '#a8483a' : '#d9c092'}"/>${trampa ? '' : '<circle cx="62" cy="50" r="8" fill="#fff3d0"/><circle cx="84" cy="44" r="9" fill="#efdcb5"/><circle cx="103" cy="51" r="7" fill="#fff3d0"/>'}` : '<path d="M20 58V44q0-30 30-30h60q30 0 30 30v14z" fill="#23272a" stroke="#d9c092" stroke-width="3"/><path d="M44 15v43M116 15v43" stroke="#d9c092" stroke-width="7"/>'}<path d="M18 58h124v52q0 8-8 8H26q-8 0-8-8z" fill="${trampa ? '#4a2520' : '#17342b'}" stroke="#d9c092" stroke-width="3"/><path d="M44 58v60M116 58v60" stroke="#d9c092" stroke-width="7"/><rect x="66" y="50" width="28" height="30" rx="5" fill="#d9c092"/><circle cx="80" cy="62" r="4.500" fill="#17191a"/><path d="M80 62v10" stroke="#17191a" stroke-width="4"/></svg>`;
const dBomba = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M62 26q10-16 24-8" fill="none" stroke="#d9c092" stroke-width="5" stroke-linecap="round"/><g class="chispa"><path d="M88 6l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff3d0"/></g><rect x="50" y="22" width="20" height="14" rx="3" transform="rotate(32 60 29)" fill="#3a3f43"/><circle cx="46" cy="60" r="33" fill="#141617" stroke="#d9c092" stroke-width="2.500"/><path d="M26 50q6-14 20-16" fill="none" stroke="#fff6" stroke-width="5" stroke-linecap="round"/></svg>`;

/* Ruleta */
const ordenM = m => m.r ? ORDEN2 : ORDEN, LADO = 360 / ORDEN.length;
function dRuleta() {
  const p = (a, r) => [300 + r * Math.sin(a * Math.PI / 180), 300 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(2)).join(' ');
  return `<svg viewBox="0 0 600 600">${ORDEN.map((k, i) => { const a = i * LADO, l = MJ[k].n.split(' '), c = Math.ceil(l.length / 2), t = l.length === 1 ? [MJ[k].n] : k === 'subasta' ? ['Subasta', 'a ciegas'] : k === 'rabia' ? ['Aguanta', 'la rabia'] : l.length === 2 ? [MJ[k].n] : [l.slice(0, c).join(' '), l.slice(c).join(' ')];
    return `<g data-i="${i}"><path d="M300 300L${p(a - LADO / 2, 282)}A282 282 0 0 1 ${p(a + LADO / 2, 282)}z" fill="${i % 2 ? '#1d2022' : '#1b4336'}" stroke="#a98a55" stroke-width="2"/><g transform="rotate(${a} 300 300)"><text x="300" y="${t.length > 1 ? 52 : 62}" class="${Math.max(...t.map(x => x.length)) > 9 ? 'largo' : ''}">${t.map((x, j) => `<tspan x="300" dy="${j ? 21 : 0}">${x}</tspan>`).join('')}</text><svg x="263" y="88" width="74" height="74" viewBox="0 0 100 100" color="#f1e9d8">${ICO[k]}</svg></g></g>`; }).join('')}</svg>`;
}
const AROM = `<svg class="rl-a" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="289" fill="none" stroke="#0c0d0e" stroke-width="20"/><circle cx="300" cy="300" r="298" fill="none" stroke="#d9c092" stroke-width="2.500"/><circle cx="300" cy="300" r="279" fill="none" stroke="#d9c092" stroke-width="2"/>${Array.from({length:32}, (_, i) => { const a = (i + .5) * Math.PI / 16; return `<circle class="${i % 2 ? 'par' : ''}" cx="${(300 + 288.5 * Math.sin(a)).toFixed(1)}" cy="${(300 - 288.5 * Math.cos(a)).toFixed(1)}" r="4.200"/>`; }).join('')}</svg>`;
function vRuleta(m) {
  const mia = m.p === me, p = J(m.p);
  return `<h2 class="sr" id="mjt">Ruleta de minijuegos</h2><div class="rl ${m.r ? 'muchos' : ''}"><div class="rl-d">${m.r ? dRuleta2() : dRuleta()}</div>${AROM}<i class="rl-p"></i>${mia ? '<button type="button" class="fuerte rl-b" data-x="gira">Girar</button>' : `<div class="rl-b espera">${fig(p.piece)}</div>`}</div><p class="rl-t" role="status">${mia ? m.r ? `Fin de la ronda ${st.ronda}. Vas último: gira tú` : 'Te ha tocado: gira la ruleta' : `${m.r ? `Fin de la ronda ${st.ronda}. ` : ''}${esc(p.name)} ${m.r ? 'va último y gira la ruleta' : 'tiene que girar la ruleta'}`}</p>`;
}
function giraRuleta(m) {
  const b = Q$('.rl-b'), d = Q$('.rl-d'), l = ordenM(m), LD = 360 / l.length, i = l.indexOf(m.k), fin = 360 * 7 - (i + m.giro) * LD, ms = 5200, va = 6200 - m.t; if (b.disabled !== undefined) { b.disabled = true; b.textContent = '…'; } Q$('.rl').classList.add('gira'); pon1('.rl-t', 'Girando…');
  mGiro = d.animate([{transform:'rotate(0deg)'}, {transform:`rotate(${fin}deg)`}], {duration:quieto.matches ? 1 : ms, easing:'cubic-bezier(.12,.72,.12,1)', fill:'forwards'}); mGiro.currentTime = quieto.matches ? 1 : Math.max(0, va); mPaso = 0; mGiro._fin = fin; mGiro._k = m.k; mGiro._l = LD;
  const an = mGiro, n = m.n; an.finished.then(() => { if (mi?.n !== n || an !== mGiro || !Q$('.rl')) return; const R = Q$('.rl'); R.classList.remove('gira'); R.classList.add('hecha'); QQ('.rl-d>svg>g').forEach((g, j) => g.classList.toggle('sale', j === i)); pon1('.rl-t', MJ[m.k].n); Q$('.rl-t').classList.add('toca'); const c = Q$('.rl-b'); if (c) { c.className = 'rl-b espera'; c.innerHTML = icM(m.k); } pip([523, .08], [659, .08], [784, .08], [1047, .25]); }, () => {});
}

/* Carta de presentación */
const vCarta = m => { const D = MJ[m.k], mia = m.p === me; return `<div class="mc ${m.r ? 'mcr' : ''}"><div class="mc-i">${m.r ? `<small>${tituloR(m)}</small>` : ''}${icM(m.k)}<h2 id="mjt">${D.n}</h2><p>${D.r}</p></div><div class="mc-r"><h3>Cómo se juega</h3><ol>${D.p.map(x => `<li>${x}</li>`).join('')}</ol>${m.r ? `<p class="mc-c">${esc(D.ctl)}.</p>` : ''}<p class="mc-g">${esc(m.r ? enJuego(m) : D.g)}.</p>${mia ? '<button type="button" class="fuerte" data-x="empieza">Empezar minijuego</button>' : `<p class="mc-e" role="status">${fig(J(m.p).piece)}<span>Esperando a que ${esc(J(m.p).name)} empiece el minijuego</span></p>`}</div></div>`; };

/* Pantallas. html: lo que se pinta al empezar · up: cada vez que cambia algo · ani: en cada fotograma */
const op = (v, h, c = '', l = '') => `<button type="button" class="op ${c}" data-v="${v}" ${l ? `aria-label="${esc(l)}"` : ''}>${h}</button>`;
const rivalesM = (m, sel) => `<div class="rv">${m.js.filter(id => id !== me).map(id => `<button type="button" class="op riv" data-${sel ? 'r' : 'a'}="${id}">${fig(J(id).piece)}<span>${esc(J(id).name)}</span></button>`).join('')}</div>`;
const espera = (id, t) => `<div class="es">${fig(J(id).piece)}<p>${t}</p></div>`;
const PAN = {
  rabia:{html:() => `<div class="ra"><small>Si te plantas ahora</small><b>10</b><div class="ra-b"><i></i></div></div><button type="button" class="fuerte ra-p" data-v="0" disabled>Me planto</button>`,
    up(m) { const x = m.pl[me], b = Q$('.ra-p'); if (x !== undefined || mMia !== undefined) { b.disabled = true; b.textContent = x === undefined ? 'Plantándote…' : `Te llevas ${x}`; } if (!m.js.includes(me)) b.hidden = true; for (const id of m.js) { const e = Q$(`.mj-q [data-p="${id}"]`), y = m.pl[id]; if (!e || y === undefined || e.classList.contains('ok')) continue; e.classList.add('ok'); e.querySelector('small').textContent = '+' + y; if (id !== me) pip([660, .05], [880, .08]); } },
    ani(m) { const t = -seg(mT.ini); if (t < 0) return; const b = Q$('.ra-p'); if (b.disabled && mMia === undefined && m.pl[me] === undefined) b.disabled = false; pon1('.ra b', String(premioR(t))); Q$('.ra-b i').style.transform = `scaleX(${Math.min(1, .03 + t / 14.4)})`; const f = Math.min(1, t / 13), z = quieto.matches ? 0 : f * f * 7; Q$('.ra').style.transform = `translate(${(Math.random() - .5) * z}px,${(Math.random() - .5) * z}px)`; Q$('.mj').style.setProperty('--am', quieto.matches ? '0px' : (f * 3.4).toFixed(2) + 'px'); Q$('.mj').style.setProperty('--ra', f.toFixed(3)); if (Math.floor(t * 2) !== mPaso) { mPaso = Math.floor(t * 2); pip([260 + t * 46, .035]); } },
    est:m => !m.js.includes(me) ? 'Estás de espectador.' : m.pl[me] !== undefined ? 'Estás a salvo. A ver quién explota.' : 'Plántate cuando quieras: puede explotar en cualquier momento.'},
  cofre:{html:() => `<div class="tres">${COFRE.map((v, i) => op(i, `${dCofre()}<b>${v}</b>`, 'cof', `Cofre de ${v}`)).join('')}</div>`,
    est:m => m.p === me ? 'Esconde la trampa. Cobras 50 de cada rival que caiga en ella.' : `${n$(m.p)} esconde la trampa. Elige un cofre.`, ya:m => m.p === me ? 'Trampa escondida. Esperando a los demás.' : 'Cofre elegido. Esperando a los demás.'},
  solitario:{html:() => `<div class="seis">${[1, 2, 3, 4, 5, 6].map(n => op(n - 1, `<b>${n}</b>`, 'num', 'Número ' + n)).join('')}</div>`, est:() => 'Elige un número. Gana el más bajo que no repita nadie.'},
  traicion:{html:m => m.sub === 'reta' ? m.p === me ? rivalesM(m) : espera(m.p, `${nomJ(m.p)} elige a quién retar`) : `<div class="du"><div>${fig(J(m.p).piece)}<b>${esc(J(m.p).name)}</b></div><strong>150</strong><div>${fig(J(m.b).piece)}<b>${esc(J(m.b).name)}</b></div></div>${[m.p, m.b].includes(me) ? `<div class="dos">${op(0, `${ico('compartir')}<b>Compartir</b>`, 'pa')}${op(1, `${ico('traicion')}<b>Robar</b>`, 'pa')}</div>` : `<div class="tres">${op(0, '<b>Comparten los dos</b>', 'ap')}${op(1, '<b>Uno traiciona</b>', 'ap')}${op(2, '<b>Roban los dos</b>', 'ap')}</div>`}`,
    est:m => m.sub === 'reta' ? m.p === me ? '¿A quién retas?' : 'Hay 150 en juego.' : [m.p, m.b].includes(me) ? `Decide en secreto. ${n$(m.p === me ? m.b : m.p)} está haciendo lo mismo.` : 'Apuesta qué va a pasar: si aciertas, ganas 25.'},
  bomba:{html:m => `<div class="bo n${m.js.length}">${m.js.map(id => `<button type="button" class="bj ${id === me ? 'yo' : ''}" data-a="${id}" data-p="${id}" aria-label="${id === me ? 'Tú' : 'Pasar la bomba a ' + esc(J(id).name)}">${fig(J(id).piece)}<b>${esc(J(id).name)}</b><small>+0</small></button>`).join('')}<i class="bb">${dBomba}</i></div>`,
    up(m) { const v = seg(mT.ini) <= 0 && m.h === me; QQ('.bj').forEach(b => { b.classList.toggle('tiene', b.dataset.p === m.h); b.disabled = !v || b.dataset.p === me; }); Q$('.bo').classList.toggle('mia', m.h === me); const b = Q$('.bb'), h = Q$(`.bj[data-p="${m.h}"]`), z = [h.offsetLeft + h.offsetWidth * .78, h.offsetTop + h.offsetHeight * .24]; if (b._h === m.h && b._w === MD.offsetWidth) return; const a = b._z, T = p => `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%)`; b.style.transform = T(z); if (a && b._h !== m.h) { madera(0, .8, 1.3); if (m.h === me) pip([880, .06], [660, .1]); if (!quieto.matches) b.animate([{transform:T(a)}, {transform:T([(a[0] + z[0]) / 2, Math.min(a[1], z[1]) - 60]) + ' rotate(200deg)', easing:'ease-in'}, {transform:T(z) + ' rotate(360deg)'}], {duration:260, easing:'ease-out'}); } b._h = m.h; b._z = z; b._w = MD.offsetWidth; },
    ani(m) { const t = -seg(mT.ini); if (t < 0) return; if (!Q$('.bo').dataset.ya) { Q$('.bo').dataset.ya = 1; PAN.bomba.up(m); } for (const id of m.js) { const e = Q$(`.bj[data-p="${id}"] small`), x = '+' + Math.floor(m.gan[id] + (id === m.h ? Math.max(0, Date.now() - mT.desde) * .005 : 0)); if (e.textContent !== x) e.textContent = x; } if (Math.floor(t * 2) !== mPaso) { mPaso = Math.floor(t * 2); madera(0, mPaso % 2 ? 2.1 : 1.8, .5); } },
    est:m => !m.js.includes(me) ? 'Estás de espectador.' : m.h === me ? 'La tienes tú: ganas 5 por segundo. Toca a alguien para pasársela.' : `La tiene ${n$(m.h)}.`},
  caja:{html:m => { if (m.sub === 'ofrece') return m.p === me ? `<div class="cx ${m.v > 0 ? 'bien' : 'mal'}"><small>Solo lo ves tú</small><b>${signo(m.v)}</b></div><h3>¿A quién se la ofreces?</h3>${rivalesM(m, 1)}<div class="dos"><button type="button" class="fr" data-d="1">«Es buena, cógela»</button><button type="button" class="fr" data-d="0">«Es mala, ni la toques»</button></div>` : espera(m.p, `${nomJ(m.p)} está mirando la caja`);
      return `<div class="di">${fig(J(m.p).piece)}<blockquote>${m.dice ? '«Es buena, cógela»' : '«Es mala, ni la toques»'}</blockquote></div>${m.b === me ? `<div class="dos">${op(1, '<b>Aceptar la caja</b>', 'ap')}${op(0, '<b>Rechazarla</b>', 'ap')}</div>` : espera(m.b, m.p === me ? `${nomJ(m.b)} se lo está pensando` : `${nomJ(m.b)} decide si se lo cree`)}`; },
    up(m) { if (m.sub !== 'ofrece' || m.p !== me) return; mRival ??= m.js.find(id => id !== me); QQ('[data-r]').forEach(b => { b.classList.toggle('mia', b.dataset.r === mRival); b.setAttribute('aria-pressed', b.dataset.r === mRival); }); },
    est:m => m.sub === 'ofrece' ? m.p === me ? 'Elige rival y cuéntale lo que quieras. Puedes mentir.' : 'La caja lleva +100 o −50.' : m.b === me ? `${n$(m.p)} te ofrece la caja: lleva +100 o −50. ¿Te lo crees?` : m.p === me ? `Se la has ofrecido a ${n$(m.b)}. A ver si se lo cree.` : `${n$(m.p)} le ofrece la caja a ${n$(m.b)}. Lleva +100 o −50.`},
  subasta:{html:m => { const tope = Math.min(200, Math.floor((J(me)?.cash || 0) / 10) * 10); return m.pista ? `<div class="su"><div class="su-c">${ico('L')}</div><div><p class="su-p">Tu pista<b>Vale ${m.pista[0] ? 'al menos' : 'como mucho'} ${m.pista[1]}</b></p><label for="puja">Tu puja <output>0</output></label><input type="range" id="puja" min="0" max="${tope}" step="10" value="0" style="--v:0%"><div class="su-m">${[-10, 10, 50].map(x => `<button type="button" data-m="${x}">${signo(x)}</button>`).join('')}</div><button type="button" class="fuerte" id="pujar">No pujar</button></div></div>` : `<div class="su-c">${ico('L')}</div>`; },
    up(m) { const x = m.mia ?? mMia; if (!m.pista) return; if (x !== undefined) { QQ('.su button,.su input').forEach(b => { b.disabled = true; }); pon1('#pujar', x ? `Has pujado ${x}` : 'No has pujado'); } },
    est:() => 'La loot box vale entre 0 y 200. Solo paga quien gana.', ya:() => 'Puja hecha. Esperando a los demás.'},
  minoria:{html:() => `<div class="tres">${PLATAS.map((x, i) => op(i, `<img alt="" src="${esc(portada(x))}"><b>${x}</b>`, 'pl')).join('')}</div>`, est:() => 'Elige lo que creas que elegirán menos.'}};

const cabeza = (k, t, e) => `<header class="mj-h"><span class="mj-i">${icM(k)}</span><div><h2 id="mjt">${t}</h2><p id="mje" role="status">${e || ''}</p></div></header>`;
function vJuego(m) { if (m.r) return vRonda(m); return `<div class="mj j-${m.k}">${cabeza(m.k, MJ[m.k].n)}<div class="mj-t"><i></i></div><div class="mj-c">${PAN[m.k].html(m)}</div>${m.k === 'bomba' ? '' : `<div class="mj-q">${m.js.map(id => `<span data-p="${id}">${fig(J(id).piece)}<b>${esc(J(id).name)}</b><small></small></span>`).join('')}</div>`}<div class="mj-3" hidden></div></div>`; }

/* Pinta lo que toque según el estado que manda el servidor */
function mini() {
  const m = st?.mini; if (!m || mFin || st.phase !== 'play') return; mi = m; const k = [m.n, m.fase, m.k, m.sub].join();
  if (k !== mK || !MD.open) {
    const giraba = mK === [m.n, 'ruleta', undefined, undefined].join() && m.fase === 'gira' && MD.open; mK = k; mMia = mRival = undefined; mPaso = 0; mT = {ini:Date.now() + (m.ini || 0), fin:m.fin ? Date.now() + m.fin : 0}; MD.className = 'f-' + m.fase;
    if (m.fase === 'ruleta' || m.fase === 'gira') { if (!giraba) MD.innerHTML = vRuleta(m); if (m.fase === 'gira') giraRuleta(m); }
    else { mGiro = null; MD.innerHTML = m.fase === 'carta' ? vCarta(m) : vJuego(m); }
    if (RP && (RP.n !== m.n || m.fase !== 'juego')) para(); if (!MD.open) MD.showModal(); const c = MD.firstElementChild; if (m.fase === 'ruleta') { pip([392, .08], [523, .08], [659, .14]); if (!quieto.matches) Q$('.rl').animate([{transform:'scale(.6) rotate(-40deg)', opacity:0}, {transform:'none', opacity:1}], {duration:620, easing:SAL}); }
    else if (m.fase === 'carta' && !quieto.matches) { pip([400, .06], [600, .08], [850, .14]); c.animate([{transform:'perspective(1400px) rotateY(-95deg) scale(.8)', opacity:0}, {transform:'perspective(1400px) rotateY(8deg) scale(1.01)', opacity:1, offset:.7}, {transform:'perspective(1400px)', opacity:1}], {duration:720, easing:SAL}); }
    else if (m.fase === 'juego' && m.r) arranca(m);
    else if (m.fase === 'juego') { if (m.fin) Q$('.mj-t i').animate([{transform:'scaleX(1)'}, {transform:'scaleX(0)'}], {duration:15000, fill:'both'}).currentTime = Math.max(0, 15000 - m.fin); else Q$('.mj-t').hidden = true; pip([523, .07], [784, .1]); }
  }
  if (m.fase === 'juego' && m.r) return diaR(m); if (m.fase === 'juego') alDia(m); else if (m.fase !== 'gira' && on[m.p] === false) pon1(m.fase === 'carta' ? '.mc-e span' : '.rl-t', `${J(m.p).name} se ha desconectado: sigue solo en un momento`);
  if (m.k === 'bomba') mT.desde = Date.now() + (m.desde || 0); if (!mAF && (m.fase === 'gira' || (m.fase === 'juego' && PAN[m.k]?.ani))) mAF = requestAnimationFrame(cicloM);
}
function alDia(m) {
  const P = PAN[m.k], toca = m.toca.includes(me), x = m.mia ?? mMia; pon1('#mje', !m.js.includes(me) && m.toca.length > 1 ? 'Estás de espectador.' : x !== undefined && !['rabia', 'bomba'].includes(m.k) ? P.ya?.(m) || 'Hecho. Esperando a los demás.' : P.est(m));
  QQ('.op[data-v]').forEach(b => { b.disabled = !toca || x !== undefined; b.classList.toggle('mia', +b.dataset.v === x); }); if (m.toca.length > 1 && m.k !== 'rabia') QQ('.mj-q>span').forEach(s => { const y = m.hecho.includes(s.dataset.p); s.classList.toggle('ok', y); s.querySelector('small').textContent = y ? 'Listo' : '…'; });
  P.up?.(m);
}
function cicloM() {
  mAF = 0; if (!MD.open || mFin || !mi) return;
  if (mi.fase === 'gira') { const p = mGiro?.effect?.getComputedTiming().progress; if (mGiro?.playState === 'running') { const n = Math.floor((p * mGiro._fin + mGiro._l / 2) / mGiro._l); if (n !== mPaso) { mPaso = n; madera(0, 1.7, .55); Q$('.rl-p')?.animate([{transform:'rotate(-16deg)'}, {transform:'none'}], {duration:130}); } } else return; }
  else if (mi.fase === 'juego' && PAN[mi.k]?.ani) { const c = Math.ceil(seg(mT.ini)), e = Q$('.mj-3'); if (c > 0) { if (e.hidden || e.textContent !== String(Math.min(3, c))) { e.hidden = false; e.textContent = Math.min(3, c); pip([440, .07]); if (!quieto.matches) e.animate([{transform:'scale(1.5)', opacity:0}, {transform:'none', opacity:1}], {duration:260, easing:SAL}); } } else if (!e.hidden) { e.hidden = true; pip([880, .16]); alDia(mi); } PAN[mi.k].ani(mi); }
  else return; mAF = requestAnimationFrame(cicloM);
}

/* Toques */
async function manda(a, v) { mMia = v; if (mi) alDia(mi); const k = mK; if (!await jugaM(a) && mK === k && st?.mini) { mMia = undefined; if (mi?.k === 'rabia') { const b = Q$('.ra-p'); if (b) { b.disabled = false; b.textContent = 'Me planto'; } } alDia(st.mini); } }
MD.onclick = async e => { if (e.target.closest('[data-man]')) return;
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.seguir) return mSalta?.();
  if (d.x) { b.disabled = true; if (!await act({type:'mini', x:d.x}) && b.isConnected) b.disabled = false; return; }
  if (mFin || !mi) return;
  if (d.r) { mRival = d.r; pip([520, .05]); return PAN.caja.up(mi); }
  if (d.d) { QQ('.fr').forEach(x => { x.disabled = true; }); if (!await jugaM({a:mRival, v:+d.d})) QQ('.fr').forEach(x => { x.disabled = false; }); return; }
  if (d.m) { const p = $('puja'); p.value = +p.value + +d.m; p.oninput?.(); return pujaM(); }
  if (b.id === 'pujar') { pip([520, .05], [780, .08]); return manda({v:+$('puja').value}, +$('puja').value); }
  if (d.a) { b.disabled = true; if (mi.k !== 'bomba') pip([520, .05], [780, .08]); if (!await jugaM({a:d.a}) && b.isConnected && mi) mi.k === 'bomba' ? PAN.bomba.up(mi) : b.disabled = false; return; }
  if (d.v) { pip([520, .05], [780, .08]); manda({v:+d.v}, +d.v); }
};
const pujaM = () => { const v = +$('puja').value; Q$('output').textContent = v; $('pujar').textContent = v ? `Pujar ${v}` : 'No pujar'; $('puja').style.setProperty('--v', v / (+$('puja').max || 1) * 100 + '%'); };
MD.oninput = e => { if (e.target.id === 'puja') pujaM(); };
addEventListener('keydown', e => { if (!MD.open || mFin || !/^[1-6]$/.test(e.key) || e.repeat) return; QQ('.op[data-v]:not(:disabled)')[e.key - 1]?.click(); });
addEventListener('resize', () => { if (MD.open && mi?.k === 'bomba' && !mFin && Q$('.bb')) PAN.bomba.up(mi); });

/* Resultados: qué ha pasado y cuánto gana o pierde cada uno */
const quienes = (el, v) => Object.keys(el).filter(id => el[id] === v && J(id)), yLista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1), n$ = id => J(id)?.name || '';
const RES = {
  rabia:r => { const c = Object.keys(r.g).filter(id => r.pl[id] === undefined); return [c.length ? `Explota con el premio en ${r.tope}` : 'Nadie explota', c.length ? `${yLista(c.map(n$))} ${c.length > 1 ? 'hacen' : 'hace'} ragequit.` : `Os plantáis todos. Habría llegado a ${r.tope}.`, `<div class="ra fin ${c.length ? 'pum' : ''}"><b>${r.tope}</b><div class="ra-b"><i></i></div></div>`]; },
  cofre:r => { const c = quienes(r.el, r.tr); return [c.length ? `${yLista(c.map(n$))} ${c.length > 1 ? 'caen' : 'cae'} en la trampa` : 'Nadie cae en la trampa', `${n$(r.jefe)} la había escondido en el cofre de ${COFRE[r.tr]}.`, `<div class="tres">${COFRE.map((v, i) => { const q = quienes(r.el, i); return `<div class="op cof ${i === r.tr ? 'mal' : q.length ? 'bien' : ''}">${dCofre(1, i === r.tr)}<b>${i === r.tr ? 'Trampa' : v}</b>${caras(q)}</div>`; }).join('')}</div>`]; },
  solitario:r => [r.win ? `${n$(r.win)} gana con el ${r.el[r.win] + 1}` : 'No gana nadie', r.win ? 'Es el número más bajo sin repetir.' : 'Todos los números están repetidos.', `<div class="seis">${[0, 1, 2, 3, 4, 5].map(i => { const q = quienes(r.el, i); return `<div class="op num ${q.length === 1 && q[0] === r.win ? 'bien' : q.length > 1 ? 'mal' : ''}"><b>${i + 1}</b>${caras(q)}</div>`; }).join('')}</div>`],
  traicion:r => { const c = (id, x) => `<div class="op pa ${x ? 'mal' : 'bien'}">${fig(J(id).piece)}${ico(x ? 'traicion' : 'compartir')}<b>${esc(n$(id))} ${x ? 'roba' : 'comparte'}</b></div>`, ac = Object.keys(r.ap).filter(id => r.ap[id] === r.res); return [r.res === 2 ? 'Se roban a la vez' : r.res ? `${n$(r.da ? r.a : r.b)} traiciona a ${n$(r.da ? r.b : r.a)}` : 'Comparten los dos', ac.length ? `${yLista(ac.map(n$))} ${ac.length > 1 ? 'aciertan' : 'acierta'} la apuesta.` : 'Nadie acierta la apuesta.', `<div class="dos">${c(r.a, r.da)}${c(r.b, r.db)}</div>`]; },
  bomba:r => [`Le explota a ${n$(r.h)}`, `Paga ${r.x} a cada rival.`, `<div class="pumba">${fig(J(r.h).piece)}</div>`],
  caja:r => [`${n$(r.b)} ${r.si ? 'acepta' : 'rechaza'} la caja`, `${n$(r.a)} ${!!r.dice === r.v > 0 ? 'decía la verdad' : 'mentía'}: ${n$(r.si ? r.b : r.a)} ${r.v > 0 ? 'gana 100' : 'pierde 50'}.`, `<div class="cx ${r.v > 0 ? 'bien' : 'mal'}"><small>La caja llevaba</small><b>${signo(r.v)}</b></div>`],
  subasta:r => [`La loot box vale ${r.v}`, r.win ? `${n$(r.win)} la paga a ${r.mx}${r.emp ? ', tras un empate resuelto al azar' : ''}.` : 'No ha pujado nadie.', `<div class="pu">${Object.keys(r.q).filter(J).sort((a, b) => r.q[b] - r.q[a]).map(id => `<div class="${id === r.win ? 'gana' : ''}">${fig(J(id).piece)}<b>${esc(n$(id))}</b><i style="--w:${r.q[id] / 2}%"></i><span>${r.q[id] || 'No puja'}</span></div>`).join('')}</div>`],
  minoria:r => [r.gana.length ? `Gana ${yLista(r.gana.map(i => PLATAS[i]))}` : 'No hay minoría', r.gana.length ? '60 para cada uno.' : 'No gana nadie.', `<div class="tres">${PLATAS.map((x, i) => `<div class="op pl ${r.gana.includes(i) ? 'bien' : ''}"><img alt="" src="${esc(portada(x))}"><b>${x}</b>${caras(quienes(r.el, i))}</div>`).join('')}</div>`]};
async function miniFin(e) {
  const r = {...e.r, g:e.g};
  const [t, s, h] = r.nada ? ['Minijuego anulado', 'Uno de los jugadores se ha ido.', ''] : r.r ? RESR({...e, r}) : RES[e.j](r); mi = null; para(); const ro = !!r.r;
  if (!MD.open) { await banner(`${MJ[e.j].n}: ${t}`, '', 1300); return pagos(); }
  mFin = true; const mio = e.g[me] || 0, js = e.js.filter(J); MD.className = 'f-fin'; MD.innerHTML = `<div class="mj fin j-${e.j}">${cabeza(e.j, esc(t), esc(s))}<div class="mj-c">${h}</div>${ro ? '' : `<div class="mj-q">${js.map(id => { const x = e.g[id] || 0; return `<span class="${x > 0 ? 'gana' : x < 0 ? 'pierde' : ''}">${fig(J(id).piece)}<b>${esc(n$(id))}</b><small>${signo(x)}</small></span>`; }).join('')}</div>`}<button type="button" data-seguir="1">Continuar</button></div>`;
  const malo = mio < 0 || ['bomba'].includes(e.j) || (e.j === 'rabia' && Q$('.pum')); if (e.j === 'bomba' || Q$('.pum')) { madera(0, .35, 2.6); madera(60, .5, 2); if (!quieto.matches) Q$('.mj').animate([0, -1, 1, -.8, .7, -.4, 0].map(k => ({transform:`translate(${k * 12}px,${-k * 6}px)`})), {duration:460}); }
  if (ro) podio(mio > 0); else mio > 0 ? pip([523, .08], [659, .08], [784, .08], [1047, .22]) : malo ? pip([330, .12], [262, .25]) : pip([440, .08], [523, .12]);
  if (!quieto.matches) QQ('.mj-c .op,.mj-c .cx,.pumba,.pu>div').forEach((x, i) => x.animate([{transform:'perspective(700px) rotateY(90deg)', opacity:0}, {transform:'none', opacity:1}], {duration:420, delay:i * 90, easing:SAL, fill:'backwards'}));
  await Promise.race([zz(ro ? 4200 + js.length * 450 : 5200), new Promise(ok => { mSalta = ok; })]); mSalta = null; mK = ''; MD.close(); mFin = false; await pagos();
}
// Los cobros del minijuego van todos a la vez, no uno detrás de otro
async function pagos() { const l = []; while (cola[0]?.k === 'pay') l.push(cola.shift()); if (l.length) await cobros(l); }
