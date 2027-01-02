import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_RULES } from '../src/seeds/seedData.js';
import {
  evaluateRuleForDate,
  checkPlateAgainstRule,
  extractEvaluatedDigit,
} from '../src/services/pypEngine.js';

const pastoParticular = SEED_RULES.find(
  (r) => r.citySlug === 'pasto' && r.vehicleType === 'particular'
);
const pastoTaxi = SEED_RULES.find(
  (r) => r.citySlug === 'pasto' && r.vehicleType === 'taxi'
);
const bogotaParticular = SEED_RULES.find(
  (r) => r.citySlug === 'bogota' && r.vehicleType === 'particular'
);
const medellinParticular = SEED_RULES.find(
  (r) => r.citySlug === 'medellin' && r.vehicleType === 'particular'
);
const medellinMoto = SEED_RULES.find(
  (r) => r.citySlug === 'medellin' && r.vehicleType === 'moto'
);

test('Pasto (Decreto 0243): rotación semanal, sábado espejo, festivos y salto de semana', () => {
  // Semana 1 (desde lunes 21 dic 2026)
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-21').restrictedDigits, [4, 5]);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-22').restrictedDigits, [6, 7]);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-23').restrictedDigits, [8, 9]);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-24').restrictedDigits, [0, 1]);

  // Viernes 25 dic: Navidad -> exento
  const xmas = evaluateRuleForDate(pastoParticular, '2026-12-25');
  assert.equal(xmas.applies, false);
  assert.equal(xmas.statusCode, 'EXEMPT_HOLIDAY');

  // Sábado 26 dic: particulares repiten lunes (4 y 5), taxis exentos
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-26').restrictedDigits, [4, 5]);
  const taxiSat = evaluateRuleForDate(pastoTaxi, '2026-12-26');
  assert.equal(taxiSat.applies, false);
  assert.equal(taxiSat.statusCode, 'EXEMPT_WEEKEND');

  // Domingo 27 dic: libre
  assert.equal(evaluateRuleForDate(pastoParticular, '2026-12-27').applies, false);

  // Semana 2 (desde lunes 28 dic 2026): avanza 1 par
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-28').restrictedDigits, [6, 7]);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-29').restrictedDigits, [8, 9]);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-30').restrictedDigits, [0, 1]);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2026-12-31').restrictedDigits, [2, 3]);
  assert.equal(evaluateRuleForDate(pastoParticular, '2027-01-01').statusCode, 'EXEMPT_HOLIDAY');

  // Decreto 0247: sábados 2 y 9 de enero 2027 suspendidos; inicia sábado 16 ene 2027
  assert.equal(evaluateRuleForDate(pastoParticular, '2027-01-02').statusCode, 'SUSPENDED');
  assert.equal(evaluateRuleForDate(pastoParticular, '2027-01-09').statusCode, 'SUSPENDED');
  assert.equal(evaluateRuleForDate(pastoParticular, '2027-01-16').applies, true);
  assert.deepEqual(evaluateRuleForDate(pastoParticular, '2027-01-16').restrictedDigits, [0, 1]);
});

test('Rotaciones 1S 2027 verificadas para Cali e Ibagué', () => {
  const cali = SEED_RULES.find((r) => r.citySlug === 'cali');
  const ibague = SEED_RULES.find((r) => r.citySlug === 'ibague');

  // Lunes 4 de enero 2027
  assert.deepEqual(evaluateRuleForDate(cali, '2027-01-04').restrictedDigits, [7, 8]);
  assert.deepEqual(evaluateRuleForDate(ibague, '2027-01-04').restrictedDigits, [4, 5]);
});

test('Bogotá: regla par/impar según día calendario (incluyendo día 31 y festivo 1 enero)', () => {
  // 2026-12-22 (par): restringidos 1-5
  assert.deepEqual(evaluateRuleForDate(bogotaParticular, '2026-12-22').restrictedDigits, [1, 2, 3, 4, 5]);
  // 2026-12-31 (impar): restringidos 0,6,7,8,9
  assert.deepEqual(evaluateRuleForDate(bogotaParticular, '2026-12-31').restrictedDigits, [0, 6, 7, 8, 9]);
  // 2027-01-01 (festivo): no aplica
  assert.equal(evaluateRuleForDate(bogotaParticular, '2027-01-01').applies, false);
});

test('Medellín: último dígito en carros, primer dígito en motos y suspensión temporal decembrina', () => {
  // Martes 2026-12-22 (antes de suspensión): 1 y 4
  const carBefore = checkPlateAgainstRule(medellinParticular, 'ABC451', '2026-12-22');
  assert.equal(carBefore.digitEvaluated, 1);
  assert.equal(carBefore.isRestricted, true);

  const motoBefore = checkPlateAgainstRule(medellinMoto, 'XYZ45G', '2026-12-22');
  assert.equal(motoBefore.digitEvaluated, 4);
  assert.equal(motoBefore.isRestricted, true);

  // Martes 2026-12-29 (dentro de suspensión 23 dic - 11 ene)
  const suspended = evaluateRuleForDate(medellinParticular, '2026-12-29');
  assert.equal(suspended.applies, false);
  assert.equal(suspended.ruleStatus, 'suspended');
  assert.equal(suspended.statusCode, 'SUSPENDED');
});

test('Engine v2: evalúa vigencias validFrom/validTo y timeWindowsByDay', () => {
  const customRule = {
    citySlug: 'test-city',
    vehicleType: 'particular',
    vehicleLabel: 'Particulares',
    patternType: 'weekday_map',
    digitPosition: 'last',
    activeDays: [1, 6],
    timeWindows: [{ start: '06:00', end: '20:00' }],
    timeWindowsByDay: {
      6: [{ start: '09:00', end: '13:00', label: 'Franja sábado' }],
    },
    weekdayDigits: { 1: [1, 2], 6: [1, 2] },
    validFrom: '2026-06-01',
    validTo: '2026-12-31',
    exemptOnHolidays: true,
  };

  assert.equal(evaluateRuleForDate(customRule, '2026-05-15').ruleStatus, 'not_yet_active');
  assert.equal(evaluateRuleForDate(customRule, '2027-01-04').ruleStatus, 'expired');

  const satEval = evaluateRuleForDate(customRule, '2026-12-26');
  assert.equal(satEval.timeWindows[0].start, '09:00');
  assert.equal(satEval.timeWindows[0].end, '13:00');
});

test('checkPlateAgainstRule devuelve multa C.14 calculada en COP y valida placas sin dígitos', () => {
  assert.equal(extractEvaluatedDigit('ABC', 'last').digit, null);
  const invalid = checkPlateAgainstRule(pastoParticular, 'ABC', '2026-12-29');
  assert.equal(invalid.valid, false);

  const valid = checkPlateAgainstRule(pastoParticular, 'PQR128', '2026-12-29');
  assert.equal(valid.valid, true);
  assert.equal(valid.inputMode, 'full_plate');
  assert.equal(valid.isRestricted, true);
  assert.equal(valid.penaltyEstimate.code, 'C.14');
  assert.equal(valid.penaltyEstimate.estimatedCop, 671400);

  // Modo solo último dígito
  const singleDigit = checkPlateAgainstRule(pastoParticular, '8', '2026-12-29');
  assert.equal(singleDigit.valid, true);
  assert.equal(singleDigit.inputMode, 'digit');
  assert.equal(singleDigit.digitEvaluated, 8);
  assert.equal(singleDigit.isRestricted, true);
});
