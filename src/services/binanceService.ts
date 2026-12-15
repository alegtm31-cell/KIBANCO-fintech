export interface BinanceSyncAsset {
  wallet: 'spot' | 'funding';
  asset: string;
  amount: number;
}

export interface BinanceSyncResult {
  spotUsdt: number;
  fundingUsdt: number;
  totalUsdt: number;
  assets: BinanceSyncAsset[];
  syncedAt: string;
}

export async function fetchBinanceReadOnlyBalances(params: {
  proxyUrl: string;
  apiKey: string;
  apiSecret: string;
}): Promise<BinanceSyncResult> {
  const cleanUrl = params.proxyUrl.trim().replace(/\/+$/, '');
  if (!cleanUrl) {
    throw new Error('Ingresa la URL de tu Cloudflare Worker (proxy gratuito).');
  }
  if (!params.apiKey.trim() || !params.apiSecret.trim()) {
    throw new Error('Ingresa tu API Key y Secret de solo lectura de Binance.');
  }

  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: params.apiKey.trim(),
      apiSecret: params.apiSecret.trim(),
    }),
  });

  const data = (await res.json().catch(() => null)) as
    | ({ ok?: boolean; error?: string } & Partial<BinanceSyncResult>)
    | null;

  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.error ||
        `No se pudo conectar con Binance (HTTP ${res.status}). Verifica tus claves y la URL del Worker.`
    );
  }

  return {
    spotUsdt: Number(data.spotUsdt ?? 0),
    fundingUsdt: Number(data.fundingUsdt ?? 0),
    totalUsdt: Number(data.totalUsdt ?? 0),
    assets: Array.isArray(data.assets) ? data.assets : [],
    syncedAt: data.syncedAt ?? new Date().toISOString(),
  };
}

export const CLOUDFLARE_WORKER_SNIPPET = `const BINANCE_API_BASE = 'https://api.binance.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

async function sign(qs, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(qs));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function callBinance(path, method, apiKey, apiSecret) {
  const qs = 'timestamp=' + Date.now() + '&recvWindow=10000';
  const sig = await sign(qs, apiSecret);
  const r = await fetch(BINANCE_API_BASE + path + '?' + qs + '&signature=' + sig, {
    method,
    headers: { 'X-MBX-APIKEY': apiKey },
  });
  if (!r.ok) throw new Error('Binance ' + r.status + ': ' + (await r.text()));
  return r.json();
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      const { apiKey, apiSecret } = await request.json();
      const spot = await callBinance('/api/v3/account', 'GET', apiKey, apiSecret);
      let spotUsdt = 0, fundingUsdt = 0;
      const assets = [];
      for (const b of spot.balances || []) {
        const t = parseFloat(b.free) + parseFloat(b.locked);
        if (t > 0.0001) {
          assets.push({ wallet: 'spot', asset: b.asset, amount: Number(t.toFixed(4)) });
          if (['USDT', 'USDC', 'FDUSD'].includes(b.asset)) spotUsdt += t;
        }
      }
      try {
        const fund = await callBinance('/sapi/v1/asset/get-funding-asset', 'POST', apiKey, apiSecret);
        for (const f of fund || []) {
          const t = parseFloat(f.free) + parseFloat(f.locked) + parseFloat(f.freeze || '0');
          if (t > 0.0001) {
            assets.push({ wallet: 'funding', asset: f.asset, amount: Number(t.toFixed(4)) });
            if (['USDT', 'USDC', 'FDUSD'].includes(f.asset)) fundingUsdt += t;
          }
        }
      } catch {}
      return new Response(JSON.stringify({
        ok: true,
        spotUsdt: Number(spotUsdt.toFixed(2)),
        fundingUsdt: Number(fundingUsdt.toFixed(2)),
        totalUsdt: Number((spotUsdt + fundingUsdt).toFixed(2)),
        assets,
        syncedAt: new Date().toISOString(),
      }), { headers: { ...CORS, 'Content-Type': 'application/json' } });
    } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), {
        status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }
  },
};`;

export function buildPrefilledGmailScript(params: {
  projectId: string;
  userUid: string;
}): string {
  const uid = params.userUid || 'PEGA_AQUI_TU_USER_UID';
  const pid = params.projectId || 'kibanco';
  return `// Kibanco — Sincronización Automática de Gmail (Cashea + Bancos VE)
// Pega este código en https://script.google.com y crea un activador cada 5 minutos.
var FIREBASE_PROJECT_ID = '${pid}';
var KIBANCO_USER_UID = '${uid}';
var PROCESSED_LABEL_NAME = 'Kibanco-Procesado';

function syncKibancoEmails() {
  var label = GmailApp.getUserLabelByName(PROCESSED_LABEL_NAME) || GmailApp.createLabel(PROCESSED_LABEL_NAME);
  var query = '(from:cashea OR from:bnc OR from:banvenez OR from:mercantilbanco OR from:banesco OR subject:"Pago Móvil" OR subject:"Cashea") -label:' + PROCESSED_LABEL_NAME + ' newer_than:7d';
  var threads = GmailApp.search(query, 0, 15);
  for (var i = 0; i < threads.length; i++) {
    var msgs = threads[i].getMessages();
    for (var j = 0; j < msgs.length; j++) {
      var text = (msgs[j].getSubject() || '') + ' ' + (msgs[j].getPlainBody() || '');
      var parsed = parseKibancoEmail(text, msgs[j].getDate());
      if (parsed) sendToKibancoInbox(parsed);
    }
    threads[i].addLabel(label);
  }
}

function parseKibancoEmail(text, dateObj) {
  var upper = text.toUpperCase();
  var bank = upper.indexOf('CASHEA') !== -1 ? 'Cashea' : upper.indexOf('BNC') !== -1 ? 'BNC' : upper.indexOf('BDV') !== -1 || upper.indexOf('VENEZUELA') !== -1 ? 'BDV' : upper.indexOf('MERCANTIL') !== -1 ? 'Mercantil' : upper.indexOf('BANESCO') !== -1 ? 'Banesco' : 'Banco';
  var type = /(RECIBISTE|CREDITO|CRÉDITO|ABONO|DEPOSITO|INGRESO)/i.test(text) ? 'income' : 'expense';
  var m = text.match(/(?:BS\\.?|VES)\\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})|[0-9]+(?:[.,][0-9]{1,2})?)/i) || (bank === 'Cashea' ? text.match(/(?:\\$|USD)\\s*([0-9]+(?:[.,][0-9]{1,2})?)/i) : null);
  if (!m) return null;
  var s = String(m[1]).trim();
  s = (s.indexOf(',') !== -1 && s.indexOf('.') !== -1) ? (s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\\./g, '').replace(',', '.') : s.replace(/,/g, '')) : s.replace(',', '.');
  var amount = parseFloat(s) || 0;
  if (amount <= 0) return null;
  var ref = (text.match(/(?:REF\\.?|REFERENCIA|ORDEN)\\s*[:#-]?\\s*([A-Z0-9]{4,18})/i) || [])[1] || 'MAIL-' + String(dateObj.getTime()).slice(-6);
  return { bank: bank, type: type, amount: amount, reference: ref, rawText: text.replace(/\\s+/g, ' ').trim().slice(0, 260), date: dateObj.toISOString() };
}

function sendToKibancoInbox(item) {
  var url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT_ID + '/databases/(default)/documents/users/' + KIBANCO_USER_UID + '/bank_inbox';
  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      fields: {
        bank: { stringValue: item.bank },
        type: { stringValue: item.type },
        amount: { doubleValue: item.amount },
        reference: { stringValue: item.reference },
        rawText: { stringValue: item.rawText },
        processed: { booleanValue: false },
        date: { stringValue: item.date },
      },
    }),
    muteHttpExceptions: true,
  });
}`;
}
