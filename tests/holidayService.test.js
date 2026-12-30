import test from 'node:test';
import assert from 'node:assert/strict';
import { getColombianHolidays, getHolidayInfo } from '../src/services/holidayService.js';

test('getColombianHolidays devuelve los 18 festivos oficiales de Colombia en 2026', () => {
  const holidays = getColombianHolidays(2026);
  assert.equal(holidays.length, 18);

  const dates = new Set(holidays.map((h) => h.date));
  assert.ok(dates.has('2026-01-01'), 'Debe incluir Año Nuevo');
  assert.ok(dates.has('2026-01-12'), 'Reyes Magos 2026 debe trasladarse al lunes 12 de enero (Ley Emiliani)');
  assert.ok(dates.has('2026-04-02'), 'Debe incluir Jueves Santo 2026');
  assert.ok(dates.has('2026-04-03'), 'Debe incluir Viernes Santo 2026');
  assert.ok(dates.has('2026-07-20'), 'Debe incluir 20 de julio');
  assert.ok(dates.has('2026-12-25'), 'Debe incluir Navidad');
});

test('getHolidayInfo identifica días festivos y no festivos', () => {
  const xmas = getHolidayInfo('2026-12-25');
  assert.equal(xmas?.name, 'Navidad');
  assert.equal(getHolidayInfo('2026-12-29'), null);
});
