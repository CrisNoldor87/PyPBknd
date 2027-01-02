import { env } from '../config/env.js';
import { computeC14PenaltyEstimate } from './pypEngine.js';

function roundHundred(val) {
  return Math.round(val / 100) * 100;
}

export function getTrafficRegulationsData() {
  const uvb = env.uvbCop;
  const c14 = computeC14PenaltyEstimate();

  return {
    year: 2027,
    country: 'Colombia',
    uvbCop: uvb,
    smmlvCop: env.smmlvCop,
    c14,
    laws: [
      {
        id: 'ley-769',
        code: 'Ley 769 de 2002',
        title: 'Código Nacional de Tránsito Terrestre (CNT)',
        summary:
          'Marco legal que regula la circulación de peatones, conductores, vehículos, licencias, sanciones y autoridades de tránsito en todo el territorio nacional.',
        highlights: [
          'Artículo 131 literal C.14 tipifica el incumplimiento de Pico y Placa.',
          'Exige portar licencia de conducción, SOAT vigente y revisión técnico-mecánica.',
          'Faculta a las alcaldías municipales para decretar restricciones vehiculares locales.',
        ],
      },
      {
        id: 'ley-2294',
        code: 'Ley 2294 de 2023 · Res. 3087',
        title: 'Desindexación a UVB (2027: $12.840 COP)',
        summary:
          'Todas las multas y trámites de tránsito dejaron de subir con el salario mínimo y se liquidan con la Unidad de Valor Básico (UVB), ajustada por IPC.',
        highlights: [
          `Valor UVB 2027: $${uvb.toLocaleString('es-CO')} COP.`,
          `Multa C.14 (52,29 UVB): ~$${c14.estimatedCop.toLocaleString('es-CO')} COP + inmovilización.`,
          `Pronto pago con curso (50%): ~$${c14.discount50Cop.toLocaleString('es-CO')} COP (primeros 5 días hábiles en vía).`,
        ],
      },
      {
        id: 'ley-2251',
        code: 'Ley 2251 de 2022 (Ley Julián Esteban)',
        title: 'Límites máximos de velocidad en Colombia',
        summary:
          'Establece topes nacionales de seguridad vial enfocados en proteger a peatones, ciclistas y motociclistas.',
        highlights: [
          'Vías urbanas y carreteras municipales: máximo 50 km/h.',
          'Zonas escolares y residenciales: máximo 30 km/h.',
          'Carreteras nacionales y departamentales: máximo 90 km/h (doble calzada hasta 120 km/h si está señalizada).',
        ],
      },
      {
        id: 'ley-2050',
        code: 'Ley 2050 de 2020 · Fotodetección',
        title: 'Plazos y garantías en comparendos electrónicos',
        summary:
          'Regula la notificación de fotomultas y amplía los plazos hábiles para acceder a descuentos con curso pedagógico.',
        highlights: [
          '50% de descuento dentro de los 11 días hábiles posteriores a la notificación.',
          '25% de descuento del día 12 al día 26 hábil.',
          'Las cámaras deben estar señalizadas con al menos 500 metros de antelación en vías nacionales.',
        ],
      },
    ],
    infractionCategories: [
      {
        category: 'A',
        uvb: 13.94,
        estimatedCop: roundHundred(13.94 * uvb),
        examples: 'Infracciones de vehículos no automotores (bicicletas, tracción animal), no respetar señales.',
        immobilization: false,
      },
      {
        category: 'B',
        uvb: 27.89,
        estimatedCop: roundHundred(27.89 * uvb),
        examples: 'Conducir sin portar la licencia, placas adulteradas/sucias o no pagar peaje.',
        immobilization: true,
      },
      {
        category: 'C',
        uvb: 52.29,
        estimatedCop: c14.estimatedCop,
        examples: 'C.14 Pico y Placa, mal parqueo (C.02), sin cinturón (C.06), sin RTM (C.35), exceso de velocidad (C.29).',
        immobilization: true,
      },
      {
        category: 'D',
        uvb: 104.58,
        estimatedCop: roundHundred(104.58 * uvb),
        examples: 'D.02 Sin SOAT vigente, D.04 semáforo en rojo/PARE, D.03 contravía, D.01 sin licencia expedida.',
        immobilization: true,
      },
      {
        category: 'E',
        uvb: 156.87,
        estimatedCop: roundHundred(156.87 * uvb),
        examples: 'E.03 Negarse a prestar servicio público sin justa causa o transporte de carga sobredimensionada sin permiso.',
        immobilization: true,
      },
    ],
    signs: [
      // Reglamentarias (SR)
      {
        code: 'SR-01',
        type: 'reglamentaria',
        name: 'PARE',
        meaning: 'Detención total obligatoria antes de la línea de pare. Ignorarla genera comparendo categoría D.',
        icon: 'stop',
      },
      {
        code: 'SR-02',
        type: 'reglamentaria',
        name: 'Ceda el paso',
        meaning: 'Reduce velocidad y cede prioridad a vehículos que circulan por la vía principal.',
        icon: 'yield',
      },
      {
        code: 'SR-04',
        type: 'reglamentaria',
        name: 'No pase / Contravía',
        meaning: 'Prohíbe el ingreso a la vía en sentido contrario. Infracción D.03 con inmovilización.',
        icon: 'no-entry',
      },
      {
        code: 'SR-10',
        type: 'reglamentaria',
        name: 'Prohibido girar en U',
        meaning: 'No está permitido retornar en este tramo o intersección por riesgo de colisión.',
        icon: 'no-uturn',
      },
      {
        code: 'SR-28',
        type: 'reglamentaria',
        name: 'Prohibido parquear',
        meaning: 'No se permite estacionar el vehículo en este costado (comparendo C.02 e inmovilización).',
        icon: 'no-parking',
      },
      {
        code: 'SR-30',
        type: 'reglamentaria',
        name: 'Velocidad máxima 50 km/h',
        meaning: 'Límite máximo permitido en vía urbana según Ley 2251. Excederlo acarrea infracción C.29.',
        icon: 'speed-50',
      },
      {
        code: 'SR-22',
        type: 'reglamentaria',
        name: 'Prohibido circular motos',
        meaning: 'Restringe el ingreso de motocicletas a zonas peatonales, carriles exclusivos o corredores decretados.',
        icon: 'no-moto',
      },
      {
        code: 'SR-29',
        type: 'reglamentaria',
        name: 'Prohibido pitar',
        meaning: 'Zona hospitalaria, escolar o residencial con prohibición del uso de bocina/claxon.',
        icon: 'no-horn',
      },
      // Preventivas (SP)
      {
        code: 'SP-01',
        type: 'preventiva',
        name: 'Curva peligrosa',
        meaning: 'Advierte curva pronunciada adelante; reduce velocidad antes de ingresar.',
        icon: 'curve',
      },
      {
        code: 'SP-25',
        type: 'preventiva',
        name: 'Resalto / Reductor',
        meaning: 'Proximidad de resalto o policía acostado para moderación de velocidad.',
        icon: 'bump',
      },
      {
        code: 'SP-46',
        type: 'preventiva',
        name: 'Peatones en la vía',
        meaning: 'Cruce peatonal frecuente; prioriza el paso seguro de transeúntes.',
        icon: 'pedestrian',
      },
      {
        code: 'SP-47',
        type: 'preventiva',
        name: 'Zona escolar (30 km/h)',
        meaning: 'Proximidad de institución educativa. Límite estricto de 30 km/h.',
        icon: 'school',
      },
      {
        code: 'SP-23',
        type: 'preventiva',
        name: 'Semáforo próximo',
        meaning: 'Intersección regulada por semáforo adelante; prepárate para detenerte.',
        icon: 'traffic-light',
      },
      {
        code: 'SP-44',
        type: 'preventiva',
        name: 'Superficie deslizante',
        meaning: 'Calzada resbaladiza por lluvia, neblina o gravilla; aumenta distancia de frenado.',
        icon: 'slippery',
      },
      // Informativas (SI)
      {
        code: 'SI-07',
        type: 'informativa',
        name: 'Parqueadero autorizado',
        meaning: 'Indica ubicación de estacionamiento público habilitado fuera de vía.',
        icon: 'parking',
      },
      {
        code: 'SI-15',
        type: 'informativa',
        name: 'Hospital / Primeros auxilios',
        meaning: 'Indica centro médico o puesto de atención de urgencias cercano.',
        icon: 'hospital',
      },
      {
        code: 'SI-17',
        type: 'informativa',
        name: 'Estación de servicio',
        meaning: 'Punto próximo de abastecimiento de combustible o carga eléctrica.',
        icon: 'fuel',
      },
      {
        code: 'SI-09',
        type: 'informativa',
        name: 'Paradero de taxis',
        meaning: 'Zona autorizada para abordaje y descenso de servicio público individual.',
        icon: 'taxi-zone',
      },
      // Transitorias (ST)
      {
        code: 'ST-01',
        type: 'transitoria',
        name: 'Obra en la vía',
        meaning: 'Trabajos temporales sobre la calzada o andén; disminuye velocidad y sigue desvíos.',
        icon: 'roadwork',
      },
      {
        code: 'ST-02',
        type: 'transitoria',
        name: 'Desvío / Paso alterno',
        meaning: 'Cierre temporal por obra, desfile o evento ciudadano (ej. Senda del Carnaval en Pasto).',
        icon: 'detour',
      },
    ],
  };
}
