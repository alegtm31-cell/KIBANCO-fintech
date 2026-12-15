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
    <div className="fixed inset-0 z-50 bg-[#162235]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#DCE4F0] rounded-t-3xl sm:rounded-3xl p-5 pb-safe shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E8EFFA] text-[#30476B] flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#162235]">
                Reconciliación 1-Clic · {account.name}
              </h2>
              <p className="text-[11px] text-[#526480]">
                Saldo registrado:{' '}
                <span className="tabular-nums text-[#162235]">
                  {formatCurrency(account.balance, account.currency)}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F4F7FB] border border-[#DCE4F0] flex items-center justify-center text-[#526480]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-3">
          <div>
            <label className="text-xs text-[#526480] block mb-1">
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
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-4 py-3 text-xl font-bold tabular-nums text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
          </div>

          {valid && Math.abs(diff) >= 0.01 && (
            <div className="rounded-2xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-[#526480]">
                  Movimiento de ajuste automático
                </p>
                <p className="text-xs text-[#162235]">
                  Se registrará un{' '}
                  <strong
                    className={
                      diff > 0 ? 'text-[#1F6E58]' : 'text-[#9E3B3B]'
                    }
                  >
                    {diff > 0 ? 'Ingreso' : 'Egreso'}
                  </strong>{' '}
                  por la diferencia
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-sm font-bold tabular-nums ${
                    diff > 0 ? 'text-[#1F6E58]' : 'text-[#9E3B3B]'
                  }`}
                >
                  {diff > 0 ? '+' : '-'}
                  {formatCurrency(Math.abs(diff), account.currency)}
                </p>
                <p className="text-[10px] tabular-nums text-[#30476B]">
                  ≈ {formatCurrency(diffUsd, 'USD')}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] text-[#526480] block mb-1">
              Nota del ajuste (opcional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Ej. Comisiones o pagos menores ${account.name}`}
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235] focus:outline-none focus:border-[#30476B]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110"
          >
            <Check className="w-4 h-4" />
            Aplicar saldo real y generar ajuste
          </button>
        </form>
      </div>
    </div>
  );
};
