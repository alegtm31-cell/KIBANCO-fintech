/**
 * Kibanco — Binance Read-Only Proxy (Cloudflare Worker, Coste $0.00)
 *
 * Cómo desplegar en 60 segundos:
 * 1. Entra a https://dash.cloudflare.com -> Workers & Pages -> Create Worker.
 * 2. Pega este código completo y haz clic en "Deploy".
 * 3. Copia la URL de tu Worker (ej. https://kibanco-binance.tu-usuario.workers.dev)
 *    y pégala en Kibanco -> Herramientas -> Conectar Binance & Gmail.
 *
 * Seguridad:
 * - No almacena claves ni datos; solo firma la petición HMAC-SHA256 al vuelo.
 * - Usa únicamente una API Key de Binance con permiso "Enable Reading" (SIN retiros ni trading).
 */

const BINANCE_API_BASE = 'https://api.binance.com';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

async function signQuery(queryString, apiSecret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(apiSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(queryString)
  );
  return Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function fetchBinanceSigned(path, method, apiKey, apiSecret) {
  const timestamp = Date.now();
  const query = `timestamp=${timestamp}&recvWindow=10000`;
  const signature = await signQuery(query, apiSecret);
  const url = `${BINANCE_API_BASE}${path}?${query}&signature=${signature}`;

  const res = await fetch(url, {
    method,
    headers: {
      'X-MBX-APIKEY': apiKey,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Binance ${res.status}: ${errText}`);
  }
  return res.json();
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Use POST with { apiKey, apiSecret }' }),
        {
          status: 405,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    try {
      const body = await request.json();
      const apiKey = String(body?.apiKey || '').trim();
      const apiSecret = String(body?.apiSecret || '').trim();

      if (!apiKey || !apiSecret) {
        return new Response(
          JSON.stringify({ error: 'Faltan apiKey o apiSecret de solo lectura.' }),
          {
            status: 400,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          }
        );
      }

      // 1. Spot Wallet balances
      const spotData = await fetchBinanceSigned(
        '/api/v3/account',
        'GET',
        apiKey,
        apiSecret
      );

      let spotUsdt = 0;
      const nonZeroAssets = [];

      for (const b of spotData.balances || []) {
        const total = parseFloat(b.free || '0') + parseFloat(b.locked || '0');
        if (total > 0.0001) {
          nonZeroAssets.push({
            wallet: 'spot',
            asset: b.asset,
            amount: Number(total.toFixed(4)),
          });
          if (b.asset === 'USDT' || b.asset === 'USDC' || b.asset === 'FDUSD') {
            spotUsdt += total;
          }
        }
      }

      // 2. Funding Wallet balances (P2P / Pay)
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
            nonZeroAssets.push({
              wallet: 'funding',
              asset: f.asset,
              amount: Number(total.toFixed(4)),
            });
            if (f.asset === 'USDT' || f.asset === 'USDC' || f.asset === 'FDUSD') {
              fundingUsdt += total;
            }
          }
        }
      } catch {
        // Funding endpoint is optional if account has no funding wallet enabled
      }

      const totalUsdt = Number((spotUsdt + fundingUsdt).toFixed(2));

      return new Response(
        JSON.stringify({
          ok: true,
          spotUsdt: Number(spotUsdt.toFixed(2)),
          fundingUsdt: Number(fundingUsdt.toFixed(2)),
          totalUsdt,
          assets: nonZeroAssets,
          syncedAt: new Date().toISOString(),
        }),
        {
          status: 200,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: err instanceof Error ? err.message : 'Error consultando Binance',
        }),
        {
          status: 500,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }
  },
};
