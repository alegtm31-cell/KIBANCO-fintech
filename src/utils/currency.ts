import type {
  Account,
  CurrencyCode,
  DisplayCurrency,
  RateMode,
  RatesSettings,
} from '../types/finance';

export function getEffectiveUsdRate(
  rates: Pick<RatesSettings, 'bcvUsd' | 'parallelUsdt'>,
  mode: RateMode
): number {
  const rate = mode === 'BCV' ? rates.bcvUsd : rates.parallelUsdt;
  return rate > 0 ? rate : 1;
}

/**
 * Converts an amount from any supported currency to USD equivalent
 * respecting the chosen rate mode (BCV vs PARALLEL).
 */
export function convertToUsd(
  amount: number,
  currency: CurrencyCode,
  rates: Pick<RatesSettings, 'bcvUsd' | 'parallelUsdt' | 'eurBcv'>,
  rateMode: RateMode = 'BCV'
): number {
  if (!Number.isFinite(amount) || amount === 0) return 0;
  switch (currency) {
    case 'USD':
    case 'USDT':
      return amount;
    case 'EUR': {
      const eurToUsd =
        rates.bcvUsd > 0 && rates.eurBcv > 0 ? rates.eurBcv / rates.bcvUsd : 1.08;
      return amount * eurToUsd;
    }
    case 'VES': {
      const divisor = getEffectiveUsdRate(rates, rateMode);
      return amount / divisor;
    }
  }
}

/**
 * Converts a USD value into the user's active display currency (USD | EUR | USDT).
 */
export function convertUsdToDisplay(
  usdAmount: number,
  displayCurrency: DisplayCurrency,
  rates: Pick<RatesSettings, 'bcvUsd' | 'parallelUsdt' | 'eurBcv'>
): number {
  if (!Number.isFinite(usdAmount)) return 0;
  if (displayCurrency === 'EUR') {
    const eurToUsd =
      rates.bcvUsd > 0 && rates.eurBcv > 0 ? rates.eurBcv / rates.bcvUsd : 1.08;
    return usdAmount / eurToUsd;
  }
  if (displayCurrency === 'USDT') {
    // When viewing in USDT, reflect parity or BCV-to-USDT discount if needed;
    // 1 USD == 1 USDT as stable unit, while VES accounts already convert via their rateType.
    return usdAmount;
  }
  return usdAmount;
}

export function convertUsdToVes(
  usdAmount: number,
  rates: Pick<RatesSettings, 'bcvUsd' | 'parallelUsdt'>,
  mode: RateMode = 'BCV'
): number {
  return usdAmount * getEffectiveUsdRate(rates, mode);
}

/**
 * Computes an account's USD equivalent using the global override or account's own rateType.
 */
export function getAccountUsdValue(
  account: Account,
  rates: RatesSettings,
  useGlobalRateMode = false
): number {
  const mode = useGlobalRateMode ? rates.activeRateMode : account.rateType;
  return convertToUsd(account.balance, account.currency, rates, mode);
}

/**
 * Calculates exchange gap percentage between Parallel/USDT and BCV.
 */
export function getExchangeGapPct(
  rates: Pick<RatesSettings, 'bcvUsd' | 'parallelUsdt'>
): number {
  if (rates.bcvUsd <= 0) return 0;
  return ((rates.parallelUsdt - rates.bcvUsd) / rates.bcvUsd) * 100;
}

/**
 * Calculates unrealized devaluation loss on VES accounts:
 * costBasisUsd - currentUsdValue (positive means USD lost to devaluation).
 */
export function getVesDevaluationLossUsd(
  accounts: Account[],
  rates: RatesSettings
): number {
  return accounts
    .filter((a) => a.currency === 'VES' && a.balance > 0)
    .reduce((acc, account) => {
      const currentUsd = convertToUsd(
        account.balance,
        'VES',
        rates,
        account.rateType
      );
      const loss = account.costBasisUsd - currentUsd;
      return acc + (loss > 0 ? loss : 0);
    }, 0);
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode | DisplayCurrency,
  compact = false
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const absFormatted = new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: compact && Math.abs(safe) >= 1000 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));

  const sign = safe < 0 ? '-' : '';
  switch (currency) {
    case 'VES':
      return `${sign}Bs ${absFormatted}`;
    case 'EUR':
      return `${sign}€${absFormatted}`;
    case 'USDT':
      return `${sign}${absFormatted} USDT`;
    case 'USD':
    default:
      return `${sign}$${absFormatted}`;
  }
}

export function formatRate(value: number): string {
  return new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}
