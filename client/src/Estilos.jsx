import { useEffect, useState } from 'react';

/* Interruptor sol/luna animado. Cambia entre Claro y Oscuro. */
export function ToggleTema({ tema, setTema }) {
  const [sistemaOscuro, setSistemaOscuro] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)'), f = () => setSistemaOscuro(m.matches);
    m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, []);
  const oscuro = tema === 'oscuro' || (tema === 'predeterminado' && sistemaOscuro);
  return (
    <button type="button" role="switch" aria-checked={oscuro} aria-label="Modo oscuro" className="tg-tema" data-oscuro={oscuro ? 'si' : 'no'}
      onClick={() => setTema(oscuro ? 'claro' : 'oscuro')}>
      <span className="tg-pista" aria-hidden="true">
        <i className="tg-estrella e1" /><i className="tg-estrella e2" /><i className="tg-estrella e3" /><i className="tg-nube" />
      </span>
      <span className="tg-perilla" aria-hidden="true"><span className="tg-cr c1" /><span className="tg-cr c2" /><span className="tg-cr c3" /></span>
    </button>
  );
}

export const ESTILOS = [
  ['clasico', 'Clásico', 'El diseño institucional de siempre.'],
  ['cristal', 'Cristal líquido', 'Vidrio translúcido con luces de colores detrás.'],
  ['neo', 'Neumórfico', 'Relieves suaves, como botones de plástico.'],
  ['bento', 'Bento', 'Tarjetas en cuadrícula, redondeadas y con color.']
];

export function SelectorEstilo({ estilo, setEstilo }) {
  return (
    <div className="estilos-grid" role="group" aria-label="Estilo de diseño">
      {ESTILOS.map(([id, nombre, desc]) => (
        <button key={id} type="button" className={'estilo-opcion est-' + id} aria-pressed={estilo === id} onClick={() => setEstilo(id)}>
          <span className="estilo-mini" aria-hidden="true"><i /><i /><i /></span>
          <b>{nombre}</b>
          <small>{desc}</small>
        </button>
      ))}
    </div>
  );
}
