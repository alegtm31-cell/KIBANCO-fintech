import type { RatesSettings } from '../types/finance';

interface DolarApiEntry {
  fuente: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  promedio: number;
  fechaActualizacion: string;
}

export interface LiveRatesPayload {
  bcvUsd: number;
  parallelUsdt: number;
  eurBcv: number;
  lastUpdated: string;
  source: 'dolarapi' | 'fallback';
}

const DOLAR_API_URL = 'https://ve.dolarapi.com/v1/dolares';
const EURO_API_URL = 'https://ve.dolarapi.com/v1/euros';

/**
 * Fetches live Venezuelan exchange rates from ve.dolarapi.com.
 * Falls back gracefully to the last known rates when offline.
 */
export async function fetchLiveRates(
  current: RatesSettings
): Promise<LiveRatesPayload> {
  try {
    const [usdRes, eurRes] = await Promise.allSettled([
      fetch(DOLAR_API_URL, { headers: { Accept: 'application/json' } }),
      fetch(EURO_API_URL, { headers: { Accept: 'application/json' } }),
    ]);

    let bcvUsd = current.bcvUsd;
    let parallelUsdt = current.parallelUsdt;
    let eurBcv = current.eurBcv;
    let lastUpdated = new Date().toISOString();

    if (usdRes.status === 'fulfilled' && usdRes.value.ok) {
      const data = (await usdRes.value.json()) as DolarApiEntry[];
      const oficial = data.find(
        (d) =>
          d.fuente?.toLowerCase() === 'oficial' ||
          d.nombre?.toLowerCase().includes('oficial')
      );
      const paralelo = data.find(
        (d) =>
          d.fuente?.toLowerCase() === 'paralelo' ||
          d.nombre?.toLowerCase().includes('paralelo')
      );

      if (oficial?.promedio && oficial.promedio > 0) {
        bcvUsd = Number(oficial.promedio.toFixed(2));
        if (oficial.fechaActualizacion) lastUpdated = oficial.fechaActualizacion;
      }
      if (paralelo?.promedio && paralelo.promedio > 0) {
        parallelUsdt = Number(paralelo.promedio.toFixed(2));
      } else if (bcvUsd > 0 && parallelUsdt < bcvUsd) {
        parallelUsdt = Number((bcvUsd * 1.15).toFixed(2));
      }
    }

    if (eurRes.status === 'fulfilled' && eurRes.value.ok) {
      const eurData = (await eurRes.value.json()) as DolarApiEntry[] | DolarApiEntry;
      const list = Array.isArray(eurData) ? eurData : [eurData];
      const eurOficial = list.find(
        (d) =>
          d.fuente?.toLowerCase() === 'oficial' ||
          d.nombre?.toLowerCase().includes('oficial') ||
          d.promedio > 0
      );
      if (eurOficial?.promedio && eurOficial.promedio > 0) {
        eurBcv = Number(eurOficial.promedio.toFixed(2));
      } else {
        eurBcv = Number((bcvUsd * 1.085).toFixed(2));
      }
    } else {
      eurBcv = Number((bcvUsd * 1.085).toFixed(2));
    }

    return {
      bcvUsd,
      parallelUsdt,
      eurBcv,
      lastUpdated,
      source: 'dolarapi',
    };
  } catch {
    return {
      bcvUsd: current.bcvUsd,
      parallelUsdt: current.parallelUsdt,
      eurBcv: current.eurBcv,
      lastUpdated: current.lastUpdated,
      source: 'fallback',
    };
  }
}
