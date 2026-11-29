/* Efectos de interacción de TIBURONES (sin librerías externas).
   - Onda (ripple) al tocar botones
   - Botón magnético: el botón se acerca un poco al cursor
   - Luz que sigue al cursor + inclinación suave en tarjetas (estilos Cristal y Bento)
   - Guarda el último clic para el cambio de tema en círculo
   Todo se apaga solo si el usuario tiene "reducir movimiento" activado. */

const REDUCIR = '(prefers-reduced-motion: reduce)';
const PUNTERO_FINO = '(hover: hover) and (pointer: fine)';
const SELECTOR_ONDA = '.btn, .opciones-eleccion, .mini, .estilo-opcion';
const SELECTOR_TARJETA = '.card, .hero';
const ESTILOS_CON_LUZ = ['cristal', 'bento'];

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

export function iniciarEfectos() {
  if (window.__sdEfectos) return;
  window.__sdEfectos = true;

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
    if (inclinable(t) && r.width < 760) {
      t.style.setProperty('--ry', (((x / r.width) - .5) * 5).toFixed(2) + 'deg');
      t.style.setProperty('--rx', (((y / r.height) - .5) * -5).toFixed(2) + 'deg');
    }
    tarjeta = t;
  };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (sinMovimiento() || !puntero()) return;
    ultimo = e;
    if (!cuadro) cuadro = requestAnimationFrame(mover);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { soltarTarjeta(); soltarBoton(); });
}

/* Cambia el tema con una revelación circular desde donde se hizo clic.
   Usa la API nativa "View Transitions"; si el navegador no la tiene, cambia sin animación. */
export function transicionTema(aplicar) {
  const raiz = document.documentElement;
  if (!document.startViewTransition || sinMovimiento()) return aplicar();
  const c = window.__sdClic || { x: innerWidth / 2, y: innerHeight / 2 };
  const radio = Math.hypot(Math.max(c.x, innerWidth - c.x), Math.max(c.y, innerHeight - c.y));
  raiz.classList.add('sd-cambiando-tema');
  const t = document.startViewTransition(aplicar);
  t.ready.then(() => raiz.animate(
    { clipPath: [`circle(0px at ${c.x}px ${c.y}px)`, `circle(${radio}px at ${c.x}px ${c.y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
  )).catch(() => {});
  t.finished.finally(() => raiz.classList.remove('sd-cambiando-tema'));
}
