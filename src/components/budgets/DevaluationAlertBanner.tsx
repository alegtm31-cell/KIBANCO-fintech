import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import {
  convertToUsd,
  formatCurrency,
  getVesDevaluationLossUsd,
} from '../../utils/currency';

export const DevaluationAlertBanner: React.FC = () => {
  const { accounts, rates } = useFinanceStore();
  const [expanded, setExpanded] = useState(false);

  const vesAccounts = accounts.filter((a) => a.currency === 'VES');
  const totalVesBalance = vesAccounts.reduce((s, a) => s + a.balance, 0);
  const totalLossUsd = getVesDevaluationLossUsd(accounts, rates);

  if (vesAccounts.length === 0 || totalVesBalance <= 0) return null;

  const hasLoss = totalLossUsd >= 0.05;

  return (
    <section
      className={`rounded-2xl border p-3.5 transition-all ${
        hasLoss
          ? 'bg-[#FBBF24]/10 border-[#FBBF24]/35'
          : 'bg-[#111827] border-[#1F2937]'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2.5 text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center ${
              hasLoss
                ? 'bg-[#FBBF24]/20 text-[#FBBF24]'
                : 'bg-[#10B981]/15 text-[#34D399]'
            }`}
          >
            {hasLoss ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#F9FAFB] truncate">
              {hasLoss ? (
                <>
                  Bolívares en mano · ya perdieron{' '}
                  <span className="font-mono text-[#FBBF24]">
                    {formatCurrency(totalLossUsd, 'USD')}
                  </span>
                </>
              ) : (
                'Bolívares en mano · sin pérdida cambiaria acumulada'
              )}
            </p>
            <p className="text-[11px] text-[#9CA3AF]">
              Total en VES:{' '}
              <span className="font-mono text-[#F9FAFB]">
                {formatCurrency(totalVesBalance, 'VES')}
              </span>
            </p>
          </div>
        </div>

        <span className="text-[#9CA3AF] shrink-0">
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 pt-2.5 border-t border-[#1F2937]/80 space-y-2">
          {vesAccounts.map((acc) => {
            const currentUsd = convertToUsd(
              acc.balance,
              'VES',
              rates,
              acc.rateType
            );
            const accLoss = Math.max(0, acc.costBasisUsd - currentUsd);

            return (
              <div
                key={acc.id}
                className="rounded-xl bg-[#090D16]/80 border border-[#1F2937] px-3 py-2 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-[#F9FAFB]">
                    {acc.name}{' '}
                    <span className="text-[10px] text-[#9CA3AF]">
                      ({formatCurrency(acc.balance, 'VES')})
                    </span>
                  </p>
                  <p className="text-[10px] text-[#9CA3AF] font-mono">
                    Costo entrada: {formatCurrency(acc.costBasisUsd, 'USD')} →
                    Hoy: {formatCurrency(currentUsd, 'USD')}
                  </p>
                </div>
                <span
                  className={`font-mono font-bold ${
                    accLoss >= 0.05 ? 'text-[#FBBF24]' : 'text-[#34D399]'
                  }`}
                >
                  {accLoss >= 0.05
                    ? `-${formatCurrency(accLoss, 'USD')}`
                    : '$0.00'}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
