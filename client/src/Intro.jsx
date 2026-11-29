import { useEffect } from 'react';

/* Intro de entrada (≈2.8 s): un disco con anillos de luz roja y el logo (sin fondo) que aparece con brillo.
   Se muestra una vez por sesión del navegador. Se puede saltar tocando la pantalla o con Escape. */
const DURACION = 2800;

export default function Intro({ onFin }) {
  const claro = document.documentElement.dataset.tema === 'claro';
  useEffect(() => {
    const t = setTimeout(onFin, DURACION);
    const tecla = e => { if (e.key === 'Escape') onFin(); };
    addEventListener('keydown', tecla);
    return () => { clearTimeout(t); removeEventListener('keydown', tecla); };
  }, [onFin]);
  return (
    <section className="intro-t" onClick={onFin} aria-label="Introducción TIBURONES CBTIS 170">
      <div className="intro-t-disco" aria-hidden="true">
        <i className="a1" /><i className="a2" /><i className="a3" />
        <img src={claro ? '/img/acceso/logo-claro-sin-fondo.png' : '/img/acceso/logo-oscuro-recortado.png'} alt="" draggable="false" />
      </div>
      <p className="intro-t-sub">CBTIS 170</p>
    </section>
  );
}
