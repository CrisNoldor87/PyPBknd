import { env } from '../config/env.js';
import { getHolidayInfo } from './holidayService.js';

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function getBogotaNow() {
  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Bogota',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dateStr = dateFormatter.format(now); // YYYY-MM-DD
  const timeStr = timeFormatter.format(now); // HH:mm
  const [hours, minutes] = timeStr.split(':').map(Number);

  return {
    dateStr,
    timeStr,
    minutesNow: hours * 60 + minutes,
    iso: now.toISOString(),
  };
}

export function parseDateStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDaysToDateStr(dateStr, days) {
  const d = parseDateStr(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatHumanDate(dateStr) {
  const d = parseDateStr(dateStr);
  return `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} de ${MONTH_NAMES[d.getUTCMonth()]}`;
}

function getMondayUtc(dateStr) {
  const d = parseDateStr(dateStr);
  const dow = d.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

function toPlainMap(maybeMap) {
  if (!maybeMap) return {};
  if (maybeMap instanceof Map) {
    return Object.fromEntries(maybeMap.entries());
  }
  return maybeMap;
}

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function resolveTimeWindows(rule, dow) {
  const byDay = toPlainMap(rule.timeWindowsByDay);
  const custom = byDay[String(dow)];
  if (Array.isArray(custom) && custom.length) {
    return custom;
  }
  return rule.timeWindows || [];
}

function findActiveSuspension(rule, targetDate) {
  const suspensions = rule.suspensions || [];
  for (const s of suspensions) {
    if (s?.from && s?.to && targetDate >= s.from && targetDate <= s.to) {
      return s;
    }
  }
  return null;
}

function getDigitsForRuleOnDate(rule, dateStr) {
  const date = parseDateStr(dateStr);
  const dow = date.getUTCDay(); // 0=dom, 1=lun ... 6=sáb
  const dayOfMonth = date.getUTCDate();

  if (rule.patternType === 'weekday_map') {
    const map = toPlainMap(rule.weekdayDigits);
    const digits = map[String(dow)] || [];
    return [...digits].sort((a, b) => a - b);
  }

  if (rule.patternType === 'odd_even_day') {
    const digits = dayOfMonth % 2 === 0 ? rule.evenDayDigits || [] : rule.oddDayDigits || [];
    return [...digits].sort((a, b) => a - b);
  }

  if (rule.patternType === 'weekly_cycle') {
    const pairs = rule.cyclePairs || [];
    if (!pairs.length) return [];
    const anchor = getMondayUtc(rule.cycleAnchorDate || dateStr);
    const currentMonday = getMondayUtc(dateStr);
    const diffDays = Math.round((currentMonday.getTime() - anchor.getTime()) / 86400000);
    const weeksElapsed = Math.floor(diffDays / 7);
    const n = pairs.length;
    const weekOffset = ((weeksElapsed % n) + n) % n;

    let dayIndex;
    if (dow === 6 && rule.saturdayMirrorsMonday) {
      dayIndex = 0; // Sábado repite el par del lunes de la misma semana
    } else if (dow >= 1 && dow <= 5) {
      dayIndex = dow - 1;
    } else {
      return [];
    }

    const pairIndex = (dayIndex + weekOffset) % n;
    return [...(pairs[pairIndex] || [])].sort((a, b) => a - b);
  }

  return [];
}

function computeLiveWindowStatus(timeWindows, dateStr, nowInfo, hasDigits) {
  if (!hasDigits) return { code: 'NO_RESTRICTION', label: 'Sin restricción' };
  if (dateStr !== nowInfo.dateStr) {
    return {
      code: dateStr > nowInfo.dateStr ? 'SCHEDULED' : 'PAST_DATE',
      label: dateStr > nowInfo.dateStr ? 'Programado' : 'Fecha anterior',
    };
  }
  if (!timeWindows?.length) {
    return { code: 'ACTIVE_TODAY', label: 'Aplica hoy' };
  }

  const sorted = [...timeWindows].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  for (const w of sorted) {
    const start = timeToMinutes(w.start);
    const end = timeToMinutes(w.end);
    if (nowInfo.minutesNow >= start && nowInfo.minutesNow < end) {
      return {
        code: 'ACTIVE_NOW',
        label: `Rige ahora hasta las ${w.end}`,
      };
    }
    if (nowInfo.minutesNow < start) {
      return {
        code: 'UPCOMING_TODAY',
        label: `Inicia a las ${w.start}`,
      };
    }
  }
  return {
    code: 'ENDED_TODAY',
    label: `Finalizó hoy a las ${sorted[sorted.length - 1].end}`,
  };
}

export function computeC14PenaltyEstimate() {
  const estimatedCop = Math.round((env.c14UvbFactor * env.uvbCop) / 100) * 100;
  const discount50Cop = Math.round(estimatedCop * 0.5);
  const discount25Cop = Math.round(estimatedCop * 0.75);
  return {
    code: 'C.14',
    smldvCount: 15,
    uvbCount: env.c14UvbFactor,
    uvbCop: env.uvbCop,
    estimatedCop,
    discount50Cop,
    discount25Cop,
    note: `Comparendo C.14 (~$${estimatedCop.toLocaleString('es-CO')} COP, equivalente a ${env.c14UvbFactor} UVB 2027) e inmovilización del vehículo según el Código Nacional de Tránsito.`,
  };
}

export function evaluateRuleForDate(rule, dateStr = null, nowInfo = getBogotaNow()) {
  const targetDate = dateStr || nowInfo.dateStr;
  const dateObj = parseDateStr(targetDate);
  const dow = dateObj.getUTCDay();
  const holiday = getHolidayInfo(targetDate);
  const resolvedWindows = resolveTimeWindows(rule, dow);

  const base = {
    ruleId: rule._id ? String(rule._id) : undefined,
    citySlug: rule.citySlug,
    vehicleType: rule.vehicleType,
    vehicleLabel: rule.vehicleLabel,
    patternType: rule.patternType,
    digitPosition: rule.digitPosition || 'last',
    date: targetDate,
    humanDate: formatHumanDate(targetDate),
    dayName: DAY_NAMES[dow],
    dayOfWeek: dow,
    holiday: holiday ? holiday.name : null,
    timeWindows: resolvedWindows,
    decreeCode: rule.decreeCode || '',
    validFrom: rule.validFrom || null,
    validTo: rule.validTo || null,
    notes: rule.notes || '',
    exceptions: rule.exceptions || [],
    sourceUrl: rule.sourceUrl || '',
    dataStatus: rule.dataStatus || 'reference_seed',
    lastVerifiedAt: rule.lastVerifiedAt || null,
    saturdayMirrorsMonday: Boolean(rule.saturdayMirrorsMonday),
    ruleStatus: 'active',
    suspensionReason: null,
  };

  // 1. Verificar vigencia del decreto (validFrom / validTo)
  if (rule.validFrom && targetDate < rule.validFrom) {
    return {
      ...base,
      applies: false,
      restrictedDigits: [],
      ruleStatus: 'not_yet_active',
      statusCode: 'NOT_YET_ACTIVE',
      statusLabel: `Decreto inicia el ${rule.validFrom}`,
    };
  }
  if (rule.validTo && targetDate > rule.validTo) {
    return {
      ...base,
      applies: false,
      restrictedDigits: [],
      ruleStatus: 'expired',
      statusCode: 'DECREE_EXPIRED',
      statusLabel: `Decreto vencido (${rule.validTo}) — confirmar nueva rotación`,
    };
  }

  // 2. Verificar suspensiones temporales decretadas
  const suspension = findActiveSuspension(rule, targetDate);
  if (suspension) {
    return {
      ...base,
      applies: false,
      restrictedDigits: [],
      ruleStatus: 'suspended',
      suspensionReason: suspension.reason || 'Suspensión temporal',
      statusCode: 'SUSPENDED',
      statusLabel: `Suspendido — ${suspension.reason || 'Medida levantada temporalmente'}`,
    };
  }

  // 3. Festivos nacionales
  if (holiday && rule.exemptOnHolidays) {
    return {
      ...base,
      applies: false,
      restrictedDigits: [],
      statusCode: 'EXEMPT_HOLIDAY',
      statusLabel: `No aplica — Festivo (${holiday.name})`,
    };
  }

  // 4. Días activos
  const isDayActive = (rule.activeDays || [1, 2, 3, 4, 5]).includes(dow);
  if (!isDayActive) {
    const isWeekend = dow === 0 || dow === 6;
    return {
      ...base,
      applies: false,
      restrictedDigits: [],
      statusCode: isWeekend ? 'EXEMPT_WEEKEND' : 'NO_RESTRICTION',
      statusLabel: isWeekend ? 'Sin pico y placa hoy' : 'No aplica este día',
    };
  }

  const digits = getDigitsForRuleOnDate(rule, targetDate);
  const applies = digits.length > 0;
  const liveStatus = computeLiveWindowStatus(resolvedWindows, targetDate, nowInfo, applies);

  return {
    ...base,
    applies,
    restrictedDigits: digits,
    statusCode: liveStatus.code,
    statusLabel: liveStatus.label,
  };
}

export function extractEvaluatedDigit(plate, digitPosition = 'last') {
  const cleaned = String(plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const numericChars = cleaned.match(/\d/g) || [];
  if (!numericChars.length) {
    return { cleaned, digit: null };
  }
  const digit =
    digitPosition === 'first'
      ? Number(numericChars[0])
      : Number(numericChars[numericChars.length - 1]);
  return { cleaned, digit };
}

export function checkPlateAgainstRule(rule, plate, dateStr = null, nowInfo = getBogotaNow()) {
  const evaluation = evaluateRuleForDate(rule, dateStr || nowInfo.dateStr, nowInfo);
  const { cleaned, digit } = extractEvaluatedDigit(plate, rule.digitPosition);

  if (digit === null) {
    return {
      valid: false,
      error: 'Ingresa una placa válida que contenga al menos un número (ej. ABC123 o XYZ45G).',
    };
  }

  const isRestricted = evaluation.applies && evaluation.restrictedDigits.includes(digit);

  // Próximo día con restricción en los siguientes 21 días
  let nextRestrictedDate = null;
  for (let offset = 1; offset <= 21; offset++) {
    const nextDate = addDaysToDateStr(evaluation.date, offset);
    const nextEval = evaluateRuleForDate(rule, nextDate, nowInfo);
    if (nextEval.applies && nextEval.restrictedDigits.includes(digit)) {
      nextRestrictedDate = {
        date: nextDate,
        humanDate: nextEval.humanDate,
        daysAway: offset,
      };
      break;
    }
  }

  return {
    valid: true,
    plate: cleaned,
    inputMode: cleaned.length === 1 ? 'digit' : 'full_plate',
    digitEvaluated: digit,
    digitPosition: rule.digitPosition || 'last',
    isRestricted,
    verdict: isRestricted
      ? 'Restringido'
      : evaluation.applies
        ? 'Puede circular'
        : 'Sin restricción',
    evaluation,
    nextRestrictedDate,
    penaltyEstimate: computeC14PenaltyEstimate(),
  };
}
