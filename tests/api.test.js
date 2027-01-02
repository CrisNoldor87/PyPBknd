import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.ENABLE_CRON = 'false';

const { createApp } = await import('../src/app.js');
const { parseBanrepSdmxSeries } = await import('../src/services/economyService.js');

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health expone versión, caché y estado de economía', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.version, '1.1.0');
  assert.ok('cache' in body);
  assert.ok('economy' in body);
  assert.equal(typeof body.uptimeSeconds, 'number');
});

test('GET /api/cities devuelve las 12 ciudades con Pasto primero y usa caché', async () => {
  const res = await fetch(`${baseUrl}/api/cities`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.count, 12);
  assert.equal(body.cities[0].slug, 'pasto');
  assert.ok(Array.isArray(body.cities[0].todaySummary));
  assert.ok(body.cities[0].todaySummary.length >= 3);
});

test('GET /api/cities/pasto/check valida parámetros con Zod y evalúa placa correctamente', async () => {
  // Sin plate -> 400 por Zod
  const bad = await fetch(`${baseUrl}/api/cities/pasto/check`);
  assert.equal(bad.status, 400);

  // Fecha mal formada -> 400 por Zod
  const badDate = await fetch(`${baseUrl}/api/cities/pasto/check?plate=ABC128&date=29-12-2026`);
  assert.equal(badDate.status, 400);

  // Consulta válida para martes 2026-12-29 en Pasto (restringidos 8 y 9)
  const ok = await fetch(
    `${baseUrl}/api/cities/pasto/check?plate=ABC128&vehicleType=particular&date=2026-12-29`
  );
  assert.equal(ok.status, 200);
  const data = await ok.json();
  assert.equal(data.isRestricted, true);
  assert.equal(data.verdict, 'Restringido');
  assert.deepEqual(data.evaluation.restrictedDigits, [8, 9]);
});

test('POST /api/admin/rules rechaza peticiones sin x-admin-key válido', async () => {
  const res = await fetch(`${baseUrl}/api/admin/rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 401);
});

test('GET /api/holidays/:year valida rango de año y devuelve festivos', async () => {
  const bad = await fetch(`${baseUrl}/api/holidays/1800`);
  assert.equal(bad.status, 400);

  const ok = await fetch(`${baseUrl}/api/holidays/2026`);
  assert.equal(ok.status, 200);
  const data = await ok.json();
  assert.equal(data.holidays.length, 18);
});

test('parseBanrepSdmxSeries extrae correctamente observación SDMX XML', () => {
  const sampleXml = `
    <generic:Series>
      <generic:SeriesKey>
        <generic:Value id="FREQ" value="D"/>
        <generic:Value id="UNIT_MEASURE" value="PA"/>
      </generic:SeriesKey>
      <generic:Obs>
        <generic:ObsDimension value="2026-12-29"/>
        <generic:ObsValue value="12.5"/>
      </generic:Obs>
    </generic:Series>
  `;
  const parsed = parseBanrepSdmxSeries(sampleXml, { FREQ: 'D', UNIT_MEASURE: 'PA' });
  assert.deepEqual(parsed, { period: '2026-12-29', numericValue: 12.5 });
});

test('GET /api/pasto/hub expone eventos del Carnaval 2027, corredores y servicios', async () => {
  const res = await fetch(`${baseUrl}/api/pasto/hub`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.phase, 2);
  assert.equal(data.citySlug, 'pasto');
  assert.ok(data.events.length >= 5);
  assert.ok(data.corridors.length >= 3);
  assert.ok(data.services.length >= 3);
});

test('GET /api/regulations devuelve normatividad 2027, tabla UVB y señales de tránsito', async () => {
  const res = await fetch(`${baseUrl}/api/regulations`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.year, 2027);
  assert.equal(data.uvbCop, 12840);
  assert.equal(data.c14.estimatedCop, 671400);
  assert.ok(data.laws.length >= 4);
  assert.ok(data.signs.length >= 16);
});

test('GET /api/consultations/guides y POST /api/consultations devuelven asesoría normativa y radicado', async () => {
  const guidesRes = await fetch(`${baseUrl}/api/consultations/guides`);
  assert.equal(guidesRes.status, 200);
  const guidesData = await guidesRes.json();
  assert.equal(guidesData.guides.length, 6);

  // Validación 400 si descripción muy corta
  const badRes = await fetch(`${baseUrl}/api/consultations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseType: 'multa_injustificada', description: 'hola' }),
  });
  assert.equal(badRes.status, 400);

  // Consulta válida
  const okRes = await fetch(`${baseUrl}/api/consultations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseType: 'multa_injustificada',
      citySlug: 'pasto',
      description: 'Recibí una fotomulta sin señalización previa ni notificación a tiempo.',
      hasEvidence: true,
      isPhotoDetection: true,
    }),
  });
  assert.equal(okRes.status, 201);
  const report = await okRes.json();
  assert.equal(report.ok, true);
  assert.match(report.ticketCode, /^PYP-2027-/);
  assert.ok(report.guide.legalBasis.length >= 2);
  assert.ok(report.tailoredAlerts.length >= 2);
});

test('POST /api/ads/waitlist registra interés comercial para febrero 2027', async () => {
  const res = await fetch(`${baseUrl}/api/ads/waitlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      businessName: 'Academia ConduPasto CEA',
      category: 'academia_conduccion',
      citySlug: 'pasto',
      contactName: 'Carlos López',
      phoneOrWhatsapp: '3105551234',
      email: 'info@condupasto.co',
    }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.match(data.referenceCode, /^ADV-2027-/);
  assert.equal(data.targetLaunch, 'Febrero 2027');
});

test('GET /api/traffic/pasto y POST /api/traffic/pasto/report devuelven pines de Pasto y aceptan reportes en vivo', async () => {
  const res = await fetch(`${baseUrl}/api/traffic/pasto`);
  assert.equal(res.status, 200);
  const traffic = await res.json();
  assert.equal(traffic.city.slug, 'pasto');
  assert.ok(traffic.incidents.length >= 6);
  assert.ok(traffic.summary.byCategory.obra >= 1);
  assert.ok(traffic.summary.byCategory.trancon >= 1);

  // Coordenada fuera de Pasto -> 400
  const bad = await fetch(`${baseUrl}/api/traffic/pasto/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Trancón prueba',
      category: 'trancon',
      sector: 'Bogotá',
      description: 'Fuera de límites de Pasto',
      lat: 4.711,
      lng: -74.072,
    }),
  });
  assert.equal(bad.status, 400);

  // Reporte válido dentro de San Juan de Pasto
  const ok = await fetch(`${baseUrl}/api/traffic/pasto/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Congestión fuerte en Parque Nariño',
      category: 'trancon',
      severity: 'critico',
      sector: 'Calle 19 con Carrera 25',
      description: 'Fila larga por paso lento en semáforo céntrico.',
      lat: 1.2141,
      lng: -77.2814,
    }),
  });
  assert.equal(ok.status, 201);
  const created = await ok.json();
  assert.equal(created.ok, true);
  assert.match(created.incident.code, /^LIVE-/);
});
