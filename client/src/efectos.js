/* Efectos de interacción de TIBURONES (sin librerías externas).
   - Onda (ripple) al tocar botones
   - Botón magnético: el botón se acerca un poco al cursor
   - Luz que sigue al cursor + inclinación suave en tarjetas (estilos Cristal y Bento)
   - Guarda el último clic para el cambio de tema en círculo
   Todo se apaga solo si el usuario tiene "reducir movimiento" activado. */

import { flushSync } from 'react-dom';

const REDUCIR = '(prefers-reduced-motion: reduce)';
const PUNTERO_FINO = '(hover: hover) and (pointer: fine)';
const SELECTOR_ONDA = '.btn, .opciones-eleccion, .mini, .estilo-opcion';
const SELECTOR_TARJETA = '.card, .hero';
const ESTILOS_CON_LUZ = ['holo', 'cristal', 'bento'];

const sinMovimiento = () => matchMedia(REDUCIR).matches;
const puntero = () => matchMedia(PUNTERO_FINO).matches;

function onda(e) {
  if (sinMovimiento()) return;
  const el = e.target.closest && e.target.closest(SELECTOR_ONDA);
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  const r = el.getBoundingClientRect();
  const d = Math.max(r.width, r.height) * 2;
  const s = document.createElement('span');
  s.className = 'sd-onda';
  s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  el.classList.add('sd-onda-host');
  el.appendChild(s);
  s.addEventListener('animationend', () => s.remove(), { once: true });
}

/* Modo ligero: en equipos modestos (poca memoria o pocos núcleos), con ahorro de datos o con "reducir movimiento"
   se apagan las partículas, los desenfoques y las animaciones continuas para que la app no se trabe. */
export function equipoModesto() {
  const n = navigator;
  return (n.deviceMemory && n.deviceMemory <= 4) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4) || !!(n.connection && n.connection.saveData) || sinMovimiento();
}

export function iniciarEfectos() {
  if (window.__sdEfectos) return;
  window.__sdEfectos = true;
  if (equipoModesto()) document.documentElement.dataset.ligero = '1';

  // Último clic: sirve de centro para la animación de cambio de tema
  addEventListener('pointerdown', e => { window.__sdClic = { x: e.clientX, y: e.clientY }; onda(e); }, true);

  let tarjeta = null, boton = null, cuadro = 0, ultimo = null;

  const soltarTarjeta = () => {
    if (!tarjeta) return;
    tarjeta.style.removeProperty('--rx'); tarjeta.style.removeProperty('--ry');
    tarjeta.classList.remove('sd-viva'); tarjeta = null;
  };
  const soltarBoton = () => {
    if (!boton) return;
    boton.style.transform = ''; boton.classList.remove('sd-iman'); boton = null;
  };
  // Las tarjetas con formularios o tablas no se inclinan: estorba al escribir.
  const inclinable = el => !el.querySelector('input,select,textarea,table,video,canvas');

  const mover = () => {
    cuadro = 0;
    const e = ultimo; if (!e) return;
    const estilo = document.documentElement.dataset.estilo;

    const b = e.target.closest && e.target.closest('.btn:not([disabled])');
    if (b !== boton) soltarBoton();
    if (b && !b.closest('.nav-flotante, .qr-alumno-modal, .tutorial-modal')) {
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.classList.add('sd-iman');
      b.style.transform = `translate(${(dx * 8).toFixed(1)}px,${(dy * 6).toFixed(1)}px)`;
      boton = b;
    }

    const t = ESTILOS_CON_LUZ.includes(estilo) && e.target.closest ? e.target.closest(SELECTOR_TARJETA) : null;
    if (t !== tarjeta) soltarTarjeta();
    if (!t) return;
    const r = t.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    t.style.setProperty('--mx', x + 'px'); t.style.setProperty('--my', y + 'px');
    t.classList.add('sd-viva');
    if (false && inclinable(t) && r.width < 760) {   // inclinación desactivada: repinta la tarjeta en cada movimiento
      t.style.setProperty('--ry', (((x / r.width) - .5) * 5).toFixed(2) + 'deg');
      t.style.setProperty('--rx', (((y / r.height) - .5) * -5).toFixed(2) + 'deg');
    }
    tarjeta = t;
  };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (sinMovimiento() || !puntero() || document.documentElement.dataset.ligero) return;
    ultimo = e;
    if (!cuadro) cuadro = requestAnimationFrame(mover);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { soltarTarjeta(); soltarBoton(); });
}

/* Cambia el tema con una mancha de tinta que crece desde el botón y deja ver el tema nuevo.
   Usa la API nativa "View Transitions"; si el navegador no la tiene, cambia sin animación. */
const TINTA = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><path fill='black' d='M100 8c14 0 18 14 30 16 14 3 26-6 36 6 9 11 0 22 4 34 3 12 18 14 18 30 0 15-14 17-16 30-2 13 9 24-2 34-11 9-23 1-35 5-12 4-15 19-30 19s-18-15-30-19c-12-4-24 4-34-5-11-10 0-21-2-34-2-13-16-15-16-30 0-16 15-18 18-30 4-12-5-23 4-34 10-12 22-3 36-6 12-2 16-16 30-16z'/></svg>\")";
export function transicionTema(aplicar) {
  const raiz = document.documentElement;
  if (!document.startViewTransition || sinMovimiento()) return aplicar();
  const c = window.__sdClic || { x: innerWidth - 36, y: 36 };
  const radio = Math.hypot(Math.max(c.x, innerWidth - c.x), Math.max(c.y, innerHeight - c.y));
  const T = Math.round(radio * 2 / 0.62);                       // la mancha, en su punto más pequeño, ya cubre todo
  raiz.classList.add('sd-cambiando-tema');
  raiz.style.setProperty('--sd-tinta', TINTA);
  const t = document.startViewTransition(aplicar);
  t.ready.then(() => raiz.animate(
    [
      { maskSize: '0px 0px', maskPosition: `${c.x}px ${c.y}px`, transform: 'rotate(0deg)' },
      { maskSize: `${T}px ${T}px`, maskPosition: `${c.x - T / 2}px ${c.y - T / 2}px` }
    ],
    { duration: 900, fill: 'forwards', easing: 'cubic-bezier(.5,.05,.25,1)', pseudoElement: '::view-transition-new(root)' }
  )).catch(() => {});
  t.finished.finally(() => { raiz.classList.remove('sd-cambiando-tema'); raiz.style.removeProperty('--sd-tinta'); });
}

/* Glass Dissolve entre funciones: al cambiar de pantalla, la anterior se disuelve (desenfoque + luz roja)
   y debajo aparece la nueva. Usa "View Transitions"; si el navegador no la tiene, cambia sin animación.
   Solo en el estilo holográfico y respetando "reducir movimiento". */
export function transicionPagina(aplicar) {
  const raiz = document.documentElement;
  if (!document.startViewTransition || raiz.dataset.ligero || raiz.dataset.estilo !== 'holo' || raiz.classList.contains('sd-cambiando-tema')) return aplicar();
  raiz.classList.add('sd-vt-pagina');
  const t = document.startViewTransition(() => { flushSync(aplicar); });
  t.finished.finally(() => raiz.classList.remove('sd-vt-pagina'));
}
