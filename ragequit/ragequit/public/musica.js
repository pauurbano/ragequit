'use strict';
// Música de fondo original y generativa: piano eléctrico, contrabajo y escobillas muy suaves.
// Se compone sola mientras suena, así que no hay archivos que descargar ni un bucle que canse.
const Musica = (() => {
  const BPM = 74, N = 60 / BPM, hz = m => 440 * 2 ** ((m - 69) / 12), al = a => a[Math.floor(Math.random() * a.length)];
  // acordes: [bajo, voces, notas para la melodía]
  const A = [[41, [57, 60, 64, 67], [72, 74, 76, 79]], [40, [55, 59, 62, 66], [71, 74, 76, 78]], [45, [55, 60, 64, 71], [72, 76, 79, 83]], [38, [53, 57, 60, 64], [69, 72, 76, 77]], [43, [53, 57, 59, 64], [69, 71, 74, 76]], [48, [52, 59, 62, 67], [71, 74, 76, 79]], [46, [53, 57, 62, 65], [69, 72, 74, 77]], [45, [55, 61, 64, 70], [70, 73, 76, 79]]];
  const FORMA = [[0, 1, 2, 3], [0, 4, 5, 7], [3, 4, 5, 2], [6, 5, 3, 7]];
  let c = null, sal = null, eco = null, v = .35, t = 0, compas = 0, reloj = 0, ruido = null, orden = [];
  function monta(ctx) {
    c = ctx; sal = c.createGain(); sal.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; sal.connect(lp).connect(c.destination);
    eco = c.createGain(); eco.gain.value = .26; const d = c.createDelay(1), f = c.createGain(), q = c.createBiquadFilter(); d.delayTime.value = N * .75; f.gain.value = .34; q.type = 'lowpass'; q.frequency.value = 1500; eco.connect(d).connect(q).connect(f).connect(d); q.connect(sal);
    ruido = c.createBuffer(1, c.sampleRate * .3, c.sampleRate); const b = ruido.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  }
  function tecla(m, ini, dur, vol, conEco) { // campanilla suave por FM
    const o = c.createOscillator(), mo = c.createOscillator(), ig = c.createGain(), g = c.createGain(), f = hz(m); o.frequency.value = f; mo.frequency.value = f * 2; ig.gain.setValueAtTime(f * .9, ini); ig.gain.exponentialRampToValueAtTime(f * .05, ini + .5); mo.connect(ig).connect(o.frequency);
    g.gain.setValueAtTime(.0001, ini); g.gain.exponentialRampToValueAtTime(vol, ini + .025); g.gain.exponentialRampToValueAtTime(.0001, ini + dur); o.connect(g); g.connect(sal); if (conEco) g.connect(eco); o.start(ini); mo.start(ini); o.stop(ini + dur + .05); mo.stop(ini + dur + .05);
  }
  function bajo(m, ini, dur) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); g.gain.setValueAtTime(.0001, ini); g.gain.exponentialRampToValueAtTime(.3, ini + .02); g.gain.exponentialRampToValueAtTime(.0001, ini + dur); o.connect(g).connect(sal); o.start(ini); o.stop(ini + dur + .05); }
  function escoba(ini, vol, frec) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = frec; f.Q.value = .7; g.gain.setValueAtTime(vol, ini); g.gain.exponentialRampToValueAtTime(.0001, ini + .16); s.connect(f).connect(g).connect(sal); s.start(ini, Math.random() * .1, .2); }
  function escribe() {
    if (compas % 4 === 0) orden = FORMA[Math.floor(compas / 4) % 4]; const [b, voz, mel] = A[orden[compas % 4]], suave = Math.floor(compas / 8) % 3 === 2;
    voz.forEach((m, i) => { tecla(m, t + i * .018, N * 3.4, .05, false); if (!suave && Math.random() < .55) tecla(m, t + N * 2.5 + i * .01, N * 1.2, .028, false); });
    bajo(b, t, N * 1.8); if (!suave) { bajo(b + al([0, 7, 12]), t + N * 2, N * 1.4); if (Math.random() < .3) bajo(b + al([5, 7, 10]), t + N * 3.5, N * .5); }
    if (!suave) for (let k = 0; k < 8; k++) escoba(t + N * (k / 2 + (k % 2 ? .08 : 0)), k % 4 === 2 ? .05 : k % 2 ? .012 : .022, k % 4 === 2 ? 2400 : 6500);
    let x = al([0, .5, 1]); while (x < 3.6) { if (Math.random() < (suave ? .4 : .62)) tecla(al(mel) + (Math.random() < .12 ? 12 : 0), t + N * x, N * 1.6, .042, true); x += al([.5, 1, 1, 1.5]); }
    t += N * 4; compas++;
  }
  const pulso = () => { if (!v || c.state !== 'running') return; if (t < c.currentTime) t = c.currentTime + .1; while (t < c.currentTime + 3) escribe(); };
  return {
    arranca(ctx) { if (c || !v) return; monta(ctx); reloj = setInterval(pulso, 500); pulso(); sal.gain.setTargetAtTime(v * v * 1.7, c.currentTime, 1.2); },
    vol(x, ctx) { v = x; if (!c) { if (x && ctx) this.arranca(ctx); return; } sal.gain.setTargetAtTime(v * v * 1.7, c.currentTime, .12); if (v) pulso(); },
    get suena() { return !!c && v > 0; }
  };
})();
