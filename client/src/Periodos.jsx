import { useEffect, useState } from 'react';
import SD from './sd.js';
import { Card, Hero, Banner, useBanner, post, msgErr, PanelEmergente } from './ui.jsx';

const cicloPorFecha = () => {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const inicio = Number(partes.year) - (Number(partes.month) < 8 ? 1 : 0);
  return `${inicio}-${inicio + 1}`;
};

const vacio = () => ({
  ciclo: cicloPorFecha(),
  inicioClases: '',
  finClases: '',
  parciales: [1, 2, 3].map(n => ({ n, inicio: '', fin: '', califAbre: '', califCierra: '' })),
  diasSinClase: []
});

const aFormulario = periodo => ({
  ciclo: periodo.ciclo || '',
  inicioClases: periodo.inicioClases || '',
  finClases: periodo.finClases || '',
  parciales: [1, 2, 3].map(n => {
    const p = (periodo.parciales || []).find(x => Number(x.n) === n) || {};
    return { n, inicio: p.inicio || '', fin: p.fin || '', califAbre: p.califAbre || '', califCierra: p.califCierra || '' };
  }),
  diasSinClase: (periodo.diasSinClase || []).map(d => ({ fecha: d.fecha, motivo: d.motivo }))
});

const etiquetaEstado = estado => ({ proximo: 'Próximo', 'en-curso': 'En curso', cerrado: 'Cerrado' }[estado] || 'Sin configurar');

const COLORES = ['#4c6bff', '#12b886', '#f08c00'];
const aDia = f => /^\d{4}-\d{2}-\d{2}$/.test(f || '') ? Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 864e5 : null;
const fechaCorta = f => { const [, m, d] = f.split('-'); return `${Number(d)}/${Number(m)}`; };
/* Calendario visual del ciclo: barra con cada parcial en su color, ventanas de captura, días sin clases y hoy. */
function CalendarioCiclo({ form }) {
  const i0 = aDia(form.inicioClases), i1 = aDia(form.finClases);
  if (i0 === null || i1 === null || i1 <= i0) return <Card title="Calendario del ciclo"><p className="sub">Captura el inicio y el fin de clases para ver el calendario.</p></Card>;
  const total = i1 - i0, pct = d => Math.max(0, Math.min(100, (d - i0) / total * 100));
  const hoyF = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date()), hoy = aDia(hoyF);
  const parciales = form.parciales.map((p, k) => ({ ...p, a: aDia(p.inicio), b: aDia(p.fin), ca: aDia(p.califAbre), cb: aDia(p.califCierra), color: COLORES[k] })).filter(p => p.a !== null && p.b !== null && p.b >= p.a);
  const actual = parciales.find(p => hoy >= p.a && hoy <= p.b);
  const resumen = hoy < i0 ? `Las clases inician el ${fechaCorta(form.inicioClases)} (en ${Math.round(i0 - hoy)} días).` : hoy > i1 ? 'El ciclo escolar ya terminó.' : actual ? `Hoy estás en el parcial ${actual.n}: ${Math.round(actual.b - hoy)} días restantes.` : 'Hoy no hay un parcial en curso.';
  return <Card title="Calendario del ciclo">
    <p className="sub" role="status">{resumen}</p>
    <div className="cal-ciclo" role="img" aria-label={`Calendario del ciclo ${form.ciclo}`}>
      <div className="cal-pista">
        {parciales.map(p => <i key={p.n} className="cal-seg" style={{ left: pct(p.a) + '%', width: Math.max(1.5, pct(p.b) - pct(p.a)) + '%', background: p.color }} title={`Parcial ${p.n}`} />)}
        {(form.diasSinClase || []).map(d => aDia(d.fecha) !== null && <i key={d.fecha} className="cal-libre" style={{ left: pct(aDia(d.fecha)) + '%' }} title={`${d.fecha} · ${d.motivo || 'Sin clases'}`} />)}
        {hoy >= i0 && hoy <= i1 && <i className="cal-hoy" style={{ left: pct(hoy) + '%' }} title="Hoy" />}
      </div>
      <div className="cal-captura">{parciales.filter(p => p.ca !== null && p.cb !== null).map(p => <i key={p.n} className="cal-cap" style={{ left: pct(p.ca) + '%', width: Math.max(1.5, pct(p.cb) - pct(p.ca)) + '%', borderColor: p.color }} title={`Captura parcial ${p.n}`} />)}</div>
      <div className="cal-extremos"><span>{fechaCorta(form.inicioClases)}</span><span>{fechaCorta(form.finClases)}</span></div>
    </div>
    <ul className="cal-leyenda">
      {parciales.map(p => <li key={p.n}><i style={{ background: p.color }} />Parcial {p.n}: {fechaCorta(p.inicio)} a {fechaCorta(p.fin)}{p.ca !== null && p.cb !== null ? ` · captura ${fechaCorta(p.califAbre)} a ${fechaCorta(p.califCierra)}` : ''}</li>)}
      <li><i className="cal-punto-libre" />Días sin clases ({(form.diasSinClase || []).length})</li>
      <li><i className="cal-punto-hoy" />Hoy</li>
    </ul>
  </Card>;
}

export default function Periodos() {
  const [periodo, setPeriodo] = useState(null);
  const [form, setForm] = useState(vacio), [modificado, setModificado] = useState(false);
  const [guardando, setGuardando] = useState(false), [accionando, setAccionando] = useState(''), [b, ban] = useBanner();
  const [idsAccion, setIdsAccion] = useState({});
  const [panelAbierto, setPanelAbierto] = useState(true);

  async function cargar() {
    const resultado = await SD.cached('periodo', '/api/periodos');
    setPeriodo(resultado);
    return resultado;
  }

  useEffect(() => {
    if (periodo && !modificado) setForm(!periodo.configurado || periodo.estado?.fecha > periodo.finClases ? vacio() : aFormulario(periodo));
  }, [periodo, modificado]);

  useEffect(() => {
    cargar().catch(e => ban('err', 'No se pudo cargar el calendario', msgErr(e)));
  }, []);

  const cambiar = actualizacion => {
    setForm(actual => ({ ...actual, ...actualizacion }));
    setModificado(true);
  };
  const cambiarParcial = (n, campo, valor) => cambiar({
    parciales: form.parciales.map(p => p.n === n ? { ...p, [campo]: valor } : p)
  });
  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    try {
      await post('/api/admin/periodos', form);
      setModificado(false);
      ban('ok', 'Calendario guardado', 'La configuración queda persistida sin borrar otros ciclos escolares.');
      await cargar();
    } catch (error) {
      ban('err', 'No se pudo guardar el calendario', msgErr(error));
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(parcial, estado) {
    const accion = estado === 'abierto' ? 'Abrir' : 'Cerrar';
    const texto = `${accion} ahora el parcial ${parcial.n} del ciclo ${periodo.ciclo}?`;
    if (!confirm(texto)) return;
    const clave = `${parcial.n}:${estado}`;
    const uid = idsAccion[clave] || crypto.randomUUID();
    setIdsAccion(actuales => ({ ...actuales, [clave]: uid }));
    setAccionando(clave);
    try {
      const resultado = await post(`/api/admin/periodos/${parcial.n}/estado`, {
        estado,
        uid,
        versionManual: Number(parcial.versionManual) || 0
      });
      setIdsAccion(actuales => {
        const siguientes = { ...actuales };
        delete siguientes[clave];
        return siguientes;
      });
      ban('ok', resultado.sinCambios ? 'Sin cambios' : `${accion} ahora`, resultado.sinCambios
        ? `El parcial ${parcial.n} ya tenía ese estado.`
        : 'Se guardó el cambio manual y quedó registrado en auditoría.');
      await cargar();
    } catch (error) {
      ban('err', `No se pudo ${accion.toLowerCase()} el parcial`, msgErr(error));
    } finally {
      setAccionando('');
    }
  }

  const parcialesActuales = periodo?.estado?.parciales || [];
  return <>
    <Hero titulo="Periodos escolares" sub="Configura el ciclo, los parciales y los días sin clases. Las fechas deben corresponder al calendario oficial." />
    <Banner b={b} />
    {periodo?.configurado && <Card title={`Estado actual · ${periodo.ciclo}`}>
      {!periodo.estado.enCiclo && <p className="sub" role="status">{periodo.estado.mensaje}</p>}
      {parcialesActuales.filter(parcial => parcial.habilitado).map(parcial => <div className="clase-horario" key={parcial.n}>
        <div>
          <div className="materia">Parcial {parcial.n} · {parcial.habilitado ? etiquetaEstado(parcial.estado) : 'Bloqueado hasta terminar el parcial anterior'}</div>
          <div className="detalle">Periodo: {parcial.inicio} a {parcial.fin}</div>
          <div className="detalle">Captura: {parcial.califAbre} a {parcial.califCierra}</div>
          {parcial.estadoManual && <div className="detalle">Estado manual persistente: {parcial.manualEstado === 'abierto' ? 'Abierto' : 'Cerrado'}</div>}
        </div>
        <div className="fila2" style={{ maxWidth: 300, marginTop: 8 }}>
          <button className="btn sec" type="button" disabled={Boolean(accionando) || !parcial.habilitado} onClick={() => cambiarEstado(parcial, 'abierto')}>
            {accionando === `${parcial.n}:abierto` ? 'GUARDANDO…' : 'ABRIR AHORA'}
          </button>
          <button className="btn sec" type="button" disabled={Boolean(accionando) || !parcial.habilitado} onClick={() => cambiarEstado(parcial, 'cerrado')}>
            {accionando === `${parcial.n}:cerrado` ? 'GUARDANDO…' : 'CERRAR AHORA'}
          </button>
        </div>
      </div>)}
      <p className="sub">Cada cambio manual se conserva en el ciclo activo, se audita y genera un aviso idempotente para docentes.</p>
    </Card>}
    {!periodo?.configurado && periodo && <Card title="Calendario sin configurar">
      <p className="sub">{periodo.estado?.mensaje || 'El calendario no está disponible en este dispositivo.'} La asistencia permanecerá bloqueada hasta que Control Escolar registre las fechas oficiales.</p>
    </Card>}
    <CalendarioCiclo form={form} />
    <button className="btn" type="button" aria-haspopup="dialog" onClick={() => setPanelAbierto(true)}>CONFIGURAR PERIODOS</button>
    <PanelEmergente abierto={panelAbierto} titulo="Periodos escolares" onCerrar={() => setPanelAbierto(false)}>
    <form onSubmit={guardar}>
      <Card title="Ciclo escolar">
        <label>Nombre del ciclo escolar<input value={form.ciclo} maxLength="40" onChange={e => cambiar({ ciclo: e.target.value })} placeholder="Ej. 2025-2026" required /></label>
        <div className="fila2">
          <label>Inicio de clases<input type="date" value={form.inicioClases} onChange={e => cambiar({ inicioClases: e.target.value })} required /></label>
          <label>Fin de clases<input type="date" value={form.finClases} onChange={e => cambiar({ finClases: e.target.value })} required /></label>
        </div>
      </Card>
      {form.parciales.map(parcial => <Card title={`Parcial ${parcial.n}`} key={parcial.n}>
        <div className="fila2">
          <label>Inicio del parcial<input type="date" value={parcial.inicio} onChange={e => cambiarParcial(parcial.n, 'inicio', e.target.value)} required /></label>
          <label>Fin del parcial<input type="date" value={parcial.fin} onChange={e => cambiarParcial(parcial.n, 'fin', e.target.value)} required /></label>
        </div>
        <div className="fila2">
          <label>Abre captura de calificaciones<input type="date" value={parcial.califAbre} onChange={e => cambiarParcial(parcial.n, 'califAbre', e.target.value)} required /></label>
          <label>Cierra captura de calificaciones<input type="date" value={parcial.califCierra} onChange={e => cambiarParcial(parcial.n, 'califCierra', e.target.value)} required /></label>
        </div>
        <p className="sub">Fuera de la ventana se mostrará una advertencia, pero no se bloqueará la captura docente.</p>
      </Card>)}
      <Card>
        <button className="btn" type="submit" disabled={guardando}>{guardando ? 'GUARDANDO…' : 'GUARDAR CALENDARIO'}</button>
        {modificado && <p className="sub" role="status">Hay cambios sin guardar.</p>}
      </Card>
    </form>
    </PanelEmergente>
  </>;
}
