import React from 'react';
import {
  Banknote,
  ChevronRight,
  Coins,
  DollarSign,
  Landmark,
  Wallet,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { formatCurrency, getAccountUsdValue } from '../../utils/currency';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Landmark,
  Banknote,
  Coins,
  DollarSign,
  Wallet,
};

export const AccountsCarousel: React.FC = () => {
  const { accounts, rates, bankInbox, openAccountsView } = useFinanceStore();
  const pendingInboxCount = bankInbox.filter((m) => !m.processed).length;

  return (
    <section>
      <div className="flex items-center justify-between mb-2.5 px-0.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-[#162235]">Tus Cuentas</h2>
          {pendingInboxCount > 0 && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F5F0E5] text-[#6B5830] border border-[#C0B296] tabular-nums">
              {pendingInboxCount} por revisar
            </span>
          )}
        </div>
        <button
          onClick={() => openAccountsView(null)}
          className="text-xs font-semibold text-[#30476B] flex items-center gap-0.5 hover:underline underline-offset-4"
        >
          Gestionar <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Horizontal Swipeable Cards */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 snap-x">
        {accounts.map((account) => {
          const Icon = ICON_MAP[account.icon] ?? Wallet;
          const usdEq = getAccountUsdValue(account, rates, false);
          const isParallel = account.rateType === 'PARALLEL';

          return (
            <button
              key={account.id}
              onClick={() => openAccountsView(account.id)}
              className="kb-card snap-start shrink-0 w-44 rounded-2xl hover:border-[#788BAB] p-3.5 text-left transition-all active:scale-[0.98]"
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    isParallel
                      ? 'bg-[#F5F0E5] text-[#6B5830]'
                      : 'bg-[#E8EFFA] text-[#30476B]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#EDF2F8] text-[#526480]">
                  {account.currency === 'VES'
                    ? account.rateType
                    : account.currency}
                </span>
              </div>

              <p className="text-xs font-medium text-[#526480] truncate">
                {account.name}
              </p>
              <p className="text-base font-bold tabular-nums text-[#162235] mt-0.5 truncate">
                {formatCurrency(account.balance, account.currency)}
              </p>
              <p className="text-xs tabular-nums text-[#788BAB] mt-0.5">
                ≈ {formatCurrency(usdEq, 'USD')}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
