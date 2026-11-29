import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

const EXPLICACIONES = {
  inicio: 'Aquí empieza todo. Verás lo más importante de tu cuenta, como la clase de ahora, y desde este botón puedes repetir el tutorial. Para ir a otra sección usa la barra de abajo o el menú.',
  asistencia: {
    alumno: 'Aquí ves tus asistencias, faltas y retardos por materia y fecha. Si algún dato no coincide, avisa a tu docente o a Control Escolar para que lo revisen.',
    tutor: 'Elige al alumno y revisa sus asistencias, faltas y retardos por materia y fecha. Si tienes varios alumnos vinculados, cámbialos desde el selector.',
    docente: 'Elige tu grupo y la materia, marca a cada alumno y guarda la lista. También puedes consultar las listas anteriores. Si falta un grupo, revisa tu horario.'
  },
  horario: 'Consulta tus materias con sus días y horas. Si eres tutor, elige primero al alumno; si eres docente, verás los grupos que tienes asignados.',
  calificaciones: {
    alumno: 'Consulta tus calificaciones por materia y parcial. Una nota aparece cuando tu docente la publica, así que puede tardar un poco.',
    tutor: 'Elige al alumno y revisa sus calificaciones por materia y parcial. Si falta alguna, quizá el docente aún no la publica.',
    docente: 'Elige el grupo, la materia y el parcial, escribe las notas y guarda. Revisa que el grupo sea el correcto antes de guardar.',
    admin: 'Solo consulta. Filtra por área, semestre y grupo, y elige el parcial para ver las notas que capturaron los docentes.'
  },
  permisos: {
    alumno: 'Aquí ves tus solicitudes de permiso y si ya fueron aprobadas o siguen pendientes. Para pedir uno nuevo, habla con tu tutor o con la escuela.',
    tutor: 'Elige al alumno, escribe las fechas y el motivo, y envía la solicitud. Después vuelve aquí para ver si fue aprobada.',
    docente: 'Consulta las solicitudes de permiso de tus grupos y su estado, y atiende las que te correspondan.',
    admin: 'Revisa las solicitudes pendientes y dales seguimiento según las reglas de la escuela.'
  },
  avisos: {
    alumno: 'Aquí llegan los comunicados y notificaciones de la escuela. Ábrelos para leerlos completos y márcalos como revisados.',
    tutor: 'Aquí llegan los comunicados de la escuela y los avisos de tus alumnos. Léelos y márcalos como revisados.',
    docente: 'Aquí encuentras los comunicados de la administración, con fechas e indicaciones importantes.',
    admin: 'Envía comunicados a los grupos de usuarios que elijas y programa días sin clases. Esas fechas bloquean la asistencia y avisan a la comunidad.'
  },
  reportes: {
    alumno: 'Consulta los reportes de tu cuenta y su seguimiento. Si tienes dudas, pregunta a quien lo registró o a Control Escolar.',
    tutor: 'Elige al alumno para ver sus reportes y el seguimiento que registró la escuela.',
    docente: 'Elige al alumno, describe lo ocurrido y registra el reporte. Después puedes ver su estado de revisión.',
    admin: 'Revisa los reportes enviados por docentes y administración, y atiende los que estén pendientes.'
  },
  perfil: { tutor: 'Consulta tu perfil y el de tus alumnos vinculados, y cambia a quién estás viendo.', docente: 'Revisa tus datos y los grupos y materias que tienes asignados.' },
  cuentas: 'Administra las cuentas de Alumnos, Tutores y Docentes. Busca por nombre o CURP y, en alumnos, filtra por área, semestre y grupo. Desde cada cuenta puedes editarla o vincular un tutor.',
  grupos: 'Consulta los grupos y los alumnos de cada uno. Desde aquí puedes administrar las cuentas del grupo; borrar cuentas de alumnos no borra el grupo.',
  clases: 'Crea las materias y asígnalas a su grupo y docente. Revisa bien área, semestre y grupo para que aparezcan en el horario correcto.',
  horarios: 'Elige el grupo y abre la tabla de horario para capturarlo completo: una fila por materia con su docente y, en cada día, las horas que se imparte. Avisa si hay materias o docentes que se encimen.',
  periodos: 'Configura las fechas del ciclo escolar y de los parciales. Cada parcial se habilita cuando termina el anterior.',
  historial: 'Consulta los cambios administrativos recientes, quién los hizo y cuándo. Puedes buscar por acción o nombre.',
  escaner: 'Activa la cámara y muestra el código QR de cada alumno. Cada lectura válida registra la entrada o la salida automáticamente.'
};

const texto = (key, rol) => {
  const valor = EXPLICACIONES[key];
  return typeof valor === 'string' ? valor : valor?.[rol] || 'Consulta la información disponible en esta sección.';
};

export default function TutorialInteractivo({ rol, menu, enBarra = [], onMenu, onClose }) {
  const pasos = useMemo(() => {
    const orden = [...menu.filter(([k]) => enBarra.includes(k)).sort((a, b) => enBarra.indexOf(a[0]) - enBarra.indexOf(b[0])), ...menu.filter(([k]) => !enBarra.includes(k))];
    const lista = [...orden.map(([key, titulo]) => ({ tipo: 'menu', key, titulo, texto: texto(key, rol), enBarra: enBarra.includes(key) }))];
    lista.push({ tipo: 'final', titulo: '¡Listo!', texto: 'Ya recorriste las secciones disponibles para tu cuenta. Cierra el tutorial o pulsa “Comenzar a utilizar TIBURONES” para volver a Inicio. Puedes repetirlo cuando quieras con el botón “Ver tutorial” de Inicio.' });
    return lista;
  }, [menu, rol, enBarra]);
  const [indice, setIndice] = useState(0);
  const [posicionTarjeta, setPosicionTarjeta] = useState(null);
  const paso = pasos[indice];

  useEffect(() => {
    setPosicionTarjeta(null);
    const menuAbierto = paso.tipo === 'menu' && !paso.enBarra;
    onMenu(menuAbierto);
    let selector = null;
    if (paso.tipo === 'menu') selector = paso.enBarra ? `.nav-flotante a[href="#/${paso.key}"]` : `.side nav a[href="#/${paso.key}"]`;
    let posicionTimer;
    const timer = setTimeout(() => {
      document.querySelectorAll('.tutorial-enfoque').forEach(el => el.classList.remove('tutorial-enfoque'));
      const target = selector && document.querySelector(selector);
      if (target) {
        target.classList.add('tutorial-enfoque');
        target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
        target.closest('.apartado-vista')?.classList.add('tutorial-vista-activa');
        posicionTimer = setTimeout(() => {
          const tarjeta = document.querySelector('.tutorial-tarjeta');
          if (!tarjeta) return;
          const foco = target.getBoundingClientRect(), caja = tarjeta.getBoundingClientRect(), margen = 12, alto = window.innerHeight;
          const seCruzan = foco.bottom + margen > caja.top && foco.top - margen < caja.bottom;
          if (!seCruzan) return setPosicionTarjeta(null);
          if (foco.top - margen >= caja.height) setPosicionTarjeta({ top: `${Math.max(margen, foco.top - caja.height - margen)}px`, bottom: 'auto' });
          else if (alto - foco.bottom - margen >= caja.height) setPosicionTarjeta({ top: `${foco.bottom + margen}px`, bottom: 'auto' });
          else setPosicionTarjeta(null);
        }, 40);
      }
    }, 0);
    return () => { clearTimeout(timer); clearTimeout(posicionTimer); document.querySelectorAll('.tutorial-enfoque').forEach(el => el.classList.remove('tutorial-enfoque')); document.querySelectorAll('.tutorial-vista-activa').forEach(el => el.classList.remove('tutorial-vista-activa')); };
  }, [indice, paso, onMenu]);

  const cerrar = () => { document.querySelectorAll('.tutorial-enfoque').forEach(el => el.classList.remove('tutorial-enfoque')); document.querySelectorAll('.tutorial-vista-activa').forEach(el => el.classList.remove('tutorial-vista-activa')); onClose(); };
  const siguiente = () => {
    if (paso.tipo === 'final') { location.hash = '#/inicio'; cerrar(); return; }
    setIndice(i => Math.min(i + 1, pasos.length - 1));
  };
  const anterior = () => setIndice(i => Math.max(0, i - 1));

  return createPortal(<>
    <div className="tutorial-sombra" aria-hidden="true" />
    <section className="tutorial-tarjeta" style={posicionTarjeta || undefined} role="dialog" aria-modal="true" aria-label="Tutorial interactivo de TIBURONES">
      <p className="tutorial-counter">Paso {indice + 1} de {pasos.length}</p>
      <h2>{paso.titulo}</h2>
      <div className="tutorial-texto">{paso.texto.split('\n\n').map((parrafo, i) => <p key={i}>{parrafo}</p>)}</div>
      {paso.tipo === 'final' && <button className="btn tutorial-comenzar" onClick={() => { location.hash = '#/inicio'; cerrar(); }}>Comenzar a utilizar TIBURONES</button>}
      <div className="tutorial-acciones">
        <button className="btn sec" onClick={anterior} disabled={indice === 0}>Anterior</button>
        <button className="mini" onClick={cerrar}>Omitir tutorial</button>
        {paso.tipo !== 'final' && <button className="btn" onClick={siguiente}>Siguiente</button>}
      </div>
    </section>
  </>, document.body);
}
