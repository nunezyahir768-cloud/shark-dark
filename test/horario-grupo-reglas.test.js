const test = require('node:test'), assert = require('node:assert/strict');
const { leerCelda, bloquesDeHoras, celdaDeBloques, prepararFilas } = require('../horario-grupo-reglas');

test('lee rangos de la tabla impresa', () => {
  assert.deepEqual(leerCelda('12-13').horas, [12]);
  assert.deepEqual(leerCelda('7 - 9').horas, [7, 8]);
  assert.deepEqual(leerCelda('7-8, 11-12').horas, [7, 11]);
  assert.deepEqual(leerCelda('12-15').horas, [12, 13, 14]);
  assert.deepEqual(leerCelda('').horas, []);
});
test('rechaza rangos raros', () => {
  assert.equal(leerCelda('abc').ok, false);
  assert.equal(leerCelda('9-8').ok, false);
  assert.equal(leerCelda('5-6').ok, false);
  assert.equal(leerCelda('14-16').ok, false);
});
test('une horas seguidas pero separa el descanso', () => {
  assert.deepEqual(bloquesDeHoras([7, 8]), [{ inicio: '07:00', fin: '08:40' }]);
  assert.deepEqual(bloquesDeHoras([9, 10]), [{ inicio: '08:40', fin: '09:30' }, { inicio: '10:00', fin: '10:50' }]);
});
test('ida y vuelta entre texto y bloques', () => {
  for (const t of ['7-9', '7-8, 11-12', '9-11', '12-15', '14-15']) assert.equal(celdaDeBloques(bloquesDeHoras(leerCelda(t).horas)), t);
});
test('prepara el ejemplo y detecta cruces', () => {
  const ok = prepararFilas([
    { materia: 'Ingles V', docente: 'D1', celdas: { 3: '8-9', 4: '7-9', 5: '7-8, 13-14' } },
    { materia: 'Temas selectos', docente: 'D2', celdas: { 1: '12-13', 5: '8-9' } }
  ]);
  assert.equal(ok.ok, true); assert.equal(ok.filas[0].horas, 5);
  assert.equal(prepararFilas([{ materia: 'A1', docente: 'D1', celdas: { 1: '7-8' } }, { materia: 'B1', docente: 'D2', celdas: { 1: '7-9' } }]).ok, false);
  assert.equal(prepararFilas([{ materia: 'A1', docente: 'D1', celdas: { 1: '7-8' } }, { materia: 'B1', docente: 'D1', celdas: { 2: '7-8' } }]).ok, true);
  assert.equal(prepararFilas([{ materia: 'A', docente: 'D1', celdas: {} }]).ok, false);
});
