import crypto from 'node:crypto';
import { isDbConnected } from '../config/db.js';
import { Consultation } from '../models/Consultation.js';
import { AdWaitlist } from '../models/AdWaitlist.js';
import { computeC14PenaltyEstimate } from './pypEngine.js';

export const CONSULTATION_GUIDES = [
  {
    id: 'accidente_solo_danos',
    title: 'Accidente de solo daños (choque simple)',
    shortLabel: 'Choque simple',
    severity: 'media',
    legalBasis: [
      'Ley 2251 de 2022 (Art. 16): obligación de retirar los vehículos inmediatamente en choques simples tras tomar evidencia.',
      'Ley 769 de 2002 (Art. 143 modificado): la prueba recaudada por los conductores reemplaza el informe de tránsito para aseguradoras.',
      'Ley 2161 de 2021: conciliación directa o reporte a aseguradoras sin esperar agente de tránsito.',
    ],
    immediateSteps: [
      'Enciende estacionarias y verifica que no haya ninguna persona herida.',
      'Toma fotos y video claros (panorámica de la vía, posición de vehículos, placas, daños y señales cercanas).',
      'Retira los vehículos de la calzada de inmediato para evitar comparendo adicional por obstrucción.',
      'Intercambia datos con el otro conductor (licencia, SOAT, póliza todo riesgo, teléfono) y reporta a tu aseguradora.',
      'Si no hay acuerdo directo, solicita conciliación en centro autorizado o Cámara de Comercio con tu material probatorio.',
    ],
    deadlines: [
      'Retiro de vehículos: inmediato tras tomar evidencia (negarse genera comparendo y posible inmovilización).',
      'Aviso a aseguradora: dentro de los 3 días siguientes al siniestro (Código de Comercio art. 1075).',
    ],
    avoid: [
      'No bloquear la vía esperando a Tránsito cuando solo hay daños materiales.',
      'No firmar pagarés en blanco ni admitir responsabilidad penal/civil bajo presión en el sitio.',
    ],
  },
  {
    id: 'accidente_lesionados',
    title: 'Accidente con personas lesionadas',
    shortLabel: 'Con lesionados',
    severity: 'alta',
    legalBasis: [
      'Ley 769 de 2002 (Arts. 144–149): obligación de levantar Informe Policial de Accidente de Tránsito (IPAT).',
      'Decreto 780 de 2016: el SOAT cubre atención médica inmediata a toda víctima sin discutir quién tuvo la culpa.',
      'Código Penal (Arts. 109 y 120): lesiones personales u homicidio culposo en accidente de tránsito.',
    ],
    immediateSteps: [
      'Llama de inmediato al 123 (ambulancia y Policía de Tránsito) y señaliza la zona con triángulos.',
      'No muevas a los heridos (salvo peligro inminente de incendio) ni alteres la posición de los vehículos.',
      'Entrega los datos del SOAT al personal médico; ninguna clínica puede negar atención de urgencias.',
      'Solicita copia o número de radicado del IPAT y guarda datos de testigos presenciales.',
      'Notifica a tu aseguradora y busca asesoría jurídica especializada antes de rendir entrevistas formales.',
    ],
    deadlines: [
      'Atención SOAT: inmediata; reclamaciones de víctimas hasta 1 año.',
      'Audiencia de conciliación preprocesal (lesiones culposas): puede extinguir la acción penal si hay reparación integral.',
    ],
    avoid: [
      'Nunca abandonar el lugar del accidente (constituye agravante penal y administrativa).',
      'No negarte a la prueba de alcoholemia requerida por la autoridad (acarrea suspensión de licencia y multa máxima).',
    ],
  },
  {
    id: 'multa_injustificada',
    title: 'Multa o fotodetección injustificada',
    shortLabel: 'Multa injusta',
    severity: 'media',
    legalBasis: [
      'Ley 769 de 2002 (Art. 136): derecho a rechazar el comparendo y solicitar audiencia pública ante inspector de tránsito.',
      'Ley 2050 de 2020: plazos especiales para fotodetección (11 días hábiles para audiencia o 50% de descuento).',
      'Sentencia C-038 de 2020 (Corte Constitucional): en fotomultas debe identificarse al conductor; la solidaridad automática del propietario es inexequible.',
    ],
    immediateSteps: [
      'Verifica en SIMIT y en el portal de la Secretaría de Movilidad la fecha real de notificación y la evidencia fotográfica.',
      'Revisa si existe indebida notificación (envío fuera de los 3 días hábiles a validación sin agotar dirección RUNT) o falta de señalización de cámara.',
      'Evalúa costo-beneficio: si tienes pruebas sólidas, agenda audiencia pública; si no, aprovecha el descuento del 50% con curso pedagógico.',
      'Radica derecho de petición solicitando copia de la guía de envío, calibración del equipo y autorización del Ministerio de Transporte.',
    ],
    deadlines: [
      'Comparendo en vía: 5 días hábiles para solicitar audiencia o pagar con 50% de descuento (días 6–20: 25%).',
      'Fotodetección (Ley 2050): 11 días hábiles desde notificación para audiencia o 50% (días 12–26: 25%).',
    ],
    avoid: [
      'No pagar el comparendo si piensas impugnarlo (el pago equivale a aceptación de la infracción).',
      'No dejar vencer el plazo de audiencia: tras vencerse, el organismo puede emitir resolución sancionatoria en firme.',
    ],
  },
  {
    id: 'pelea_al_volante',
    title: 'Pelea al volante / agresión o intolerancia vial',
    shortLabel: 'Pelea al volante',
    severity: 'alta',
    legalBasis: [
      'Ley 1801 de 2016 (Código Nacional de Seguridad y Convivencia, Art. 27): sanciona riñas, amenazas y agresiones en espacio público.',
      'Código Penal (Arts. 111 y 265): delitos de lesiones personales y daño en bien ajeno (golpear carro, romper espejos/vidrios).',
      'Ley 769 de 2002 (Art. 131 D.07): maniobras altamente peligrosas o persecución temeraria.',
    ],
    immediateSteps: [
      'Mantén las puertas con seguro y los vidrios arriba; no desciendas del vehículo a confrontar.',
      'Registra en video o dicta en voz alta la placa, características del vehículo agresor y ubicación exacta.',
      'Llama al 123 o dirígete al CAI / estación de Policía más cercana si el otro conductor te persigue.',
      'Si hubo agresión física o daños a tu vehículo, denuncia ante la Fiscalía (URI / plataforma ¡ADenunciar!) y solicita valoración en Medicina Legal si hay golpes.',
    ],
    deadlines: [
      'Valoración de lesiones en Medicina Legal: idealmente dentro de las primeras 24 horas.',
      'Querella por lesiones leves o daño en bien ajeno: hasta 6 meses desde los hechos (CPP art. 73).',
    ],
    avoid: [
      'No responder con insultos, frenazos bruscos ni persecuciones: podrías pasar de víctima a investigado.',
      'No difundir datos personales privados en redes antes de radicar la denuncia formal.',
    ],
  },
  {
    id: 'inmovilizacion_patios',
    title: 'Inmovilización irregular o problemas en patios',
    shortLabel: 'Patios / Grúa',
    severity: 'media',
    legalBasis: [
      'Ley 769 de 2002 (Art. 125): la inmovilización cesa si la causa se subsana en el sitio dentro de los 60 minutos (cuando la norma lo permita).',
      'Resolución 3027 de 2010: obligación de levantar inventario detallado del estado del vehículo antes de subirlo a la grúa.',
      'Derecho administrativo: prohibición de exigir paz y salvo de multas antiguas para entregar el vehículo (Circular MinTransporte / fallos de tutela).',
    ],
    immediateSteps: [
      'Graba el procedimiento con respeto: es tu derecho legal grabar a funcionarios públicos en vía pública.',
      'Verifica si la infracción permite subsanación en sitio (ej. falta de luces o SOAT expedido al instante en ciertos casos; Pico y Placa C.14 sí contempla inmovilización).',
      'Exige y firma (con observaciones si hay golpes) el inventario físico completo antes de que la grúa mueva el vehículo.',
      'Para retirar de patios solo debes acreditar propiedad/documentos al día y pagar grúa + patios; no pueden obligarte a pagar comparendos sin fallo en firme.',
    ],
    deadlines: [
      'Subsanación en vía (cuando aplica): máximo 60 minutos desde la orden de comparendo.',
      'Retiro de patios: cada día calendario suma tarifa adicional de parqueadero.',
    ],
    avoid: [
      'No oponer resistencia física ni insultar al agente (puede derivar en comparendo adicional o violencia contra servidor público).',
      'No recibir el vehículo en patios sin revisar rayones, espejos y pertenencias frente al inventario.',
    ],
  },
  {
    id: 'otro_impase',
    title: 'Otro impase, cobro coactivo o demanda de tránsito',
    shortLabel: 'Otros / Demandas',
    severity: 'baja',
    legalBasis: [
      'Ley 769 de 2002 (Art. 159): prescripción de comparendos a los 3 años (interrumpida solo si notifican mandamiento de pago a tiempo).',
      'Ley 1437 de 2011 (CPACA): derecho de petición (15 días hábiles de respuesta) y revocatoria directa de actos administrativos.',
      'Constitución Política (Art. 23 y Art. 86): derecho de petición y acción de tutela ante vulneración al debido proceso.',
    ],
    immediateSteps: [
      'Descarga tu estado de cuenta oficial en SIMIT y el historial de resoluciones en la Secretaría de Movilidad.',
      'Si tienes comparendos con más de 3 años sin mandamiento de pago notificado (o más de 3 años desde el mandamiento sin cobro efectivo), radica solicitud de prescripción.',
      'Ante embargos bancarios por cobros coactivos, solicita copia del expediente coactivo por derecho de petición para revisar indebida notificación.',
      'Guarda todos los radicados y respuestas; si no contestan en 15 días hábiles, procede tutela por derecho de petición.',
    ],
    deadlines: [
      'Respuesta a derecho de petición: 15 días hábiles (10 días hábiles si solicitas documentos).',
      'Prescripción general de comparendos: 3 años contados desde la ocurrencia del hecho.',
    ],
    avoid: [
      'No firmar acuerdos de pago sobre multas ya prescritas (reconocer la deuda puede renunciar a la prescripción).',
      'No entregar dinero a tramitadores informales que prometen "borrar" multas del SIMIT.',
    ],
  },
];

function generateCode(prefix) {
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-2027-${suffix}`;
}

export function getConsultationCatalog() {
  const c14 = computeC14PenaltyEstimate();
  return {
    year: 2027,
    c14Reference: c14,
    disclaimer:
      'Orientación informativa basada en la normatividad de tránsito vigente en Colombia (2027). No reemplaza la representación de un abogado en procesos judiciales.',
    guides: CONSULTATION_GUIDES,
  };
}

export async function createConsultationReport(payload) {
  const guide =
    CONSULTATION_GUIDES.find((g) => g.id === payload.caseType) || CONSULTATION_GUIDES[0];

  const ticketCode = generateCode('PYP');
  const tailoredAlerts = [];

  if (payload.hasInjuries && payload.caseType !== 'accidente_lesionados') {
    tailoredAlerts.push(
      'Marcaste que hay personas lesionadas: prioriza atención médica inmediata al 123 con cargo al SOAT y solicita levantamiento del IPAT por Policía de Tránsito.'
    );
  }
  if (payload.isPhotoDetection) {
    tailoredAlerts.push(
      'Caso de fotodetección (Ley 2050): cuentas con 11 días hábiles desde la notificación para audiencia pública o descuento del 50%, y aplica la Sentencia C-038 de 2020 sobre plena identificación del conductor.'
    );
  }
  if (payload.hasEvidence) {
    tailoredAlerts.push(
      'Cuentas con fotos o video: respalda los archivos originales con fecha/hora y metadatos intactos; son prueba clave ante aseguradora, inspector o Fiscalía.'
    );
  } else {
    tailoredAlerts.push(
      'Si aún puedes recopilar evidencia, busca cámaras de seguridad cercanas, testigos o copia del expediente en la Secretaría de Movilidad mediante derecho de petición.'
    );
  }

  let persisted = false;
  if (isDbConnected()) {
    await Consultation.create({
      ticketCode,
      caseType: payload.caseType,
      citySlug: payload.citySlug || 'pasto',
      description: payload.description,
      hasEvidence: Boolean(payload.hasEvidence),
      hasInjuries: Boolean(payload.hasInjuries),
      isPhotoDetection: Boolean(payload.isPhotoDetection),
      contactName: payload.contactName || '',
      contactEmail: payload.contactEmail || '',
    });
    persisted = true;
  }

  return {
    ok: true,
    ticketCode,
    persisted,
    createdAt: new Date().toISOString(),
    citySlug: payload.citySlug || 'pasto',
    guide,
    tailoredAlerts,
    c14Reference: computeC14PenaltyEstimate(),
    disclaimer:
      'Esta guía orientativa se basa en la legislación colombiana vigente (2027). Para demandas, audiencias complejas o procesos penales, consulta con un abogado especialista en derecho de tránsito.',
  };
}

export async function registerAdWaitlist(payload) {
  const referenceCode = generateCode('ADV');
  let persisted = false;

  if (isDbConnected()) {
    await AdWaitlist.create({
      referenceCode,
      businessName: payload.businessName,
      category: payload.category,
      citySlug: payload.citySlug || 'pasto',
      contactName: payload.contactName,
      phoneOrWhatsapp: payload.phoneOrWhatsapp,
      email: payload.email || '',
      notes: payload.notes || '',
      targetLaunch: '2027-02',
    });
    persisted = true;
  }

  return {
    ok: true,
    referenceCode,
    persisted,
    targetLaunch: 'Febrero 2027',
    message: `Registro confirmado para ${payload.businessName}. Te contactaremos antes del lanzamiento de espacios publicitarios en febrero de 2027.`,
  };
}
