/* Sonidos tecnológicos de la pantalla de acceso.
   - Se generan en el navegador con la Web Audio API: no hay archivos de audio ni librerías.
   - Empiezan SILENCIADOS. El usuario los activa con el botón de la esquina superior derecha.
   - El audio solo se crea después de un toque (los navegadores bloquean el sonido automático).
   - Volumen bajo a propósito: son efectos discretos. */

const LLAVE = 'sd_sonido';
const VOL = 0.07;
let ctx = null, maestro = null, ruido = null;
const oyentes = new Set();

const leer = () => { try { return localStorage.getItem(LLAVE) === '1'; } catch { return false; } };
let encendido = leer();

function audio() {
  if (!encendido) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    maestro = ctx.createGain(); maestro.gain.value = VOL; maestro.connect(ctx.destination);
    const n = ctx.sampleRate * 1.2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ruido = buf;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/* Un tono con envolvente suave. f0 -> f1 es el barrido de frecuencia. */
function tono({ tipo = 'sine', f0, f1 = f0, dur = 0.12, vol = 1, t0 = 0, filtro }) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let salida = g;
  if (filtro) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; g.connect(f); salida = f; }
  o.connect(g); salida.connect(maestro); o.start(t); o.stop(t + dur + 0.05);
}
/* Soplido de ruido filtrado (para la disolución). */
function soplo({ f0, f1, dur = 0.6, vol = 1, t0 = 0 }) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + t0, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = ruido; f.type = 'bandpass'; f.Q.value = 1.4;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(maestro); s.start(t); s.stop(t + dur + 0.05);
}

const sonido = {
  activo: () => encendido,
  suscribir(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
  alternar() {
    encendido = !encendido;
    try { localStorage.setItem(LLAVE, encendido ? '1' : '0'); } catch { /* sin almacenamiento */ }
    oyentes.forEach(fn => fn(encendido));
    if (encendido) { audio(); tono({ f0: 880, f1: 1320, dur: 0.14, vol: 0.9 }); }   // confirma que quedó activo
  },
  clic() { tono({ tipo: 'triangle', f0: 1900, f1: 1150, dur: 0.05, vol: 0.55 }); },
  morph() { tono({ tipo: 'sine', f0: 260, f1: 840, dur: 0.55, vol: 0.7, filtro: 1800 }); tono({ tipo: 'sine', f0: 390, f1: 1260, dur: 0.55, vol: 0.25, filtro: 2400, t0: 0.03 }); },
  disolver() { soplo({ f0: 500, f1: 3200, dur: 0.6, vol: 0.7 }); tono({ f0: 1300, f1: 2600, dur: 0.5, vol: 0.18, t0: 0.05 }); },
  exito() { tono({ f0: 660, dur: 0.13, vol: 0.7 }); tono({ f0: 990, dur: 0.2, vol: 0.7, t0: 0.11 }); },
  error() { tono({ tipo: 'square', f0: 200, f1: 150, dur: 0.16, vol: 0.4, filtro: 900 }); },
  entrada() { [440, 660, 880].forEach((f, i) => tono({ f0: f, dur: 0.7, vol: 0.45, t0: i * 0.06, filtro: 2200 })); soplo({ f0: 800, f1: 4000, dur: 0.7, vol: 0.4 }); }
};

export default sonido;
