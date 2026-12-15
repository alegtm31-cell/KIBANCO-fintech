import crypto from 'node:crypto';

const BINANCE_ENDPOINTS = [
  'https://api.binance.com',
  'https://api1.binance.com',
  'https://api2.binance.com',
  'https://api3.binance.com',
];

function signQuery(queryString, apiSecret) {
  return crypto
    .createHmac('sha256', apiSecret)
    .update(queryString)
    .digest('hex');
}

async function fetchBinanceSigned(path, method, apiKey, apiSecret) {
  let lastErr = null;
  for (const base of BINANCE_ENDPOINTS) {
    const query = `timestamp=${Date.now()}&recvWindow=10000`;
    const signature = signQuery(query, apiSecret);
    const url = `${base}${path}?${query}&signature=${signature}`;
    const res = await fetch(url, {
      method,
      headers: { 'X-MBX-APIKEY': apiKey },
    });
    if (res.ok) {
      return res.json();
    }
    const text = await res.text();
    lastErr = new Error(`Binance ${res.status}: ${text}`);
    // If 451 on this mirror, try next; for auth errors (400/401) stop immediately
    if (res.status === 400 || res.status === 401) break;
  }
  throw lastErr ?? new Error('No se pudo conectar con Binance.');
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const apiKey = String(body?.apiKey || '').trim();
    const apiSecret = String(body?.apiSecret || '').trim();

    if (!apiKey || !apiSecret) {
      return res
        .status(400)
        .json({ ok: false, error: 'Faltan apiKey o apiSecret de solo lectura.' });
    }

    const spotData = await fetchBinanceSigned(
      '/api/v3/account',
      'GET',
      apiKey,
      apiSecret
    );

    let spotUsdt = 0;
    const assets = [];

    for (const b of spotData.balances || []) {
      const total = parseFloat(b.free || '0') + parseFloat(b.locked || '0');
      if (total > 0.0001) {
        assets.push({
          wallet: 'spot',
          asset: b.asset,
          amount: Number(total.toFixed(4)),
        });
        if (['USDT', 'USDC', 'FDUSD'].includes(b.asset)) {
          spotUsdt += total;
        }
      }
    }

    let fundingUsdt = 0;
    try {
      const fundingData = await fetchBinanceSigned(
        '/sapi/v1/asset/get-funding-asset',
        'POST',
        apiKey,
        apiSecret
      );
      for (const f of fundingData || []) {
        const total =
          parseFloat(f.free || '0') +
          parseFloat(f.locked || '0') +
          parseFloat(f.freeze || '0');
        if (total > 0.0001) {
          assets.push({
            wallet: 'funding',
            asset: f.asset,
            amount: Number(total.toFixed(4)),
          });
          if (['USDT', 'USDC', 'FDUSD'].includes(f.asset)) {
            fundingUsdt += total;
          }
        }
      }
    } catch {
      // Optional funding wallet
    }

    return res.status(200).json({
      ok: true,
      spotUsdt: Number(spotUsdt.toFixed(2)),
      fundingUsdt: Number(fundingUsdt.toFixed(2)),
      totalUsdt: Number((spotUsdt + fundingUsdt).toFixed(2)),
      assets,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Error consultando Binance',
    });
  }
}
