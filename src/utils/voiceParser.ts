import type { Account, Category, CurrencyCode } from '../types/finance';

export interface VoiceParsedTransaction {
  type: 'income' | 'expense';
  amount: number | null;
  currency: CurrencyCode | null;
  accountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  paymentMethod: string | null;
  note: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startSpanishVoiceRecognition(callbacks: {
  onResult: (transcript: string) => void;
  onError?: () => void;
  onEnd?: () => void;
}): (() => void) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = 'es-VE';
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
    if (transcript) callbacks.onResult(transcript);
  };
  rec.onerror = () => callbacks.onError?.();
  rec.onend = () => callbacks.onEnd?.();

  rec.start();
  return () => {
    try {
      rec.stop();
    } catch {
      // ignore if already stopped
    }
  };
}

/**
 * Parses a spoken Spanish sentence such as:
 * "Gasté 850 bolívares en pasaje con pago móvil desde Mercantil"
 * or "Ingreso 120 dólares en Binance por diseño"
 */
export function parseVoiceTransaction(
  transcript: string,
  accounts: Account[],
  categories: Category[],
  paymentMethods: string[]
): VoiceParsedTransaction {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();

  // 1. Type
  const isIncome =
    /(ingres[eéo]|recib[ií]|cobr[eéo]|me pagaron|n[oó]mina|quincena|sueldo|gan[eé])/i.test(
      lower
    );
  const type: 'income' | 'expense' = isIncome ? 'income' : 'expense';

  // 2. Amount
  const numMatch = lower.match(/([0-9]+(?:[.,][0-9]{1,2})?)/);
  const amount = numMatch
    ? Number.parseFloat(numMatch[1].replace(',', '.'))
    : null;

  // 3. Currency
  let currency: CurrencyCode | null = null;
  if (/(bol[ií]var|bolivares|\bbs\b)/i.test(lower)) currency = 'VES';
  else if (/usdt|tether/i.test(lower)) currency = 'USDT';
  else if (/euro|\beur\b/i.test(lower)) currency = 'EUR';
  else if (/(d[oó]lar|dolares|\busd\b|\$)/i.test(lower)) currency = 'USD';

  // 4. Account / Bank match
  let accountId: string | null = null;
  for (const acc of accounts) {
    const accLower = acc.name.toLowerCase();
    const tokens = accLower.split(/[\s()/]+/).filter((t) => t.length >= 3);
    if (
      lower.includes(accLower) ||
      tokens.some((tok) => lower.includes(tok))
    ) {
      accountId = acc.id;
      break;
    }
  }
  if (!accountId && (lower.includes('venezuela') || lower.includes('bdv'))) {
    accountId =
      accounts.find((a) => /venezuela|bdv/i.test(a.name))?.id ?? null;
  }

  // 5. Payment Method match
  let paymentMethod: string | null = null;
  for (const pm of paymentMethods) {
    const pmLower = pm.toLowerCase();
    const firstWord = pmLower.split(/[\s/]+/)[0];
    if (lower.includes(pmLower) || (firstWord.length >= 4 && lower.includes(firstWord))) {
      paymentMethod = pm;
      break;
    }
  }
  if (!paymentMethod && /pago\s*m[oó]vil/i.test(lower)) {
    paymentMethod = 'Pago Móvil';
  } else if (!paymentMethod && /punto|d[eé]bito|tarjeta/i.test(lower)) {
    paymentMethod = 'Punto de Venta / Débito';
  }

  // 6. Category & Subcategory match
  let categoryId: string | null = null;
  let subcategoryId: string | null = null;
  const candidateCats = categories.filter((c) => c.type === type);

  for (const cat of candidateCats) {
    for (const sub of cat.subcategories) {
      const subTokens = sub.name
        .toLowerCase()
        .split(/[\s/]+/)
        .filter((t) => t.length >= 4);
      if (subTokens.some((tok) => lower.includes(tok))) {
        categoryId = cat.id;
        subcategoryId = sub.id;
        break;
      }
    }
    if (categoryId) break;

    const catTokens = cat.name
      .toLowerCase()
      .split(/[\s/]+/)
      .filter((t) => t.length >= 4);
    if (catTokens.some((tok) => lower.includes(tok))) {
      categoryId = cat.id;
      subcategoryId = cat.subcategories[0]?.id ?? null;
      break;
    }
  }

  return {
    type,
    amount: amount && Number.isFinite(amount) ? amount : null,
    currency,
    accountId,
    categoryId,
    subcategoryId,
    paymentMethod,
    note: clean.charAt(0).toUpperCase() + clean.slice(1),
  };
}
