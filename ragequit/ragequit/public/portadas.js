'use strict';
// Portadas ilustradas originales: un motivo genérico por tipo de juego. No imitan las oficiales.
const slug = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const MOTIVO = { // dibujados en 120x120; a = claro, b = acento, n = oscuro
  mira:'<circle cx="60" cy="62" r="38" fill="none" stroke="A" stroke-width="7"/><path d="M60 12v34M60 78v34M10 62h34M76 62h34" stroke="A" stroke-width="7"/><circle cx="60" cy="62" r="6" fill="B"/>',
  balon:'<circle cx="60" cy="58" r="36" fill="A"/><path d="M60 40l17 12-6 20H49l-6-20z" fill="N"/><path d="M60 40V22M77 52l18-4M71 72l11 16M49 72L38 88M43 52l-18-4" stroke="N" stroke-width="5"/><ellipse cx="60" cy="106" rx="34" ry="5" fill="N" opacity=".35"/>',
  tanque:'<path d="M14 74h92l-12 24H26z" fill="N"/><rect x="24" y="58" width="72" height="20" rx="5" fill="A"/><rect x="40" y="38" width="36" height="22" rx="7" fill="A"/><path d="M74 48h42" stroke="B" stroke-width="8"/><g fill="B"><circle cx="36" cy="86" r="7"/><circle cx="60" cy="86" r="7"/><circle cx="84" cy="86" r="7"/></g>',
  caida:'<path d="M18 52a42 38 0 0 1 84 0z" fill="A"/><path d="M46 52a14 38 0 0 1 28 0z" fill="B"/><path d="M18 52l36 38M102 52L66 90M46 52l12 36M74 52L62 88" stroke="N" stroke-width="3"/><rect x="46" y="86" width="28" height="24" rx="3" fill="N"/><path d="M46 98h28M60 86v24" stroke="A" stroke-width="3"/>',
  bestia:'<path d="M12 100Q20 40 62 34L50 12l24 16 10-16 4 26q26 14 22 34L88 80l10 8-34 4q-20 8-52 8z" fill="A"/><circle cx="80" cy="54" r="5" fill="N"/><path d="M84 80l4 10 6-9M70 84l4 9 6-9" fill="B"/><path d="M26 88l-4-18 14 8 2-20 14 12 6-18" fill="none" stroke="N" stroke-width="4"/>',
  robot:'<rect x="30" y="34" width="60" height="50" rx="12" fill="A"/><rect x="38" y="46" width="44" height="16" rx="8" fill="N"/><circle cx="49" cy="54" r="4" fill="B"/><circle cx="71" cy="54" r="4" fill="B"/><path d="M60 34V16M18 52v22M102 52v22" stroke="A" stroke-width="7"/><circle cx="60" cy="14" r="7" fill="B"/><path d="M40 96h40v14H40z" fill="N"/>',
  rayo:'<circle cx="60" cy="60" r="46" fill="N"/><path d="M68 8L28 68h26l-8 44 46-64H64z" fill="A"/><path d="M68 8L28 68h26z" fill="B"/>',
  luna:'<circle cx="78" cy="36" r="24" fill="A"/><path d="M0 112V84l14-20 12 20 14-30 14 32 12-18 16 18 14-26 24 28v24z" fill="N"/><rect x="50" y="86" width="18" height="24" fill="B"/><path d="M44 88l15-14 15 14z" fill="N"/>',
  linterna:'<path d="M46 62L4 12v100z" fill="A" opacity=".55" transform="translate(120 0) scale(-1 1)"/><path d="M74 62L116 12v100z" fill="A" opacity=".5"/><path d="M58 44h16v36H58z" fill="B"/><rect x="8" y="50" width="50" height="24" rx="5" fill="N"/><rect x="26" y="46" width="12" height="6" fill="A"/><path d="M92 74q0-26 10-26t10 26z" fill="N"/>',
  planeta:'<circle cx="60" cy="60" r="32" fill="A"/><path d="M34 42q26 14 52-2M30 66q30 16 60 2" stroke="B" stroke-width="6" fill="none"/><ellipse cx="60" cy="60" rx="54" ry="14" fill="none" stroke="N" stroke-width="6" transform="rotate(-18 60 60)"/><path d="M34 42a32 32 0 0 1 52 0z" fill="A"/>',
  ciudad:'<circle cx="60" cy="50" r="30" fill="B"/><path d="M4 112V62h18V40h20v26h12V24h20v36h14V46h18v66z" fill="N"/><g fill="A"><path d="M28 48h6v6h-6zM28 62h6v6h-6zM60 32h6v6h-6zM60 46h6v6h-6zM92 56h6v6h-6zM10 72h6v6h-6zM78 72h6v6h-6z"/></g>',
  barco:'<path d="M58 10v72" stroke="N" stroke-width="6"/><path d="M62 16q36 20 34 56H62z" fill="A"/><path d="M54 26Q26 44 28 72h26z" fill="B"/><path d="M12 80h96l-16 22H30z" fill="N"/><path d="M2 108q14-10 29 0t29 0 29 0 29 0" stroke="A" stroke-width="6" fill="none"/>',
  hacha:'<path d="M34 108L74 22" stroke="N" stroke-width="10" stroke-linecap="round"/><path d="M62 18q34-4 44 34-22-2-32 14L50 50z" fill="A"/><path d="M92 28q12 10 14 24-12-2-20 2z" fill="B"/>',
  sospecha:'<path d="M14 40h92v50q0 12-12 12H26q-12 0-12-12z" fill="A"/><path d="M14 40l46 34 46-34" fill="none" stroke="N" stroke-width="6"/><circle cx="60" cy="58" r="24" fill="B"/><path d="M52 52q0-8 8-8t8 8q0 6-8 9v5" fill="none" stroke="N" stroke-width="6"/><circle cx="60" cy="74" r="4" fill="N"/>',
  espada:'<path d="M60 4l12 16v56H48V20z" fill="A"/><path d="M60 4v72H48V20z" fill="B"/><path d="M28 76h64v10H28z" fill="N"/><path d="M54 86h12v22H54z" fill="N"/><circle cx="60" cy="110" r="8" fill="A"/>',
  pareja:'<path d="M12 60a24 24 0 0 1 48-8 24 24 0 0 1 48 8q0 24-48 50-48-26-48-50z" fill="A"/><path d="M60 34v76q-48-26-48-50a24 24 0 0 1 48-26z" fill="B"/><path d="M60 40l-8 16 14 12-12 16 6 24" fill="none" stroke="N" stroke-width="5"/>',
  caja:'<path d="M14 42l46-20 46 20v50l-46 20-46-20z" fill="A"/><path d="M14 42l46 20v50l-46-20z" fill="B"/><path d="M14 42l46 20 46-20M60 62v50" fill="none" stroke="N" stroke-width="5"/><path d="M36 32l46 20v14" fill="none" stroke="N" stroke-width="5"/>',
  pico:'<path d="M24 104l54-62" stroke="N" stroke-width="10" stroke-linecap="round"/><path d="M36 22q46-6 70 52-26-36-58-34z" fill="A"/><path d="M36 22q26-2 46 14l-8 10q-14-8-26-6z" fill="B"/><path d="M80 112l10-16 14 4 8 12z" fill="A"/>',
  brote:'<path d="M8 90h104v22H8z" fill="N"/><path d="M60 92V46" stroke="A" stroke-width="7"/><path d="M60 58Q30 60 26 28q34-2 34 30zM60 48q2-32 36-32 0 32-36 32z" fill="A"/><path d="M60 48q2-32 36-32-20 10-36 32z" fill="B"/>',
  horda:'<path d="M20 112V74a12 12 0 0 1 24 0v38M48 112V52a13 13 0 0 1 26 0v60M78 112V70a12 12 0 0 1 24 0v42" fill="N"/><path d="M56 50l-6-34M68 50l12-32M26 68L16 44M96 66l10-26" stroke="N" stroke-width="8" stroke-linecap="round"/><g fill="B"><circle cx="57" cy="52" r="3"/><circle cx="66" cy="52" r="3"/><circle cx="29" cy="74" r="3"/><circle cx="36" cy="74" r="3"/><circle cx="87" cy="70" r="3"/><circle cx="94" cy="70" r="3"/></g>',
  mando:'<path d="M34 38h52q24 0 26 36t-16 24q-8 0-16-18H40q-8 18-16 18-18 12-16-24t26-36z" fill="A"/><path d="M36 50v20M26 60h20" stroke="N" stroke-width="7"/><circle cx="78" cy="66" r="6" fill="B"/><circle cx="90" cy="54" r="6" fill="B"/>'
};
const DE = {overwatch:'rayo', battlefield2042:'tanque', monsterhunterwilds:'bestia', efootball:'balon', easportsfc:'balon', battlefield1:'tanque', nioh:'espada', smite:'rayo', fortnite:'caida', callofduty:'mira', pubg:'caida', battlefield6:'ciudad', warthunder:'tanque', apexlegends:'caida', helldivers2:'planeta', marvelrivals:'rayo', bodycam:'linterna', thefinals:'ciudad', deadbydaylight:'luna', destiny2:'planeta', arcraiders:'robot', deadlock:'ciudad', rainbowsixsiege:'mira', gtavi:'ciudad', counterstrike2:'mira', rust:'hacha', seaofthieves:'barco', teamfortress2:'rayo', amongus:'sospecha', eldenring:'espada', phasmophobia:'linterna', valheim:'hacha', ittakestwo:'pareja', repo:'caja', terraria:'pico', lethalcompany:'caja', stardewvalley:'brote', left4dead2:'horda'};
const PAL = [['#ff5d43','#fff0d9','#ffd21f','#3a0f1d'],['#1f49d8','#e9f3ff','#ff8a3c','#0b1746'],['#0c8f7c','#eafff2','#ffcf3f','#062f33'],['#ffbf1f','#fff8e2','#e8354f','#42210b'],['#7a35d6','#f7eaff','#4fe0c2','#240a4a'],['#e63d86','#fff0f6','#ffd84a','#430a2b'],['#26303f','#e9edf2','#ff5a4a','#0b0f16'],['#58a6e8','#ffffff','#ff5d8f','#12304d'],['#7c4a2d','#ffeccf','#ff9d2e','#2a140a'],['#2f7d3b','#f0ffe0','#ffe04a','#0d2f17']];
const hash = x => { let h = 7; for (const c of x) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, _pc = {};
function dibuja(nombre) {
  if (_pc[nombre]) return _pc[nombre];
  const g = slug(nombre), h = hash(g), [f, a, b, n] = PAL[h % PAL.length], ks = Object.keys(MOTIVO), m = MOTIVO[DE[g] || ks[(h >> 4) % ks.length]];
  const ls = []; for (const w of nombre.toUpperCase().replace(/-/g, '- ').split(/\s+/)) { const u = ls.length - 1; if (u >= 0 && (ls[u] + ' ' + w).length <= 9) ls[u] += ' ' + w; else ls.push(w); }
  const l = ls.slice(0, 3), mx = Math.max(...l.map(x => x.length)), fs = Math.min(30, 158 / mx, 54 / l.length), e = x => x.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160" width="360" height="480"><path fill="${f}" d="M0 0h120v160H0z"/><path fill="${a}" opacity=".16" d="M0 ${30 + h % 40}L120 ${h % 30}v46L0 ${90 + h % 30}z"/><g transform="translate(15 6) scale(.75)">${m.replace(/"A"/g, `"${a}"`).replace(/"B"/g, `"${b}"`).replace(/"N"/g, `"${n}"`)}</g><path fill="${n}" d="M0 100h120v60H0z"/>${l.map((x, i) => `<text x="60" y="${130 + (i - (l.length - 1) / 2) * fs * 1.02 + fs * .35}" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${fs}" text-anchor="middle" fill="${a}">${e(x)}</text>`).join('')}</svg>`;
  return _pc[nombre] = 'data:image/svg+xml,' + encodeURIComponent(svg);
}
// Iconos de casilla: una sola familia de línea, tinta con un detalle champán
const li = (d, ac = '') => `<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${d}${ac && `<g stroke="#b08d50">${ac}</g>`}</g>`;
const ICO = {
  start:li('<circle cx="50" cy="50" r="38"/><path d="M50 6v14M50 80v14M6 50h14M80 50h14"/>', '<circle cx="50" cy="50" r="20"/><path d="M50 49v2"/>'),
  ban:li('<rect x="16" y="14" width="68" height="72" rx="6"/><path d="M33 14v20M33 66v20M50 14v18M50 68v18M67 14v20M67 66v20"/>', '<rect x="34" y="46" width="32" height="22" rx="4"/><path d="M41 46v-5a9 9 0 0 1 18 0v5"/>'),
  afk:li('<circle cx="50" cy="54" r="36"/><path d="M50 18v72M14 54h72M25 29l50 50M75 29L25 79"/>', '<path d="M42 6h16l-8 14z"/><circle cx="50" cy="54" r="9"/>'),
  rabia:li('<path d="M14 72a38 38 0 1 1 72 0"/><path d="M50 66L70 38"/>', '<path d="M26 60l-6-2M36 40l-4-6M50 33v-7"/><path d="M30 86h40"/>'),
  cofre:li('<path d="M14 46V38q0-18 18-18h36q18 0 18 18v8zM14 46h72v36H14z"/>', '<path d="M42 40h16v18H42zM50 48v3"/>'),
  solitario:li('<rect x="20" y="10" width="60" height="80" rx="9"/><path d="M40 38l12-9v42M40 71h24"/>', '<path d="M30 22h3M67 78h3"/>'),
  traicion:li('<path d="M80 12L42 58l-8-8L74 14zM26 54l20 20"/><path d="M34 66L18 82"/>', '<circle cx="15" cy="85" r="5"/><path d="M66 62q10 12 10 18a10 10 0 0 1-20 0q0-6 10-18z"/>'),
  compartir:li('<path d="M10 40l18-16 22 12 22-12 18 16-14 26-26 18-26-18z"/>', '<path d="M50 36L36 52q8 8 16 0l22 14"/>'),
  bomba:li('<circle cx="44" cy="60" r="28"/><path d="M58 35l8-8 9 9-8 8"/>', '<path d="M72 28q6-12 16-8M90 8v5M96 26l-4-2M28 54q3-9 11-11"/>'),
  caja:li('<path d="M50 12l36 18v40L50 88 14 70V30z"/><path d="M14 30l36 18 36-18M50 48v40"/>', '<path d="M63 60q0-6 6-7t6 5q0 5-7 8M67 74v1"/>'),
  subasta:li('<path d="M34 34l20-20 22 22-20 20zM45 45L14 76l8 8 31-31"/>', '<path d="M50 86h38M56 76h26"/>'),
  minoria:li('<circle cx="28" cy="34" r="11"/><circle cx="28" cy="70" r="11"/><circle cx="54" cy="52" r="11"/>', '<circle cx="82" cy="52" r="9"/><path d="M82 34v-8M76 29l6-6 6 6"/>'),
  ddos:li('<rect x="14" y="14" width="72" height="24" rx="5"/><path d="M42 62H19a5 5 0 0 1-5-5V43h72v14"/><path d="M28 26h1M42 26h1"/>', '<path d="M66 46L50 70h16l-6 20 22-28H66z"/>'),
  lag:li('<path d="M26 12h48M26 88h48M32 12v14q0 12 18 24 18-12 18-24V12M32 88V74q0-12 18-24 18 12 18 24v14"/>', '<path d="M43 30h14M41 78h18"/>'),
  reporte:li('<path d="M24 90V12"/><path d="M24 16h52L64 34l12 18H24"/>', '<path d="M46 26v8M46 42v1"/>'),
  hackeo:li('<rect x="12" y="30" width="76" height="52" rx="8"/><path d="M12 46h76"/>', '<path d="M62 64h12M30 18l8 8 14-14"/>'),
  escudo:li('<path d="M50 8l36 12v26q0 30-36 46-36-16-36-46V20z"/>', '<path d="M35 48l11 12 20-23"/>'),
  goban:li('<path d="M16 40h16l34-20v56L32 58H16z"/><path d="M26 58l6 26h12l-5-22"/>', '<path d="M78 34l10-6M80 48h12M78 62l10 6"/>'),
  P:li('<rect x="20" y="46" width="60" height="42" rx="7"/><path d="M32 46V32a18 18 0 0 1 35-6"/>', '<path d="M38 67l9 9 17-19"/>'),
  L:li('<path d="M16 46h68v40H16zM10 28h80v18H10z"/>', '<path d="M50 28v58M50 28q-22 0-20-12 12-6 20 12 8-18 20-12 2 12-20 12"/>'),
  C:li('<path d="M22 10h38l18 18v62H22zM60 10v18h18"/>', '<path d="M35 46h30M35 60h30M35 74h16"/>'),
  T:li('<circle cx="50" cy="50" r="38"/>', '<path d="M50 30v38M35 54l15 15 15-15"/>'),
  S0:li('<rect x="10" y="54" width="80" height="26" rx="5"/><path d="M24 54V20h52v34"/>', '<path d="M74 67h2M24 67h20"/>'),
  S1:li('<rect x="6" y="30" width="88" height="42" rx="14"/>', '<path d="M30 30v42M70 30v42"/>'),
  S2:li('<path d="M28 76a19 19 0 0 1-2-38 25 25 0 0 1 48-3 20 20 0 0 1-2 41z"/>', '<path d="M45 48l15 9-15 9z"/>'),
  S3:li('<rect x="26" y="8" width="48" height="84" rx="6"/>', '<circle cx="50" cy="34" r="12"/><circle cx="50" cy="66" r="12"/>'),
  V0:li('<path d="M10 42a56 56 0 0 1 80 0M25 57a35 35 0 0 1 50 0"/>', '<path d="M39 71a16 16 0 0 1 22 0M50 84v1"/>'),
  V1:li('<rect x="16" y="12" width="68" height="22" rx="4"/><rect x="16" y="39" width="68" height="22" rx="4"/><rect x="16" y="66" width="68" height="22" rx="4"/>', '<path d="M28 23h1M28 50h1M28 77h1M52 23h18M52 50h18M52 77h18"/>'),
  V2:li('<path d="M58 8L22 56h24l-6 36 38-50H53z"/>')};
const ico = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICO[k]}</svg>`;
// Iconos de interfaz, a 24 px
const UI = {enlace:'<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500"/>', audio:'<path d="M9 18V6l11-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>', mudo:'<path d="M9 18V6l11-2v12M3 3l18 18"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>', cerrar:'<path d="M6 6l12 12M18 6L6 18"/>', trato:'<path d="M4 8h14l-4-4M20 16H6l4 4"/>', candado:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const ui = k => `<svg class="ui" viewBox="0 0 24 24" aria-hidden="true">${UI[k]}</svg>`;
const LOGO = '<span class="logo" data-t="RAGEQUIT">RAGEQUIT</span>';

// Billetes del Banco de Ragequit: dibujo propio, un color y un emblema por valor
const VALORES = [500, 100, 50, 20, 10, 5, 1], TINTA = {500:['#e2cd9c', '#5c4517'], 100:['#b4cabc', '#1c4333'], 50:['#d9b8af', '#6b2b24'], 20:['#b4c5d5', '#22405f'], 10:['#dcc19a', '#6b4212'], 5:['#c8c0d6', '#44355f'], 1:['#e6e1d5', '#4b473e']};
const EMBLEMA = {500:'M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z', 100:'M9 13h22q8 0 8 10t-6 10q-4 0-6-6H13q-2 6-6 6-6 0-6-10t8-10z', 50:'M5 4h30v26l-4 7H9l-4-7z', 20:'M7 5h26l5 31H2z', 10:'M9 15a11 11 0 0 1 22 0v11a11 11 0 0 1-22 0z', 5:'M14 4h12v10h10v12H26v10H14V26H4V14h10z', 1:'M20 4L36 20 20 36 4 20z'};
const _bi = {};
function fondoBillete(d) {
  if (_bi[d]) return _bi[d]; const [f, t] = TINTA[d]; let r = ''; for (let i = 0; i < 12; i++) r += `<ellipse cx="100" cy="50" rx="46" ry="13" transform="rotate(${i * 15} 100 50)"/>`;
  let o = ''; for (let i = 0; i < 7; i++) o += `<path d="M10 ${18 + i * 10.7}q22 -9 45 0t45 0 45 0 45 0"/>`;
  return _bi[d] = 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><path fill="${f}" d="M0 0h200v100H0z"/><g fill="none" stroke="${t}" stroke-width=".8" opacity=".3">${o}</g><g fill="none" stroke="${t}" stroke-width=".9" opacity=".6">${r}</g><circle cx="100" cy="50" r="31" fill="${f}" stroke="${t}" stroke-width="3"/><circle cx="100" cy="50" r="27" fill="none" stroke="${t}" stroke-width="1"/><g fill="${t}" opacity=".85"><path transform="translate(22 32) scale(.9)" d="${EMBLEMA[d]}"/><path transform="translate(142 32) scale(.9)" d="${EMBLEMA[d]}"/></g><path d="M5 5h190v90H5z" fill="none" stroke="${t}" stroke-width="2.5"/><path d="M9 9h182v82H9z" fill="none" stroke="${t}" stroke-width="1"/><g font-family="Arial,sans-serif" font-weight="700" font-size="13" fill="${t}"><text x="14" y="24">${d}</text><text x="186" y="86" text-anchor="end">${d}</text></g></svg>`).replace(/'/g, '%27') + '")';
}
const billete = d => `<span class="billete" style='background-image:${fondoBillete(d)};color:${TINTA[d][1]}'><b>${d}</b></span>`;
const desglosa = n => { const o = {}; for (const d of VALORES) { const k = Math.floor(n / d); if (k) o[d] = k; n -= k * d; } return o; };
const enLista = b => VALORES.flatMap(d => Array(b?.[d] || 0).fill(d));
