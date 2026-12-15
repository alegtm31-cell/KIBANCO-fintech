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
          ? 'bg-[#F5F0E5] border-[#C0B296]'
          : 'bg-[#FFFFFF] border-[#DCE4F0]'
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
                ? 'bg-[#F5F0E5] text-[#6B5830]'
                : 'bg-[#E8EFFA] text-[#1F6E58]'
            }`}
          >
            {hasLoss ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#162235] truncate">
              {hasLoss ? (
                <>
                  Bolívares en mano · ya perdieron{' '}
                  <span className="tabular-nums text-[#6B5830]">
                    {formatCurrency(totalLossUsd, 'USD')}
                  </span>
                </>
              ) : (
                'Bolívares en mano · sin pérdida cambiaria acumulada'
              )}
            </p>
            <p className="text-[11px] text-[#526480]">
              Total en VES:{' '}
              <span className="tabular-nums text-[#162235]">
                {formatCurrency(totalVesBalance, 'VES')}
              </span>
            </p>
          </div>
        </div>

        <span className="text-[#526480] shrink-0">
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 pt-2.5 border-t border-[#DCE4F0] space-y-2">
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
                className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-[#162235]">
                    {acc.name}{' '}
                    <span className="text-[10px] text-[#526480]">
                      ({formatCurrency(acc.balance, 'VES')})
                    </span>
                  </p>
                  <p className="text-[10px] text-[#526480] tabular-nums">
                    Costo entrada: {formatCurrency(acc.costBasisUsd, 'USD')} →
                    Hoy: {formatCurrency(currentUsd, 'USD')}
                  </p>
                </div>
                <span
                  className={`tabular-nums font-bold ${
                    accLoss >= 0.05 ? 'text-[#6B5830]' : 'text-[#1F6E58]'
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
