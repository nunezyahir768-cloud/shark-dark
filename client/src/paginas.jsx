import { useState, useEffect, useContext, useRef, useMemo } from 'react';
import SD from './sd.js';
import { conDescanso, Card, Hero, Banner, useBanner, QR, useDatos, useCached, useAlumno, TutorCtx, DIAS, hh, fmtF, hoyISO, post, msgErr, delGrupo, estadoHorario, resumenAsistencia, ListaFaltas, nombreGrupo, PanelEmergente } from './ui.jsx';
import asistenciaReglas from './asistencia-reglas.js';
import InicioRol from './Inicio.jsx';
const { fechaHoraMexico } = asistenciaReglas;

const Sin = () => <Card><p className="vacio">No tienes un alumno vinculado. Pide a Servicios Escolares que vinculen a tu alumno con tu cuenta.</p></Card>;

/* Interruptor "Ghost Trail": la perilla se desliza dejando una estela de imágenes que se desvanecen. */
function BotonAvisos() {
  const leer = () => typeof Notification !== 'undefined' && Notification.permission === 'granted' && !SD.notifApagadas();
  const [activo, setActivo] = useState(leer), [error, setError] = useState(''), [cargando, setCargando] = useState(false);
  useEffect(() => {
    const revisar = () => setActivo(leer());
    window.addEventListener('focus', revisar); document.addEventListener('visibilitychange', revisar);
    if (leer()) SD.registrarPush().catch(() => {});
    return () => { window.removeEventListener('focus', revisar); document.removeEventListener('visibilitychange', revisar); };
  }, []);
  if (activo || typeof Notification === 'undefined') return null;
  async function permitir() {
    setError(''); setCargando(true);
    try {
      const permiso = await SD.permisoAvisos();
      if (permiso === 'granted') { setActivo(true); await SD.registrarPush(); }
      else setError(permiso === 'denied' ? 'Están bloqueadas. Permítelas desde los ajustes del sitio en tu navegador.' : 'No se permitieron. Inténtalo de nuevo.');
    } catch (e) { setError(e.message || 'No se pudieron activar.'); }
    finally { setCargando(false); }
  }
  return <>
    <button type="button" className="btn" onClick={permitir} disabled={cargando}>{cargando ? 'CONECTANDO…' : 'PERMITIR NOTIFICACIONES'}</button>
    {error && <p className="msg" role="status">{error}</p>}
  </>;
}

export function ClaseAhora({ bl }) {
  const [, t] = useState(0);
  useEffect(() => { const i = setInterval(() => t(x => x + 1), 30000); return () => clearInterval(i); }, []);
  const { ahora, sig } = estadoHorario(bl);
  return (
    <Card title="Ahora" className="ahora">
      {ahora ? <p><b>{ahora.materia}</b> · {hh(ahora.inicio)} a {hh(ahora.fin)}</p> : <p className="vacio">No hay clase en este momento.</p>}
      {sig && <p className="sub" style={{ margin: '6px 0 0' }}>Sigue: {sig.materia} a las {hh(sig.inicio)}</p>}
    </Card>
  );
}

export function InicioBienvenida({ onTutorial }) {
  return (
    <div className="bienvenida">
      <Hero titulo="¡Bienvenido a TIBURONES!" />
      <div className="bienvenida-acciones">
        <button className="btn bienvenida-accion" type="button" onClick={onTutorial}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11L13 8z" /></svg>Ver tutorial</button>
      </div>
    </div>
  );
}

export function Inicio(props) {
  const ses = SD.session() || {};
  const alumno = useAlumno();
  const [horario] = useCached('horario', '/api/horarios');
  const [periodo] = useCached('periodo', '/api/periodos');
  // Misma lógica de siempre; solo cambia dónde se muestra (dentro del nuevo Inicio).
  let contenido = null;
  if (ses.rol === 'alumno' || ses.rol === 'docente') {
    if (!periodo) contenido = <Card><p className="vacio">Consultando el calendario escolar…</p></Card>;
    else if (!periodo.configurado || !periodo.estado?.enCiclo)
      contenido = <Card title={periodo.configurado ? 'Sin clases hoy' : 'Ciclo escolar'}>
        <p className="sub">{periodo.estado?.mensaje || 'Servicios Escolares aún no configura el calendario escolar.'}</p>
      </Card>;
    else if (ses.rol === 'alumno') contenido = <ClaseAhora bl={alumno ? conDescanso(delGrupo(horario, alumno)) : []} />;
    else contenido = <ClaseAhora bl={conDescanso(horario)} />;
  }
  return <InicioRol {...props}>{contenido}</InicioRol>;
}
export function PerfilAlumno() {
  const al = useAlumno(), [tut, setTut] = useState([]);
  useEffect(() => { SD.vinculos().then(setTut); }, []);
  if (!al) return null;
  return (<>
    <Hero titulo="Perfil" sub="Tus datos escolares" />
    <Card title="Datos del alumno"><dl><dt>Nombre</dt><dd>{al.nombre}</dd><dt>CURP</dt><dd>{al.curp}</dd><dt>Carrera</dt><dd>{al.area}</dd><dt>Semestre</dt><dd>{al.semestre}</dd><dt>Grupo</dt><dd>{al.grupo}</dd></dl></Card>
    <Card title="Mi código QR"><QR texto={al.curp} /><p className="sub" style={{ textAlign: 'center', margin: '8px 0 0' }}>Muéstralo al docente para registrar tu asistencia.</p></Card>
    <Card title="Mis tutores"><ul className="l">{tut.map(t => <li key={t.curp}><span>{t.nombre || t.curp}</span><span>{t.estado === 'vinculado' ? 'vinculado' : 'pendiente'}</span></li>)}{!tut.length && <li className="vacio">Sin tutores vinculados</li>}</ul></Card>
  </>);
}

export function PerfilesTutor() {
  const { vinc, activo, setActivo } = useContext(TutorCtx), [yo, setYo] = useState(null);
  useEffect(() => { SD.api('/api/yo').then(setYo).catch(() => {}); }, []);
  return (<>
    <Hero titulo="Perfiles" sub="Tu perfil y el de tus alumnos" />
    {yo && <Card title="Mi perfil"><dl><dt>Nombre</dt><dd>{yo.nombre}</dd><dt>CURP</dt><dd>{yo.curp}</dd></dl></Card>}
    {vinc.filter(v => v.estado === 'vinculado').map(v => (
      <Card key={v.curp} title={'Alumno' + (v.curp === activo ? ' · en pantalla' : '')}>
        <dl><dt>Nombre</dt><dd>{v.nombre}</dd><dt>CURP</dt><dd>{v.curp}</dd><dt>Carrera</dt><dd>{v.area}</dd><dt>Semestre</dt><dd>{v.semestre}</dd><dt>Grupo</dt><dd>{v.grupo}</dd></dl>
        {v.curp !== activo && <button className="btn sec" onClick={() => setActivo(v.curp)}>Ver a este alumno</button>}
      </Card>))}
    {!vinc.some(v => v.estado === 'vinculado') && <Sin />}
  </>);
}

export function PerfilDocente() {
  const [yo, setYo] = useState(null), [clases, setClases] = useState([]);
  useEffect(() => {
    SD.api('/api/yo').then(setYo).catch(() => setYo(SD.session()));
    SD.api('/api/clases').then(setClases).catch(() => setClases([]));
  }, []);
  return <>
    <Hero titulo="Mi perfil" sub="Tus datos y materias asignadas" />
    {yo && <Card title="Datos del docente"><dl><dt>Nombre</dt><dd>{yo.nombre}</dd><dt>CURP</dt><dd>{yo.curp || yo.id}</dd>{yo.correo && <><dt>Correo</dt><dd>{yo.correo}</dd></>}</dl></Card>}
    <Card title="Materias y grupos asignados"><ul className="l">{clases.map(c => <li key={c.id}><span>{c.materia} · {c.area}</span><span>{c.semestre} · Grupo {c.grupo}</span></li>)}{!clases.length && <li className="vacio">No tienes materias asignadas todavía.</li>}</ul></Card>
  </>;
}

export function AsistenciaVer() {
  const [modal, setModal] = useState('');
  const al = useAlumno(), d = useDatos();
  if (!al) return <Sin />;
  const rs = d.asistencias.filter(a => a.curp === al.curp), g = resumenAsistencia(rs);
  const materias = [...new Set(rs.map(a => a.materia).filter(Boolean))].sort();
  const diasEscuela = [...new Set(rs.map(a => a.fecha))].sort((a, b) => b.localeCompare(a)).map(fecha => ({
    fecha,
    asistio: rs.some(a => a.fecha === fecha && ['asistio', 'retardo'].includes(a.estado))
  }));
  const av = d.avisos.filter(a => a.curp === al.curp).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora)).slice(0, 8);
  const tituloAlumno = al.nombre || 'Asistencia';
  return (<>
    <Hero titulo="Asistencia" sub={tituloAlumno} />
    <div className="secciones-vista" aria-label="Secciones de asistencia">
      <TarjetaSeccionAsistencia icono="puerta" titulo="Entrada y salida de la escuela" resumen="Consulta asistencias por fecha y movimientos de entrada y salida." acento="rojo" onClick={() => setModal('escuela')} />
      <TarjetaSeccionAsistencia icono="grupo" titulo="Por clase" resumen={materias.length ? `${materias.length} materias con registros` : 'Sin registros todavía'} acento="dorado" onClick={() => setModal('clase')} />
      <TarjetaSeccionAsistencia icono="alerta" titulo="Faltas" resumen={g.falt ? `${g.falt} falta${g.falt === 1 ? '' : 's'} registrada${g.falt === 1 ? '' : 's'}` : 'Sin faltas'} acento="rojo" onClick={() => setModal('faltas')} />
      {SD.session().rol === 'tutor' && <TarjetaSeccionAsistencia icono="aviso" titulo="Avisos de asistencia" resumen={av.length ? `${av.length} avisos recientes` : 'Sin avisos recientes'} acento="dorado" onClick={() => setModal('avisos')} />}
    </div>
    <PanelEmergente abierto={modal === 'escuela'} titulo="Entrada y salida de la escuela" onCerrar={() => setModal('')}>
      <Card title="Asistencia por fecha"><div className="tabla"><table className="tb"><thead><tr><th>Día</th><th>Mes</th><th>Año</th><th>¿Asistió?</th></tr></thead>
        <tbody>{diasEscuela.map(({ fecha, asistio }) => { const [anio, mes, dia] = fecha.split('-'); return <tr key={fecha}><td>{Number(dia)}</td><td>{Number(mes)}</td><td>{anio}</td><td aria-label={asistio ? 'Sí asistió' : 'No asistió'}>{asistio ? '☑' : '✕'}</td></tr>; })}
          {!diasEscuela.length && <tr><td colSpan="4">Sin registros todavía</td></tr>}</tbody></table></div></Card>
      <AccesosEscuela curp={al.curp} nombre={al.nombre} />
    </PanelEmergente>
    <PanelEmergente abierto={modal === 'clase'} titulo="Asistencia por clase" onCerrar={() => setModal('')}>
      <Card title="Resumen por materia"><div className="tabla"><table className="tb"><thead><tr><th className="izq">Materia</th><th>Asistió</th><th>Retardos</th><th>Faltas</th><th>Justif.</th><th>%</th></tr></thead>
        <tbody>{materias.map(m => { const r = resumenAsistencia(rs.filter(a => a.materia === m)); return <tr key={m}><td className="izq">{m}</td><td>{r.asist}</td><td>{r.retardo}</td><td>{r.falt}</td><td>{r.just}</td><td>{r.pct}%</td></tr>; })}
          {!materias.length && <tr><td className="izq" colSpan="6">Sin registros todavía</td></tr>}</tbody></table></div></Card>
    </PanelEmergente>
    <PanelEmergente abierto={modal === 'faltas'} titulo="Faltas" onCerrar={() => setModal('')}>
      <Card title="Fecha, horario y materia"><ListaFaltas rs={rs} /></Card>
    </PanelEmergente>
    <PanelEmergente abierto={modal === 'avisos'} titulo="Avisos de asistencia" onCerrar={() => setModal('')}>
      <Card title="Avisos recientes"><ul className="l">{av.map(a => <li key={a.id}><span>{a.texto}</span><span>{fmtF(a.fecha)}</span></li>)}{!av.length && <li className="vacio">Sin avisos</li>}</ul></Card>
    </PanelEmergente>
  </>);
}

const ICONOS_SECCION_ASISTENCIA = {
  puerta: 'M14 3h5v18h-5M14 12H3m0 0 4-4m-4 4 4 4M9 3H5v5m0 8v5h4',
  grupo: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-3a3 3 0 0 0 0-6m3 15v-2a4 4 0 0 0-3-3.87',
  alerta: 'M12 3 2.8 19a1.4 1.4 0 0 0 1.2 2h16a1.4 1.4 0 0 0 1.2-2L12 3Zm0 6v5m0 3h.01',
  aviso: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
  calendario: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  libro: 'M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22zM4 5.5v13A3.5 3.5 0 0 1 7.5 15H20',
  reloj: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2',
  tabla: 'M3 4h18v16H3zM3 10h18M9 4v16m6-16v16'
};
function IconoSeccionAsistencia({ nombre }) {
  return <svg className="seccion-vista__svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONOS_SECCION_ASISTENCIA[nombre] || ICONOS_SECCION_ASISTENCIA.calendario} /></svg>;
}
function TarjetaSeccionAsistencia({ icono, titulo, resumen, acento, onClick }) {
  return <button type="button" className={`seccion-vista ${acento || ''}`} onClick={onClick} aria-haspopup="dialog">
    <span className="seccion-vista__icono"><IconoSeccionAsistencia nombre={icono} /></span>
    <span className="seccion-vista__texto"><b>{titulo}</b></span>
    <svg className="seccion-vista__flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
  </button>;
}

const DIA_CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const etiquetaDia = f => { const [a, m, d] = f.split('-').map(Number); return `${DIA_CORTO[new Date(a, m - 1, d).getDay()]} ${d} ${MES_CORTO[m - 1]}`; };
function AccesosEscuela({ curp, nombre }) {
  const [registros] = useCached(`accesos_${curp}`, `/api/accesos?curp=${encodeURIComponent(curp)}`);
  const [periodo, setPeriodo] = useState('semana'), [estado, setEstado] = useState('todos'), [abierto, setAbierto] = useState({});
  const hoy = fechaHoraMexico().fecha;
  const dias = useMemo(() => {
    const por = new Map();
    for (const x of registros || []) { if (!por.has(x.fecha)) por.set(x.fecha, []); por.get(x.fecha).push(x); }
    return [...por.entries()].map(([fecha, ev]) => {
      ev.sort((a, b) => a.hora.localeCompare(b.hora));
      const entrada = ev.find(x => x.tipo === 'entrada'), salida = [...ev].reverse().find(x => x.tipo === 'salida');
      const tarde = !!entrada && entrada.hora > '07:10';
      return { fecha, ev, entrada, salida, tarde, estado: !salida ? 'sin-salida' : tarde ? 'retardo' : 'completo' };
    }).sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [registros]);
  const [a, m, d] = hoy.split('-').map(Number), limite = periodo === 'semana' ? new Date(a, m - 1, d - 6) : periodo === 'mes' ? new Date(a, m - 1, 1) : null;
  const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const visibles = dias.filter(x => (!limite || x.fecha >= iso(limite)) && (estado === 'todos' || (estado === 'retardo' ? x.tarde : x.estado === 'sin-salida' && x.fecha !== hoy)));
  const Chip = ({ valor, actual, set, children }) => <button type="button" className={'chip-filtro' + (actual === valor ? ' on' : '')} aria-pressed={actual === valor} onClick={() => set(valor)}>{children}</button>;
  return <Card title="Registro de entradas y salidas">
    <div className="chips-filtro" role="group" aria-label="Periodo"><Chip valor="semana" actual={periodo} set={setPeriodo}>Esta semana</Chip><Chip valor="mes" actual={periodo} set={setPeriodo}>Este mes</Chip><Chip valor="todo" actual={periodo} set={setPeriodo}>Todo</Chip></div>
    <div className="chips-filtro" role="group" aria-label="Estado"><Chip valor="todos" actual={estado} set={setEstado}>Todos</Chip><Chip valor="retardo" actual={estado} set={setEstado}>Con retardo</Chip><Chip valor="sin-salida" actual={estado} set={setEstado}>Sin salida</Chip></div>
    {registros === null ? <p className="vacio">Cargando registros…</p> : <>
      <ul className="mov-lista">{visibles.flatMap(x => x.ev.map(e => ({ ...e, tarde: e.tipo === 'entrada' && x.tarde && e === x.entrada }))).sort((p, q) => (q.fecha + q.hora).localeCompare(p.fecha + p.hora)).map(e => { const [yy, mm, dd] = e.fecha.split('-'); return <li key={e.uid} className="mov-fila"><span className={'mov-marca ' + e.tipo} aria-hidden="true">{e.tipo === 'entrada' ? '→' : '←'}</span><div><b>{nombre || e.nombre || 'Alumno'} · {e.tipo}</b><small>{dd}/{mm}/{yy} {e.hora}</small></div>{e.tarde && <span className="tag warn">Retardo</span>}</li>; })}</ul>
      {!visibles.length && <p className="vacio">No hay registros con estos filtros.</p>}
    </>}
  </Card>;
}

function HorarioTabla({ bloques, rol, encabezado }) {
  const clases = bloques.filter(b => b.tipo !== 'descanso');
  const dias = [1, 2, 3, 4, 5];
  const mapa = new Map();
  clases.forEach(b => {
    const grupo = [b.semestre, b.area, b.grupo && `Grupo ${b.grupo}`].filter(Boolean).join(' · ');
    const k = b.materia + '|' + (rol === 'docente' ? grupo : (b.docenteNombre || ''));
    if (!mapa.has(k)) mapa.set(k, { materia: b.materia, extra: rol === 'docente' ? grupo : (b.docenteNombre || 'Por configurar'), bl: [] });
    mapa.get(k).bl.push(b);
  });
  const filas = [...mapa.values()].sort((a, b) => a.materia.localeCompare(b.materia));
  const imprimir = () => {
    const st = document.createElement('style'); st.textContent = '@page{size:landscape;margin:10mm}';
    document.head.appendChild(st); document.body.classList.add('imprime-horario');
    const fin = () => { st.remove(); document.body.classList.remove('imprime-horario'); removeEventListener('afterprint', fin); };
    addEventListener('afterprint', fin); print();
  };
  return (
    <Card className="horario-tabla-card" title="Horario de grupo">
      <p className="sub horario-encabezado">{encabezado} · Clases de 50 minutos</p>
      <div className="tabla"><table className="tb ht">
        <thead><tr><th className="izq">Asignatura</th><th>H</th>{dias.map(d => <th key={d}>{DIAS[d]}</th>)}</tr></thead>
        <tbody>
          {filas.map(f => <tr key={f.materia + f.extra}>
            <td className="izq"><b>{f.materia}</b><br /><small>{f.extra}</small></td>
            <td>{f.bl.length}</td>
            {dias.map(d => <td key={d}>{f.bl.filter(b => b.dia === d).sort((a, b) => a.inicio.localeCompare(b.inicio)).map(b => <div key={b.id}>{hh(b.inicio)}–{hh(b.fin)}</div>)}</td>)}
          </tr>)}
          {!filas.length && <tr><td className="izq" colSpan={dias.length + 2}>Servicios Escolares aún no captura el horario.</td></tr>}
        </tbody>
      </table></div>
      <p className="sub" style={{ margin: '8px 0 0' }}>H = clases por semana. Cada clase dura 50 minutos.</p>
      <button className="btn sec horario-imprimir" type="button" onClick={imprimir} disabled={!filas.length}>Descargar PDF / Imprimir</button>
    </Card>
  );
}

export function Horario() {
  const rol = SD.session().rol, al = useAlumno(), [bl] = useCached('horario', '/api/horarios'), [canc] = useCached('cancelaciones', '/api/cancelaciones');
  const base = rol === 'docente' ? (bl || []) : delGrupo(bl, al), lista = conDescanso(base);
  const soloDia = rol === 'alumno';
  const dias = [1, 2, 3, 4, 5];
  const hoy = new Date().getDay(), [dia, setDia] = useState(dias.includes(hoy) ? hoy : 1), [modal, setModal] = useState('');
  if (rol !== 'docente' && !al) return <Sin />;
  const fechaDia = (() => { const d = new Date(); d.setDate(d.getDate() + ((dia - d.getDay() + 7) % 7)); return d.toLocaleDateString('sv-SE'); })();
  const cancelada = b => b.tipo !== 'descanso' && (canc || []).some(c => c.fecha === fechaDia && c.area === (b.area || al?.area) && c.semestre === (b.semestre || al?.semestre) && String(c.grupo) === String(b.grupo || al?.grupo) && (c.tipo === 'cancelar' || b.inicio >= c.desde));
  const clases = lista.filter(b => b.dia === dia).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const abrevia = {1:'LUN',2:'MAR',3:'MIÉ',4:'JUE',5:'VIE',6:'SÁB',0:'DOM'};
  const nombreDia = { 0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado' };
  const encabezado = rol === 'docente' ? 'CBTIS 170 · Horario del docente' : `${al.semestre} · ${al.area} · Grupo ${al.grupo}`;
  const resumenDia = clases.length ? `${clases.length} actividades para ${DIAS[dia]}` : `Sin actividades registradas para ${DIAS[dia]}`;
  const totalClases = base.filter(b => b.tipo !== 'descanso').length;
  return (<>
    <Hero titulo="Mi horario escolar" sub={encabezado} />
    {soloDia && <div className="horario-dia-vista">
      <div className="dias-selector horario-dias" role="tablist">{dias.map(d => <button key={d} type="button" role="tab" className={dia === d ? 'activo' : ''} aria-selected={dia === d} onClick={() => setDia(d)}>{nombreDia[d]}</button>)}</div>
      <div className="horario-lista" key={dia}>
        {!base.length && <p className="vacio">Servicios Escolares aún no captura el horario.</p>}
        {clases.map(b => <div key={b.id} className={'clase-horario' + (b.tipo === 'descanso' ? ' descanso' : '') + (cancelada(b) ? ' cancelada' : '')}>
          <div className="clase-horario__contenido"><div className="materia">{b.materia}{cancelada(b) && <span className="tag err" style={{ marginLeft: 8 }}>Cancelada</span>}</div><div className="detalle">{b.tipo === 'descanso' ? 'Tiempo de descanso' : `Docente: ${b.docenteNombre || 'Por configurar'}`}</div></div>
          <div className="hora">{hh(b.inicio)}–{hh(b.fin)}</div>
        </div>)}
        {base.length > 0 && !clases.length && <p className="vacio">Sin clases este día.</p>}
      </div>
    </div>}
    {!soloDia && <>
    <div className="secciones-vista horario-secciones" aria-label="Secciones del horario">
      <TarjetaSeccionAsistencia icono="calendario" titulo="Horario por día" resumen={resumenDia} acento="rojo" onClick={() => setModal('dia')} />
      <TarjetaSeccionAsistencia icono="tabla" titulo="Horario completo" resumen={totalClases ? `${totalClases} clases registradas en la semana` : 'Sin clases registradas todavía'} acento="dorado" onClick={() => setModal('tabla')} />
    </div>
    <PanelEmergente abierto={modal === 'dia'} titulo={`${DIAS[dia]} · Clases del día`} onCerrar={() => setModal('')}>
      <p className="sub horario-encabezado">{encabezado}</p>
      <div className="dias-selector horario-dias">{dias.map(d => <button key={d} type="button" className={dia === d ? 'activo' : ''} aria-pressed={dia === d} onClick={() => setDia(d)}>{abrevia[d]}</button>)}</div>
      {!base.length && <p className="vacio">Servicios Escolares aún no captura el horario.</p>}
      {clases.map(b => <div key={b.id} className={'clase-horario' + (b.tipo === 'descanso' ? ' descanso' : '') + (cancelada(b) ? ' cancelada' : '')}>
        <span className="clase-horario__icono"><IconoSeccionAsistencia nombre={b.tipo === 'descanso' ? 'reloj' : 'libro'} /></span>
        <div className="clase-horario__contenido"><div className="materia">{b.materia}{cancelada(b) && <span className="tag err" style={{ marginLeft: 8 }}>Cancelada</span>}</div><div className="detalle">{b.tipo === 'descanso' ? 'Tiempo de descanso' : rol === 'docente' ? `${b.semestre || ''} ${b.area || ''} ${b.grupo || ''}` : `Docente: ${b.docenteNombre || 'Por configurar'}`}</div>{b.tipo !== 'descanso' && <div className="detalle">Salón: {b.salon || 'Por asignar'}</div>}</div>
        <div className="hora">{hh(b.inicio)}–{hh(b.fin)}</div>
      </div>)}
      {base.length && !clases.length && <p className="vacio">No hay clases registradas para este día.</p>}
    </PanelEmergente>
    <PanelEmergente abierto={modal === 'tabla'} titulo="Horario completo" onCerrar={() => setModal('')}>
      <HorarioTabla bloques={base} rol={rol} encabezado={encabezado} />
    </PanelEmergente>
    </>}
  </>);
}

export function CalifVer() {
  const al = useAlumno(), [notas] = useCached('calif', '/api/calificaciones'), [periodo] = useCached('periodo', '/api/periodos');
  if (!al) return <Sin />;
  const publicados = new Set((periodo?.estado?.parciales || []).filter(p => p.califPublicada).map(p => Number(p.n)));
  const m = {}; (notas || []).filter(n => n.curp === al.curp && publicados.has(Number(n.parcial))).forEach(n => { (m[n.materia] = m[n.materia] || {})[n.parcial] = n.nota; });
  const prom = v => { const x = Object.values(v); return x.length ? x.reduce((a, b) => a + b, 0) / x.length : null; };
  const f1 = x => x === null || x === undefined ? '–' : Number.isInteger(x) ? String(x) : x.toFixed(1);
  const rep = x => typeof x === 'number' && x < 6 ? ' rep' : '';
  const materias = Object.keys(m).sort((x, y) => x.localeCompare(y));
  const ps = materias.map(k => prom(m[k])).filter(x => x !== null), gen = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null;
  const imprimir = () => { document.body.classList.add('imprime-horario'); const fin = () => { document.body.classList.remove('imprime-horario'); removeEventListener('afterprint', fin); }; addEventListener('afterprint', fin); print(); };
  return (<>
    <Hero titulo="Calificaciones" sub={`${al.nombre} · los parciales se publican al cerrar`} />
    <Card className="horario-tabla-card" title="Boleta">
      <p className="sub horario-encabezado">{al.nombre} · {al.semestre} · {al.area} · Grupo {al.grupo}</p>
      <div className="tabla"><table className="tb boleta">
        <thead>
          <tr><th rowSpan="2" className="izq">Asignaturas</th><th colSpan="3">Periodos de evaluación</th><th rowSpan="2">Promedio final</th></tr>
          <tr><th>1er</th><th>2º</th><th>3er</th></tr>
        </thead>
        <tbody>
          {materias.map(k => <tr key={k}>
            <td className="izq">{k}</td>
            {[1, 2, 3].map(p => <td key={p} className={'nota' + rep(m[k][p])}>{f1(m[k][p])}</td>)}
            <td className={'nota fin' + rep(prom(m[k]))}>{f1(prom(m[k]) === null ? null : Math.round(prom(m[k]) * 10) / 10)}</td>
          </tr>)}
          {!materias.length && <tr><td className="izq" colSpan="5">Aún no hay calificaciones publicadas. Las notas aparecen al cerrar cada parcial.</td></tr>}
        </tbody>
        {gen !== null && <tfoot><tr><td className="izq" colSpan="4"><b>Promedio general</b></td><td className={'nota fin' + rep(gen)}>{f1(Math.round(gen * 10) / 10)}</td></tr></tfoot>}
      </table></div>
      <p className="sub" style={{ margin: '8px 0 0' }}>Las calificaciones menores a 6 aparecen en rojo. Las notas de un parcial se muestran hasta que el parcial queda cerrado.</p>
      <button className="btn sec horario-imprimir" type="button" onClick={imprimir} disabled={!materias.length}>Descargar PDF / Imprimir</button>
    </Card>
  </>);
}

/* Reduce la foto de la firma a un JPG ligero (máx. ~120 KB) antes de enviarla. */
function comprimirFirma(archivo) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const esc = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      let q = .8, d = c.toDataURL('image/jpeg', q);
      while (d.length > 120000 && q > .3) d = c.toDataURL('image/jpeg', q -= .1);
      d.length > 140000 ? mal(new Error('La imagen es demasiado pesada. Toma la foto más cerca de la firma.')) : ok(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la imagen. Usa una foto JPG o PNG.')); };
    img.src = url;
  });
}
function FirmaPermiso({ id }) {
  const [src, setSrc] = useState(''), [abierto, setAbierto] = useState(false), [error, setError] = useState('');
  const ver = async () => {
    if (abierto) return setAbierto(false);
    setError('');
    try { if (!src) setSrc((await SD.api(`/api/permisos/${id}/firma`)).firma || ''); setAbierto(true); }
    catch (e) { setError(e.message || 'No se pudo cargar la firma.'); }
  };
  return <div className="firma-permiso"><button type="button" className="mini" style={{ marginLeft: 0 }} onClick={ver}>{abierto ? 'Ocultar firma' : 'Ver firma del tutor'}</button>
    {abierto && src && <img src={src} alt="Firma del tutor" className="firma-img" />}{error && <p className="msg" role="status">{error}</p>}</div>;
}

export function Permisos() {
  const rol = SD.session().rol, al = useAlumno(), [lista, cargar] = useCached('permisos', '/api/permisos'), [b, ban] = useBanner();
  const [f, setF] = useState({ desde: hoyISO(), hasta: hoyISO(), motivo: '' }), [firma, setFirma] = useState('');
  const enviar = async e => { e.preventDefault(); if (!firma) return ban('err', 'Falta la firma', 'Anexa una foto de tu firma para enviar la solicitud.'); try { await post('/api/permisos', { curp: al.curp, ...f, firma }); setF({ ...f, motivo: '' }); setFirma(''); ban('ok', 'Solicitud enviada', 'Servicios Escolares la revisará.'); cargar(); } catch (er) { ban('err', 'No se pudo enviar', msgErr(er)); } };
  const resolver = async (id, accion) => { if (!confirm(`¿${accion === 'aprobar' ? 'Aprobar' : 'Rechazar'} este permiso?`)) return; try { await post(`/api/permisos/${id}/resolver`, { accion }); ban('ok', accion === 'aprobar' ? 'Permiso aprobado' : 'Permiso rechazado', 'Se avisó al tutor.'); cargar(); } catch (er) { ban('err', 'No se pudo', msgErr(er)); } };
  const sub = { admin: 'Solicitudes de los tutores. Tú decides si se aprueban.', docente: 'Permisos aprobados para los alumnos de tus grupos.', tutor: 'Pide un permiso: Servicios Escolares lo revisará y se te avisará.', alumno: 'Tus permisos (solo consulta).' }[rol];
  return (<>
    <Hero titulo="Permisos" sub={sub} /><Banner b={b} />
    {rol === 'tutor' && (al ? <Card title={`Pedir permiso para ${al.nombre}`}><form onSubmit={enviar}>
      <div className="fila2"><div><label>Desde</label><input type="date" value={f.desde} onChange={e => setF({ ...f, desde: e.target.value })} required /></div>
        <div><label>Hasta</label><input type="date" value={f.hasta} onChange={e => setF({ ...f, hasta: e.target.value })} required /></div></div>
      <label>Motivo</label><input value={f.motivo} onChange={e => setF({ ...f, motivo: e.target.value })} placeholder="Ej. cita médica" maxLength="200" required />
      <label>Firma del tutor (foto)</label>
      <input type="file" accept="image/*" onChange={async e => { const a = e.target.files?.[0]; if (!a) return; try { setFirma(await comprimirFirma(a)); } catch (er) { setFirma(''); ban('err', 'Firma', er.message); } }} />
      {firma && <img src={firma} alt="Vista previa de la firma" className="firma-img" />}
      <button className="btn" type="submit">ENVIAR SOLICITUD</button></form></Card> : <Sin />)}
    {(lista || []).map(p => (
      <Card key={p.id}><b>{p.alumno}</b><span className={'tag ' + (p.estado === 'aprobado' ? 'ok' : p.estado === 'rechazado' ? 'err' : '')}>{p.estado}</span>
        <p className="sub" style={{ margin: '4px 0 6px' }}>Del {fmtF(p.desde)} al {fmtF(p.hasta)} · {p.motivo}</p>
        {p.tieneFirma && (rol === 'admin' || rol === 'tutor') && <FirmaPermiso id={p.id} />}
        {rol === 'admin' && p.estado === 'pendiente' && <><button className="mini" style={{ marginLeft: 0 }} onClick={() => resolver(p.id, 'aprobar')}>Aprobar</button><button className="mini rojo" onClick={() => resolver(p.id, 'rechazar')}>Rechazar</button></>}</Card>))}
    {lista && !lista.length && <Card><p className="vacio">No hay permisos.</p></Card>}
  </>);
}

const DESTINOS = [['tutor', 'Tutores'], ['docente', 'Docentes'], ['alumno', 'Alumnos'], ['alumno,docente', 'Alumnos y docentes'], ['tutor,alumno', 'Tutores y alumnos'], ['tutor,docente', 'Tutores y docentes'], ['todos', 'Toda la comunidad escolar']];
const NOM = { tutor: 'Tutores', docente: 'Docentes', alumno: 'Alumnos' };
const tsAviso = f => {
  if (!f) return 0; if (f instanceof Date) return f.getTime(); const t = String(f);
  if (/^\d{4}-/.test(t)) return new Date(t).getTime();
  const m = t.match(/(\d+)\/(\d+)\/(\d+),?\s*(\d+)?:?(\d+)?:?(\d+)?\s*([ap])?/i); if (!m) return 0;
  let h = Number(m[4] || 0); if (/p/i.test(m[7] || '') && h < 12) h += 12; if (/a/i.test(m[7] || '') && h === 12) h = 0;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), h, Number(m[5] || 0), Number(m[6] || 0)).getTime();
};
const dMx = ts => new Date(ts).toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City' });
function ListaAvisos({ items, adm, abierto, abrir, borrar }) {
  if (!items.length) return <p className="vacio">Sin notificaciones</p>;
  const hoy = new Date(), ayer = new Date(Date.now() - 864e5);
  const grupo = ts => { const d = dMx(ts); return d === dMx(hoy) ? 'Hoy' : d === dMx(ayer) ? 'Ayer' : Date.now() - ts < 7 * 864e5 ? 'Esta semana' : 'Anteriores'; };
  const hora = ts => ts ? new Date(ts).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
  const fecha = ts => ts ? new Date(ts).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '';
  let ult = '';
  return <div className="avisos-lista">{items.map(it => { const g = grupo(it.ts), nuevo = g !== ult; ult = g; const ab = abierto === it.id; return <div key={it.id}>
    {nuevo && <h3 className="avisos-grupo">{g}</h3>}
    <div className={'aviso-fila' + (!it.leido ? ' nuevo' : '') + (ab ? ' abre' : '')}>
      <button type="button" className="aviso-fila__cab" aria-expanded={ab} onClick={() => abrir(it)}>
        <i className="aviso-punto" aria-hidden="true" />
        <span className="aviso-fila__txt"><b>{it.titulo}</b><small className="aviso-fila__linea">{it.texto}</small></span>
        <span className="aviso-fila__meta"><span className="aviso-tipo">{it.fuente === 'direccion' ? 'Dirección' : 'Sistema'}</span>{g === 'Hoy' || g === 'Ayer' ? hora(it.ts) : fecha(it.ts)}</span>
      </button>
      {ab && <div className="aviso-fila__cuerpo"><p>{it.texto}</p>{adm && it.para && <small>Para: {it.para}</small>}{adm && <button className="mini rojo" type="button" onClick={() => borrar(it.raw.id)}>Borrar</button>}</div>}
    </div></div>; })}</div>;
}
const hoyMx = () => new Date().toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City' });
const esHoy = f => { const ts = typeof f === 'number' ? f : tsAviso(f); return !!ts && dMx(ts) === hoyMx(); };
function CancelarClases({ abierto, onCerrar, ban }) {
  const [grupos] = useCached('admin_grupos', '/api/grupos'), [lista, recargar] = useCached('cancelaciones', '/api/cancelaciones');
  const [f, setF] = useState({ area: '', semestre: '', grupo: '', fecha: hoyISO(), tipo: 'cancelar', desde: '12:00', motivo: '' }), [err, setErr] = useState(''), [env, setEnv] = useState(false);
  const areas = [...new Set((grupos || []).map(g => g.area))].sort();
  const sems = [...new Set((grupos || []).filter(g => g.area === f.area).map(g => g.semestre))].sort();
  const grs = [...new Set((grupos || []).filter(g => g.area === f.area && g.semestre === f.semestre).map(g => g.grupo))].sort();
  const enviar = async e => {
    e.preventDefault(); setErr(''); setEnv(true);
    try { const r = await post('/api/admin/cancelaciones', f); setF({ ...f, motivo: '' }); recargar(); ban('ok', f.tipo === 'cancelar' ? 'Clases canceladas' : 'Clases terminadas', `Se avisó a ${r.avisados} alumnos y sus tutores.`); onCerrar(); }
    catch (er) { setErr(msgErr(er)); } finally { setEnv(false); }
  };
  const quitar = async id => { if (!confirm('¿Quitar esta cancelación?')) return; try { await post(`/api/admin/cancelaciones/${id}/borrar`); recargar(); } catch (er) { setErr(msgErr(er)); } };
  return <PanelEmergente abierto={abierto} titulo="Cancelar o terminar clases" onCerrar={onCerrar}>
    <form onSubmit={enviar}>
      <label>Acción<select value={f.tipo} onChange={e => setF({ ...f, tipo: e.target.value })}><option value="cancelar">Cancelar todas las clases del día</option><option value="terminar">Terminar clases desde una hora</option></select></label>
      <label>Carrera<select value={f.area} onChange={e => setF({ ...f, area: e.target.value, semestre: '', grupo: '' })} required><option value="">Selecciona</option>{areas.map(a => <option key={a}>{a}</option>)}</select></label>
      <label>Semestre<select value={f.semestre} onChange={e => setF({ ...f, semestre: e.target.value, grupo: '' })} required disabled={!f.area}><option value="">Selecciona</option>{sems.map(a => <option key={a}>{a}</option>)}</select></label>
      <label>Grupo<select value={f.grupo} onChange={e => setF({ ...f, grupo: e.target.value })} required disabled={!f.semestre}><option value="">Selecciona</option>{grs.map(a => <option key={a} value={a}>Grupo {a}</option>)}</select></label>
      <div className="fila2"><label>Fecha<input type="date" value={f.fecha} min={hoyISO()} onChange={e => setF({ ...f, fecha: e.target.value })} required /></label>
        {f.tipo === 'terminar' && <label>Terminan a las<input type="time" value={f.desde} onChange={e => setF({ ...f, desde: e.target.value })} required /></label>}</div>
      <label>Motivo<input value={f.motivo} maxLength="120" onChange={e => setF({ ...f, motivo: e.target.value })} placeholder="Junta, falta de docente, etc." required /></label>
      {err && <p className="msg" role="alert">{err}</p>}
      <button className="btn" type="submit" disabled={env}>{env ? 'AVISANDO…' : f.tipo === 'cancelar' ? 'CANCELAR Y AVISAR' : 'TERMINAR Y AVISAR'}</button>
    </form>
    {(lista || []).length > 0 && <><h3 className="avisos-grupo">Programadas</h3><ul className="l">{lista.map(c => <li key={c.id}><span><b>{c.semestre} · {c.area} · {c.grupo}</b><br /><small>{c.fecha} · {c.tipo === 'cancelar' ? 'Cancelado' : `Termina ${c.desde}`} · {c.motivo}</small></span><button type="button" className="mini rojo" onClick={() => quitar(c.id)}>Quitar</button></li>)}</ul></>}
  </PanelEmergente>;
}
export function Avisos() {
  const [pestana, setPestana] = useState('hoy'), [cancelarAbierto, setCancelarAbierto] = useState(false);
  const adm = SD.session().rol === 'admin', [lista, cargar] = useCached('anuncios', '/api/anuncios'), [avisosPersonales] = useCached('avisos-personales', '/api/avisos'), [b, ban] = useBanner();
  const [f, setF] = useState({ destino: 'todos', titulo: '', mensaje: '' }), [formAbierto, setFormAbierto] = useState(false), [errorFormulario, setErrorFormulario] = useState('');
  const esSara = adm && localStorage.getItem('sd_admin_area') === 'sara';
  const [suspensionAbierta, setSuspensionAbierta] = useState(false), [suspension, setSuspension] = useState({ desde: hoyISO(), hasta: hoyISO(), motivo: '' }), [errorSuspension, setErrorSuspension] = useState(''), [guardandoSuspension, setGuardandoSuspension] = useState(false);
  const enviar = async e => { e.preventDefault(); setErrorFormulario(''); try { await post('/api/anuncios', f); setF({ ...f, titulo: '', mensaje: '' }); setFormAbierto(false); ban('ok', 'Aviso enviado', 'Ya lo pueden ver en Notificaciones.'); cargar(); } catch (er) { setErrorFormulario(msgErr(er)); } };
  const borrar = async id => { if (!confirm('¿Borrar este aviso?')) return; try { await post(`/api/anuncios/${id}/borrar`); cargar(); } catch (er) { ban('err', 'No se pudo', msgErr(er)); } };
  const programarSuspension = async e => { e.preventDefault(); setErrorSuspension(''); setGuardandoSuspension(true); try { const r = await post('/api/admin/suspensiones', suspension); setSuspensionAbierta(false); setSuspension({ desde: suspension.desde, hasta: suspension.hasta, motivo: '' }); ban('ok', 'Periodo sin clases programado', `Se bloquearon ${r.fechas} días y se avisó a la comunidad escolar.`); await cargar(); SD.cached('periodo', '/api/periodos'); } catch (er) { setErrorSuspension(msgErr(er)); } finally { setGuardandoSuspension(false); } };
  const marcarLeido = async id => { try { await post(`/api/anuncios/${encodeURIComponent(id)}/leido`); await cargar(); dispatchEvent(new Event('sd-avisos')); } catch (er) { ban('err', 'No se pudo actualizar el aviso', msgErr(er)); } };
  const [abierto, setAbierto] = useState(null), [, rl] = useState(0);
  const leidosLocal = () => { try { return new Set(JSON.parse(localStorage.getItem('sd_avisos_leidos') || '[]')); } catch { return new Set(); } };
  const abrirAviso = it => {
    setAbierto(abierto === it.id ? null : it.id);
    if (adm || it.leido) return;
    if (it.fuente === 'direccion') marcarLeido(it.raw.id);
    else { const l = leidosLocal(); l.add(it.id); localStorage.setItem('sd_avisos_leidos', JSON.stringify([...l].slice(-300))); rl(x => x + 1); dispatchEvent(new Event('sd-avisos')); }
  };
  const loc = leidosLocal();
  const items = [
    ...(adm ? [] : (avisosPersonales || []).map(a => ({ id: 'p' + a.id, fuente: 'personal', titulo: a.tipo === 'password' ? 'Restablecimiento de contraseña' : a.tipo === 'calif' ? 'Calificación subida' : a.tipo === 'asistencia' ? 'Asistencia' : 'Aviso escolar', texto: a.texto, ts: tsAviso(a.fecha), leido: loc.has('p' + a.id), raw: a }))),
    ...(lista || []).map(a => ({ id: 'd' + a.id, fuente: 'direccion', titulo: a.titulo, texto: a.mensaje, ts: tsAviso(a.creado), leido: adm || !!a.leido, para: adm ? a.para.map(r => NOM[r]).join(', ') : '', raw: a }))
  ].filter(i => pestana === 'todas' || (pestana === 'direccion' ? i.fuente === 'direccion' : esHoy(i.ts))).sort((x, y) => y.ts - x.ts);
  const cuenta = { hoy: 0, direccion: 0 };
  [...(adm ? [] : (avisosPersonales || []).map(a => ({ ts: tsAviso(a.fecha), id: 'p' + a.id, f: 'personal' }))), ...(lista || []).map(a => ({ ts: tsAviso(a.creado), f: 'direccion', l: adm || a.leido }))].forEach(i => { if (!i.l && i.f === 'direccion') cuenta.direccion++; if (esHoy(i.ts)) cuenta.hoy++; });
  return (<>
    <Hero titulo="Notificaciones" /><Banner b={b} />
    <BotonAvisos />
    <div className="chips-filtro pestanas-avisos" role="tablist">{[['hoy', 'Hoy'], ['direccion', 'Dirección'], ['todas', 'Todas']].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={pestana === k} className={'chip-filtro' + (pestana === k ? ' on' : '')} onClick={() => setPestana(k)}>{t}{cuenta[k] ? ` (${cuenta[k]})` : ''}</button>)}</div>
    {adm && <>
      <button className="btn" type="button" aria-haspopup="dialog" onClick={() => { setErrorFormulario(''); setFormAbierto(true); }}>ENVIAR AVISO</button>
      {esSara && <button className="btn sec" type="button" aria-haspopup="dialog" onClick={() => { setErrorSuspension(''); setSuspensionAbierta(true); }}>PROGRAMAR DÍA O PERIODO SIN CLASES</button>}
      <PanelEmergente abierto={formAbierto} titulo="Enviar un aviso" onCerrar={() => setFormAbierto(false)}>
        <form onSubmit={enviar}>
          <label>¿A quién se lo mandas?</label><select value={f.destino} onChange={e => setF({ ...f, destino: e.target.value })}>{DESTINOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          <label>Título</label><input value={f.titulo} onChange={e => setF({ ...f, titulo: e.target.value })} maxLength="80" required />
          <label>Mensaje</label><textarea rows="4" value={f.mensaje} onChange={e => setF({ ...f, mensaje: e.target.value })} maxLength="1000" required />
          {errorFormulario && <p className="msg" role="alert">{errorFormulario}</p>}
          <button className="btn" type="submit">ENVIAR AVISO</button>
        </form>
      </PanelEmergente>
      {esSara && <><button className="btn sec" type="button" aria-haspopup="dialog" onClick={() => setCancelarAbierto(true)}>CANCELAR O TERMINAR CLASES DE UN GRUPO</button><CancelarClases abierto={cancelarAbierto} onCerrar={() => setCancelarAbierto(false)} ban={ban} /></>}
      {esSara && <PanelEmergente abierto={suspensionAbierta} titulo="Programar días sin clases" onCerrar={() => setSuspensionAbierta(false)}>
        <form onSubmit={programarSuspension}>
          <p className="sub">Puedes programar un día o un periodo corto. La asistencia quedará bloqueada en esas fechas y se enviará una notificación a la comunidad escolar.</p>
          <div className="fila2"><label>Desde<input type="date" value={suspension.desde} onChange={e => setSuspension({ ...suspension, desde: e.target.value })} required /></label><label>Hasta<input type="date" value={suspension.hasta} min={suspension.desde} onChange={e => setSuspension({ ...suspension, hasta: e.target.value })} required /></label></div>
          <label>Motivo<input value={suspension.motivo} maxLength="120" onChange={e => setSuspension({ ...suspension, motivo: e.target.value })} placeholder="Suspensión oficial" required /></label>
          {errorSuspension && <p className="msg" role="alert">{errorSuspension}</p>}
          <button className="btn" type="submit" disabled={guardandoSuspension}>{guardandoSuspension ? 'PROGRAMANDO…' : 'PROGRAMAR Y NOTIFICAR'}</button>
        </form>
      </PanelEmergente>}
    </>}
    <ListaAvisos items={items} adm={adm} abierto={abierto} abrir={abrirAviso} borrar={borrar} />
  </>);
}

export function ReporteVer() {
  const al = useAlumno(), d = useDatos(), [notas] = useCached('calif', '/api/calificaciones');
  if (!al) return <Sin />;
  const rs = d.asistencias.filter(a => a.curp === al.curp), califs = (notas || []).filter(n => n.curp === al.curp);
  const mats = [...new Set([...rs.map(a => a.materia), ...califs.map(n => n.materia)].filter(Boolean))].sort();
  if (!mats.length) return <Card><p className="vacio reporte-vacio">Aún no tienes reportes, ¡sigue así!</p></Card>;
  const g = resumenAsistencia(rs);
  return (<>
    <Card title="Reporte escolar">
      <div className="tabla"><table className="tb"><thead><tr><th className="izq">Materia</th><th>Asistencia</th><th>Faltas</th><th>Promedio</th></tr></thead>
        <tbody>{mats.map(m => {
          const asistencias = rs.filter(a => a.materia === m), r = resumenAsistencia(asistencias);
          const n = califs.filter(x => x.materia === m).map(x => x.nota), p = n.length ? (n.reduce((a, b) => a + b, 0) / n.length).toFixed(1) : '–';
          return <tr key={m}><td className="izq">{m}</td><td>{asistencias.length ? `${r.pct}%` : '–'}</td><td>{asistencias.length ? r.falt : '–'}</td><td>{p}</td></tr>;
        })}</tbody></table></div>
      {rs.length > 0 && <p className="reporte-general">Asistencia general: <b>{g.pct}%</b></p>}
      <button className="btn sec" onClick={() => window.print()}>Imprimir reporte</button>
    </Card>
  </>);
}

export function Cuenta() {
  const ses = SD.session(), [yo, setYo] = useState(null);
  useEffect(() => { SD.api('/api/yo').then(setYo).catch(() => setYo(ses)); }, []);
  return (<>
    <Hero titulo="Mi cuenta" sub={yo ? yo.nombre : ''} />
    {yo && <Card title="Datos"><dl><dt>Nombre</dt><dd>{yo.nombre}</dd><dt>CURP</dt><dd>{yo.curp || yo.id}</dd>{yo.semestre && <><dt>Grupo</dt><dd>{yo.semestre} {yo.area} {yo.grupo}</dd></>}</dl></Card>}
    <Card><p className="vacio">Esta cuenta entra solo con la CURP. Si algún dato está mal, acude con Servicios Escolares.</p></Card>
  </>);
}
