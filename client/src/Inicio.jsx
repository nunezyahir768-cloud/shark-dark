import { useContext } from 'react';
import { TutorCtx, useAlumno } from './ui.jsx';

/* Inicio de TIBURONES: solo lo que usa cada perfil (por ejemplo "Ahora" para alumno y docente, o el
   alumno que consulta el tutor) y el botón del tutorial. No consulta datos nuevos ni cambia permisos. */
export default function InicioRol({ onTutorial, children }) {
  const alumno = useAlumno();
  const tutor = useContext(TutorCtx);
  const vinculados = (tutor.vinc || []).filter(v => v.estado === 'vinculado');
  return (
    <div className="ini">
      {vinculados.length > 0 && (
        <section className="ini-alumnos" aria-label="Alumnos vinculados">
          <p className="ini-etq">Alumno que estás viendo</p>
          <div className="ini-chips">
            {vinculados.map(v => (
              <button key={v.curp} type="button" className="ini-chip" aria-pressed={alumno && alumno.curp === v.curp} onClick={() => tutor.setActivo(v.curp)}>
                <b>{v.nombre || v.curp}</b>{(v.grupo || v.area) && <small>{[v.grupo && `Grupo ${v.grupo}`, v.area].filter(Boolean).join(' · ')}</small>}
              </button>
            ))}
          </div>
        </section>
      )}
      {children}
      {onTutorial && (
        <div className="bienvenida-acciones ini-pie">
          <button className="btn bienvenida-accion" type="button" onClick={onTutorial}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11L13 8z" /></svg>Ver tutorial</button>
        </div>
      )}
    </div>
  );
}
