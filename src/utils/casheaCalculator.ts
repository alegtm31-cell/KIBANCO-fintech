import type { CasheaInstallment, CasheaProfile, CasheaPurchase } from '../types/finance';
import { getMonthKey } from './quincena';

export interface CasheaSummary {
  creditLineUsd: number;
  committedUsd: number;
  availableUsd: number;
  utilizationPct: number;
  dueThisMonthUsd: number;
  dueThisQuincenaUsd: number;
  nextInstallment: (CasheaInstallment & { merchant: string; purchaseId: string }) | null;
}

export function calculateCasheaSummary(
  profile: CasheaProfile,
  purchases: CasheaPurchase[],
  currentQuincenaKey: string,
  now: Date = new Date()
): CasheaSummary {
  const currentMonthKey = getMonthKey(now);
  let committedUsd = 0;
  let dueThisMonthUsd = 0;
  let dueThisQuincenaUsd = 0;
  let nextInstallment: (CasheaInstallment & { merchant: string; purchaseId: string }) | null = null;

  for (const purchase of purchases) {
    for (const inst of purchase.installments) {
      if (inst.status !== 'pending') continue;
      committedUsd += inst.amountUsd;

      if (inst.quincenaKey === currentQuincenaKey) {
        dueThisQuincenaUsd += inst.amountUsd;
      }
      if (inst.dueDate.slice(0, 7) === currentMonthKey) {
        dueThisMonthUsd += inst.amountUsd;
      }

      if (
        !nextInstallment ||
        new Date(inst.dueDate).getTime() < new Date(nextInstallment.dueDate).getTime()
      ) {
        nextInstallment = {
          ...inst,
          merchant: purchase.merchant,
          purchaseId: purchase.id,
        };
      }
    }
  }

  const availableUsd = Math.max(0, profile.creditLineUsd - committedUsd);
  const utilizationPct =
    profile.creditLineUsd > 0
      ? Math.min(100, (committedUsd / profile.creditLineUsd) * 100)
      : 0;

  return {
    creditLineUsd: profile.creditLineUsd,
    committedUsd,
    availableUsd,
    utilizationPct,
    dueThisMonthUsd,
    dueThisQuincenaUsd,
    nextInstallment,
  };
}

export interface CasheaExcessSimulation {
  totalAmountUsd: number;
  standardDownPaymentUsd: number;
  financedRequestedUsd: number;
  excessCashUsd: number;
  totalCashTodayUsd: number;
  actualFinancedUsd: number;
  installmentAmountUsd: number;
}

export function simulateCasheaPurchase(
  totalAmountUsd: number,
  downPaymentPct: number,
  installmentsCount: 3 | 6 | 9 | 12,
  availableCreditUsd: number
): CasheaExcessSimulation {
  const standardDownPaymentUsd = totalAmountUsd * (downPaymentPct / 100);
  const financedRequestedUsd = Math.max(0, totalAmountUsd - standardDownPaymentUsd);
  const excessCashUsd = Math.max(0, financedRequestedUsd - availableCreditUsd);
  const actualFinancedUsd = Math.min(financedRequestedUsd, availableCreditUsd);
  const totalCashTodayUsd = standardDownPaymentUsd + excessCashUsd;
  const installmentAmountUsd =
    installmentsCount > 0 ? actualFinancedUsd / installmentsCount : 0;

  return {
    totalAmountUsd,
    standardDownPaymentUsd,
    financedRequestedUsd,
    excessCashUsd,
    totalCashTodayUsd,
    actualFinancedUsd,
    installmentAmountUsd,
  };
}
