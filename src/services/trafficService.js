import crypto from 'node:crypto';
import { isDbConnected } from '../config/db.js';
import { TrafficIncident } from '../models/TrafficIncident.js';
import { getBogotaNow } from './pypEngine.js';

const PASTO_CENTER = { lat: 1.2136, lng: -77.2811, zoom: 14 };

// Trazado real aproximado de la Senda del Carnaval (INEM -> Panamericana -> Cra 26 -> Plaza Carnaval -> Estadio Libertad)
const SENDA_CARNAVAL_PATH = [
  [1.2242, -77.2853],
  [1.2192, -77.2827],
  [1.2151, -77.2804],
  [1.2121, -77.2799],
  [1.2107, -77.2778],
  [1.2046, -77.2774],
  [1.1984, -77.2772],
];

const CARNAVALITO_PATH = [
  [1.2162, -77.2822],
  [1.2135, -77.2812],
  [1.2107, -77.2778],
  [1.1984, -77.2772],
];

export const OFFICIAL_PASTO_INCIDENTS = [
  {
    code: 'PASTO-SENDA-24H',
    citySlug: 'pasto',
    title: 'Restricción 24h y Cierre Senda del Carnaval',
    category: 'bloqueo',
    severity: 'critico',
    sector: 'Carrera 26 · Calle 18 · Centro Histórico',
    description:
      'Decreto 0256: prohibido parquear o instalar estructuras no autorizadas en ambos costados de la Senda del Carnaval (24 horas del 2 al 6 de enero; levanta 7 ene 6:00 a. m.).',
    coordinates: { lat: 1.2121, lng: -77.2799 },
    routePath: SENDA_CARNAVAL_PATH,
    authority: 'Alcaldía de Pasto · Decreto 0256',
    alternateRoute: 'Av. de los Estudiantes, Carrera 4 o anillo periférico oriental.',
    schedule: {
      fromDate: '2027-01-02',
      toDate: '2027-01-06',
      allDay: true,
      label: '2 al 6 ene · 24 horas (levanta 7 ene 06:00)',
    },
    source: 'official',
  },
  {
    code: 'PASTO-CARNAVALITO',
    citySlug: 'pasto',
    title: 'Desfile El Carnavalito (Alcaldía / Corpocarnaval)',
    category: 'desfile',
    severity: 'critico',
    sector: 'Carrera 27 (Calles 16–19) → Estadio Libertad',
    description:
      'Cierre programado por desfile infantil del Carnavalito. Control de agentes de tránsito desde las 8:30 a. m.',
    coordinates: { lat: 1.2156, lng: -77.2816 },
    routePath: CARNAVALITO_PATH,
    authority: 'Corpocarnaval · Secretaría de Tránsito',
    alternateRoute: 'Avenida Panamericana sentido occidente o Carrera 36.',
    schedule: {
      dates: ['2027-01-02'],
      windows: [{ start: '08:30', end: '15:30' }],
      label: 'Sáb 2 ene · 08:30 – 15:30',
    },
    source: 'official',
  },
  {
    code: 'PASTO-CANTO-TIERRA',
    citySlug: 'pasto',
    title: 'Desfile Canto a la Tierra · Colectivos Coreográficos',
    category: 'desfile',
    severity: 'critico',
    sector: 'Vía Panamericana (INEM) → Cra 26 → Estadio Libertad',
    description:
      'Concentración desde el INEM sobre la Vía Panamericana con cierre continuo de la Senda del Carnaval.',
    coordinates: { lat: 1.2242, lng: -77.2853 },
    routePath: SENDA_CARNAVAL_PATH,
    authority: 'Alcaldía de Pasto · Corpocarnaval',
    alternateRoute: 'Avenida Chile / Circunvalar Galeras y Calle 22.',
    schedule: {
      dates: ['2027-01-03'],
      windows: [{ start: '08:00', end: '20:00' }],
      label: 'Dom 3 ene · 08:00 – 20:00',
    },
    source: 'official',
  },
  {
    code: 'PASTO-CASTANEDA',
    citySlug: 'pasto',
    title: 'Desfile Familia Castañeda (Centenario 2027)',
    category: 'desfile',
    severity: 'critico',
    sector: 'Antiguo Cresemillas (Cra 26) → Av. Alfonso Zambrano',
    description:
      'Desfile costumbrista con cierres escalonados en el centro y conexión hacia el norte.',
    coordinates: { lat: 1.2089, lng: -77.2791 },
    routePath: [
      [1.2058, -77.2788],
      [1.2121, -77.2799],
      [1.2185, -77.2785],
    ],
    authority: 'Alcaldía de Pasto · Corpocarnaval',
    alternateRoute: 'Carrera 4, Avenida Colombia y Av. Los Estudiantes.',
    schedule: {
      dates: ['2027-01-04'],
      windows: [{ start: '09:00', end: '17:00' }],
      label: 'Lun 4 ene · 09:00 – 17:00',
    },
    source: 'official',
  },
  {
    code: 'PASTO-DIA-NEGROS-MAGNO',
    citySlug: 'pasto',
    title: 'Plaza del Carnaval · Día de Negros y Desfile Magno',
    category: 'desfile',
    severity: 'critico',
    sector: 'Plaza del Carnaval · Carrera 20 con Calle 18',
    description:
      'Alta concentración peatonal (5 ene Día de Negros 10:00–22:00) y cierre total por Desfile Magno + Rumba Carnavalera (6 ene 07:00–23:00).',
    coordinates: { lat: 1.2107, lng: -77.2778 },
    routePath: [],
    authority: 'Alcaldía de Pasto · Corpocarnaval',
    alternateRoute: 'Evita ingreso vehicular al anillo céntrico; usa transporte autorizado o caminata.',
    schedule: {
      dates: ['2027-01-05', '2027-01-06'],
      windows: [{ start: '07:00', end: '23:00' }],
      label: 'Mar 5 y Mié 6 ene · 07:00 – 23:00',
    },
    source: 'official',
  },
  {
    code: 'PASTO-OBRA-CHAPAL',
    citySlug: 'pasto',
    title: 'Obra Vial Glorieta Chapal (Acceso Sur)',
    category: 'obra',
    severity: 'critico',
    sector: 'Glorieta Chapal · Carrera 4 con Calle 12',
    description:
      'Intervención SETP AVANTE (Consorcio Vial IP 24). Reducción de calzada y cuello de botella en ingreso/salida sur hacia Catambuco e Ipiales.',
    coordinates: { lat: 1.1996, lng: -77.2698 },
    routePath: [
      [1.1965, -77.2682],
      [1.1996, -77.2698],
      [1.2028, -77.2715],
    ],
    authority: 'UAE SETP AVANTE · Alcaldía de Pasto',
    alternateRoute: 'Ingreso por vía Briceño / Avenida Chile hacia el occidente.',
    schedule: {
      windows: [{ start: '06:30', end: '20:30' }],
      recurringDaily: true,
      label: 'Frente activo diario · 06:30 – 20:30',
    },
    source: 'official',
  },
  {
    code: 'PASTO-OBRA-CLL18',
    citySlug: 'pasto',
    title: 'Frente de Obra SETP · Calle 18 (Eje Terminal)',
    category: 'obra',
    severity: 'moderado',
    sector: 'Calle 18 entre Cra 16 y Terminal de Transporte',
    description:
      'Rehabilitación de pavimento y carriles SETP con Plan de Manejo de Tránsito (PMT) y paso reducido a un carril.',
    coordinates: { lat: 1.2094, lng: -77.2742 },
    routePath: [],
    authority: 'UAE SETP AVANTE',
    alternateRoute: 'Calle 16 o Calle 20 en paralelo.',
    schedule: {
      windows: [{ start: '07:00', end: '19:00' }],
      recurringDaily: true,
      label: 'Obra activa · 07:00 – 19:00',
    },
    source: 'official',
  },
  {
    code: 'PASTO-TRANCON-TOROBAJO',
    citySlug: 'pasto',
    title: 'Congestión Crítica · Sector Torobajo',
    category: 'trancon',
    severity: 'moderado',
    sector: 'Torobajo · Glorieta Universidad de Nariño (Salida Noroccidente)',
    description:
      'Alta carga vehicular en horas pico por cruce de transporte intermunicipal, acceso universitario y tráfico hacia el occidente.',
    coordinates: { lat: 1.2323, lng: -77.2928 },
    routePath: [],
    authority: 'Centro de Gestión de Movilidad Pasto',
    alternateRoute: 'Avenida Panamericana por sector Valle de Atriz / San Ignacio.',
    schedule: {
      windows: [
        { start: '07:00', end: '09:15' },
        { start: '12:00', end: '14:15' },
        { start: '17:30', end: '20:00' },
      ],
      recurringDaily: true,
      label: 'Picos: 07:00–09:15 · 12:00–14:15 · 17:30–20:00',
    },
    source: 'official',
  },
  {
    code: 'PASTO-TRANCON-INDEPENDENCIA',
    citySlug: 'pasto',
    title: 'Trancón Recurrente · Glorieta de la Independencia',
    category: 'trancon',
    severity: 'moderado',
    sector: 'Parque Infantil · Glorieta de la Independencia',
    description:
      'Nodo de convergencia de desvíos por cierres del centro; demoras estimadas de 15 a 25 minutos en horas de alta demanda.',
    coordinates: { lat: 1.2179, lng: -77.2783 },
    routePath: [],
    authority: 'Secretaría de Tránsito de Pasto',
    alternateRoute: 'Calle 22 hacia Carrera 32 o Avenida de los Estudiantes.',
    schedule: {
      windows: [
        { start: '07:30', end: '10:00' },
        { start: '12:00', end: '14:30' },
        { start: '16:30', end: '20:00' },
      ],
      recurringDaily: true,
      label: 'Alta congestión · 07:30–10:00 y 16:30–20:00',
    },
    source: 'official',
  },
  {
    code: 'PASTO-ALERTA-AEROPUERTO',
    citySlug: 'pasto',
    title: 'Precaución · Salida Norte Vía Aeropuerto Antonio Nariño',
    category: 'alerta',
    severity: 'preventivo',
    sector: 'Sector Daza · Corredor Pasto – Chachagüí',
    description:
      'Flujo alto de viajeros en temporada de Carnaval y bancos de neblina en madrugada/noche. Enciende luces bajas y sal con 30 min extra.',
    coordinates: { lat: 1.2442, lng: -77.2755 },
    routePath: [],
    authority: 'DITRA / #767 · Tránsito Pasto',
    alternateRoute: 'Salir con anticipación y verificar estado vial en #767.',
    schedule: {
      windows: [
        { start: '05:00', end: '08:30' },
        { start: '17:00', end: '22:30' },
      ],
      recurringDaily: true,
      label: 'Neblina / alto flujo · 05:00–08:30 y 17:00–22:30',
    },
    source: 'official',
  },
];

// Reportes ciudadanos en memoria cuando MongoDB no está conectado (TTL 2 horas)
const memoryReports = [];

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function evaluateOfficialIncident(item, nowInfo) {
  const s = item.schedule || {};
  const today = nowInfo.dateStr;
  const mins = nowInfo.minutesNow;

  let liveStatus = 'upcoming';
  let liveLabel = 'Programado';

  const inDateRange =
    (s.fromDate && s.toDate && today >= s.fromDate && today <= s.toDate) ||
    (Array.isArray(s.dates) && s.dates.includes(today)) ||
    Boolean(s.recurringDaily);

  if (inDateRange) {
    if (s.allDay) {
      liveStatus = 'active_now';
      liveLabel = 'Activo ahora (24h)';
    } else if (Array.isArray(s.windows) && s.windows.length) {
      const activeWin = s.windows.find(
        (w) => mins >= toMinutes(w.start) && mins < toMinutes(w.end)
      );
      if (activeWin) {
        liveStatus = 'active_now';
        liveLabel = `Activo ahora hasta ${activeWin.end}`;
      } else {
        const nextWin = s.windows.find((w) => mins < toMinutes(w.start));
        if (nextWin) {
          liveStatus = 'scheduled_today';
          liveLabel = `Hoy desde las ${nextWin.start}`;
        } else {
          liveStatus = 'low_impact';
          liveLabel = s.recurringDaily ? 'Flujo moderado ahora' : 'Finalizado por hoy';
        }
      }
    }
  } else if (s.dates?.length && today > s.dates[s.dates.length - 1]) {
    liveStatus = 'past';
    liveLabel = 'Evento pasado';
  }

  return {
    code: item.code,
    citySlug: item.citySlug,
    title: item.title,
    category: item.category,
    severity: item.severity,
    sector: item.sector,
    description: item.description,
    coordinates: item.coordinates,
    routePath: item.routePath || [],
    scheduleLabel: s.label || '',
    authority: item.authority,
    alternateRoute: item.alternateRoute,
    source: item.source,
    liveStatus,
    liveLabel,
  };
}

export async function getPastoLiveTraffic() {
  const nowInfo = getBogotaNow();
  const nowMs = Date.now();

  const evaluatedOfficial = OFFICIAL_PASTO_INCIDENTS.map((item) =>
    evaluateOfficialIncident(item, nowInfo)
  ).filter((i) => i.liveStatus !== 'past');

  // Reportes ciudadanos vigentes (últimas 2 horas)
  let communityDocs;
  if (isDbConnected()) {
    communityDocs = await TrafficIncident.find({
      citySlug: 'pasto',
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date(nowMs) } }],
    })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();
  } else {
    communityDocs = memoryReports.filter((r) => !r.expiresAt || new Date(r.expiresAt).getTime() > nowMs);
  }

  const formattedCommunity = communityDocs.map((doc) => ({
    code: doc.code,
    citySlug: doc.citySlug,
    title: doc.title,
    category: doc.category,
    severity: doc.severity,
    sector: doc.sector,
    description: doc.description,
    coordinates: doc.coordinates,
    routePath: doc.routePath || [],
    scheduleLabel: doc.scheduleLabel || 'Reporte en vivo (vigencia 2h)',
    authority: doc.authority || 'Reporte ciudadano verificado',
    alternateRoute: doc.alternateRoute || 'Toma vías alternas y conduce con precaución.',
    source: 'community',
    liveStatus: 'active_now',
    liveLabel: 'Reportado en vivo',
    createdAt: doc.createdAt,
  }));

  const incidents = [...formattedCommunity, ...evaluatedOfficial];

  const summary = {
    total: incidents.length,
    activeNow: incidents.filter((i) => i.liveStatus === 'active_now').length,
    critical: incidents.filter((i) => i.severity === 'critico').length,
    byCategory: {
      trancon: incidents.filter((i) => i.category === 'trancon').length,
      desfile: incidents.filter((i) => i.category === 'desfile').length,
      obra: incidents.filter((i) => i.category === 'obra').length,
      bloqueo: incidents.filter((i) => i.category === 'bloqueo').length,
      alerta: incidents.filter((i) => i.category === 'alerta').length,
    },
  };

  return {
    city: {
      slug: 'pasto',
      name: 'San Juan de Pasto',
      department: 'Nariño',
      center: PASTO_CENTER,
    },
    scopeNote:
      'Fase piloto exclusiva para San Juan de Pasto. Próximamente se habilitará en las demás ciudades de Colombia.',
    now: nowInfo,
    updatedAt: new Date().toISOString(),
    summary,
    incidents,
  };
}

export async function createPastoTrafficReport(payload) {
  const code = `LIVE-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 horas

  const record = {
    code,
    citySlug: 'pasto',
    title: payload.title,
    category: payload.category,
    severity: payload.severity || 'moderado',
    sector: payload.sector,
    description: payload.description,
    coordinates: {
      lat: payload.lat,
      lng: payload.lng,
    },
    routePath: [],
    scheduleLabel: 'Reporte ciudadano · vigencia 2 horas',
    authority: payload.reporterName ? `Reporte: ${payload.reporterName}` : 'Reporte ciudadano PyP Lounge',
    alternateRoute: payload.alternateRoute || 'Buscar corredor alterno y reducir velocidad.',
    source: 'community',
    expiresAt,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  let persisted = false;
  if (isDbConnected()) {
    await TrafficIncident.create(record);
    persisted = true;
  } else {
    memoryReports.unshift(record);
    if (memoryReports.length > 25) memoryReports.pop();
  }

  return {
    ok: true,
    persisted,
    incident: {
      ...record,
      liveStatus: 'active_now',
      liveLabel: 'Reportado en vivo',
    },
  };
}
