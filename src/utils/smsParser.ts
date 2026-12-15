export interface ParsedBankSms {
  bank: 'BNC' | 'BDV' | 'Mercantil' | 'Banesco' | 'Desconocido';
  type: 'income' | 'expense';
  amount: number;
  reference: string;
  date: string; // ISO string
  detectedDateLabel: string;
  counterparty: string | null;
  rawText: string;
}

export const SMS_SAMPLE_TEMPLATES: {
  label: string;
  bank: ParsedBankSms['bank'];
  sample: string;
}[] = [
  {
    label: 'BNC · Pago Móvil',
    bank: 'BNC',
    sample:
      'BNC Informa: Pago Móvil enviado por Bs. 1.480,50 al 0414-5558821 el 15/12/2026 Ref: 00592831.',
  },
  {
    label: 'BDV · PagomovilBDV',
    bank: 'BDV',
    sample:
      'PagomovilBDV: Operacion exitosa por Bs. 920,00 al Tlf 0412-8812233 el 15/12/26 Ref: 84729104.',
  },
  {
    label: 'Mercantil · Tpago recibido',
    bank: 'Mercantil',
    sample:
      'Mercantil informa: Recibiste un Tpago por Bs. 3.250,00 Fecha: 14/12/2026 Referencia: 91028374.',
  },
  {
    label: 'Banesco · Punto / PM',
    bank: 'Banesco',
    sample:
      'Banesco: Pago Movil enviado por 1.750,25 Bs el 15/12/2026 en Automercado Plaza. Nro. Referencia: 66392011.',
  },
];

function normalizeVeNumber(raw: string): number {
  let clean = raw.trim();
  if (clean.includes(',') && clean.includes('.')) {
    if (clean.lastIndexOf(',') > clean.lastIndexOf('.')) {
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (clean.includes(',')) {
    // Check if comma is decimal separator (1 or 2 digits after comma)
    const parts = clean.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      clean = `${parts[0].replace(/\./g, '')}.${parts[1]}`;
    } else {
      clean = clean.replace(/,/g, '');
    }
  }
  return Number.parseFloat(clean);
}

function extractDateFromText(text: string): { iso: string; label: string } {
  // Match DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
  const dmyMatch = text.match(
    /\b([0-3]?\d)[/-]([01]?\d)[/-](\d{4}|\d{2})(?:\s+([0-2]?\d):([0-5]\d))?\b/
  );
  if (dmyMatch) {
    const day = Number.parseInt(dmyMatch[1], 10);
    const month = Number.parseInt(dmyMatch[2], 10);
    let year = Number.parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;
    const hour = dmyMatch[4] ? Number.parseInt(dmyMatch[4], 10) : 12;
    const minute = dmyMatch[5] ? Number.parseInt(dmyMatch[5], 10) : 0;

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const parsed = new Date(year, month - 1, day, hour, minute);
      if (!Number.isNaN(parsed.getTime())) {
        return {
          iso: parsed.toISOString(),
          label: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`,
        };
      }
    }
  }

  // Match YYYY-MM-DD
  const ymdMatch = text.match(/\b(\d{4})-([01]\d)-([0-3]\d)\b/);
  if (ymdMatch) {
    const year = Number.parseInt(ymdMatch[1], 10);
    const month = Number.parseInt(ymdMatch[2], 10);
    const day = Number.parseInt(ymdMatch[3], 10);
    const parsed = new Date(year, month - 1, day, 12, 0);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        iso: parsed.toISOString(),
        label: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`,
      };
    }
  }

  const now = new Date();
  return {
    iso: now.toISOString(),
    label: 'Hoy (automático)',
  };
}

/**
 * Parses Venezuelan bank SMS / Pago Móvil / email notifications (BNC, BDV, Mercantil, Banesco)
 * using Regex patterns to extract amount in VES, direction, date, and reference number.
 */
export function parseBankSms(rawText: string): ParsedBankSms | null {
  const clean = rawText.trim();
  if (!clean) return null;

  const upper = clean.toUpperCase();
  let bank: ParsedBankSms['bank'] = 'Desconocido';
  if (upper.includes('BNC') || upper.includes('NACIONAL DE CREDITO')) {
    bank = 'BNC';
  } else if (
    upper.includes('BDV') ||
    upper.includes('PAGOMOVILBDV') ||
    upper.includes('BANCO DE VENEZUELA')
  ) {
    bank = 'BDV';
  } else if (upper.includes('MERCANTIL') || upper.includes('TPAGO')) {
    bank = 'Mercantil';
  } else if (upper.includes('BANESCO')) {
    bank = 'Banesco';
  }

  // Detect direction (income vs expense)
  const isIncome =
    /(RECIBISTE|RECIBIDO|CREDITO|CR[EÉ]DITO|ABONO|ABONADO|DEPOSITO|DEP[OÓ]SITO|INGRESO|TRANSFERENCIA RECIBIDA)/i.test(
      clean
    );
  const type: 'income' | 'expense' = isIncome ? 'income' : 'expense';

  // Extract amount: supports prefix ("Bs. 1.250,50", "VES 450,00") OR suffix ("1.250,50 Bs", "450,00 VES")
  const prefixAmountRegex =
    /(?:BS\.?\s*S?|VES|BOL[IÍ]VARES)\s*:?\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})|[0-9]+(?:[.,][0-9]{1,2})?)/i;
  const suffixAmountRegex =
    /([0-9]{1,3}(?:[.,][0-9]{3})+(?:[.,][0-9]{1,2})?|[0-9]+[.,][0-9]{1,2})\s*(?:BS\.?|VES|BOL[IÍ]VARES)\b/i;

  const match = clean.match(prefixAmountRegex) ?? clean.match(suffixAmountRegex);
  if (!match) return null;

  const amount = normalizeVeNumber(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  // Reference extraction
  const refMatch = clean.match(
    /(?:NRO\.?\s*(?:DE\s*)?REFERENCIA|REFERENCIA|REF\.?|OPERACI[OÓ]N|OP\.?|SECUENCIA)\s*[:#-]?\s*([A-Z0-9]{4,20})/i
  );
  const reference = refMatch
    ? refMatch[1]
    : `PM-${Date.now().toString().slice(-6)}`;

  // Date extraction
  const { iso, label } = extractDateFromText(clean);

  // Optional counterparty / phone / merchant extraction
  const phoneOrMerchantMatch = clean.match(
    /(?:AL\s+TLF\.?|AL?\s+|EN\s+)(04(?:12|14|24|16|26)[-*0-9]{6,9}|[A-ZÁÉÍÓÚÑ0-9][A-Za-záéíóúñ0-9\s.]{2,28}?)(?=\s+(?:EL|REF|NRO|FECHA|POR|$)|\.)/i
  );
  const counterparty = phoneOrMerchantMatch
    ? phoneOrMerchantMatch[1].trim()
    : null;

  return {
    bank,
    type,
    amount,
    reference,
    date: iso,
    detectedDateLabel: label,
    counterparty,
    rawText: clean,
  };
}
