import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { transicionTema, transicionPagina } from './efectos.js';
import { BotonTema } from './Estilos.jsx';
import Intro from './Intro.jsx';
import { Particulas } from './Acceso.jsx';
import SD from './sd.js';
import Logo from './Logo.jsx';
import Login, { CambiarPassword } from './Login.jsx';
import { AlumnoCtx, TutorCtx, ROL, estadoHorario, delGrupo, conDescanso, hh } from './ui.jsx';
import { Inicio, PerfilAlumno, PerfilesTutor, PerfilDocente, AsistenciaVer, Horario, CalifVer, Permisos, Avisos, Cuenta } from './paginas.jsx';
import { AsistenciaDocente, CalifDocente } from './docente.jsx';
import { InicioAdmin, Cuentas, Grupos, Clases, Horarios, Escaner, CalificacionesAdmin, ReportesAdmin, Citatorios, CitatoriosAlumno } from './servicios.jsx';
import Periodos from './Periodos.jsx';
import ReportesConducta from './ReportesConducta.jsx';
import TutorialInteractivo from './TutorialInteractivo.jsx';
import QRAlumno from './QRAlumno.jsx';

import { ICONOS_MENU, IconoMenu } from './iconos.jsx';

const MENU = {
  alumno: [['inicio', 'Inicio'], ['asistencia', 'Asistencia'], ['horario', 'Horario'], ['calificaciones', 'Calificaciones'], ['permisos', 'Permisos'], ['avisos', 'Notificaciones'], ['reportes', 'Reportes'], ['citatorios', 'Citatorios']],
  tutor: [['inicio', 'Inicio'], ['asistencia', 'Asistencia'], ['permisos', 'Permisos'], ['horario', 'Horario'], ['calificaciones', 'Calificaciones'], ['avisos', 'Notificaciones'], ['reportes', 'Reportes'], ['perfil', 'Perfil']],
  docente: [['inicio', 'Inicio'], ['horario', 'Horario'], ['asistencia', 'Asistencia'], ['reportes', 'Reportes'], ['avisos', 'Notificaciones'], ['calificaciones', 'Calificaciones'], ['permisos', 'Permisos'], ['perfil', 'Perfil']],
  admin: [['inicio', 'Inicio'], ['cuentas', 'Cuentas'], ['grupos', 'Grupos'], ['permisos', 'Permisos'], ['avisos', 'Notificaciones'], ['reportes', 'Reportes'], ['escaner', 'Escáner']]
};
const MENU_ADMIN = { portero: [['inicio', 'Inicio'], ['escaner', 'Escáner']], sara: [['inicio', 'Inicio'], ['permisos', 'Permisos'], ['reportes', 'Reportes'], ['citatorios', 'Citatorios'], ['avisos', 'Notificaciones']], gabriela: [['inicio', 'Inicio'], ['horarios', 'Horarios']], control: [['inicio', 'Inicio'], ['cuentas', 'Cuentas'], ['calificaciones', 'Calificaciones'], ['periodos', 'Periodos']] };
const GRUPOS_MENU = [['Académico', ['inicio', 'asistencia', 'horario', 'calificaciones', 'perfil', 'perfiles']], ['Trámites', ['permisos', 'reportes', 'citatorios', 'avisos']], ['Gestión', null]];
const NOMBRE_AREA_ADMIN = { control: 'Control Escolar', sara: 'Servicios Escolares', gabriela: 'Servicios Docentes', portero: 'Prefectura' };
const INICIO = { alumno: 'inicio', tutor: 'inicio', docente: 'inicio', admin: 'inicio' };
const PAGINAS = {
  inicio: { alumno: Inicio, tutor: Inicio, docente: Inicio, admin: InicioAdmin },
  perfil: { alumno: PerfilAlumno, tutor: PerfilesTutor, docente: PerfilDocente, admin: Cuenta }, perfiles: { tutor: PerfilesTutor },
  asistencia: { alumno: AsistenciaVer, tutor: AsistenciaVer, docente: AsistenciaDocente },
  horario: { alumno: Horario, tutor: Horario, docente: Horario },
  calificaciones: { alumno: CalifVer, tutor: CalifVer, docente: CalifDocente, admin: CalificacionesAdmin },
  permisos: { alumno: Permisos, tutor: Permisos, docente: Permisos, admin: Permisos },
  avisos: { alumno: Avisos, tutor: Avisos, docente: Avisos, admin: Avisos },
  reportes: { alumno: ReportesConducta, tutor: ReportesConducta, docente: ReportesConducta, admin: ReportesConducta },
  cuenta: { alumno: Cuenta, tutor: Cuenta, docente: Cuenta, admin: Cuenta },
  cuentas: { admin: Cuentas }, grupos: { admin: Grupos }, clases: { admin: Clases }, horarios: { admin: Horarios }, escaner: { admin: Escaner }, periodos: { admin: Periodos }, citatorios: { admin: Citatorios, alumno: CitatoriosAlumno }
};

const useRuta = () => {
  const rutaInicial = location.hash.replace(/^#\/?/, '') || location.pathname.replace(/^\/+|\/+$/g, '');
  const [r, setR] = useState(rutaInicial);
  useEffect(() => { const f = () => { const nueva = location.hash.replace(/^#\/?/, ''); transicionPagina(() => setR(nueva)); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
};

/* Aviso 5 minutos antes de que termine la clase: dice cuál sigue (funciona con la app abierta) */
function useAvisoSiguiente(alumno, activo) {
  const [toast, setToast] = useState('');
  const bl = useRef([]);
  useEffect(() => {
    if (!activo || !alumno) return;
    const rev = () => {
      const e = estadoHorario(bl.current);
      if (!e.ahora || e.minutosParaFin > 5 || e.minutosParaFin < 1) return;
      const k = `sd_hn_${new Date().toLocaleDateString('sv-SE')}_${e.ahora.id}`;
      if (localStorage.getItem(k)) return; localStorage.setItem(k, '1');
      const t = `Termina ${e.ahora.materia} en ${e.minutosParaFin} min. ` + (e.sig ? (e.sig.tipo === 'descanso' ? `Sigue el descanso (${hh(e.sig.inicio)}).` : `Sigue: ${e.sig.materia} a las ${hh(e.sig.inicio)}.`) : 'Es la última clase del día.');
      setToast(t); SD.notificar(t); setTimeout(() => setToast(''), 20000);
    };
    SD.cached('horario', '/api/horarios').then(l => { bl.current = conDescanso(delGrupo(l, alumno)); rev(); });
    const i = setInterval(rev, 20000); return () => clearInterval(i);
  }, [alumno && alumno.curp, activo]);
  return toast;
}

/* Barra inferior "Floating Button": 4 accesos fijos + "Más" (abre el menú lateral completo). El botón central flota resaltado. */
const ICONO_QR = <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h3m3-3v4" /></>;
const ICONO_MAS = <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>;
const BARRA = { alumno: ['inicio', 'horario', 'perfil', 'avisos'], docente: ['inicio', 'horario', 'asistencia', 'calificaciones'], tutor: ['inicio', 'asistencia', 'permisos', 'calificaciones'] };
const NOMBRE_BARRA = { avisos: 'Avisos', perfil: 'Perfil' };
const clavesBarra = (rol, menu) => (BARRA[rol] || menu.slice(0, 4).map(([k]) => k)).filter(k => (k === 'perfil' && rol === 'alumno') || menu.some(([c]) => c === k));

/* Cuántas notificaciones sin leer hay: avisos de la escuela sin revisar + avisos personales nuevos desde la última vez que entró a Notificaciones. */
function useNoLeidas(ses, ruta) {
  const [n, setN] = useState(0), llave = 'sd_avisos_visto_' + (ses.id || ses.curp || '');
  const calcular = useCallback(async () => {
    if (ses.rol === 'admin') return setN(0);
    try {
      const [anuncios, personales] = await Promise.all([SD.api('/api/anuncios'), SD.api('/api/avisos')]);
      let visto = 0; try { visto = Number(localStorage.getItem(llave)) || 0; if (!visto) localStorage.setItem(llave, String(visto = Date.now())); } catch { /* sin almacenamiento */ }
      setN((anuncios || []).filter(a => !a.leido).length + (personales || []).filter(a => new Date(a.creado).getTime() > visto).length);
    } catch { /* sin conexión: se queda el número anterior */ }
  }, [ses.rol, llave]);
  useEffect(() => {
    if (ruta === 'avisos') { try { localStorage.setItem(llave, String(Date.now())); } catch { /* nada */ } }
    calcular();
  }, [ruta, calcular, llave]);
  useEffect(() => {
    const i = setInterval(calcular, 60000);
    addEventListener('sd-avisos', calcular); addEventListener('online', calcular);
    return () => { clearInterval(i); removeEventListener('sd-avisos', calcular); removeEventListener('online', calcular); };
  }, [calcular]);
  return n;
}
const Insignia = ({ n }) => n > 0 ? <span className="insignia" aria-label={`${n} sin leer`}>{n > 99 ? '99+' : n}</span> : null;

/* Speed Dial horizontal (FAB expandible): al tocar "Perfil" salen "Ver perfil" y "Ver QR" a los lados. */
function SpeedDial({ abierto, onCerrar, onQr }) {
  useEffect(() => {
    if (!abierto) return;
    const f = e => { if (e.key === 'Escape') onCerrar(); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [abierto, onCerrar]);
  const svg = c => <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>;
  return (<>
    <div className={'sd-dial-velo' + (abierto ? ' abre' : '')} onClick={onCerrar} aria-hidden="true" />
    <div id="sd-dial" className={'sd-dial' + (abierto ? ' abre' : '')} role="menu" aria-label="Perfil">
      <a role="menuitem" className="sd-dial-op" style={{ '--d': 0 }} href="#/perfil" tabIndex={abierto ? 0 : -1} onClick={onCerrar}>{svg(ICONOS_MENU.perfil)}<span>Ver perfil</span></a>
      <button role="menuitem" type="button" className="sd-dial-op" style={{ '--d': 1 }} tabIndex={abierto ? 0 : -1} onClick={() => { onCerrar(); onQr(); }}>{svg(ICONO_QR)}<span>Ver QR</span></button>
    </div>
  </>);
}

function BarraInferior({ rol, menu, ruta, onMas, abierto, onPerfil, dial, noLeidas }) {
  const claves = clavesBarra(rol, menu);
  const etiqueta = k => NOMBRE_BARRA[k] || (menu.find(([c]) => c === k) || [])[1] || k;
  const items = claves.map(k => ({ k, t: etiqueta(k) }));
  const avisosEnMenuLateral = !claves.includes('avisos') && menu.some(([c]) => c === 'avisos');
  const n = items.length + 1;                                   // accesos + "Más"
  const enBarra = items.findIndex(it => it.k === ruta);
  const iPerfil = items.findIndex(it => it.k === 'perfil' && rol === 'alumno');
  const idx = dial && iPerfil >= 0 ? iPerfil : abierto || enBarra < 0 ? n - 1 : enBarra;         // cualquier otra pantalla ilumina "Más"
  const svg = c => <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>;
  const Boton = ({ texto, icono, i, onClick, href, extra, insignia }) => {
    const on = i === idx, cls = 'nf-btn' + (on ? ' on' : '');
    const dentro = <><span className="nf-ico">{icono}{insignia}</span><span className="nf-txt">{texto}</span></>;
    return href ? <a className={cls} href={href} aria-current={on ? 'page' : undefined}>{dentro}</a>
      : <button type="button" className={cls} onClick={onClick} {...extra}>{dentro}</button>;
  };
  return (
    <nav className="nav-flotante spot" aria-label="Menú principal" style={{ '--n': n, '--i': idx }}>
      <span className="spot-luz" aria-hidden="true" />
      {items.map((it, i) => it.k === 'perfil' && rol === 'alumno'
        ? <Boton key="perfil" i={i} texto={it.t} icono={svg(ICONOS_MENU.perfil)} onClick={onPerfil} extra={{ 'aria-expanded': dial, 'aria-haspopup': 'menu', 'aria-controls': 'sd-dial' }} />
        : <Boton key={it.k} i={i} texto={it.t} icono={svg(ICONOS_MENU[it.k])} href={'#/' + it.k} insignia={it.k === 'avisos' ? <Insignia n={noLeidas} /> : null} />)}
      <Boton i={n - 1} texto="Más" icono={svg(ICONO_MAS)} insignia={avisosEnMenuLateral && noLeidas > 0 ? <span className="insignia punto" aria-hidden="true" /> : null} onClick={onMas} extra={{ 'aria-expanded': abierto, 'aria-label': 'Más opciones' }} />
    </nav>
  );
}

function Shell({ ses, estilo }) {
  const rol = ses.rol, areaAdmin = rol === 'admin' ? localStorage.getItem('sd_admin_area') : '', menu = rol === 'admin' ? (MENU_ADMIN[areaAdmin] || MENU_ADMIN.portero) : MENU[rol], [abre, setAbre] = useState(false), [tutorial, setTutorial] = useState(false), [qrBarra, setQrBarra] = useState(false), [dial, setDial] = useState(false);
  const ruta = useRuta() || INICIO[rol];
  useEffect(() => { document.body.dataset.ruta = ruta; }, [ruta]);
  useEffect(() => {
    const et = () => document.querySelectorAll('table.tb:not(.boleta):not(.ht)').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim()); t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (h[i] && td.dataset.label !== h[i]) td.dataset.label = h[i]; })); });
    et(); const mo = new MutationObserver(et); mo.observe(document.body, { childList: true, subtree: true }); return () => mo.disconnect();
  }, []);
  const noLeidas = useNoLeidas(ses, ruta), enBarra = clavesBarra(rol, menu), menuLateral = menu.filter(([k]) => !enBarra.includes(k));
  const [yo, setYo] = useState(null), [vinc, setVinc] = useState([]), [activo, setActivo] = useState(sessionStorage.getItem('sd_alumno') || '');
  useEffect(() => {
    if (rol === 'alumno') SD.api('/api/yo').then(setYo).catch(() => setYo(ses));
    if (rol === 'tutor') SD.vinculos().then(setVinc);
  }, [rol]);
  const alumno = useMemo(() => {
    if (rol === 'alumno') { const y = yo || ses; return { curp: y.curp || y.id, nombre: y.nombre, area: y.area, semestre: y.semestre, grupo: y.grupo, correo: y.correo }; }
    if (rol === 'tutor') { const ok = vinc.filter(v => v.estado === 'vinculado'); return ok.find(v => v.curp === activo) || ok[0] || null; }
    return null;
  }, [rol, yo, vinc, activo]);
  const elegir = c => { sessionStorage.setItem('sd_alumno', c); setActivo(c); };
  const toast = useAvisoSiguiente(alumno, rol === 'alumno');
  useEffect(() => { setAbre(false); setDial(false); window.scrollTo(0, 0); }, [ruta]);
  const rutasPerfil = ['perfil', 'perfiles', 'cuenta'];
  const rutaPermitida = menu.some(([clave]) => clave === ruta) || (rutasPerfil.includes(ruta) && !!(PAGINAS[ruta] || {})[rol]);
  const Pag = rutaPermitida ? (PAGINAS[ruta] || {})[rol] : null;
  const iniciarTutorial = () => { setTutorial(true); location.hash = '#/inicio'; };
  const tipoCuenta = rol === 'admin' ? 'Portal administrativo' : ROL[rol];
  const nombreCuenta = rol === 'admin' ? (NOMBRE_AREA_ADMIN[areaAdmin] || 'Control Escolar') : ses.nombre;
  const iconoCampana = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>;
  const paginaProps = ruta === 'inicio' ? { onTutorial: iniciarTutorial } : {};
  const ok = vinc.filter(v => v.estado === 'vinculado');
  return (
    <AlumnoCtx.Provider value={alumno}>
      <TutorCtx.Provider value={{ vinc, activo: alumno ? alumno.curp : '', setActivo: elegir }}>
        
        {!document.documentElement.dataset.ligero && <Particulas />}
        <div className={'app con-barra' + (tutorial ? ' tutorial-activo' : '')}>
          <aside className={'side' + (abre ? ' abre' : '')}>
            <div className="marca"><Logo darkIcon alt="TIBURONES CBTIS 170" /><span>TIBURONES<small>CBTIS 170</small></span></div>
            <button className="side-close" type="button" aria-label="Cerrar menú" onClick={() => setAbre(false)}>×</button>
            <nav>{GRUPOS_MENU.map(([titulo, claves]) => {
              const its = menuLateral.filter(([k]) => claves ? claves.includes(k) : !GRUPOS_MENU.some(([, c]) => c && c.includes(k)));
              if (!its.length) return null;
              return <div className="nav-grupo" key={titulo}><p className="nav-grupo__t">{titulo}</p>{its.map(([k, t]) => {
                const activa = ruta === k || (k === 'perfil' && ruta === 'perfiles');
                return <a key={k} href={'#/' + k} className={activa ? 'on' : ''} aria-current={activa ? 'page' : undefined}><IconoMenu nombre={k} /><span>{t}</span></a>;
              })}</div>;
            })}
              <div className="nav-grupo"><p className="nav-grupo__t">Cuenta</p>
                <a href="#/cuenta" className={ruta === 'cuenta' ? 'on' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg><span>Mi cuenta</span></a>
                {rol === 'alumno' && <a href="#/qr" onClick={e => { e.preventDefault(); setAbre(false); setQrBarra(true); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v7h-3M14 20h.01" /></svg><span>Mi QR</span></a>}
                <a href="#/salir" className="nav-salir" onClick={e => { e.preventDefault(); if (confirm('¿Seguro que quieres cerrar sesión?')) SD.logout(); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg><span>Cerrar sesión</span></a>
              </div>
            </nav>
            <div className="pie">
              <div className="quien"><b>{ses.nombre}</b><small>{ROL[rol]}</small></div>
            </div>
          </aside>
          <div className={'velo' + (abre ? ' abre' : '')} onClick={() => setAbre(false)} />
          <div className="contenido">
            <div className="top">
              <div className="top-primary">
                <button type="button" aria-label="Abrir menú" aria-expanded={abre} onClick={() => setAbre(true)}>☰</button>
                <span className="top-logo" data-intro-destino=""><img src="/img/icono-tiburon.png" alt="" aria-hidden="true" /></span>
                <b>TIBURONES</b>
                {menu.some(([c]) => c === 'avisos')
                  ? <a className="campana" href="#/avisos" aria-label={noLeidas ? `Notificaciones: ${noLeidas} sin leer` : 'Notificaciones'}>{iconoCampana}<Insignia n={noLeidas} /></a>
                  : <span className="campana" role="img" aria-label="Notificaciones">{iconoCampana}</span>}
              </div>
              <div className="top-info"><span>{tipoCuenta}</span><b className="top-persona" title={nombreCuenta}>{nombreCuenta}</b></div>
            </div>
            {toast && <div className="toast">{toast}</div>}
            <main>
              {rol === 'tutor' && ok.length > 1 && ruta !== 'perfiles' && ruta !== 'inicio' && (
                <div style={{ marginBottom: 14 }}><label style={{ marginTop: 0 }}>Alumno que estás viendo</label>
                  <select value={alumno ? alumno.curp : ''} onChange={e => elegir(e.target.value)}>{ok.map(v => <option key={v.curp} value={v.curp}>{v.nombre}</option>)}</select></div>
              )}
              {Pag ? <div className="apartado-vista" key={ruta + (alumno ? alumno.curp : '')}><Pag {...paginaProps} /></div> : <div className="card"><p className="vacio">Esta sección no existe.</p></div>}
            </main>
          </div>
          {rol === 'alumno' && <SpeedDial abierto={dial} onCerrar={() => setDial(false)} onQr={() => setQrBarra(true)} />}
          <BarraInferior rol={rol} menu={menu} ruta={ruta} abierto={abre} onMas={() => { setDial(false); setAbre(true); }} onPerfil={() => setDial(d => !d)} dial={dial} noLeidas={noLeidas} />
          {qrBarra && alumno && rol === 'alumno' && <QRAlumno alumno={alumno} onSalir={() => setQrBarra(false)} />}
        </div>
        {tutorial && <TutorialInteractivo rol={rol} menu={menu} enBarra={enBarra} onMenu={setAbre} onClose={() => { setTutorial(false); setAbre(false); }} />}
      </TutorCtx.Provider>
    </AlumnoCtx.Provider>
  );
}

export default function App() {
  const [ses, setSes] = useState(null), [ready, setReady] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null), [installMessage, setInstallMessage] = useState('');
  const rutaSolicitada = useRef(location.hash.replace(/^#\/?/, '') || location.pathname.replace(/^\/+|\/+$/g, ''));
  const [tema, setTema] = useState(() => {
    const guardado = localStorage.getItem('sd_tema');
    return ['claro', 'oscuro', 'predeterminado'].includes(guardado) ? guardado : 'predeterminado';
  });
  const estilo = 'holo';              // un solo estilo: cristal holográfico
  // Cambio de tema con mancha de tinta desde el botón (si el navegador lo permite)
  const cambiarTema = useCallback(nuevo => transicionTema(() => flushSync(() => setTema(nuevo))), []);
  const [intro, setIntro] = useState(() => { try { return !sessionStorage.getItem('sd_intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } });
  const terminarIntro = useCallback(() => { try { sessionStorage.setItem('sd_intro', '1'); } catch { /* sin almacenamiento */ } setIntro(false); }, []);
  const controlRoute = location.pathname.replace(/\/+$/, '') === '/control-escolar';
  useEffect(() => {
    const capturar = e => { e.preventDefault(); setInstallPrompt(e); };
    const instalado = () => { setInstallPrompt(null); setInstallMessage('Acceso directo instalado. Puedes abrir TIBURONES desde tu pantalla de inicio.'); };
    window.addEventListener('beforeinstallprompt', capturar);
    window.addEventListener('appinstalled', instalado);
    return () => { window.removeEventListener('beforeinstallprompt', capturar); window.removeEventListener('appinstalled', instalado); };
  }, []);
  const instalar = useCallback(async () => {
    setInstallMessage('');
    if (window.matchMedia('(display-mode: standalone)').matches) { setInstallMessage('La app ya está instalada en este dispositivo.'); return; }
    if (!installPrompt) { setInstallMessage('Abre el menú del navegador y elige “Instalar app” o “Agregar a pantalla principal”.'); return; }
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (outcome === 'accepted') setInstallMessage('Sigue los pasos del dispositivo para terminar la instalación.');
  }, [installPrompt]);
  useEffect(() => { SD.init().then(setSes).catch(() => setSes(null)).finally(() => setReady(true)); }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const preferenciaSistema = window.matchMedia('(prefers-color-scheme: dark)');
    const aplicarTema = () => {
      const temaAplicado = tema === 'predeterminado' ? (preferenciaSistema.matches ? 'oscuro' : 'claro') : tema;
      root.dataset.tema = temaAplicado;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = temaAplicado === 'oscuro' ? '#0B0B0B' : '#F7F3EB';
      const icono = temaAplicado === 'oscuro' ? '/icon-192.png' : '/icon-192-claro.png';
      document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(link => { link.href = icono; });
    };
    aplicarTema();
    root.dataset.tamanoFuente = 'normal';
    root.dataset.estilo = estilo;
    localStorage.setItem('sd_tema', tema);
    if (tema === 'predeterminado') {
      preferenciaSistema.addEventListener('change', aplicarTema);
      return () => preferenciaSistema.removeEventListener('change', aplicarTema);
    }
  }, [tema, estilo]);
  useEffect(() => {
    if (ses && ses.rol === 'admin' && !controlRoute) location.replace('/control-escolar' + (location.hash || (rutaSolicitada.current ? `#/${rutaSolicitada.current}` : '')));
  }, [ses, controlRoute]);
  if (ses && ses.rol === 'admin' && !controlRoute) return null;
  const sesVisible = controlRoute && ses && ses.rol !== 'admin' ? null : ses;
  return (<>
    {intro && <Intro onFin={terminarIntro} />}
    {ready && <BotonTema tema={tema} setTema={cambiarTema} />}
    {ready && (sesVisible ? (sesVisible.debeCambiarPassword ? <CambiarPassword onDone={() => setSes(SD.session())} /> : <Shell ses={sesVisible} estilo={estilo} />) : <Login onOk={() => { const ruta = rutaSolicitada.current; if (controlRoute && (!ruta || ruta === 'control-escolar')) location.hash = '#/inicio'; else if (ruta && !location.hash) location.hash = `#/${ruta}`; setSes(SD.session()); }} onInstall={instalar} installMessage={installMessage} />)}
  </>);
}
