const test = require('node:test'), assert = require('node:assert/strict');
const { PERIODOS, etiquetaPeriodo, bloquesDeIndices, indicesDeBloques, resumenIndices, prepararFilas } = require('../horario-grupo-reglas');

test('las horas son las de la escuela', () => {
  assert.deepEqual(PERIODOS.slice(0, 9).map(p => p.join('-')), ['07:00-07:50', '07:50-08:40', '08:40-09:30', '10:00-10:50', '10:50-11:40', '11:40-12:30', '12:30-13:20', '13:20-14:10', '14:10-15:00']);
  assert.equal(etiquetaPeriodo(7), '1:20–2:10');
  assert.ok(PERIODOS[PERIODOS.length - 1][1] <= '18:20');
});
test('une periodos seguidos pero separa el descanso', () => {
  assert.deepEqual(bloquesDeIndices([0, 1]), [{ inicio: '07:00', fin: '08:40' }]);
  assert.deepEqual(bloquesDeIndices([2, 3]), [{ inicio: '08:40', fin: '09:30' }, { inicio: '10:00', fin: '10:50' }]);
  assert.equal(resumenIndices([0, 1, 3]), '7:00–8:40, 10:00–10:50');
});
test('ida y vuelta entre bloques y periodos', () => {
  for (const idx of [[0], [0, 1], [2, 3], [5, 6, 7], [12]]) assert.deepEqual(indicesDeBloques(bloquesDeIndices(idx)), idx);
});
test('prepara el ejemplo y detecta cruces', () => {
  const ok = prepararFilas([
    { materia: 'Ingles V', docente: 'D1', celdas: { 3: [1], 4: [0, 1], 5: [0, 6] } },
    { materia: 'Temas selectos', docente: 'D2', celdas: { 1: [5], 5: [1] } }
  ]);
  assert.equal(ok.ok, true); assert.equal(ok.filas[0].horas, 5);
  assert.equal(prepararFilas([{ materia: 'A1', docente: 'D1', celdas: { 1: [0] } }, { materia: 'B1', docente: 'D2', celdas: { 1: [0, 1] } }]).ok, false);
  assert.equal(prepararFilas([{ materia: 'A1', docente: 'D1', celdas: { 1: [0] } }, { materia: 'B1', docente: 'D1', celdas: { 2: [0] } }]).ok, true);
  assert.equal(prepararFilas([{ materia: 'A1', docente: 'D1', celdas: { 1: [0] } }, { materia: 'B1', docente: 'd1', celdas: { 1: [1] } }]).ok, true);
  assert.equal(prepararFilas([{ materia: 'A1', docente: 'D1', celdas: { 1: [99] } }]).ok, false);
  assert.equal(prepararFilas([{ materia: 'A', docente: 'D1', celdas: {} }]).ok, false);
  assert.equal(prepararFilas([{ materia: 'Algo', docente: '', celdas: {} }]).ok, false);
});
