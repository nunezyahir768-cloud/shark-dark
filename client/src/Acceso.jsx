import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Logo from './Logo.jsx';
import sonido from './sonido.js';

/* Piezas visuales reutilizables de la experiencia de acceso.
   Son solo presentación: no hablan con el servidor ni guardan sesión. */

const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const reducirMovimiento = sinMovimiento;

/* Avisa a las partículas: 'intenso' (cargando), 'calma' (reposo) o 'disolver' (transición entre paneles). */
export const disparar = tipo => window.dispatchEvent(new CustomEvent('sd-particulas', { detail: tipo }));

/* ---------- Fondo de partículas rojas (canvas 2D, sin librerías) ---------- */
export function Particulas() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const c = cv.getContext('2d');
    const rm = sinMovimiento();
    let W = 0, H = 0, dpr = 1, raf = 0, t0 = performance.now(), ult = t0, energia = 1, objetivo = 1, temas = null, ps = [];
    const rnd = (a, b) => a + Math.random() * (b - a);

    const sprite = (r, g, b) => {
      const s = document.createElement('canvas'); s.width = s.height = 48;
      const x = s.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
      gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.25, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, 48, 48); return s;
    };
    const sprites = { oscuro: sprite(255, 64, 84), claro: sprite(196, 0, 26) };

    const crear = () => {
      const n = Math.round(Math.min(70, Math.max(26, (innerWidth * innerHeight) / 17000)));
      ps = Array.from({ length: n }, () => {
        const a = rnd(0, Math.PI * 2), v = rnd(5, 15);
        return { x: rnd(0, W), y: rnd(0, H), vx: Math.cos(a) * v, vy: Math.sin(a) * v, ix: 0, iy: 0, r: rnd(.7, 2), a: rnd(.35, .9), f: rnd(0, 6.28), hx: 0, hy: 0, res: 0 };
      });
    };
    const medir = () => {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!ps.length) crear();
      if (rm) dibujar(performance.now(), 0);
    };

    function dibujar(t, dt) {
      c.clearRect(0, 0, W, H);
      const claro = document.documentElement.dataset.tema === 'claro', sp = claro ? sprites.claro : sprites.oscuro;
      const k = energia, brillo = 1 + (k - 1) * .4, base = claro ? .75 : 1;
      c.globalCompositeOperation = claro ? 'source-over' : 'lighter';
      for (const p of ps) {
        if (dt) {
          if (p.res > 0) { p.vx += (p.hx - p.x) * dt * .9; p.vy += (p.hy - p.y) * dt * .9; p.vx *= Math.pow(.2, dt); p.vy *= Math.pow(.2, dt); p.res -= dt * .55; }
          const ox = Math.sin(t * .0004 + p.f) * 4, oy = Math.cos(t * .00035 + p.f) * 4;
          p.x += (p.vx * k + ox + p.ix) * dt; p.y += (p.vy * k + oy + p.iy) * dt;
          const d = Math.pow(.03, dt); p.ix *= d; p.iy *= d;
          if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
          if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
        }
        const tw = .6 + .4 * Math.sin(t * .0016 + p.f), s = p.r * 11 * (1 + (k - 1) * .18);
        c.globalAlpha = Math.min(1, p.a * tw * brillo * base);
        c.drawImage(sp, p.x - s / 2, p.y - s / 2, s, s);
      }
      c.globalAlpha = 1;
    }

    const bucle = t => {
      raf = requestAnimationFrame(bucle);
      const dt = Math.min(.05, (t - ult) / 1000); ult = t;
      energia += (objetivo - energia) * Math.min(1, dt * 3.5);
      dibujar(t, dt);
    };
    const iniciar = () => { if (!raf && !rm && !document.hidden) { ult = performance.now(); raf = requestAnimationFrame(bucle); } };
    const parar = () => { cancelAnimationFrame(raf); raf = 0; };

    const centro = () => { const p = document.querySelector('.pc'); if (!p) return { x: W / 2, y: H / 2 }; const r = p.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const reagrupar = () => ps.forEach(p => { p.hx = rnd(0, W); p.hy = rnd(0, H); p.res = 1; });
    const evento = e => {
      if (rm) return;
      const tipo = e.detail;
      if (tipo === 'intenso') objetivo = 2.2;
      else if (tipo === 'calma') objetivo = 1;
      else if (tipo === 'disolver') {
        objetivo = 3.4; clearTimeout(temas); temas = setTimeout(() => { objetivo = 1; }, 1000);
        const o = centro();
        ps.forEach(p => { const a = Math.atan2(p.y - o.y, p.x - o.x), v = rnd(140, 420); p.ix = Math.cos(a) * v; p.iy = Math.sin(a) * v; });
        setTimeout(reagrupar, 650);
      }
    };
    const visible = () => document.hidden ? parar() : iniciar();

    medir(); iniciar();
    addEventListener('resize', medir); addEventListener('sd-particulas', evento); document.addEventListener('visibilitychange', visible);
    return () => { parar(); clearTimeout(temas); removeEventListener('resize', medir); removeEventListener('sd-particulas', evento); document.removeEventListener('visibilitychange', visible); };
  }, []);
  return <canvas ref={ref} className="pc-particulas" aria-hidden="true" />;
}

/* ---------- Panel de cristal: un solo contenedor para logo, texto, campos y botón ---------- */
export function PanelCristal({ vista, fase, compacto, etiqueta, children }) {
  const el = useRef(null), alto = useRef(0);
  // El panel cambia de tamaño con suavidad cuando cambia el contenido (en vez de saltar).
  useLayoutEffect(() => {
    const n = el.current; if (!n) return;
    const previo = alto.current; n.style.height = '';
    const nuevo = n.offsetHeight; alto.current = nuevo;
    if (previo && Math.abs(previo - nuevo) > 3 && !sinMovimiento() && n.animate) {
      n.animate([{ height: previo + 'px' }, { height: nuevo + 'px' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }, [vista]);
  useEffect(() => {
    const n = el.current; if (!n || !window.ResizeObserver) return;
    const ro = new ResizeObserver(() => { alto.current = n.offsetHeight; }); ro.observe(n);
    return () => ro.disconnect();
  }, []);
  return (
    <section ref={el} className={'pc' + (compacto ? ' compacto' : '') + (fase ? ' ' + fase : '')} aria-label={etiqueta}>
      <div className="pc-img" aria-hidden="true" />
      <div className="pc-luz" aria-hidden="true" />
      <div className="pc-brillo" aria-hidden="true" />
      <div className="pc-logo"><Logo acceso className="pc-logo-img" alt="TIBURONES CBTIS 170" /></div>
      <div className="pc-contenido" key={vista}>{children}</div>
    </section>
  );
}

/* ---------- Botón principal con efecto Liquid Morph ----------
   estado: '' | 'cargando' | 'listo' | 'error'. El componente NO decide nada: solo muestra el estado que recibe. */
export function FiltroLiquido() {
  return (
    <svg className="pc-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="sd-goo" x="-20%" y="-80%" width="140%" height="260%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

export function BotonLiquido({ estado = '', texto, textoCarga, textoListo, type = 'button', onClick, disabled }) {
  const cls = 'bl' + (estado ? ' ' + estado : '');
  const leyenda = estado === 'cargando' ? textoCarga : estado === 'listo' ? textoListo : '';
  return (
    <>
      <button type={type} className={cls} onClick={onClick} disabled={disabled} aria-busy={estado === 'cargando'} aria-label={estado === 'cargando' ? textoCarga : estado === 'listo' ? textoListo : texto}>
        <span className="bl-goo" aria-hidden="true"><i className="bl-masa" /><i className="bl-gota g1" /><i className="bl-gota g2" /><i className="bl-gota g3" /></span>
        <span className="bl-cont" aria-hidden="true">
          <span className="bl-texto">{texto}</span>
          <span className="bl-ico">
            {estado === 'listo'
              ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" /></svg>
              : estado === 'cargando' ? null : '→'}
          </span>
        </span>
      </button>
      <span className="bl-estado" role="status" aria-live="polite">{leyenda}</span>
    </>
  );
}

/* ---------- Campo de contraseña con mostrar / ocultar ---------- */
export function CampoPassword({ id, value, onChange, autoComplete, required, minLength }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="campo-pw">
      <input id={id} type={ver ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} required={required} minLength={minLength} />
      <button type="button" className="ver-pw" onClick={() => setVer(v => !v)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={ver}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{ver && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}

/* ---------- Botón de sonido (esquina superior derecha) ---------- */
export function BotonSonido() {
  const [on, setOn] = useState(sonido.activo());
  useEffect(() => sonido.suscribir(setOn), []);
  return (
    <button type="button" className="sd-sonido" aria-pressed={on} aria-label={on ? 'Silenciar efectos de sonido' : 'Activar efectos de sonido'} title={on ? 'Sonido activado' : 'Sonido silenciado'} onClick={() => sonido.alternar()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
        {on ? <><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></> : <path d="M16 9.5l5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}
