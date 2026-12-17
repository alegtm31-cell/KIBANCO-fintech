import type {
  CasheaInstallment,
  CasheaInstallmentCount,
  CasheaLevel,
  CasheaLineType,
  CasheaProfile,
  CasheaPurchase,
} from '../types/finance';
import { getMonthKey } from './quincena';

export interface CasheaLevelInfo {
  level: CasheaLevel;
  name: string;
  baseDownPaymentPct: number;
  minAllyDownPaymentPct: number;
  maxInstallments: 3 | 6 | 9 | 12;
  downPaymentNote: string;
  requirement: string;
}

export const CASHEA_LEVELS: readonly CasheaLevelInfo[] = [
  {
    level: 1,
    name: 'Semilla',
    baseDownPaymentPct: 60,
    minAllyDownPaymentPct: 50,
    maxInstallments: 3,
    downPaymentNote: 'Base 60% · Flexible desde 50% en aliados seleccionados',
    requirement: 'Nivel de entrada',
  },
  {
    level: 2,
    name: 'Raíz',
    baseDownPaymentPct: 50,
    minAllyDownPaymentPct: 50,
    maxInstallments: 3,
    downPaymentNote: 'Base 50% · +25% en línea de compra',
    requirement: '5 cuotas a tiempo o $120 en compras',
  },
  {
    level: 3,
    name: 'Hoja',
    baseDownPaymentPct: 40,
    minAllyDownPaymentPct: 30,
    maxInstallments: 6,
    downPaymentNote: 'Base 40% · Desde 30% en aliados seleccionados',
    requirement: '10 cuotas a tiempo o $400 en compras',
  },
  {
    level: 4,
    name: 'Tronco',
    baseDownPaymentPct: 40,
    minAllyDownPaymentPct: 25,
    maxInstallments: 6,
    downPaymentNote: 'Base 40% · Desde 25% en aliados seleccionados',
    requirement: '20 cuotas a tiempo o $800 en compras',
  },
  {
    level: 5,
    name: 'Árbol',
    baseDownPaymentPct: 40,
    minAllyDownPaymentPct: 20,
    maxInstallments: 9,
    downPaymentNote: 'Base 40% · Desde 20% en aliados seleccionados',
    requirement: '40 cuotas a tiempo o $2.000 en compras',
  },
  {
    level: 6,
    name: 'Araguaney',
    baseDownPaymentPct: 40,
    minAllyDownPaymentPct: 0,
    maxInstallments: 12,
    downPaymentNote: 'Base 40% · Desde 20% en aliados · Promos hasta 0%',
    requirement: '80 cuotas a tiempo o $4.000 en compras',
  },
] as const;

export const CASHEA_DOWN_PAYMENT_PRESETS = [0, 20, 25, 30, 40, 50, 60] as const;

export function resolveCasheaLevel(profile: CasheaProfile): CasheaLevel {
  if (profile.level && profile.level >= 1 && profile.level <= 6) {
    return profile.level;
  }
  if (profile.defaultDownPaymentPct >= 60) return 1;
  if (profile.defaultDownPaymentPct >= 50) return 2;
  return 3;
}

export function getCasheaLevelInfo(level: CasheaLevel): CasheaLevelInfo {
  return CASHEA_LEVELS.find((item) => item.level === level) ?? CASHEA_LEVELS[2];
}

export interface CasheaSummary {
  creditLineUsd: number;
  committedUsd: number;
  availableUsd: number;
  utilizationPct: number;
  dailyLineUsd: number;
  dailyCommittedUsd: number;
  dailyAvailableUsd: number;
  dailyUtilizationPct: number;
  dueThisMonthUsd: number;
  dueThisQuincenaUsd: number;
  nextInstallment:
    | (CasheaInstallment & {
        merchant: string;
        purchaseId: string;
        lineType: CasheaLineType;
      })
    | null;
}

export function calculateCasheaSummary(
  profile: CasheaProfile,
  purchases: CasheaPurchase[],
  currentQuincenaKey: string,
  now: Date = new Date()
): CasheaSummary {
  const currentMonthKey = getMonthKey(now);
  let committedUsd = 0;
  let dailyCommittedUsd = 0;
  let dueThisMonthUsd = 0;
  let dueThisQuincenaUsd = 0;
  let nextInstallment:
    | (CasheaInstallment & {
        merchant: string;
        purchaseId: string;
        lineType: CasheaLineType;
      })
    | null = null;

  for (const purchase of purchases) {
    const lineType: CasheaLineType = purchase.lineType ?? 'principal';
    for (const inst of purchase.installments) {
      if (inst.status !== 'pending') continue;
      if (lineType === 'cotidiana') {
        dailyCommittedUsd += inst.amountUsd;
      } else {
        committedUsd += inst.amountUsd;
      }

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
          lineType,
        };
      }
    }
  }

  const availableUsd = Math.max(0, profile.creditLineUsd - committedUsd);
  const utilizationPct =
    profile.creditLineUsd > 0
      ? Math.min(100, (committedUsd / profile.creditLineUsd) * 100)
      : 0;

  const dailyLineUsd = profile.dailyLineUsd ?? 0;
  const dailyAvailableUsd = Math.max(0, dailyLineUsd - dailyCommittedUsd);
  const dailyUtilizationPct =
    dailyLineUsd > 0
      ? Math.min(100, (dailyCommittedUsd / dailyLineUsd) * 100)
      : 0;

  return {
    creditLineUsd: profile.creditLineUsd,
    committedUsd,
    availableUsd,
    utilizationPct,
    dailyLineUsd,
    dailyCommittedUsd,
    dailyAvailableUsd,
    dailyUtilizationPct,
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
  installmentsCount: CasheaInstallmentCount,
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
