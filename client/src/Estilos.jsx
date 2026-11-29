import { useEffect, useState } from 'react';

/* Botón sol/luna para todo el sistema (acceso y app). Cambia entre claro y oscuro con una
   transición de tinta que parte desde el botón. No guarda nada por sí mismo: usa el mismo
   tema (`sd_tema`) que ya manejaba la aplicación. */
export function BotonTema({ tema, setTema }) {
  const [sistemaOscuro, setSistemaOscuro] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)'), f = () => setSistemaOscuro(m.matches);
    m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, []);
  const oscuro = tema === 'oscuro' || (tema === 'predeterminado' && sistemaOscuro);
  return (
    <button type="button" className="bt-tema" data-oscuro={oscuro ? 'si' : 'no'} aria-pressed={oscuro}
      aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={oscuro ? 'Modo claro' : 'Modo oscuro'}
      onClick={e => { window.__sdClic = { x: e.clientX || innerWidth - 36, y: e.clientY || 36 }; setTema(oscuro ? 'claro' : 'oscuro'); }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <mask id="bt-luna"><rect x="0" y="0" width="24" height="24" fill="#fff" /><circle className="bt-corte" cx="24" cy="0" r="7" fill="#000" /></mask>
        <circle className="bt-cuerpo" cx="12" cy="12" r="5" mask="url(#bt-luna)" fill="currentColor" />
        <g className="bt-rayos"><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></g>
      </svg>
    </button>
  );
}
