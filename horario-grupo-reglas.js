/* Reglas del horario completo de un grupo (como la hoja impresa de Servicios Docentes).
   Las horas ya están definidas: periodos de 50 minutos desde las 7:00, con el descanso fijo de 9:30 a 10:00.
   En cada día se eligen periodos por su número (0 = 7:00–7:50, 1 = 7:50–8:40, ...). */

const PERIODOS = [
  ['07:00', '07:50'], ['07:50', '08:40'], ['08:40', '09:30'],
  ['10:00', '10:50'], ['10:50', '11:40'], ['11:40', '12:30'], ['12:30', '13:20'], ['13:20', '14:10'],
  ['14:10', '15:00'], ['15:00', '15:50'], ['15:50', '16:40'], ['16:40', '17:30'], ['17:30', '18:20']
];
const DIAS_TABLA = [1, 2, 3, 4, 5];                 // lunes a viernes
const NOMBRE_DIA = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

/* "13:20" -> "1:20" (como se dice en la escuela) */
const hora12 = t => { const [h, m] = t.split(':').map(Number); return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')}`; };
const etiquetaPeriodo = i => `${hora12(PERIODOS[i][0])}–${hora12(PERIODOS[i][1])}`;

/* Periodos seguidos (sin cruzar el descanso) se unen en un solo bloque de reloj */
function bloquesDeIndices(indices) {
  const bloques = [];
  for (const i of [...new Set(indices)].sort((a, b) => a - b)) {
    const [inicio, fin] = PERIODOS[i], ult = bloques[bloques.length - 1];
    if (ult && ult.fin === inicio) ult.fin = fin; else bloques.push({ inicio, fin });
  }
  return bloques;
}

/* Bloques guardados -> números de periodo (así se abre un horario ya capturado) */
function indicesDeBloques(bloques) {
  const set = new Set();
  for (const b of bloques) PERIODOS.forEach(([i, f], k) => { if (i >= b.inicio && f <= b.fin) set.add(k); });
  return [...set].sort((a, b) => a - b);
}

/* [0,1,3] -> "7:00–8:40, 10:00–10:50" */
const resumenIndices = indices => bloquesDeIndices(indices).map(b => `${hora12(b.inicio)}–${hora12(b.fin)}`).join(', ');

/* Revisa y convierte las filas del formulario.
   Devuelve { ok:false, error } o { ok:true, filas:[{materia, docente, bloques:{dia:[{inicio,fin}]}, indices:{dia:[n]}, horas}] } */
function prepararFilas(filas, limpiaMat = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60)) {
  if (!Array.isArray(filas) || !filas.length) return { ok: false, error: 'Agrega al menos una materia al horario.' };
  if (filas.length > 25) return { ok: false, error: 'Son demasiadas materias para un horario.' };
  const salida = [], ocupado = {};
  for (let i = 0; i < filas.length; i++) {
    const f = filas[i] || {}, n = i + 1, materia = limpiaMat(f.materia), docente = String(f.docente || '').trim().toUpperCase();
    if (materia.length < 2) return { ok: false, error: `Fila ${n}: escribe el nombre de la asignatura.` };
    if (!docente) return { ok: false, error: `Fila ${n} (${materia}): elige al docente.` };
    const bloques = {}, indices = {}; let total = 0;
    for (const d of DIAS_TABLA) {
      const lista = (f.celdas || {})[d];
      if (lista == null || (Array.isArray(lista) && !lista.length)) continue;
      if (!Array.isArray(lista) || lista.some(k => !Number.isInteger(k) || k < 0 || k >= PERIODOS.length)) return { ok: false, error: `Fila ${n} (${materia}), ${NOMBRE_DIA[d].toLowerCase()}: hay una hora que no es válida.` };
      const unicos = [...new Set(lista)].sort((a, b) => a - b);
      for (const k of unicos) {
        const dueño = (ocupado[d] = ocupado[d] || {})[k];
        if (dueño) return { ok: false, error: `${NOMBRE_DIA[d]} de ${etiquetaPeriodo(k)}: ${dueño} y ${materia} se encimarían en el grupo.` };
        ocupado[d][k] = materia;
      }
      indices[d] = unicos; bloques[d] = bloquesDeIndices(unicos); total += unicos.length;
    }
    salida.push({ materia, docente, bloques, indices, horas: total });
  }
  // un mismo docente no puede estar en dos materias a la misma hora
  for (const d of DIAS_TABLA) {
    const visto = {};
    for (const f of salida) for (const k of f.indices[d] || []) {
      const clave = `${f.docente}|${k}`;
      if (visto[clave]) return { ok: false, error: `El mismo docente tiene ${visto[clave]} y ${f.materia} el ${NOMBRE_DIA[d].toLowerCase()} de ${etiquetaPeriodo(k)}.` };
      visto[clave] = f.materia;
    }
  }
  return { ok: true, filas: salida };
}

module.exports = { PERIODOS, DIAS_TABLA, NOMBRE_DIA, etiquetaPeriodo, bloquesDeIndices, indicesDeBloques, resumenIndices, prepararFilas };
