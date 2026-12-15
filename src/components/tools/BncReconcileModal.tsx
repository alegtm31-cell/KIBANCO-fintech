import React, { useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import type { Account } from '../../types/finance';
import { useFinanceStore } from '../../store/useFinanceStore';
import { convertToUsd, formatCurrency } from '../../utils/currency';

interface BncReconcileModalProps {
  account: Account | null;
  onClose: () => void;
}

export const BncReconcileModal: React.FC<BncReconcileModalProps> = ({
  account,
  onClose,
}) => {
  const { rates, reconcileAccountBalance } = useFinanceStore();
  const [realBalance, setRealBalance] = useState(
    account ? String(account.balance) : ''
  );
  const [note, setNote] = useState('');

  if (!account) return null;

  const parsed = Number.parseFloat(realBalance);
  const valid = Number.isFinite(parsed) && parsed >= 0;
  const diff = valid ? parsed - account.balance : 0;
  const diffUsd = convertToUsd(
    Math.abs(diff),
    account.currency,
    rates,
    account.rateType
  );

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || Math.abs(diff) < 0.001) {
      onClose();
      return;
    }
    reconcileAccountBalance(account.id, parsed, note);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#111827] border border-[#1F2937] rounded-t-3xl sm:rounded-3xl p-5 pb-safe shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F9FAFB]">
                Reconciliación 1-Clic · {account.name}
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                Saldo registrado:{' '}
                <span className="font-mono text-[#F9FAFB]">
                  {formatCurrency(account.balance, account.currency)}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-3">
          <div>
            <label className="text-xs text-[#9CA3AF] block mb-1">
              ¿Cuál es tu saldo real exacto en {account.name} ahora? (
              {account.currency})
            </label>
            <input
              type="number"
              step="0.01"
              autoFocus
              required
              value={realBalance}
              onChange={(e) => setRealBalance(e.target.value)}
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-4 py-3 text-xl font-bold font-mono text-[#F9FAFB] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          {valid && Math.abs(diff) >= 0.01 && (
            <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-[#9CA3AF]">
                  Movimiento de ajuste automático
                </p>
                <p className="text-xs text-[#F9FAFB]">
                  Se registrará un{' '}
                  <strong
                    className={
                      diff > 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                    }
                  >
                    {diff > 0 ? 'Ingreso' : 'Egreso'}
                  </strong>{' '}
                  por la diferencia
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-sm font-bold font-mono ${
                    diff > 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                  }`}
                >
                  {diff > 0 ? '+' : '-'}
                  {formatCurrency(Math.abs(diff), account.currency)}
                </p>
                <p className="text-[10px] font-mono text-[#38BDF8]">
                  ≈ {formatCurrency(diffUsd, 'USD')}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] text-[#9CA3AF] block mb-1">
              Nota del ajuste (opcional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Ej. Comisiones o pagos menores ${account.name}`}
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#10B981] text-[#090D16] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110"
          >
            <Check className="w-4 h-4" />
            Aplicar saldo real y generar ajuste
          </button>
        </form>
      </div>
    </div>
  );
};
