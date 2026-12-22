import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { EconomicSnapshot } from '../models/EconomicSnapshot.js';

const CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 horas
let memorySnapshot = null;

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} en ${url}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOfficialTrm() {
  const url =
    'https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=30&$order=vigenciadesde%20DESC';
  const headers = env.socrataAppToken ? { 'X-App-Token': env.socrataAppToken } : {};
  const rows = await fetchJsonWithTimeout(url, { headers });

  if (!Array.isArray(rows) || !rows.length) {
    throw new Error('Respuesta vacía de datos.gov.co TRM');
  }

  // Ordenar de más antigua a más reciente para la gráfica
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

// Indicadores estructurales/referenciales de Colombia (con adaptador listo para BanRep SDMX)
function getNationalIndicatorsReference() {
  return [
    {
      code: 'TPM',
      name: 'Tasa de Política Monetaria',
      value: 'Consultar BanRep',
      numericValue: null,
      unit: '% E.A.',
      period: 'Referencia SDMX',
      source: 'Banco de la República (SDMX)',
      status: 'adapter_ready',
    },
    {
      code: 'UVR',
      name: 'Unidad de Valor Real',
      value: 'Consultar BanRep',
      numericValue: null,
      unit: 'COP',
      period: 'Serie diaria SDMX',
      source: 'Banco de la República (SDMX)',
      status: 'adapter_ready',
    },
    {
      code: 'DTF',
      name: 'DTF (CDT 90 días)',
      value: 'Consultar BanRep',
      numericValue: null,
      unit: '% E.A.',
      period: 'Serie semanal SDMX',
      source: 'Banco de la República (SDMX)',
      status: 'adapter_ready',
    },
    {
      code: 'C14',
      name: 'Comparendo Pico y Placa (C.14)',
      value: '15 SMLDV',
      numericValue: 15,
      unit: 'SMLDV + inmovilización',
      period: 'Código Nacional de Tránsito',
      source: 'Ley 769 / Decreto local',
      status: 'statutory',
    },
  ];
}

async function fetchGlobalCommodities() {
  // Si se configura TWELVE_DATA_API_KEY, se habilita lectura en vivo de Brent/Oro/S&P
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
          code: 'CAFE',
          name: 'Café Arábica / FNC',
          value: 'Configurar fuente FNC',
          numericValue: null,
          unit: 'COP/carga 125kg',
          changePct: null,
          source: 'Federación Nacional de Cafeteros',
          status: 'adapter_ready',
        },
      ];
    } catch {
      // Cae suavemente al estado pendiente
    }
  }

  return [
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
      code: 'CAFE',
      name: 'Café de Colombia',
      value: 'Fuente FNC',
      numericValue: null,
      unit: 'COP/carga 125kg',
      changePct: null,
      source: 'Federación Nacional de Cafeteros',
      status: 'adapter_ready',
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
    {
      code: 'SPX',
      name: 'S&P 500',
      value: 'Requiere API key',
      numericValue: null,
      unit: 'pts',
      changePct: null,
      source: 'TWELVE_DATA_API_KEY (opcional)',
      status: 'needs_key',
    },
  ];
}

export async function getEconomySnapshot({ forceRefresh = false } = {}) {
  const now = Date.now();

  if (!forceRefresh) {
    if (isDbConnected()) {
      const cached = await EconomicSnapshot.findOne({ key: 'latest' }).lean();
      if (cached && now - new Date(cached.fetchedAt).getTime() < CACHE_TTL_MS) {
        return { ...cached, cacheStatus: 'hit-mongo' };
      }
    } else if (memorySnapshot && now - new Date(memorySnapshot.fetchedAt).getTime() < CACHE_TTL_MS) {
      return { ...memorySnapshot, cacheStatus: 'hit-memory' };
    }
  }

  const [trmResult, cryptoResult, globalResult] = await Promise.allSettled([
    fetchOfficialTrm(),
    fetchCrypto(),
    fetchGlobalCommodities(),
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

  let currencies = [];
  try {
    currencies = await fetchCurrencies(trm.value);
  } catch {
    currencies = [];
  }

  const crypto = cryptoResult.status === 'fulfilled' ? cryptoResult.value : [];
  const globalIndicators = globalResult.status === 'fulfilled' ? globalResult.value : [];

  const payload = {
    key: 'latest',
    trm,
    currencies,
    crypto,
    nationalIndicators: getNationalIndicatorsReference(),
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
