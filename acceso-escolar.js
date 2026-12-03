const { fechaHoraMexico } = require('./client/src/asistencia-reglas');

const ESPERA_ACCESO_MIN = 10;
const ESPERA_SALIDA_MIN = 30;
const tipoAccesoValido = tipo => tipo === 'entrada' || tipo === 'salida';
const esMismoAcceso = (anterior, { curp, tipo }) => !!anterior && anterior.curp === curp && anterior.tipo === tipo;

function decidirAcceso(ultimoRegistroDeHoy, ahora, tipoSolicitado) {
  if (!tipoAccesoValido(tipoSolicitado)) return { estado: 'tipo-invalido' };
  const esperado = ultimoRegistroDeHoy
    ? (ultimoRegistroDeHoy.tipo === 'entrada' ? 'salida' : 'entrada')
    : 'entrada';
  if (ultimoRegistroDeHoy) {
    const creado = new Date(ultimoRegistroDeHoy.creado).getTime();
    const transcurrido = ahora.getTime() - creado;
    if (!Number.isFinite(creado) || transcurrido < 0) return { estado: 'hora-invalida' };
    const esperaMinutos = ultimoRegistroDeHoy.tipo === 'entrada' ? ESPERA_SALIDA_MIN : ESPERA_ACCESO_MIN;
    const esperaRestante = esperaMinutos * 60e3 - transcurrido;
    if (esperaRestante > 0) return {
      estado: 'espera',
      esperado,
      minutosRestantes: Math.ceil(esperaRestante / 60e3),
      ultimo: ultimoRegistroDeHoy
    };
  }
  if (tipoSolicitado !== esperado) return { estado: 'tipo-incorrecto', esperado };
  return { estado: 'registrar', tipo: esperado };
}

function crearRegistroAcceso({ uid, curp, alumno, tipo, actor, creado = new Date() }) {
  if (!tipoAccesoValido(tipo)) throw new TypeError('Tipo de acceso inválido');
  const momento = fechaHoraMexico(creado);
  return {
    _id: uid,
    uid,
    curp,
    alumno: alumno.nombre,
    semestre: alumno.semestre || '',
    area: alumno.area || '',
    grupo: alumno.grupo || '',
    tipo,
    fecha: momento.fecha,
    hora: momento.hora,
    creado,
    registradoPor: actor.id,
    registradoPorNombre: actor.nombre || 'Prefectura',
    registradoPorArea: actor.adminArea
  };
}

const MIN_ANTES_ENTRADA = 120, MIN_ANTES_SALIDA = 60, INICIO_DEFECTO = 7 * 60, SALIDA_DEFECTO = 14 * 60 + 10;
const aMin = h => { const [a, b] = String(h || '').split(':').map(Number); return Number.isFinite(a) && Number.isFinite(b) ? a * 60 + b : null; };
const aHora = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/* Ventanas del día según el horario: la entrada abre 2 h antes de la primera clase y cierra cuando abre
   la salida, que empieza 1 h antes de que termine el primer grupo en salir. Sin horario cargado se usan horas por defecto. */
function ventanaAcceso(bloquesDeHoy, minutoActual) {
  const validos = (bloquesDeHoy || []).filter(b => aMin(b.inicio) !== null && aMin(b.fin) !== null);
  let primerInicio = INICIO_DEFECTO, primeraSalida = SALIDA_DEFECTO, porDefecto = true;
  if (validos.length) {
    porDefecto = false;
    primerInicio = Math.min(...validos.map(b => aMin(b.inicio)));
    const finPorGrupo = new Map();
    for (const b of validos) {
      const k = `${b.area}|${b.semestre}|${b.grupo}`;
      finPorGrupo.set(k, Math.max(finPorGrupo.get(k) || 0, aMin(b.fin)));
    }
    primeraSalida = Math.min(...finPorGrupo.values());
  }
  const entradaAbre = Math.max(0, primerInicio - MIN_ANTES_ENTRADA);
  const salidaAbre = Math.max(entradaAbre, primeraSalida - MIN_ANTES_SALIDA);
  const entrada = { abre: aHora(entradaAbre), cierra: aHora(salidaAbre), activa: minutoActual >= entradaAbre && minutoActual < salidaAbre };
  const salida = { abre: aHora(salidaAbre), cierra: '23:59', activa: minutoActual >= salidaAbre };
  return { entrada, salida, porDefecto, modo: entrada.activa ? 'entrada' : salida.activa ? 'salida' : null };
}

module.exports = { ventanaAcceso, ESPERA_ACCESO_MIN, ESPERA_SALIDA_MIN, tipoAccesoValido, esMismoAcceso, decidirAcceso, crearRegistroAcceso };
