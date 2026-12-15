export interface ParsedBankSms {
  bank: 'BNC' | 'BDV' | 'Mercantil' | 'Banesco' | 'Desconocido';
  type: 'income' | 'expense';
  amount: number;
  reference: string;
  date: string;
  rawText: string;
}

/**
 * Parses Venezuelan bank SMS / email notifications (BNC, BDV, Mercantil, Banesco)
 * using Regex patterns to extract amount in VES, direction, and reference number.
 */
export function parseBankSms(rawText: string): ParsedBankSms | null {
  const clean = rawText.trim();
  if (!clean) return null;

  const upper = clean.toUpperCase();
  let bank: ParsedBankSms['bank'] = 'Desconocido';
  if (upper.includes('BNC') || upper.includes('NACIONAL DE CREDITO')) bank = 'BNC';
  else if (upper.includes('BDV') || upper.includes('VENEZUELA')) bank = 'BDV';
  else if (upper.includes('MERCANTIL')) bank = 'Mercantil';
  else if (upper.includes('BANESCO')) bank = 'Banesco';

  // Detect direction
  const isIncome =
    /(RECIBISTE|CREDITO|CR[EÉ]DITO|ABONO|DEPOSITO|DEP[OÓ]SITO|INGRESO|TRANSFERENCIA RECIBIDA)/i.test(
      clean
    );
  const type: 'income' | 'expense' = isIncome ? 'income' : 'expense';

  // Extract amount: supports "Bs. 1.250,50", "Bs 450,00", "VES 1250.50"
  const amountRegex = /(?:BS\.?|VES|BOLIVARES)\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})|[0-9]+(?:[.,][0-9]{1,2})?)/i;
  const match = clean.match(amountRegex);
  if (!match) return null;

  let rawAmount = match[1];
  // Normalize Venezuelan format (1.250,50 -> 1250.50)
  if (rawAmount.includes(',') && rawAmount.includes('.')) {
    if (rawAmount.lastIndexOf(',') > rawAmount.lastIndexOf('.')) {
      rawAmount = rawAmount.replace(/\./g, '').replace(',', '.');
    } else {
      rawAmount = rawAmount.replace(/,/g, '');
    }
  } else if (rawAmount.includes(',')) {
    rawAmount = rawAmount.replace(',', '.');
  }

  const amount = Number.parseFloat(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const refMatch = clean.match(/(?:REF\.?|REFERENCIA|OPERACION|OP\.?)\s*[:#-]?\s*([A-Z0-9]{4,16})/i);
  const reference = refMatch ? refMatch[1] : `REF-${Date.now().toString().slice(-6)}`;

  return {
    bank,
    type,
    amount,
    reference,
    date: new Date().toISOString(),
    rawText: clean,
  };
}
