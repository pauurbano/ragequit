// Todo lo que puedes tocar sin miedo: juegos, casillas, precios y cartas.
'use strict';

// Vuestro ranking, del más BARATO al más CARO. Con 6 jugadores entran los 34,
// con 5 se quitan los 6 primeros y con 4 se quitan los 12 primeros.
const RANKING = [
  'Stardew Valley','Left 4 Dead 2','Terraria','Dead by Daylight','It Takes Two','Lethal Company', // solo con 6
  'eFootball','War Thunder','Valheim','Helldivers 2','REPO','Sea of Thieves', // con 5 y 6
  'Among Us','EA Sports FC','Bodycam','Call of Duty','Overwatch','Battlefield 1','The Finals','Marvel Rivals','PUBG','Battlefield 6',
  'Destiny 2','Rust','ARC Raiders','Phasmophobia','Counter-Strike 2','GTA VI','Nioh','Rainbow Six Siege','Apex Legends','Fortnite','Smite','Deadlock'];
const lista = tam => RANKING.slice({40:12, 48:6, 56:0}[tam]);
// Si la lista se queda corta, estos rellenan el extremo barato.
const RELLENO = ['Clon del móvil','Demo de 2009','Juego con 40 anuncios','Simulador de cola','Port cutre','Beta eterna','Pay to win','Juego de la caja de cereales','Secuela innecesaria','Early access abandonado','El que regalaban','MMO vacío','Crypto-juego','El de la feria','Asset flip','Remake sin alma','Quiz del bar','Juego del banner','Shooter genérico','Survival genérico','Battle royale n.º 87','Launcher del launcher','El que no arranca','Solo en ruso','Lag: el juego','Hecho en una tarde','Tutorial de 6 horas','Sin mando','Sin servidores','Sin amigos','Sin sonido','Sin gracia','Sin parche','Sin nombre'];
const COLORES = ['#8a5a3c','#7fb0c6','#c4708c','#cf8240','#b5423a','#d8b13e','#418a5e','#3b61a0','#7c5aa5','#2f8d88','#8d8f92','#9d3a60'];
const PLATAFORMAS = ['Nintendo Switch','PlayStation','Xbox','PC'];
const SERVICIOS = ['Fibra óptica','Servidor','Electricidad'];
const TASAS = [['Suscripción anual',200],['Skin legendaria',100],['Pase de batalla',150]];

// P juego · S plataforma · V servicio · T tasa · L loot box · C notas del parche
const MAPAS = {
  40: { lados:['PPLSPPCPT','PPVPSPCPP','PLPPSPPVP','PPCSPLPTP'], grupos:[2,3,3,3,3,3,3,2], mejoras:32, leyendas:12 },
  48: { lados:['PPLPSPPCPTP','PVPPLSPPCPP','PPCPPSVPPLP','PPLPSPCPPTP'], grupos:[2,3,3,3,3,3,3,3,3,2], mejoras:40, leyendas:15 },
  56: { lados:['PPLPPSPVPCPTP','PPVPPLSPPCPPP','PLPPPSPPTPPCP','PPCPSPPVPLPTP'], grupos:[2,3,3,3,3,3,3,3,3,3,3,2], mejoras:48, leyendas:18 }
};
const ESQUINAS = [{t:'start',name:'Spawn'},{t:'ban',name:'Baneo'},{t:'afk',name:'Minijuego'},{t:'goban',name:'¡Reportado!'}];

function elegir(lista, n) {
  const l = [...new Set(lista.map(x => String(x).trim().slice(0, 32)).filter(Boolean))];
  if (l.length > n) return Array.from({length:n}, (_, i) => l[Math.round(i * (l.length - 1) / (n - 1))]);
  return RELLENO.filter(x => !l.includes(x)).slice(0, n - l.length).concat(l);
}
function crear(tam, propia) {
  const m = MAPAS[tam], N = m.grupos.reduce((a, b) => a + b), nombres = elegir(propia || lista(tam), N), G = m.grupos.length;
  const juegos = [];
  m.grupos.forEach((k, g) => { while (k--) juegos.push(g); });
  const tiles = []; let p = 0, s = 0, v = 0, t = 0;
  m.lados.forEach((lado, i) => {
    tiles.push({...ESQUINAS[i]});
    for (const c of lado) {
      if (c === 'P') {
        const x = p / (N - 1), g = juegos[p], price = Math.round((60 + 340 * x ** 1.05) / 10) * 10;
        const base = Math.max(2, Math.round(price * (.035 + .09 * x)));
        const rent = [base, ...[[5,4.4],[14,11],[40,26],[66,33],[95,41]].map(([a, b]) => Math.round(base * (a + (b - a) * x) / 5) * 5)];
        tiles.push({t:'P', name:nombres[p], g, color:COLORES[g], price, rent, up:50 * (1 + Math.floor(4 * g / G))}); p++;
      } else if (c === 'S') tiles.push({t:'S', name:PLATAFORMAS[s++], price:200});
      else if (c === 'V') tiles.push({t:'V', name:SERVICIOS[v++], price:150});
      else if (c === 'T') { const [name, amt] = TASAS[t++]; tiles.push({t:'T', name, amt}); }
      else tiles.push({t:c, name:c === 'L' ? 'Loot box' : 'Notas del parche'});
    }
  });
  return tiles;
}

// Cartas nuevas:
//   mano: se guardan en secreto (máximo 2) y se usan después: ddos, lag, reporte, hackeo. El escudo salta solo
//   caos: pasan al momento: cruce, servidor, rebaja
// Efectos: cash, each (de/para cada rival), go (casilla), near (S/V), back, ban, pardon, fix [por mejora, por leyenda]
const CARTAS = {
  L: [
    {x:'Teletransporte gratis al Spawn. Cobra al llegar.', go:'start'},
    {x:'Te invitan a probar el mejor juego del tablero. Ve allí.', go:'last'},
    {x:'Te pica la nostalgia: vuelve al peor juego del tablero.', go:'first'},
    {x:'El algoritmo te recomienda un juego normalito. Ve a verlo.', go:'mid'},
    {x:'Cambias de setup. Ve a la plataforma más cercana; si tiene dueño, paga el doble.', near:'S'},
    {x:'Cambias de setup otra vez. Ve a la plataforma más cercana; si tiene dueño, paga el doble.', near:'S'},
    {x:'Se cae la conexión. Ve al servicio más cercano; si tiene dueño, paga 10 veces los dados.', near:'V'},
    {x:'Lag. Retrocedes 3 casillas.', back:3},
    {x:'Un moderador colega te debe una. Guarda este indulto.', pardon:1},
    {x:'Te pillan con aimbot. Baneado.', ban:1},
    {x:'Te toca un cuchillo dorado y lo vendes.', cash:150},
    {x:'Tu clip se hace viral.', cash:50},
    {x:'Compras una caja y sale un grafiti repetido.', cash:-15},
    {x:'Pierdes la apuesta del 1 contra 1: paga a cada rival.', each:-50},
    {x:'Toca actualizar tus servidores.', fix:[25,100]},
    {x:'Ganas el torneo del barrio.', cash:100},
    {x:'DDoS. Tumba los servidores de un juego rival.', mano:'ddos'},
    {x:'Lag. Alguien va a jugar a tirones.', mano:'lag'},
    {x:'Hackeo. Tienes la contraseña de la cartera de otro.', mano:'hackeo'},
    {x:'Escudo antitrampas. Que lo intenten.', mano:'escudo'},
    {x:'Cuentas cruzadas. Dos jugadores han iniciado sesión donde no era.', caos:'cruce'},
    {x:'Rebajas de Steam. Se vacían las estanterías.', caos:'rebaja'}
  ],
  C: [
    {x:'Parche 1.0: reaparición instantánea. Ve al Spawn y cobra.', go:'start'},
    {x:'Un bug te duplica la cartera y nadie lo reporta.', cash:200},
    {x:'Se te cae el agua en el teclado.', cash:-50},
    {x:'Reembolsan ese juego que jugaste 1 h 59 min.', cash:50},
    {x:'Apelación aceptada por adelantado. Guarda este indulto.', pardon:1},
    {x:'El antitrampas ha encontrado algo raro. Baneado.', ban:1},
    {x:'Es tu cumple y cada rival te invita a una skin.', each:10},
    {x:'Te devuelven parte de la suscripción.', cash:20},
    {x:'Vendes tu gráfica vieja.', cash:100},
    {x:'Revientas el mando contra la pared. Compra otro.', cash:-100},
    {x:'La silla gaming te destroza la espalda. Fisio.', cash:-50},
    {x:'Haces de coach una tarde.', cash:25},
    {x:'Auditoría de contenido.', fix:[40,115]},
    {x:'Vendes cromos de Steam uno a uno.', cash:10},
    {x:'Una marca te patrocina el directo.', cash:100},
    {x:'Encuentras una clave sin canjear en un cajón y la vendes.', cash:100},
    {x:'Reporte falso. Tienes el dedo en el botón de denunciar.', mano:'reporte'},
    {x:'Lag. Le has cogido el wifi a alguien.', mano:'lag'},
    {x:'DDoS. Un juego rival se va a mantenimiento.', mano:'ddos'},
    {x:'Escudo antitrampas. Instalado y al día.', mano:'escudo'},
    {x:'Cambio de servidor. Todo el mundo aparece donde no estaba.', caos:'servidor'},
    {x:'Cuentas cruzadas. El parche mezcla dos bibliotecas.', caos:'cruce'}
  ]
};
module.exports = {MAPAS, CARTAS, crear};
