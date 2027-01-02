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
          'Norma marco que regula la circulación de peatones, conductores, vehículos, licencias, autoridades de tránsito y el régimen sancionatorio en toda Colombia.',
        highlights: [
          'Art. 131 literal C.14 tipifica el incumplimiento de Pico y Placa e impone inmovilización.',
          'Art. 125 regula la inmovilización y el derecho de subsanación en sitio en 60 minutos cuando aplique.',
          'Art. 136 y 159 establecen el derecho a audiencia pública y la prescripción de comparendos a los 3 años.',
        ],
      },
      {
        id: 'ley-1383',
        code: 'Ley 1383 de 2010',
        title: 'Reforma integral al Código Nacional de Tránsito',
        summary:
          'Actualizó vigencias de licencias de conducción, causales de suspensión, cursos pedagógicos y el esquema de categorías de infracciones (A a E).',
        highlights: [
          'Establece descuentos del 50% (días 1–5 hábiles) y 25% (días 6–20 hábiles) con curso pedagógico en comparendos en vía.',
          'Define renovación de licencias particulares (cada 10 años menores de 60) y servicio público (cada 3 años).',
          'Reincidencia en infracciones dentro de 6 meses conlleva suspensión de licencia por 6 meses.',
        ],
      },
      {
        id: 'ley-1696',
        code: 'Ley 1696 de 2013 · Ley 1548',
        title: 'Régimen estricto contra la embriaguez al volante',
        summary:
          'Endureció las sanciones administrativas y penales para conductores bajo efectos del alcohol o sustancias psicoactivas (Grados 0, 1, 2 y 3).',
        highlights: [
          'Grado 0 (20–39 mg etanol): multa 90 SMDLV/UVB equiv., suspensión 1 año y 20 horas de trabajo comunitario.',
          'Grado 3 (≥ 150 mg) o renuencia a prueba: multa máxima (~1.440 SMDLV/UVB equiv.), cancelación de licencia e inmovilización hasta 20 días.',
          'Negarse a la prueba de alcoholemia activa automáticamente la sanción máxima de ley.',
        ],
      },
      {
        id: 'ley-1801',
        code: 'Ley 1801 de 2016',
        title: 'Código Nacional de Seguridad y Convivencia Ciudadana',
        summary:
          'Aplica en conflictos viales, agresiones físicas o verbales al volante, bloqueos indebidos y alteración del orden en el espacio público.',
        highlights: [
          'Art. 27 sanciona riñas, amenazas y agresiones físicas durante disputas de tránsito.',
          'Permite intervención inmediata de la Policía Nacional y medidas correctivas adicionales al CNT.',
          'Complementa los delitos de lesiones personales (Art. 111 CP) y daño en bien ajeno (Art. 265 CP).',
        ],
      },
      {
        id: 'ley-1843',
        code: 'Ley 1843 de 2017 · Sentencia C-038/2020',
        title: 'Regulación de cámaras de fotodetección (SAST)',
        summary:
          'Exige autorización del Ministerio de Transporte, señalización visible de cámaras y plena identificación del infractor antes de sancionar.',
        highlights: [
          'Sentencia C-038 de 2020: la autoridad debe demostrar quién conducía el vehículo; no existe responsabilidad solidaria automática.',
          'Las cámaras deben estar calibradas, autorizadas y señalizadas (500 m en vías nacionales).',
          'Notificación debe enviarse dentro de los 3 días hábiles siguientes a la validación del comparendo.',
        ],
      },
      {
        id: 'ley-2050',
        code: 'Ley 2050 de 2020',
        title: 'Garantías y plazos extendidos en fotodetección',
        summary:
          'Amplía los términos hábiles para impugnar o acceder a descuentos por pronto pago cuando el comparendo es impuesto por medios electrónicos.',
        highlights: [
          '50% de descuento + curso pedagógico dentro de los 11 días hábiles siguientes a la notificación.',
          '25% de descuento entre el día 12 y el día 26 hábil.',
          'Obliga a mantener actualizada tu dirección y correo electrónico en el RUNT para recibir notificaciones.',
        ],
      },
      {
        id: 'ley-2161',
        code: 'Ley 2161 de 2021',
        title: 'Medidas SOAT, buen comportamiento y conciliación',
        summary:
          'Promueve el cumplimiento del Seguro Obligatorio de Accidentes de Tránsito (SOAT) y agiliza la resolución de choques simples con aseguradoras.',
        highlights: [
          'Conducir sin SOAT vigente genera comparendo D.02 e inmovilización inmediata.',
          'Permite portar SOAT, licencia y RTM en formato digital o verificación directa en línea en el RUNT.',
          'Refuerza los acuerdos directos entre aseguradoras sin requerir agente de tránsito en choques simples.',
        ],
      },
      {
        id: 'ley-2251',
        code: 'Ley 2251 de 2022 (Ley Julián Esteban)',
        title: 'Límites de velocidad y retiro inmediato en choques simples',
        summary:
          'Moderniza la seguridad vial con topes urbanos más seguros y prohíbe bloquear la vía tras accidentes de solo daños materiales.',
        highlights: [
          'Velocidad máxima urbana: 50 km/h · Zonas escolares y residenciales: 30 km/h.',
          'Carreteras nacionales: 90 km/h (hasta 120 km/h en doble calzada señalizada).',
          'Art. 16: en choques de solo daños, tras tomar fotos/video debes retirar el vehículo de inmediato.',
        ],
      },
      {
        id: 'ley-2294',
        code: 'Ley 2294 de 2023 · Res. 3087',
        title: 'Desindexación a UVB (2027: $12.840 COP)',
        summary:
          'Desvinculó las multas y trámites de tránsito del salario mínimo y los indexó a la Unidad de Valor Básico (UVB), ajustada según el IPC.',
        highlights: [
          `Valor UVB 2027: $${uvb.toLocaleString('es-CO')} COP (Resolución 3087 MinHacienda).`,
          `Multa C.14 (52,29 UVB): ~$${c14.estimatedCop.toLocaleString('es-CO')} COP + inmovilización.`,
          `Pronto pago C.14 (50%): ~$${c14.discount50Cop.toLocaleString('es-CO')} COP · 25%: ~$${c14.discount25Cop.toLocaleString('es-CO')} COP.`,
        ],
      },
      {
        id: 'manual-senalizacion',
        code: 'Res. 1885 / Manual de Señalización Vial · Res. Casco',
        title: 'Señalización vial oficial y elementos de protección',
        summary:
          'Define los estándares técnicos de señales reglamentarias, preventivas, informativas y transitorias, así como el uso obligatorio de casco certificado (NTC 4533 / ECE / DOT) en motos.',
        highlights: [
          'El casco debe llevarse abrochado, con cubierta facial inferior fija y sin celular incrustado.',
          'Prenda reflectiva obligatoria para motociclistas y ciclistas entre 6:00 p. m. y 6:00 a. m.',
          'Kit de carretera obligatorio en carros: gato, cruceta, 2 triángulos, botiquín, extintor vigente, tacos, llanta de repuesto y linterna.',
        ],
      },
    ],
    infractionCategories: [
      {
        category: 'A',
        title: 'Categoría A · No automotores',
        uvb: 13.94,
        estimatedCop: roundHundred(13.94 * uvb),
        discount50Cop: roundHundred(13.94 * uvb * 0.5),
        codes: 'A.01 – A.12',
        examples:
          'Bicicletas o tracción animal por andenes/vías prohibidas, no respetar señales, circular sin luces en la noche o sujetarse de otro vehículo.',
        immobilization: false,
      },
      {
        category: 'B',
        title: 'Categoría B · Documentación y placas',
        uvb: 27.89,
        estimatedCop: roundHundred(27.89 * uvb),
        discount50Cop: roundHundred(27.89 * uvb * 0.5),
        codes: 'B.01 – B.23',
        examples:
          'B.01 Conducir sin portar licencia, B.02 licencia vencida, B.03 sin placas o ilegibles, B.07 no informar cambio de motor/color, B.08 no pagar peaje.',
        immobilization: true,
      },
      {
        category: 'C',
        title: 'Categoría C · Pico y Placa y normas clave',
        uvb: 52.29,
        estimatedCop: c14.estimatedCop,
        discount50Cop: c14.discount50Cop,
        codes: 'C.01 – C.40 (incl. C.14)',
        examples:
          'C.14 Pico y Placa, C.02 mal parqueo, C.06 sin cinturón, C.11 sin kit de carretera, C.24 casco mal usado en moto, C.29 exceso de velocidad, C.35 sin RTM, C.38 usar celular.',
        immobilization: true,
      },
      {
        category: 'D',
        title: 'Categoría D · Infracciones graves',
        uvb: 104.58,
        estimatedCop: roundHundred(104.58 * uvb),
        discount50Cop: roundHundred(104.58 * uvb * 0.5),
        codes: 'D.01 – D.17',
        examples:
          'D.01 Sin haber obtenido licencia, D.02 sin SOAT vigente, D.03 transitar en contravía, D.04 pasar semáforo en rojo o PARE, D.05 sobre aceras, D.07 maniobras peligrosas, D.12 servicio no autorizado.',
        immobilization: true,
      },
      {
        category: 'E',
        title: 'Categoría E · Servicio público y carga',
        uvb: 156.87,
        estimatedCop: roundHundred(156.87 * uvb),
        discount50Cop: roundHundred(156.87 * uvb * 0.5),
        codes: 'E.01 – E.04',
        examples:
          'E.01 Proveer combustible con motor encendido o pasajeros a bordo, E.02 negarse a prestar servicio público sin causa, E.04 carga sobredimensionada sin permiso.',
        immobilization: true,
      },
      {
        category: 'F',
        title: 'Categoría F · Embriaguez (Grado 0 a 3)',
        uvb: 313.74,
        estimatedCop: roundHundred(313.74 * uvb),
        discount50Cop: null,
        codes: 'Ley 1696 (Desde 90 hasta 1.440 SMDLV eq.)',
        examples:
          'Grado 0 desde ~$4.028.400 (1 año suspensión) hasta Grado 3 / renuencia >$64M COP, cancelación definitiva de licencia e inmovilización hasta 20 días. Sin descuento por pronto pago.',
        immobilization: true,
      },
    ],
    signs: [
      // ===================== REGLAMENTARIAS (SR) - 16 =====================
      {
        code: 'SR-01',
        type: 'reglamentaria',
        name: 'PARE',
        meaning: 'Detención total obligatoria antes de la línea de pare. Ignorarla genera comparendo D.04.',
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
        code: 'SR-03',
        type: 'reglamentaria',
        name: 'Siga de frente',
        meaning: 'Obliga a continuar únicamente en dirección recta; prohíbe giros en esa intersección.',
        icon: 'straight-only',
      },
      {
        code: 'SR-04',
        type: 'reglamentaria',
        name: 'No pase / Contravía',
        meaning: 'Prohíbe el ingreso a la vía en sentido contrario. Infracción D.03 con inmovilización.',
        icon: 'no-entry',
      },
      {
        code: 'SR-06',
        type: 'reglamentaria',
        name: 'Prohibido girar izquierda',
        meaning: 'No se permite realizar giro a la izquierda en la intersección o retorno próximo.',
        icon: 'no-left',
      },
      {
        code: 'SR-08',
        type: 'reglamentaria',
        name: 'Prohibido girar derecha',
        meaning: 'No se permite realizar giro hacia la derecha en el tramo señalizado.',
        icon: 'no-right',
      },
      {
        code: 'SR-10',
        type: 'reglamentaria',
        name: 'Prohibido girar en U',
        meaning: 'No está permitido retornar en U en este tramo o intersección por riesgo de colisión.',
        icon: 'no-uturn',
      },
      {
        code: 'SR-14',
        type: 'reglamentaria',
        name: 'Prohibido adelantar',
        meaning: 'Prohíbe realizar maniobras de adelantamiento por visibilidad reducida o doble línea.',
        icon: 'no-overtake',
      },
      {
        code: 'SR-16',
        type: 'reglamentaria',
        name: 'Prohibido vehículos automotores',
        meaning: 'Restringe la circulación de carros y automotores en vías peatonales o restringidas.',
        icon: 'no-cars',
      },
      {
        code: 'SR-22',
        type: 'reglamentaria',
        name: 'Prohibido motocicletas',
        meaning: 'Restringe el ingreso de motos en zonas peatonales, carriles exclusivos o corredores decretados.',
        icon: 'no-moto',
      },
      {
        code: 'SR-24',
        type: 'reglamentaria',
        name: 'Prohibido bicicletas',
        meaning: 'Prohíbe el tránsito de bicicletas en autopistas o tramos de alto riesgo vehicular.',
        icon: 'no-bike',
      },
      {
        code: 'SR-26',
        type: 'reglamentaria',
        name: 'Prohibido peatones',
        meaning: 'Prohíbe la circulación peatonal por calzadas rápidas, túneles o puentes vehiculares.',
        icon: 'no-pedestrian',
      },
      {
        code: 'SR-28',
        type: 'reglamentaria',
        name: 'Prohibido parquear',
        meaning: 'No se permite estacionar el vehículo en este costado (comparendo C.02 e inmovilización).',
        icon: 'no-parking',
      },
      {
        code: 'SR-28A',
        type: 'reglamentaria',
        name: 'Prohibido parquear ni detenerse',
        meaning: 'Prohíbe tanto estacionar como detenerse momentáneamente en vías arteriales o cruces.',
        icon: 'no-stopping',
      },
      {
        code: 'SR-29',
        type: 'reglamentaria',
        name: 'Prohibido pitar',
        meaning: 'Zona hospitalaria, escolar o residencial con prohibición del uso de bocina/claxon.',
        icon: 'no-horn',
      },
      {
        code: 'SR-30',
        type: 'reglamentaria',
        name: 'Velocidad máxima 50 km/h',
        meaning: 'Límite máximo permitido en vía urbana según Ley 2251. Excederlo acarrea infracción C.29.',
        icon: 'speed-50',
      },
      {
        code: 'SR-30A',
        type: 'reglamentaria',
        name: 'Velocidad máxima 30 km/h',
        meaning: 'Límite obligatorio en zonas escolares, residenciales y áreas de tráfico calmado.',
        icon: 'speed-30',
      },
      {
        code: 'SR-38',
        type: 'reglamentaria',
        name: 'Un solo sentido',
        meaning: 'Indica la dirección única obligatoria de circulación sobre la calzada.',
        icon: 'one-way',
      },

      // ===================== PREVENTIVAS (SP) - 14 =====================
      {
        code: 'SP-01',
        type: 'preventiva',
        name: 'Curva peligrosa izquierda',
        meaning: 'Advierte curva pronunciada hacia la izquierda; reduce velocidad antes de ingresar.',
        icon: 'curve-left',
      },
      {
        code: 'SP-02',
        type: 'preventiva',
        name: 'Curva peligrosa derecha',
        meaning: 'Advierte curva pronunciada hacia la derecha; mantente en tu carril.',
        icon: 'curve',
      },
      {
        code: 'SP-09',
        type: 'preventiva',
        name: 'Vía sinuosa',
        meaning: 'Sucesión de varias curvas seguidas en carretera de montaña (ej. vía Pasto–Ipiales).',
        icon: 'winding',
      },
      {
        code: 'SP-11',
        type: 'preventiva',
        name: 'Intersección de vías',
        meaning: 'Proximidad de cruce a nivel con otra calzada; modera velocidad y observa ambos lados.',
        icon: 'crossroad',
      },
      {
        code: 'SP-20',
        type: 'preventiva',
        name: 'Glorieta / Rotonda',
        meaning: 'Proximidad de intersección circular; tiene prelación quien ya circula dentro de la glorieta.',
        icon: 'roundabout',
      },
      {
        code: 'SP-23',
        type: 'preventiva',
        name: 'Semáforo próximo',
        meaning: 'Intersección regulada por semáforo adelante; prepárate para detenerte.',
        icon: 'traffic-light',
      },
      {
        code: 'SP-25',
        type: 'preventiva',
        name: 'Resalto / Reductor',
        meaning: 'Proximidad de resalto o policía acostado para moderación de velocidad.',
        icon: 'bump',
      },
      {
        code: 'SP-27',
        type: 'preventiva',
        name: 'Descenso peligroso',
        meaning: 'Pendiente pronunciada descendente; usa freno de motor y evita sobrecalentar frenos.',
        icon: 'steep-hill',
      },
      {
        code: 'SP-28',
        type: 'preventiva',
        name: 'Reducción de calzada',
        meaning: 'La vía se angosta adelante; cede paso alternado y no adelantes.',
        icon: 'narrow-road',
      },
      {
        code: 'SP-33',
        type: 'preventiva',
        name: 'Ciclistas en la vía',
        meaning: 'Presencia frecuente de ciclistas; conserva mínimo 1,5 metros de distancia al adelantar.',
        icon: 'cyclists',
      },
      {
        code: 'SP-44',
        type: 'preventiva',
        name: 'Superficie deslizante',
        meaning: 'Calzada resbaladiza por lluvia, neblina o gravilla; aumenta distancia de frenado.',
        icon: 'slippery',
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
        meaning: 'Proximidad de institución educativa. Límite estricto de 30 km/h y máxima alerta.',
        icon: 'school',
      },
      {
        code: 'SP-52',
        type: 'preventiva',
        name: 'Zona de derrumbes',
        meaning: 'Posible caída de rocas o deslizamientos en taludes de carretera andina.',
        icon: 'rockfall',
      },

      // ===================== INFORMATIVAS (SI) - 12 =====================
      {
        code: 'SI-05',
        type: 'informativa',
        name: 'Aeropuerto',
        meaning: 'Indica dirección o cercanía de terminal aérea (ej. Aeropuerto Antonio Nariño).',
        icon: 'airport',
      },
      {
        code: 'SI-06',
        type: 'informativa',
        name: 'Terminal de transporte',
        meaning: 'Ubicación de terminal terrestre intermunicipal para buses y pasajeros.',
        icon: 'terminal',
      },
      {
        code: 'SI-07',
        type: 'informativa',
        name: 'Parqueadero autorizado',
        meaning: 'Indica ubicación de estacionamiento público habilitado fuera de vía.',
        icon: 'parking',
      },
      {
        code: 'SI-08',
        type: 'informativa',
        name: 'Paradero de bus',
        meaning: 'Zona autorizada para ascenso y descenso de pasajeros de transporte público colectivo.',
        icon: 'bus-stop',
      },
      {
        code: 'SI-09',
        type: 'informativa',
        name: 'Paradero de taxis',
        meaning: 'Bahía o punto autorizado para abordaje de servicio público individual.',
        icon: 'taxi-zone',
      },
      {
        code: 'SI-14',
        type: 'informativa',
        name: 'Policía / CAI',
        meaning: 'Puesto de atención policial o CAI cercano para reportes y emergencias viales.',
        icon: 'police',
      },
      {
        code: 'SI-15',
        type: 'informativa',
        name: 'Hospital / Urgencias',
        meaning: 'Indica centro médico o puesto de atención de primeros auxilios cercano.',
        icon: 'hospital',
      },
      {
        code: 'SI-16',
        type: 'informativa',
        name: 'Taller mecánico',
        meaning: 'Servicio de mecánica automotriz o asistencia técnica disponible en el sector.',
        icon: 'mechanic',
      },
      {
        code: 'SI-17',
        type: 'informativa',
        name: 'Estación de servicio',
        meaning: 'Punto próximo de abastecimiento de combustible o carga eléctrica.',
        icon: 'fuel',
      },
      {
        code: 'SI-18',
        type: 'informativa',
        name: 'Restaurante / Parador',
        meaning: 'Zona de alimentación y descanso habilitada sobre la ruta.',
        icon: 'restaurant',
      },
      {
        code: 'SI-25',
        type: 'informativa',
        name: 'Accesibilidad (PMR)',
        meaning: 'Espacio exclusivo reservado para personas con movilidad reducida (uso indebido: comparendo).',
        icon: 'accessible',
      },
      {
        code: 'SI-28',
        type: 'informativa',
        name: 'Sitio de interés turístico',
        meaning: 'Señaliza patrimonio cultural, miradores o sitios históricos (fondo café/azul).',
        icon: 'tourism',
      },

      // ===================== TRANSITORIAS (ST) - 6 =====================
      {
        code: 'ST-01',
        type: 'transitoria',
        name: 'Obra en la vía',
        meaning: 'Trabajos temporales sobre la calzada o andén; disminuye velocidad y atiende señaleros.',
        icon: 'roadwork',
      },
      {
        code: 'ST-02',
        type: 'transitoria',
        name: 'Desvío temporal',
        meaning: 'Cierre temporal por obra, desfile o evento ciudadano (ej. Senda del Carnaval en Pasto).',
        icon: 'detour',
      },
      {
        code: 'ST-03',
        type: 'transitoria',
        name: 'Banderero / Auxiliar vial',
        meaning: 'Personal regulando paso alterno (PARE / SIGA) en zona de intervención vial.',
        icon: 'flagger',
      },
      {
        code: 'ST-04',
        type: 'transitoria',
        name: 'Carril cerrado',
        meaning: 'Reducción temporal de carriles; incorpórate con direccionales anticipadamente.',
        icon: 'lane-closed',
      },
      {
        code: 'ST-05',
        type: 'transitoria',
        name: 'Maquinaria en la vía',
        meaning: 'Ingreso y salida de volquetas o maquinaria pesada sobre el corredor intervenido.',
        icon: 'machinery',
      },
      {
        code: 'ST-06',
        type: 'transitoria',
        name: 'Fin de obra',
        meaning: 'Indica terminación del tramo en mantenimiento y retorno a condiciones normales.',
        icon: 'end-work',
      },
    ],
  };
}
