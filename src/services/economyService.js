import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { EconomicSnapshot } from '../models/EconomicSnapshot.js';
import { getBogotaNow, computeC14PenaltyEstimate } from './pypEngine.js';

const CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 horas
const BANREP_SDMX_BASE = 'https://totoro.banrep.gov.co/sdmx/rest/data/BANREP.CIE';

let memorySnapshot = null;

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} en ${url}`);
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const response = await fetchWithTimeout(url, options, timeoutMs);
  return response.json();
}

async function fetchOfficialTrm() {
  const url =
    'https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=30&$order=vigenciadesde%20DESC';
  const headers = env.socrataAppToken ? { 'X-App-Token': env.socrataAppToken } : {};
  const rows = await fetchJsonWithTimeout(url, { headers });

  if (!Array.isArray(rows) || !rows.length) {
    throw new Error('Respuesta vacía de datos.gov.co TRM');
  }

  const parsed = rows
    .map((r) => ({
      date: String(r.vigenciadesde || '').slice(0, 10),
      validTo: String(r.vigenciahasta || '').slice(0, 10),
      value: Number(r.valor),
    }))
    .filter((r) => r.date && Number.isFinite(r.value));

  const latest = parsed[0];
  const previous = parsed[1] || latest;
  const change = Number((latest.value - previous.value).toFixed(2));
  const changePct = previous.value ? Number(((change / previous.value) * 100).toFixed(2)) : 0;

  return {
    value: latest.value,
    previousValue: previous.value,
    change,
    changePct,
    validFrom: latest.date,
    validTo: latest.validTo,
    source: 'Superintendencia Financiera (datos.gov.co · 32sa-8pi3)',
    isLive: true,
    history: [...parsed].reverse().map(({ date, value }) => ({ date, value })),
  };
}

/**
 * Parsea la observación más reciente de una respuesta SDMX GenericData XML del Banco de la República.
 */
export function parseBanrepSdmxSeries(xml, matchFilters = {}) {
  const seriesMatches = xml.matchAll(/<generic:Series>([\s\S]*?)<\/generic:Series>/g);
  for (const match of seriesMatches) {
    const body = match[1];
    const keys = {};
    for (const kv of body.matchAll(/<generic:Value\s+id="([^"]+)"\s+value="([^"]+)"/g)) {
      keys[kv[1]] = kv[2];
    }

    const matchesAll = Object.entries(matchFilters).every(([k, v]) => keys[k] === v);
    if (!matchesAll) continue;

    const period = (body.match(/<generic:ObsDimension[^>]*value="([^"]+)"/) || [])[1] || null;
    const rawVal = (body.match(/<generic:ObsValue[^>]*value="([^"]+)"/) || [])[1] || null;
    const numericValue = rawVal !== null ? Number(rawVal) : null;
    if (Number.isFinite(numericValue)) {
      return { period, numericValue };
    }
  }
  return null;
}

async function fetchBanrepFlow(flowId, filters, customUrl = '') {
  const today = getBogotaNow().dateStr;
  const url =
    customUrl ||
    `${BANREP_SDMX_BASE},${flowId},1.0/all?endPeriod=${today}&lastNObservations=1&detail=dataonly`;
  const response = await fetchWithTimeout(url, {}, 12000);
  const xml = await response.text();
  return parseBanrepSdmxSeries(xml, filters);
}

async function fetchNationalIndicators() {
  const c14 = computeC14PenaltyEstimate();

  const [tpmRes, uvrRes, dtfRes] = await Promise.allSettled([
    fetchBanrepFlow('DF_TPM', { FREQ: 'D', UNIT_MEASURE: 'PA' }, env.banrepTpmUrl),
    fetchBanrepFlow('DF_UVR', { FREQ: 'D', UNIT_MEASURE: 'CRVU' }, env.banrepUvrUrl),
    fetchBanrepFlow('DF_DTF', { FREQ: 'D', UNIT_MEASURE: 'PA' }, env.banrepDtfUrl),
  ]);

  const tpm = tpmRes.status === 'fulfilled' ? tpmRes.value : null;
  const uvr = uvrRes.status === 'fulfilled' ? uvrRes.value : null;
  const dtf = dtfRes.status === 'fulfilled' ? dtfRes.value : null;

  return [
    {
      code: 'TPM',
      name: 'Tasa de Política Monetaria',
      value: tpm ? `${tpm.numericValue.toFixed(2)}% E.A.` : 'No disponible',
      numericValue: tpm ? tpm.numericValue : null,
      unit: '% E.A.',
      period: tpm?.period || 'BanRep SDMX',
      source: 'Banco de la República (SDMX)',
      status: tpm ? 'live' : 'unavailable',
    },
    {
      code: 'UVR',
      name: 'Unidad de Valor Real',
      value: uvr ? `$${uvr.numericValue.toFixed(4)}` : 'No disponible',
      numericValue: uvr ? uvr.numericValue : null,
      unit: 'COP',
      period: uvr?.period || 'BanRep SDMX',
      source: 'Banco de la República (SDMX)',
      status: uvr ? 'live' : 'unavailable',
    },
    {
      code: 'DTF',
      name: 'DTF (CDT 90 días)',
      value: dtf ? `${dtf.numericValue.toFixed(2)}% E.A.` : 'No disponible',
      numericValue: dtf ? dtf.numericValue : null,
      unit: '% E.A.',
      period: dtf?.period || 'BanRep SDMX',
      source: 'Banco de la República (SDMX)',
      status: dtf ? 'live' : 'unavailable',
    },
    {
      code: 'C14',
      name: 'Comparendo Pico y Placa (C.14)',
      value: `$${c14.estimatedCop.toLocaleString('es-CO')}`,
      numericValue: c14.estimatedCop,
      unit: `${c14.uvbCount} UVB + inmovilización`,
      period: 'Tarifa 2027 (Res. 3087)',
      source: `Código Nacional de Tránsito · UVB $${c14.uvbCop.toLocaleString('es-CO')}`,
      status: 'statutory',
    },
  ];
}

async function fetchCurrencies(trmValue) {
  const data = await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD');
  const rates = data?.rates || {};
  const usdToCop = trmValue || rates.COP || 0;

  const list = [
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'Libra Esterlina', symbol: '£' },
    { code: 'BRL', name: 'Real Brasileño', symbol: 'R$' },
    { code: 'MXN', name: 'Peso Mexicano', symbol: '$' },
  ];

  return list.map((item) => {
    const ratePerUsd = rates[item.code];
    const valueInCop =
      ratePerUsd && usdToCop ? Number((usdToCop / ratePerUsd).toFixed(2)) : null;
    return {
      ...item,
      valueInCop,
      source: 'ExchangeRate Open API',
      isLive: Boolean(valueInCop),
    };
  });
}

async function fetchCrypto() {
  const url =
    'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true';
  const data = await fetchJsonWithTimeout(url);

  return [
    {
      symbol: 'BTC',
      name: 'Bitcoin',
      valueUsd: data?.bitcoin?.usd ?? null,
      change24hPct:
        data?.bitcoin?.usd_24h_change !== undefined
          ? Number(data.bitcoin.usd_24h_change.toFixed(2))
          : null,
      source: 'CoinGecko',
      isLive: Boolean(data?.bitcoin?.usd),
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      valueUsd: data?.ethereum?.usd ?? null,
      change24hPct:
        data?.ethereum?.usd_24h_change !== undefined
          ? Number(data.ethereum.usd_24h_change.toFixed(2))
          : null,
      source: 'CoinGecko',
      isLive: Boolean(data?.ethereum?.usd),
    },
  ];
}

async function fetchGlobalCommodities() {
  if (env.twelveDataApiKey) {
    try {
      const url = `https://api.twelvedata.com/quote?symbol=BZ=F,XAU/USD,SPX&apikey=${env.twelveDataApiKey}`;
      const data = await fetchJsonWithTimeout(url);
      return [
        {
          code: 'BRENT',
          name: 'Petróleo Brent',
          value: data?.['BZ=F']?.close ? `US$ ${Number(data['BZ=F'].close).toFixed(2)}` : 'Sin dato',
          numericValue: data?.['BZ=F']?.close ? Number(data['BZ=F'].close) : null,
          unit: 'USD/barril',
          changePct: data?.['BZ=F']?.percent_change ? Number(data['BZ=F'].percent_change) : null,
          source: 'Twelve Data',
          status: 'live',
        },
        {
          code: 'GOLD',
          name: 'Oro Spot',
          value: data?.['XAU/USD']?.close
            ? `US$ ${Number(data['XAU/USD'].close).toFixed(2)}`
            : 'Sin dato',
          numericValue: data?.['XAU/USD']?.close ? Number(data['XAU/USD'].close) : null,
          unit: 'USD/oz',
          changePct: data?.['XAU/USD']?.percent_change
            ? Number(data['XAU/USD'].percent_change)
            : null,
          source: 'Twelve Data',
          status: 'live',
        },
        {
          code: 'SPX',
          name: 'S&P 500',
          value: data?.SPX?.close ? Number(data.SPX.close).toFixed(2) : 'Sin dato',
          numericValue: data?.SPX?.close ? Number(data.SPX.close) : null,
          unit: 'pts',
          changePct: data?.SPX?.percent_change ? Number(data.SPX.percent_change) : null,
          source: 'Twelve Data',
          status: 'live',
        },
        {
          code: 'SMMLV',
          name: 'Salario Mínimo 2027',
          value: `$${env.smmlvCop.toLocaleString('es-CO')}`,
          numericValue: env.smmlvCop,
          unit: 'COP/mes',
          changePct: null,
          source: `Aux. transporte $${env.transportAidCop.toLocaleString('es-CO')}`,
          status: 'statutory',
        },
      ];
    } catch {
      // Cae suavemente al bloque de respaldo
    }
  }

  return [
    {
      code: 'SMMLV',
      name: 'Salario Mínimo 2027',
      value: `$${env.smmlvCop.toLocaleString('es-CO')}`,
      numericValue: env.smmlvCop,
      unit: 'COP/mes',
      changePct: null,
      source: `Aux. transporte $${env.transportAidCop.toLocaleString('es-CO')}`,
      status: 'statutory',
    },
    {
      code: 'UVB',
      name: 'Unidad de Valor Básico 2027',
      value: `$${env.uvbCop.toLocaleString('es-CO')}`,
      numericValue: env.uvbCop,
      unit: 'COP (base multas)',
      changePct: null,
      source: 'MinHacienda · Resolución 3087',
      status: 'statutory',
    },
    {
      code: 'BRENT',
      name: 'Petróleo Brent',
      value: 'Requiere API key',
      numericValue: null,
      unit: 'USD/barril',
      changePct: null,
      source: 'TWELVE_DATA_API_KEY (opcional)',
      status: 'needs_key',
    },
    {
      code: 'GOLD',
      name: 'Oro Spot',
      value: 'Requiere API key',
      numericValue: null,
      unit: 'USD/oz',
      changePct: null,
      source: 'TWELVE_DATA_API_KEY (opcional)',
      status: 'needs_key',
    },
  ];
}

export function getEconomyFreshness() {
  if (!memorySnapshot) {
    return { warm: false, trmLive: false, trmValidFrom: null, fetchedAt: null };
  }
  return {
    warm: true,
    trmLive: Boolean(memorySnapshot.trm?.isLive),
    trmValidFrom: memorySnapshot.trm?.validFrom || null,
    fetchedAt: memorySnapshot.fetchedAt,
  };
}

export async function getEconomySnapshot({ forceRefresh = false } = {}) {
  const now = Date.now();

  if (!forceRefresh) {
    if (isDbConnected()) {
      const cached = await EconomicSnapshot.findOne({ key: 'latest' }).lean();
      if (cached && now - new Date(cached.fetchedAt).getTime() < CACHE_TTL_MS) {
        memorySnapshot = cached;
        return { ...cached, cacheStatus: 'hit-mongo' };
      }
    } else if (memorySnapshot && now - new Date(memorySnapshot.fetchedAt).getTime() < CACHE_TTL_MS) {
      return { ...memorySnapshot, cacheStatus: 'hit-memory' };
    }
  }

  const [trmResult, cryptoResult, globalResult, nationalResult] = await Promise.allSettled([
    fetchOfficialTrm(),
    fetchCrypto(),
    fetchGlobalCommodities(),
    fetchNationalIndicators(),
  ]);

  const trm =
    trmResult.status === 'fulfilled'
      ? trmResult.value
      : {
          value: null,
          previousValue: null,
          change: 0,
          changePct: 0,
          validFrom: null,
          validTo: null,
          source: 'Superintendencia Financiera (datos.gov.co)',
          isLive: false,
          history: [],
          error: trmResult.reason?.message,
        };

  let currencies;
  try {
    currencies = await fetchCurrencies(trm.value);
  } catch {
    currencies = [];
  }

  const crypto = cryptoResult.status === 'fulfilled' ? cryptoResult.value : [];
  const globalIndicators = globalResult.status === 'fulfilled' ? globalResult.value : [];
  const nationalIndicators = nationalResult.status === 'fulfilled' ? nationalResult.value : [];

  const payload = {
    key: 'latest',
    trm,
    currencies,
    crypto,
    nationalIndicators,
    globalIndicators,
    fetchedAt: new Date(),
  };

  memorySnapshot = payload;

  if (isDbConnected()) {
    await EconomicSnapshot.findOneAndUpdate(
      { key: 'latest' },
      { $set: payload },
      { upsert: true, new: true }
    );
  }

  return { ...payload, cacheStatus: 'live' };
}
