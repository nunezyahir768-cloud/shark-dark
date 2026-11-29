import { useEffect, useState } from 'react';
import SD from './sd.js';
import { Card } from './ui.jsx';
import sonido from './sonido.js';
import { Particulas, PanelCristal, BotonLiquido, CampoPassword, BotonSonido, FiltroLiquido, disparar, reducirMovimiento } from './Acceso.jsx';

/* Acceso rediseñado: un solo panel de cristal para todas las pantallas.
   IMPORTANTE: la autenticación (SD.identificarCuenta, SD.login, SD.activarCuenta, SD.solicitarRecuperacion)
   y sus validaciones son las mismas de siempre. Aquí solo cambia la presentación y las transiciones.
   Las animaciones nunca deciden si el acceso es válido: el éxito solo se muestra cuando el servidor respondió que sí. */

const pausa = ms => new Promise(resolve => setTimeout(resolve, ms));
// Solo para errores de red crudos del navegador; los mensajes del servidor se muestran tal cual.
const ERROR_RED = /failed to fetch|networkerror|network request failed|load failed/i;

const Cabecera = ({ control, sello }) => (
  <>
    <h1 className="pc-titulo">{control ? 'CONTROL ESCOLAR' : 'TIBURONES'}</h1>
    <p className="pc-sello">{sello || 'CBTIS 170'}</p>
  </>
);

export default function Login({ onOk, onInstall, installMessage }) {
  const controlEscolar = location.pathname.replace(/\/+$/, '') === '/control-escolar';
  const [bienvenida, setBienvenida] = useState(() => sessionStorage.getItem('sd_bienvenida_vista') !== '1');
  const [controlListo, setControlListo] = useState(false);
  const [rol, setRol] = useState('');
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  const [u, setU] = useState(''), [password, setPassword] = useState(''), [msg, setMsg] = useState('');
  const [etapa, setEtapa] = useState('curp'), [modo, setModo] = useState('login');
  const [requiereCodigoActivacion, setRequiereCodigoActivacion] = useState(false);
  const [enviado, setEnviado] = useState(false), [cargando, setCargando] = useState(false), [confirmar, setConfirmar] = useState(''), [codigoActivacion, setCodigoActivacion] = useState(''), [estadoAccion, setEstadoAccion] = useState('');
  const [fase, setFase] = useState('');
  const esperarMinimo = inicio => pausa(Math.max(0, 3000 - (Date.now() - inicio)));
  const ocupado = cargando || !!fase;

  /* Glass Dissolve: el panel se disuelve (con partículas y luz roja) y luego se cambia el contenido. */
  async function disolver() {
    if (reducirMovimiento()) return;
    sonido.disolver(); disparar('disolver'); setFase('saliendo'); await pausa(480);
  }
  async function ir(cambio) { if (ocupado) return; await disolver(); cambio(); setFase(''); }
  /* Animación de éxito: solo se llama cuando la operación real ya terminó bien. */
  async function exito(inicio) { await esperarMinimo(inicio); setEstadoAccion('listo'); sonido.exito(); await pausa(420); }
  /* Animación de error: se corta de inmediato y muestra el mensaje del servidor (o aviso de conexión). */
  function fallo(err) {
    const m = (err && err.message) || '';
    setMsg(!err.status && ERROR_RED.test(m) ? 'No se pudo conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.' : m);
    setEstadoAccion('error'); sonido.error(); setTimeout(() => setEstadoAccion(a => (a === 'error' ? '' : a)), 700);
  }
  const iniciarCarga = () => { setMsg(''); setCargando(true); setEstadoAccion('cargando'); sonido.morph(); return Date.now(); };
  const terminar = () => { setCargando(false); setEstadoAccion(a => (a === 'error' ? a : '')); };

  async function abrirBienvenida() {
    if (ocupado) return;
    setCargando(true); setEstadoAccion('cargando'); sonido.morph();
    await pausa(3000);
    setEstadoAccion('listo'); sonido.exito(); await pausa(420);
    await disolver();
    sessionStorage.setItem('sd_bienvenida_vista', '1'); setBienvenida(false); setFase(''); setCargando(false); setEstadoAccion('');
  }
  async function abrirControl() {
    if (ocupado) return;
    setCargando(true); setEstadoAccion('cargando'); sonido.morph();
    await pausa(3000);
    setEstadoAccion('listo'); sonido.exito(); await pausa(420);
    await disolver();
    setControlListo(true); setFase(''); setCargando(false); setEstadoAccion('');
  }
  useEffect(() => {
    const actualizar = () => setEnLinea(navigator.onLine);
    addEventListener('online', actualizar); addEventListener('offline', actualizar);
    return () => { removeEventListener('online', actualizar); removeEventListener('offline', actualizar); };
  }, []);
  // Las partículas se intensifican mientras se verifica algo.
  useEffect(() => { disparar(estadoAccion === 'cargando' ? 'intenso' : 'calma'); }, [estadoAccion]);

  async function continuar(e) {
    e.preventDefault(); if (ocupado) return; const inicio = iniciarCarga();
    try {
      const cuenta = await SD.identificarCuenta(u);
      await exito(inicio); await disolver();
      setRol(cuenta.rol);
      setRequiereCodigoActivacion(!!cuenta.requiereCodigoActivacion);
      setPassword(''); setConfirmar(''); setCodigoActivacion('');
      setModo(cuenta.tienePassword ? 'login' : 'activar');
      setEtapa('password'); setFase('');
    } catch (err) { setFase(''); fallo(err); }
    finally { terminar(); }
  }
  async function entrar(e) {
    e.preventDefault(); if (ocupado) return; const inicio = iniciarCarga();
    try {
      await SD.login(controlEscolar ? 'admin' : rol, u, password);
      await exito(inicio); localStorage.setItem('sd_rol', controlEscolar ? 'admin' : rol);
      await disolver(); sonido.entrada(); onOk();
    }
    catch (err) { setFase(''); fallo(err); }
    finally { terminar(); }
  }
  async function activar(e) {
    e.preventDefault(); if (ocupado) return; const inicio = iniciarCarga();
    try {
      await SD.activarCuenta(rol, u, codigoActivacion, password, confirmar);
      await exito(inicio); await disolver();
      setModo('login'); setPassword(''); setConfirmar(''); setCodigoActivacion(''); setMsg('¡Contraseña creada! Inicia sesión con tu CURP y contraseña.'); setFase('');
    }
    catch (err) { setFase(''); fallo(err); } finally { terminar(); }
  }
  async function pedir(e) {
    e.preventDefault(); if (ocupado) return; const inicio = iniciarCarga();
    try { await SD.solicitarRecuperacion(rol, u); await exito(inicio); await disolver(); setEnviado(true); setFase(''); }
    catch (err) { setFase(''); fallo(err); }
    finally { terminar(); }
  }
  const volverCurp = () => { setEtapa('curp'); setModo('login'); setPassword(''); setConfirmar(''); setCodigoActivacion(''); setRequiereCodigoActivacion(false); setMsg(''); setEnviado(false); };

  const vista = bienvenida ? 'bienvenida'
    : controlEscolar ? (controlListo ? 'control-pass' : 'control')
    : modo === 'recuperar' ? (enviado ? 'recuperar-ok' : 'recuperar')
    : modo === 'activar' ? 'activar'
    : etapa === 'curp' ? 'curp' : 'password';
  const compacto = vista !== 'bienvenida' && vista !== 'control';
  const etiquetas = { bienvenida: 'Bienvenida a Tiburones', control: 'Acceso de Control Escolar', 'control-pass': 'Contraseña de Control Escolar', curp: 'Identificación con CURP', password: 'Contraseña', activar: 'Crear contraseña', recuperar: 'Recuperar contraseña', 'recuperar-ok': 'Solicitud enviada' };
  const estadoRed = enLinea
    ? (SD.offlineHabilitado ? 'Conectado. El acceso actualiza tus datos guardados.' : 'Conectado. El acceso offline se habilita en builds realizados con TOKEN_SECRET configurado.')
    : 'Sin conexión: usa una cuenta que ya haya iniciado sesión en línea en este dispositivo.';

  return (
    <main className="centro centro-login pc-escena" onPointerDown={e => { if (e.target.closest && e.target.closest('button:not(.bl):not(.sd-sonido), a')) sonido.clic(); }}>
      <FiltroLiquido />
      <Particulas />
      <BotonSonido />
      <PanelCristal vista={vista} fase={fase} compacto={compacto} etiqueta={etiquetas[vista]}>
        {vista === 'bienvenida' && <>
          <Cabecera />
          <p className="pc-desc">TIBURONES es una plataforma escolar que conecta a alumnos, tutores, docentes y personal administrativo, para facilitar la organización y la comunicación escolar.</p>
          <BotonLiquido estado={estadoAccion} texto="CONTINUAR" textoCarga="Preparando tu acceso…" textoListo="¡Listo!" onClick={abrirBienvenida} disabled={ocupado} />
          <p className="pc-pie">Tu comunidad escolar, más cerca.</p>
        </>}

        {vista === 'control' && <>
          <Cabecera control sello="CBTIS 170 · PORTAL ADMINISTRATIVO" />
          <p className="pc-desc">Acceso para el personal autorizado de Control Escolar.</p>
          <BotonLiquido estado={estadoAccion} texto="CONTINUAR" textoCarga="Preparando acceso…" textoListo="Acceso listo" onClick={abrirControl} disabled={ocupado} />
          <div className="pc-enlaces"><a className="pc-enlace suave" href="/">Volver a TIBURONES</a></div>
        </>}

        {vista === 'control-pass' && <>
          <Cabecera control sello="CBTIS 170 · PORTAL ADMINISTRATIVO" />
          <h2 className="pc-h2">Ingresa tu contraseña</h2>
          <form onSubmit={entrar}>
            <label htmlFor="pw">Contraseña de acceso</label>
            <CampoPassword id="pw" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
            <BotonLiquido type="submit" estado={estadoAccion} texto="ENTRAR" textoCarga="VERIFICANDO…" textoListo="¡Listo!" disabled={ocupado} />
            <p className="msg" role="alert">{msg}</p>
          </form>
          <div className="pc-enlaces"><a className="pc-enlace suave" href="/">Volver a TIBURONES</a></div>
        </>}

        {vista === 'curp' && <>
          <Cabecera />
          <h2 className="pc-h2">Identifícate</h2>
          <p className="sub">Escribe tu CURP para encontrar tu cuenta.</p>
          <form onSubmit={continuar}>
            <label htmlFor="u">CURP</label>
            <input id="u" value={u} onChange={e => setU(e.target.value.toUpperCase())} placeholder="Tu CURP (18 caracteres)" maxLength="18" autoComplete="username" required />
            <BotonLiquido type="submit" estado={estadoAccion} texto="CONTINUAR" textoCarga="BUSCANDO…" textoListo="Cuenta encontrada" disabled={ocupado} />
            <p className="msg" role="alert">{msg}</p>
            <p className="pc-nota" role="status">{estadoRed}</p>
          </form>
          <div className="pc-enlaces">
            <p className="pc-nota" style={{ margin: 0 }}>La cuenta debe estar dada de alta por Servicios Escolares. En el primer acceso, crea una contraseña con tu CURP.</p>
            <a className="pc-enlace" href="/control-escolar">Acceso de Control Escolar</a>
            <button className="pc-enlace suave" type="button" onClick={onInstall}>Descargar acceso directo</button>
            {installMessage && <p className="pc-nota" role="status" style={{ margin: 0 }}>{installMessage}</p>}
          </div>
        </>}

        {vista === 'password' && <>
          <Cabecera />
          <h2 className="pc-h2">Ingresa tu contraseña</h2>
          <p className="sub">Cuenta identificada como {rol}. CURP: <b>{u}</b></p>
          <form onSubmit={entrar}>
            <label htmlFor="pw">Contraseña</label>
            <CampoPassword id="pw" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
            <BotonLiquido type="submit" estado={estadoAccion} texto="INICIAR SESIÓN" textoCarga="VERIFICANDO…" textoListo="¡Acceso correcto!" disabled={ocupado} />
            <p className="msg" role="alert">{msg}</p>
            <div className="pc-fila">
              <button type="button" className="mini" onClick={() => ir(() => { setModo('recuperar'); setMsg(''); })}>¿Olvidaste tu contraseña?</button>
              <button type="button" className="mini" onClick={() => ir(volverCurp)}>Usar otra CURP</button>
            </div>
            <p className="pc-nota" role="status">{estadoRed}</p>
          </form>
        </>}

        {vista === 'activar' && <>
          <Cabecera />
          <h2 className="pc-h2">Crea tu contraseña</h2>
          <p className="sub">Cuenta identificada como {rol}. {requiereCodigoActivacion ? 'Escribe el código que te entregó Servicios Escolares para restablecer el acceso.' : 'No necesitas un código de verificación para el primer acceso.'}</p>
          <form onSubmit={activar}>
            {requiereCodigoActivacion && <><label htmlFor="codigo-activacion">Código de activación</label><input id="codigo-activacion" value={codigoActivacion} onChange={e => setCodigoActivacion(e.target.value.toUpperCase())} autoComplete="one-time-code" required /></>}
            <label htmlFor="nueva">Nueva contraseña</label>
            <CampoPassword id="nueva" value={password} onChange={e => setPassword(e.target.value)} minLength="4" autoComplete="new-password" required />
            <label htmlFor="confirmar">Confirma tu contraseña</label>
            <CampoPassword id="confirmar" value={confirmar} onChange={e => setConfirmar(e.target.value)} minLength="4" autoComplete="new-password" required />
            <BotonLiquido type="submit" estado={estadoAccion} texto="CREAR MI CONTRASEÑA" textoCarga="GUARDANDO…" textoListo="¡Listo!" disabled={ocupado} />
            <p className="msg" role="alert">{msg}</p>
            <div className="pc-fila"><button type="button" className="mini" onClick={() => ir(volverCurp)}>Usar otra CURP</button></div>
          </form>
        </>}

        {vista === 'recuperar' && <>
          <Cabecera />
          <h2 className="pc-h2">Recuperar contraseña</h2>
          <p className="sub">La solicitud llegará a Servicios Escolares para su revisión.</p>
          <form onSubmit={pedir}>
            <label htmlFor="urec">CURP</label>
            <input id="urec" value={u} onChange={e => setU(e.target.value.toUpperCase())} maxLength="18" placeholder="Tu CURP" required />
            <BotonLiquido type="submit" estado={estadoAccion} texto="ENVIAR SOLICITUD" textoCarga="ENVIANDO…" textoListo="¡Enviada!" disabled={ocupado} />
            <p className="msg" role="alert">{msg}</p>
            <div className="pc-fila"><button type="button" className="mini" onClick={() => ir(volverCurp)}>Cancelar</button></div>
          </form>
        </>}

        {vista === 'recuperar-ok' && <>
          <Cabecera />
          <h2 className="pc-h2">Solicitud enviada</h2>
          <p className="sub">Si la CURP corresponde a una cuenta, la solicitud fue enviada a Servicios Escolares.</p>
          <BotonLiquido estado="" texto="VOLVER" onClick={() => ir(volverCurp)} disabled={ocupado} />
        </>}
      </PanelCristal>
      <span className={'login-estado' + (enLinea ? ' conectado' : '')} role="status"><i aria-hidden="true" />{enLinea ? 'En línea' : 'Sin conexión'}</span>
    </main>
  );
}

export function CambiarPassword({ onDone }) {
  const [actual, setActual] = useState(''), [nueva, setNueva] = useState(''), [confirmar, setConfirmar] = useState(''), [msg, setMsg] = useState(''), [cargando, setCargando] = useState(false);
  async function guardar(e) {
    e.preventDefault(); setMsg('');
    if (nueva.length < 4) return setMsg('Usa al menos 4 caracteres.');
    if (nueva !== confirmar) return setMsg('Las contraseñas no coinciden.');
    setCargando(true);
    try { await SD.cambiarPassword(actual, nueva); onDone(); }
    catch (err) { setMsg(err.message); }
    finally { setCargando(false); }
  }
  return <main className="centro"><h1>Actualiza tu contraseña</h1><p className="sub">Por seguridad, debes cambiar tu contraseña temporal antes de continuar.</p><Card><form onSubmit={guardar}>
    {!SD.session()?.debeCambiarPassword && <><label>Contraseña actual</label><input type="password" value={actual} onChange={e => setActual(e.target.value)} autoComplete="current-password" required /></>}
    <label>Nueva contraseña</label><input type="password" value={nueva} onChange={e => setNueva(e.target.value)} autoComplete="new-password" minLength="4" required />
    <label>Confirma la nueva contraseña</label><input type="password" value={confirmar} onChange={e => setConfirmar(e.target.value)} autoComplete="new-password" required />
    <button className="btn" disabled={cargando}>{cargando ? 'GUARDANDO…' : 'GUARDAR CONTRASEÑA'}</button><p className="msg" role="alert">{msg}</p>
  </form></Card></main>;
}
