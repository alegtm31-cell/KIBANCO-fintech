import type {
  Account,
  Category,
  KibancoBackupPayload,
  Transaction,
} from '../types/finance';

/**
 * Generates an Excel-ready UTF-8 CSV (with BOM) resolving human-readable account & category names.
 */
export function exportTransactionsToCsv(
  transactions: Transaction[],
  accounts: Account[] = [],
  categories: Category[] = []
): string {
  const accMap = new Map(accounts.map((a) => [a.id, a.name]));
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const headers = [
    'ID',
    'Fecha',
    'Quincena',
    'Tipo',
    'Monto Original',
    'Moneda',
    'Equivalente USD',
    'Tasa BCV',
    'Tasa USDT',
    'Cuenta Origen',
    'Cuenta Destino',
    'Categoría',
    'Origen',
    'Nota',
  ];

  const rows = transactions.map((tx) =>
    [
      tx.id,
      tx.date,
      tx.quincenaKey,
      tx.type,
      tx.amountOriginal,
      tx.currencyOriginal,
      tx.amountUsdEquivalent.toFixed(2),
      tx.ratesSnapshot.bcv,
      tx.ratesSnapshot.parallel,
      `"${(accMap.get(tx.accountId) ?? tx.accountId).replace(/"/g, '""')}"`,
      `"${(tx.toAccountId ? (accMap.get(tx.toAccountId) ?? tx.toAccountId) : '').replace(/"/g, '""')}"`,
      `"${(tx.categoryId ? (catMap.get(tx.categoryId) ?? tx.categoryId) : '').replace(/"/g, '""')}"`,
      tx.source,
      `"${tx.note.replace(/"/g, '""')}"`,
    ].join(',')
  );

  return `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
}

export function buildFullDatabaseJson(
  payload: Omit<KibancoBackupPayload, 'app' | 'version' | 'exportedAt'>
): string {
  const full: KibancoBackupPayload = {
    app: 'kibanco',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...payload,
  };
  return JSON.stringify(full, null, 2);
}

export function parseAndValidateBackupJson(
  rawJson: string
): KibancoBackupPayload {
  const parsed = JSON.parse(rawJson) as Partial<KibancoBackupPayload>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !Array.isArray(parsed.accounts) ||
    !Array.isArray(parsed.transactions) ||
    !parsed.rates ||
    !parsed.financialProfile
  ) {
    throw new Error(
      'El archivo JSON no tiene una estructura de respaldo válida de Kibanco.'
    );
  }

  return {
    app: 'kibanco',
    version: parsed.version ?? 1,
    exportedAt: parsed.exportedAt ?? new Date().toISOString(),
    rates: parsed.rates,
    financialProfile: parsed.financialProfile,
    casheaProfile: parsed.casheaProfile ?? {
      creditLineUsd: 300,
      defaultDownPaymentPct: 40,
    },
    accounts: parsed.accounts,
    categories: Array.isArray(parsed.categories) ? parsed.categories : [],
    transactions: parsed.transactions,
    savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
    casheaPurchases: Array.isArray(parsed.casheaPurchases)
      ? parsed.casheaPurchases
      : [],
    budgets:
      parsed.budgets && typeof parsed.budgets === 'object'
        ? parsed.budgets
        : {},
    debts: Array.isArray(parsed.debts) ? parsed.debts : [],
    shoppingLists: Array.isArray(parsed.shoppingLists)
      ? parsed.shoppingLists
      : [],
    recurringPayments: Array.isArray(parsed.recurringPayments)
      ? parsed.recurringPayments
      : [],
  };
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
