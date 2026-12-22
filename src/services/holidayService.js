/**
 * Calculadora de festivos oficiales de Colombia (fijos, Ley Emiliani y móviles por Pascua).
 */

function computeEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function addDaysUtc(date, days) {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function moveToNextMondayUtc(date) {
  const dayOfWeek = date.getUTCDay(); // 0=dom, 1=lun
  if (dayOfWeek === 1) return date;
  const offset = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  return addDaysUtc(date, offset);
}

function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

const holidayCache = new Map();

export function getColombianHolidays(year) {
  if (holidayCache.has(year)) {
    return holidayCache.get(year);
  }

  const fixed = [
    { month: 1, day: 1, name: 'Año Nuevo' },
    { month: 5, day: 1, name: 'Día del Trabajo' },
    { month: 7, day: 20, name: 'Grito de la Independencia' },
    { month: 8, day: 7, name: 'Batalla de Boyacá' },
    { month: 12, day: 8, name: 'Inmaculada Concepción' },
    { month: 12, day: 25, name: 'Navidad' },
  ];

  const emiliani = [
    { month: 1, day: 6, name: 'Día de los Reyes Magos' },
    { month: 3, day: 19, name: 'Día de San José' },
    { month: 6, day: 29, name: 'San Pedro y San Pablo' },
    { month: 8, day: 15, name: 'Asunción de la Virgen' },
    { month: 10, day: 12, name: 'Día de la Diversidad Étnica y Cultural' },
    { month: 11, day: 1, name: 'Todos los Santos' },
    { month: 11, day: 11, name: 'Independencia de Cartagena' },
  ];

  const easter = computeEasterSunday(year);
  const easterBased = [
    { date: addDaysUtc(easter, -3), name: 'Jueves Santo' },
    { date: addDaysUtc(easter, -2), name: 'Viernes Santo' },
    { date: moveToNextMondayUtc(addDaysUtc(easter, 39)), name: 'Ascensión del Señor' },
    { date: moveToNextMondayUtc(addDaysUtc(easter, 60)), name: 'Corpus Christi' },
    { date: moveToNextMondayUtc(addDaysUtc(easter, 68)), name: 'Sagrado Corazón de Jesús' },
  ];

  const holidays = [
    ...fixed.map((h) => ({
      date: formatUtcDate(new Date(Date.UTC(year, h.month - 1, h.day))),
      name: h.name,
      type: 'fixed',
    })),
    ...emiliani.map((h) => ({
      date: formatUtcDate(moveToNextMondayUtc(new Date(Date.UTC(year, h.month - 1, h.day)))),
      name: h.name,
      type: 'emiliani',
    })),
    ...easterBased.map((h) => ({
      date: formatUtcDate(h.date),
      name: h.name,
      type: 'easter',
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  holidayCache.set(year, holidays);
  return holidays;
}

export function getHolidayInfo(dateStr) {
  const year = Number(dateStr.slice(0, 4));
  const holidays = getColombianHolidays(year);
  return holidays.find((h) => h.date === dateStr) || null;
}
