import type { Transaction } from '../types/finance';

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const headers = [
    'ID',
    'Fecha',
    'Tipo',
    'Monto Original',
    'Moneda',
    'Equivalente USD',
    'Tasa BCV',
    'Tasa USDT',
    'Cuenta',
    'Categoría',
    'Origen',
    'Nota',
  ];

  const rows = transactions.map((tx) =>
    [
      tx.id,
      tx.date,
      tx.type,
      tx.amountOriginal,
      tx.currencyOriginal,
      tx.amountUsdEquivalent.toFixed(2),
      tx.ratesSnapshot.bcv,
      tx.ratesSnapshot.parallel,
      tx.accountId,
      tx.categoryId ?? '',
      tx.source,
      `"${tx.note.replace(/"/g, '""')}"`,
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
