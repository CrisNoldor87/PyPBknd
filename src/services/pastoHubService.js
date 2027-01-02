import { isDbConnected } from '../config/db.js';
import { LocalEvent } from '../models/LocalEvent.js';

export const SEED_PASTO_EVENTS = [
  {
    citySlug: 'pasto',
    title: 'El Carnavalito · Desfile Infantil',
    category: 'carnaval',
    description:
      'Los niños y jóvenes protagonizan la senda con carrozas en miniatura, comparsas y murgas en el centenario del Carnaval.',
    location: 'Carrera 27 (calles 16–19) → Senda del Carnaval → Estadio Libertad',
    startsAt: new Date('2027-01-02T15:00:00.000Z'), // 10:00 a.m. COT
    endsAt: new Date('2027-01-02T20:00:00.000Z'),
    sourceUrl: 'https://www.carnavaldepasto.org',
    featured: true,
    isActive: true,
  },
  {
    citySlug: 'pasto',
    title: 'Canto a la Tierra · Colectivos Coreográficos',
    category: 'carnaval',
    description:
      'Desfile monumental de danzas andinas y músicos rindiendo homenaje a la Madre Tierra por la Senda del Carnaval.',
    location: 'Vía Panamericana (sector INEM) → Carrera 26 → Estadio Libertad',
    startsAt: new Date('2027-01-03T14:00:00.000Z'), // 9:00 a.m. COT
    endsAt: new Date('2027-01-03T21:00:00.000Z'),
    sourceUrl: 'https://www.carnavaldepasto.org',
    featured: true,
    isActive: true,
  },
  {
    citySlug: 'pasto',
    title: 'Desfile de la Familia Castañeda (100 años)',
    category: 'carnaval',
    description:
      'Representación costumbrista e histórica que conmemora el centenario de la llegada de la Familia Castañeda a Pasto.',
    location: 'Antiguo Cresemillas (Cra 26 frente al ITSIM) → Av. Alfonso Zambrano',
    startsAt: new Date('2027-01-04T15:00:00.000Z'), // 10:00 a.m. COT
    endsAt: new Date('2027-01-04T21:00:00.000Z'),
    sourceUrl: 'https://www.carnavaldepasto.org',
    featured: true,
    isActive: true,
  },
  {
    citySlug: 'pasto',
    title: 'Día de Negros · "Se armó el boroló"',
    category: 'carnaval',
    description:
      'Jornada de juego, cosmética negra, hermandad intercultural y presentaciones musicales en plazas públicas.',
    location: 'Escuela Normal Superior → Plaza del Carnaval',
    startsAt: new Date('2027-01-05T15:00:00.000Z'), // 10:00 a.m. COT
    endsAt: new Date('2027-01-06T03:00:00.000Z'),
    sourceUrl: 'https://www.carnavaldepasto.org',
    featured: true,
    isActive: true,
  },
  {
    citySlug: 'pasto',
    title: 'Día de Blancos y Desfile Magno',
    category: 'carnaval',
    description:
      'Carrozas monumentales de los maestros artesanos, comparsas, murgas y cierre con Rumba Carnavalera en Plaza de Nariño.',
    location: 'INEM / Av. Mijitayo → Vía Panamericana → Cra 26 → Estadio Libertad',
    startsAt: new Date('2027-01-06T13:00:00.000Z'), // 8:00 a.m. COT
    endsAt: new Date('2027-01-07T04:00:00.000Z'),
    sourceUrl: 'https://www.carnavaldepasto.org',
    featured: true,
    isActive: true,
  },
  {
    citySlug: 'pasto',
    title: 'Festival del Cuy y la Cultura Campesina',
    category: 'gastronomia',
    description:
      'Tradición gastronómica nariñense, música campesina y mercados locales en los corregimientos de Pasto.',
    location: 'Corregimientos de Pasto (Obonuco, Catambuco, Genoy)',
    startsAt: new Date('2027-01-07T14:00:00.000Z'),
    endsAt: new Date('2027-01-07T23:00:00.000Z'),
    sourceUrl: 'https://www.pasto.gov.co',
    featured: false,
    isActive: true,
  },
];

export const PASTO_CORRIDORS = [
  {
    id: 'senda-carnaval',
    name: 'Senda del Carnaval · Carrera 26 y Calle 18',
    status: 'cierre_programado',
    statusLabel: 'Cierres programados 2–6 ene',
    advisory:
      'Vía central de los desfiles del Carnaval de Negros y Blancos. Evita tránsito vehicular particular entre 7:00 a. m. y 8:00 p. m. durante desfiles.',
    alternate: 'Avenida de los Estudiantes, Carrera 4 o anillo periférico oriental.',
  },
  {
    id: 'panamericana',
    name: 'Avenida Panamericana (Sector INEM – Chapal)',
    status: 'precaucion',
    statusLabel: 'Alto flujo · Precaución',
    advisory:
      'Concentración de carrozas y paso de tráfico intermunicipal. Control de agentes de tránsito en intersecciones principales.',
    alternate: 'Avenida Chile / Circunvalar Galeras según sentido de viaje.',
  },
  {
    id: 'aeropuerto',
    name: 'Vía al Aeropuerto Antonio Nariño (Chachagüí)',
    status: 'normal',
    statusLabel: 'Tránsito fluido',
    advisory:
      'Corredor norte con neblina ocasional en horas de la madrugada. Tiempo estimado desde el centro: 40–50 minutos.',
    alternate: 'Salir con 30 min adicionales en temporada de Carnaval.',
  },
  {
    id: 'sur-ipiales',
    name: 'Corredor Sur · Pasto – Pedregal – Ipiales',
    status: 'normal',
    statusLabel: 'Operación normal',
    advisory:
      'Vía de alta montaña con curvas pronunciadas y neblina frecuente. Respetar velocidad máxima y doble línea continua.',
    alternate: 'Consulta estado actualizado en #767 (INVIAS / DITRA) antes de viajar.',
  },
];

export const PASTO_DRIVER_SERVICES = [
  {
    id: 'transito-pasto',
    category: 'Trámites',
    name: 'Secretaría de Tránsito y Transporte de Pasto',
    detail: 'Expedición de permisos, cursos pedagógicos (50%/25% C.14) y liquidación de comparendos.',
    url: 'https://www.pasto.gov.co',
  },
  {
    id: 'simit',
    category: 'Pagos',
    name: 'SIMIT · Consulta y pago de comparendos',
    detail: 'Verifica comparendos por placa o cédula y descarga recibos de pago nacional.',
    url: 'https://www.fcm.org.co/simit/',
  },
  {
    id: 'parqueaderos',
    category: 'Parqueo',
    name: 'Zonas de parqueo recomendadas (Centro / Av. Estudiantes)',
    detail: 'En días de desfile o pico y placa, usa parqueaderos autorizados fuera del polígono de la Senda.',
    url: 'https://www.pasto.gov.co',
  },
  {
    id: 'emergencias',
    category: 'Emergencias',
    name: 'Líneas rápidas en Pasto y Nariño',
    detail: 'Emergencias 123 · Policía de Carreteras #767 · Bomberos 119 · Cruz Roja 132.',
    url: null,
  },
];

export async function getPastoHubData() {
  let events = SEED_PASTO_EVENTS;
  let dataSource = 'seed-fallback';

  if (isDbConnected()) {
    const docs = await LocalEvent.find({ citySlug: 'pasto', isActive: true })
      .sort({ startsAt: 1 })
      .limit(20)
      .lean();
    if (docs.length) {
      events = docs;
      dataSource = 'mongodb';
    }
  }

  return {
    phase: 2,
    citySlug: 'pasto',
    edition: 'Especial San Juan de Pasto · Carnaval Centenario 2027',
    dataSource,
    events,
    corridors: PASTO_CORRIDORS,
    services: PASTO_DRIVER_SERVICES,
  };
}
