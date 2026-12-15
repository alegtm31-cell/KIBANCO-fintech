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
          <h2 className="text-sm font-bold text-[#F9FAFB]">Tus Cuentas</h2>
          {pendingInboxCount > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
              {pendingInboxCount} BNC por revisar
            </span>
          )}
        </div>
        <button
          onClick={() => openAccountsView(null)}
          className="text-xs font-semibold text-[#38BDF8] flex items-center gap-0.5 hover:underline"
        >
          Ver detalle <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Horizontal Swipeable Cards */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 snap-x">
        {accounts.map((account) => {
          const Icon = ICON_MAP[account.icon] ?? Wallet;
          const usdEq = getAccountUsdValue(account, rates, false);

          return (
            <button
              key={account.id}
              onClick={() => openAccountsView(account.id)}
              className="snap-start shrink-0 w-44 rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#10B981]/50 p-3.5 text-left transition-all active:scale-[0.98]"
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center border border-[#1F2937]"
                  style={{
                    backgroundColor: `${account.color}1A`,
                    color: account.color,
                  }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#090D16] border border-[#1F2937] text-[#9CA3AF]">
                  {account.currency === 'VES' ? account.rateType : account.currency}
                </span>
              </div>

              <p className="text-xs font-semibold text-[#9CA3AF] truncate">
                {account.name}
              </p>
              <p className="text-base font-extrabold font-mono text-[#F9FAFB] mt-0.5 truncate">
                {formatCurrency(account.balance, account.currency)}
              </p>
              <p className="text-[11px] font-mono text-[#38BDF8] mt-1">
                ≈ {formatCurrency(usdEq, 'USD')}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
