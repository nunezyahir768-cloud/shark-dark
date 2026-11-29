import { useContext } from 'react';
import { TutorCtx, useAlumno } from './ui.jsx';
import { IconoMenu } from './iconos.jsx';

/* Inicio de TIBURONES para todos los perfiles.
   Es solo presentación: muestra un saludo, el contenido propio del perfil (por ejemplo "Ahora" para
   alumno y docente), accesos rápidos a las mismas secciones del menú y el botón del tutorial.
   No consulta datos nuevos ni cambia permisos: los accesos salen del mismo menú que ya usa la barra. */

const DESCRIPCION = {
  perfil: 'Tus datos escolares', asistencia: 'Registros y faltas', horario: 'Clases de la semana', calificaciones: 'Resultados por materia',
  permisos: 'Solicitudes de permiso', avisos: 'Mensajes de la escuela', reportes: 'Reportes de conducta',
  citatorios: 'Citatorios', cuentas: 'Altas y cuentas', grupos: 'Grupos y alumnos', escaner: 'Asistencia con código QR',
  horarios: 'Horarios de clase', periodos: 'Calendario escolar'
};
const saludo = h => (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches');

export default function InicioRol({ menu = [], noLeidas = 0, cuenta = '', tipo = '', onTutorial, onQr, children }) {
  const alumno = useAlumno();
  const tutor = useContext(TutorCtx);
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const vinculados = (tutor.vinc || []).filter(v => v.estado === 'vinculado');
  const accesos = menu.filter(([k]) => k !== 'inicio' && k !== 'opciones');
  const datosAlumno = alumno && [alumno.grupo && `Grupo ${alumno.grupo}`, alumno.area].filter(Boolean).join(' · ');
  const total = accesos.length + (onQr ? 1 : 0);

  return (
    <div className="ini">
      <section className="ini-hero" aria-label="Bienvenida">
        <div className="ini-fondo" aria-hidden="true" />
        <p className="ini-fecha">{fecha}</p>
        <h1 className="ini-saludo">{saludo(ahora.getHours())}<span>{cuenta}</span></h1>
        <p className="ini-rol"><b>{tipo}</b>{datosAlumno ? ` · ${datosAlumno}` : ''}</p>
      </section>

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

      {total > 0 && (
        <nav className={'ini-accesos' + (total === 1 ? ' uno' : '')} aria-label="Accesos rápidos">
          {onQr && (
            <button type="button" className="ini-tile" style={{ '--i': 0 }} onClick={onQr}>
              <span className="ini-ico"><IconoMenu nombre="escaner" /></span>
              <span className="ini-t">Mi código QR</span><small>Muéstralo para tu asistencia</small>
            </button>
          )}
          {accesos.map(([k, t], i) => (
            <a key={k} className="ini-tile" href={'#/' + k} style={{ '--i': i + (onQr ? 1 : 0) }}>
              <span className="ini-ico"><IconoMenu nombre={k} /></span>
              <span className="ini-t">{t}</span>{DESCRIPCION[k] && <small>{DESCRIPCION[k]}</small>}
              {k === 'avisos' && noLeidas > 0 && <span className="insignia" aria-label={`${noLeidas} sin leer`}>{noLeidas > 99 ? '99+' : noLeidas}</span>}
            </a>
          ))}
        </nav>
      )}

      {onTutorial && (
        <div className="bienvenida-acciones ini-pie">
          <button className="btn bienvenida-accion" type="button" onClick={onTutorial}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11L13 8z" /></svg>Ver tutorial</button>
        </div>
      )}
    </div>
  );
}
