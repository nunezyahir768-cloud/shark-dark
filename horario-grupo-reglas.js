/* Reglas del horario completo de un grupo (como el formato impreso de Servicios Docentes).
   Cada celda dice las horas del día: "12-13", "7-9", "7-8, 11-12". Cada hora es un periodo de 50 minutos
   de la rejilla de la escuela; el descanso fijo es de 9:30 a 10:00 (la hora "9-10" y la "10-11" quedan separadas). */

const PERIODOS = [
  ['07:00', '07:50'], ['07:50', '08:40'], ['08:40', '09:30'],
  ['10:00', '10:50'], ['10:50', '11:40'], ['11:40', '12:30'], ['12:30', '13:20'], ['13:20', '14:10']
];
const HORA_PRIMERA = 7, HORA_ULTIMA = 14;           // la hora "7" es el primer periodo y la "14" el octavo
const DIAS_TABLA = [1, 2, 3, 4, 5];                 // lunes a viernes

const etiquetaHora = h => `${h}-${h + 1}`;

/* "7-8, 11-12" -> { ok:true, horas:[7,11] }  |  "12-15" -> horas 12,13,14 */
function leerCelda(texto) {
  const t = String(texto == null ? '' : texto).trim();
  if (!t) return { ok: true, horas: [] };
  const horas = new Set();
  for (const parte of t.split(/[,;/y]+|\s+y\s+/i).map(x => x.trim()).filter(Boolean)) {
    const m = /^(\d{1,2})\s*(?:-|–|—|a)\s*(\d{1,2})$/.exec(parte);
    if (!m) return { ok: false, error: `No entendí "${parte}". Escribe rangos como 7-8 o 12-15.` };
    const a = Number(m[1]), b = Number(m[2]);
    if (!(b > a) || a < HORA_PRIMERA || b > HORA_ULTIMA + 1) return { ok: false, error: `El rango ${a}-${b} no es válido. Las horas van de ${HORA_PRIMERA} a ${HORA_ULTIMA + 1}.` };
    for (let h = a; h < b; h++) horas.add(h);
  }
  return { ok: true, horas: [...horas].sort((x, y) => x - y) };
}

/* Horas sueltas -> bloques de reloj. Las horas seguidas se unen en un solo bloque, salvo que crucen el descanso. */
function bloquesDeHoras(horas) {
  const bloques = [];
  for (const h of horas) {
    const [inicio, fin] = PERIODOS[h - HORA_PRIMERA];
    const ult = bloques[bloques.length - 1];
    if (ult && ult.fin === inicio) ult.fin = fin; else bloques.push({ inicio, fin });
  }
  return bloques;
}

/* Bloques de reloj -> texto de celda ("7-9", "7-8, 11-12"). Lo usa el editor al abrir un horario existente. */
function celdaDeBloques(bloques) {
  const horas = new Set();
  for (const b of bloques) PERIODOS.forEach(([i, f], k) => { if (i >= b.inicio && f <= b.fin) horas.add(HORA_PRIMERA + k); });
  const l = [...horas].sort((x, y) => x - y), rangos = [];
  for (const h of l) { const u = rangos[rangos.length - 1]; if (u && u[1] === h) u[1] = h + 1; else rangos.push([h, h + 1]); }
  return rangos.map(([a, b]) => `${a}-${b}`).join(', ');
}

/* Revisa y convierte las filas del formulario. Devuelve { ok, error } o { ok, filas:[{codigo,materia,docente,bloques:{dia:[...]}, horas}] } */
function prepararFilas(filas, limpiaMat = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60)) {
  if (!Array.isArray(filas) || !filas.length) return { ok: false, error: 'Agrega al menos una materia al horario.' };
  if (filas.length > 25) return { ok: false, error: 'Son demasiadas materias para un horario.' };
  const salida = [], ocupado = {};          // ocupado[dia][hora] = nombre de materia
  for (let i = 0; i < filas.length; i++) {
    const f = filas[i] || {}, n = i + 1, materia = limpiaMat(f.materia), docente = String(f.docente || '').trim().toUpperCase();
    if (materia.length < 2) return { ok: false, error: `Fila ${n}: escribe el nombre de la asignatura.` };
    if (!docente) return { ok: false, error: `Fila ${n} (${materia}): elige al catedrático.` };
    const bloques = {}; let total = 0; const horasPorDia = {};
    for (const d of DIAS_TABLA) {
      const r = leerCelda((f.celdas || {})[d]);
      if (!r.ok) return { ok: false, error: `Fila ${n} (${materia}), ${['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes'][d]}: ${r.error}` };
      if (!r.horas.length) continue;
      for (const h of r.horas) {
        const dueño = (ocupado[d] = ocupado[d] || {})[h];
        if (dueño) return { ok: false, error: `${['', 'Lunes', 'martes', 'miércoles', 'jueves', 'viernes'][d]} a las ${etiquetaHora(h)}: ${dueño} y ${materia} se encimarían en el grupo.` };
        ocupado[d][h] = materia;
      }
      horasPorDia[d] = r.horas; bloques[d] = bloquesDeHoras(r.horas); total += r.horas.length;
    }
    salida.push({ codigo: String(f.codigo || '').trim().slice(0, 30), materia, docente, bloques, horasPorDia, horas: total });
  }
  // un mismo catedrático no puede estar en dos materias a la misma hora
  for (const d of DIAS_TABLA) {
    const visto = {};
    for (const f of salida) for (const h of f.horasPorDia[d] || []) {
      const k = `${f.docente}|${h}`;
      if (visto[k]) return { ok: false, error: `El mismo catedrático tiene ${visto[k]} y ${f.materia} a las ${etiquetaHora(h)} el mismo día.` };
      visto[k] = f.materia;
    }
  }
  return { ok: true, filas: salida };
}

module.exports = { PERIODOS, DIAS_TABLA, leerCelda, bloquesDeHoras, celdaDeBloques, prepararFilas, etiquetaHora };
