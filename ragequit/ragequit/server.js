// Servidor de Ragequit. Sin dependencias: basta con Node 18 o superior.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), {spawn} = require('child_process');
const M = require('./motor'), {crear} = require('./tablero');
const PORT = +process.env.PORT || 3000, SAVE = path.join(__dirname, 'partidas.json');
const LOCAL = process.argv.includes('--local') || !!process.env.PORT;
let publica = null, rooms = {};
try { rooms = JSON.parse(fs.readFileSync(SAVE, 'utf8')); for (const [c, r] of Object.entries(rooms)) { if (r.s.phase !== 'lobby' && !r.s.ronda) { delete rooms[c]; continue; } r.wait = []; if (r.s.auction) r.s.auction.end = Date.now() + 25000; if (r.s.stage === 'quiz') { r.s.stage = 'end'; delete r.s.quiz; } } } catch {}
let sucio = false;
const guardar = () => { if (!sucio) return; sucio = false;
  try { fs.writeFileSync(SAVE + '.tmp', JSON.stringify(rooms, (k, v) => k === 'wait' ? undefined : v)); fs.renameSync(SAVE + '.tmp', SAVE); } catch (e) { console.error('No se pudo guardar:', e.message); } };

const send = (res, code, o) => { if (res.writableEnded || res.destroyed) return; res.writeHead(code, {'content-type':'application/json; charset=utf-8', 'cache-control':'no-store'}); res.end(JSON.stringify(o)); };
const online = r => Object.fromEntries(r.s.players.map(p => [p.id, Date.now() - (r.seen[p.id] || 0) < 35000]));
// Portadas fijas: las que haya en public/portadas, con el nombre del juego.
const slug = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const DIR = path.join(__dirname, 'public', 'portadas'), FIJAS = {};
try { for (const f of fs.readdirSync(DIR)) if (/\.(jpe?g|png|webp)$/i.test(f)) FIJAS[slug(f.replace(/\.\w+$/, ''))] = f; } catch {}
const CAPS = Object.fromEntries(Object.entries(FIJAS).map(([k, f]) => [k, '/portadas/' + encodeURIComponent(f)]));
const foto = (r, me) => ({v:r.v, caps:CAPS, me, url:publica, online:online(r), s:M.vista(r.s, me)});
function cambio(r) { r.v++; r.t = Date.now(); sucio = true; const w = r.wait; r.wait = []; for (const x of w) { clearTimeout(x.to); send(x.res, 200, foto(r, x.me)); } }
const cuerpo = req => new Promise((ok, ko) => { let b = ''; req.on('data', d => { b += d; if (b.length > 2e4) { ko(new Error('Demasiado grande.')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ko(new Error('Petición no válida.')); } }); });
const FIG = 6;
function entrar(r, name, piece) {
  const s = r.s; name = String(name || '').trim().slice(0, 14); if (!name) throw new Error('Escribe tu nombre.');
  const ya = s.players.find(p => p.name.toLowerCase() === name.toLowerCase()), token = crypto.randomBytes(12).toString('hex');
  if (ya) { // recuperar asiento si se cayó
    if (Date.now() - (r.seen[ya.id] || 0) < 35000) throw new Error('Ese nombre ya está en uso.');
    for (const t in r.tok) if (r.tok[t] === ya.id) delete r.tok[t];
    r.tok[token] = ya.id; r.seen[ya.id] = Date.now(); return token;
  }
  if (s.phase !== 'lobby') throw new Error('La partida ya ha empezado. Si estabas dentro, entra con el mismo nombre.');
  if (s.players.length >= 6) throw new Error('La sala está llena (máximo 6).');
  const libre = n => !s.players.some(p => p.piece === n);
  if (!Number.isInteger(piece) || piece < 0 || piece >= FIG) piece = [0, 1, 2, 3, 4, 5].find(libre);
  if (!libre(piece)) throw new Error(`Esa ficha ya la tiene ${s.players.find(p => p.piece === piece).name}. Elige otra.`);
  const id = 'j' + crypto.randomBytes(3).toString('hex');
  s.players.push({id, name, piece}); if (!s.host) s.host = id;
  M.prever(s); r.tok[token] = id; r.seen[id] = Date.now(); return token;
}
const TIPOS = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2'};
const srv = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/api/state') {
      const r = rooms[u.searchParams.get('room')], tk = req.headers['x-token'];
      if (!r) return send(res, 404, {error:'Esa sala no existe.'});
      const me = r.tok[tk]; if (!me || !r.s.players.some(p => p.id === me)) return send(res, 403, {error:'Ya no estás en esta sala.'});
      const antes = Date.now() - (r.seen[me] || 0) < 35000; r.seen[me] = Date.now(); if (!antes) cambio(r);
      if (+u.searchParams.get('v') !== r.v) return send(res, 200, foto(r, me));
      const x = {res, me}; x.to = setTimeout(() => { r.wait = r.wait.filter(y => y !== x); r.seen[me] = Date.now(); send(res, 200, foto(r, me)); }, 20000);
      r.wait.push(x); res.on('close', () => { clearTimeout(x.to); r.wait = r.wait.filter(y => y !== x); }); return;
    }
    if (u.pathname === '/api/sala') { // qué fichas están cogidas, para la pantalla de entrada
      const c = String(u.searchParams.get('room') || '').toUpperCase(), r = Object.hasOwn(rooms, c) && rooms[c]; if (!r) return send(res, 404, {error:'Esa sala no existe.'});
      return send(res, 200, {phase:r.s.phase, cogidas:Object.fromEntries(r.s.players.map(p => [p.piece, p.name]))});
    }
    if (u.pathname === '/api/muestra') return send(res, 200, {board:crear(40), caps:CAPS});
    if (/^\/fichas\/[1-6]\.png$/.test(u.pathname)) { res.writeHead(200, {'content-type':'image/png', 'cache-control':'public, max-age=3600'}); return fs.createReadStream(path.join(__dirname, 'public', u.pathname)).pipe(res); }
    if (u.pathname.startsWith('/portadas/')) {
      const f = decodeURIComponent(u.pathname.slice(10)); if (!Object.values(FIJAS).includes(f)) { res.writeHead(404); return res.end(); }
      const e = path.extname(f).slice(1).toLowerCase(); res.writeHead(200, {'content-type':'image/' + (e === 'jpg' ? 'jpeg' : e), 'x-content-type-options':'nosniff', 'cache-control':'public, max-age=3600'}); return fs.createReadStream(path.join(DIR, f)).pipe(res);
    }
    if (req.method === 'POST') {
      const b = await cuerpo(req);
      if (u.pathname === '/api/create') {
        if (Object.keys(rooms).length > 200) throw new Error('Demasiadas salas abiertas.');
        let c; do c = Array.from({length:4}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[crypto.randomInt(24)]).join(''); while (rooms[c]);
        const r = {s:M.nueva(), v:1, tok:{}, seen:{}, wait:[], t:Date.now()}, token = entrar(r, b.name, b.piece);
        rooms[c] = r; sucio = true; return send(res, 200, {room:c, token});
      }
      const c = String(b.room || '').toUpperCase(), r = Object.hasOwn(rooms, c) && rooms[c]; if (!r) throw new Error('Esa sala no existe.');
      if (u.pathname === '/api/join') { const token = entrar(r, b.name, b.piece); cambio(r); return send(res, 200, {room:c, token}); }
      if (u.pathname === '/api/act') {
        const me = r.tok[req.headers['x-token']]; if (!me) return send(res, 403, {error:'Ya no estás en esta sala.'});
        M.actuar(r.s, me, b.a || {}); cambio(r); return send(res, 200, {ok:1});
      }
    }
    const f = {'/':'index.html', '/juego.js':'juego.js', '/portadas.js':'portadas.js', '/minijuegos.js':'minijuegos.js', '/musica.js':'musica.js', '/rondas.js':'rondas.js', '/rondas2.js':'rondas2.js', '/party.js':'party.js', '/fuentes/unbounded.woff2':'fuentes/unbounded.woff2', '/vista3d.js':'vista3d.js', '/lib/three.module.min.js':'lib/three.module.min.js', '/estilo.css':'estilo.css', '/fuentes/dm-sans.woff2':'fuentes/dm-sans.woff2', '/fuentes/press-start-2p.woff2':'fuentes/press-start-2p.woff2'}[u.pathname];
    if (!f) { res.writeHead(404); return res.end('No existe'); }
    res.writeHead(200, {'content-type':TIPOS[path.extname(f)] + '; charset=utf-8', 'cache-control':'no-cache'}); fs.createReadStream(path.join(__dirname, 'public', f)).pipe(res);
  } catch (e) { send(res, 400, {error:e.message}); }
});
setInterval(() => { for (const r of Object.values(rooms)) if (M.tick(r.s, Date.now(), id => Date.now() - (r.seen[id] || 0) < 35000)) cambio(r); }, 100);
setInterval(() => { for (const c in rooms) if (Date.now() - rooms[c].t > 7 * 864e5) { delete rooms[c]; sucio = true; } guardar(); }, 2000);
function tunel(npx) {
  const args = ['tunnel', '--url', 'http://localhost:' + PORT], h = npx ? spawn('npx -y cloudflared ' + args.join(' '), {shell:true}) : spawn('cloudflared', args);
  let hecho = false;
  const lee = d => { const m = String(d).match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/); if (m && !publica) { hecho = true; publica = m[0]; console.log('\n  ENLACE PARA TUS AMIGOS:  ' + publica + '\n  (deja esta ventana abierta mientras jugáis)\n'); for (const r of Object.values(rooms)) cambio(r); } };
  h.stdout.on('data', lee); h.stderr.on('data', lee);
  h.on('error', () => { if (!npx) { console.log('  Descargando cloudflared (solo la primera vez)...'); tunel(true); } });
  h.on('exit', () => { publica = null; if (npx || hecho) console.log('  El túnel de Cloudflare se ha cerrado. Reinicia para sacar un enlace nuevo.'); });
  process.on('exit', () => h.kill());
}
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PORT} está ocupado. ¿Ya tienes Ragequit abierto?` : e.message); process.exit(1); });
srv.listen(PORT, () => { console.log(`\n  RAGEQUIT en marcha\n  En este PC:  http://localhost:${PORT}`); if (!LOCAL) { console.log('  Creando el enlace de Cloudflare...'); tunel(false); } });
for (const g of ['SIGINT', 'SIGTERM']) process.on(g, () => { sucio = true; guardar(); process.exit(0); });
