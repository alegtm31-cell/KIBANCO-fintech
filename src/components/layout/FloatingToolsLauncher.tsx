import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  HandCoins,
  Landmark,
  LayoutGrid,
  Repeat,
  ShoppingCart,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { SubView } from '../../types/finance';
import { calculateCasheaSummary } from '../../utils/casheaCalculator';
import { formatCurrency } from '../../utils/currency';
import { getQuincenaKey } from '../../utils/quincena';

export const FloatingToolsLauncher: React.FC = () => {
  const {
    subView,
    openAccountsView,
    openSubView,
    accounts,
    bankInbox,
    casheaProfile,
    casheaPurchases,
    debts,
    shoppingLists,
    recurringPayments,
  } = useFinanceStore();

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const pendingInbox = bankInbox.filter((m) => !m.processed).length;
  const casheaSummary = calculateCasheaSummary(
    casheaProfile,
    casheaPurchases,
    getQuincenaKey()
  );
  const openDebtsCount = debts.filter((d) => d.status === 'open').length;
  const activeRecurringCount = recurringPayments.filter((r) => r.active).length;

  const items: {
    id: SubView;
    label: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    onSelect: () => void;
  }[] = [
    {
      id: 'cuentas',
      label: 'Cuentas, Bancos & Sync',
      meta:
        pendingInbox > 0
          ? `${pendingInbox} mov. nuevos`
          : `${accounts.length} cuentas`,
      icon: Landmark,
      accentClass: 'bg-[#E8EFFA] text-[#30476B]',
      onSelect: () => openAccountsView(null),
    },
    {
      id: 'cashea',
      label: 'Gestor Cashea & Excedente',
      meta: `${formatCurrency(casheaSummary.availableUsd, 'USD')} disp.`,
      icon: CreditCard,
      accentClass: 'bg-[#F5F0E5] text-[#6B5830]',
      onSelect: () => openSubView('cashea'),
    },
    {
      id: 'deudas',
      label: 'Pagar / Cobrar',
      meta: `${openDebtsCount} activas`,
      icon: HandCoins,
      accentClass: 'bg-[#E7F4F0] text-[#1F6E58]',
      onSelect: () => openSubView('deudas'),
    },
    {
      id: 'compras',
      label: 'Compras',
      meta: `${shoppingLists.length} listas`,
      icon: ShoppingCart,
      accentClass: 'bg-[#E8EFFA] text-[#30476B]',
      onSelect: () => openSubView('compras'),
    },
    {
      id: 'recurrentes',
      label: 'Recurrentes',
      meta: `${activeRecurringCount} fijos/mes`,
      icon: Repeat,
      accentClass: 'bg-[#EDF2F8] text-[#526480]',
      onSelect: () => openSubView('recurrentes'),
    },
  ];

  return (
    <>
      {/* Click-away backdrop */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="kb-backdrop-enter fixed inset-0 z-30 bg-[#162235]/25"
        />
      )}

      {/* Bottom-right FAB + Upward Expanding Menu inside app column */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[82px] z-40 flex justify-center">
        <div className="w-full max-w-xl px-4 flex flex-col items-end">
          {/* Upward Expanding Panel */}
          <div
            aria-hidden={!isOpen}
            className={`mb-2.5 w-72 rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] overflow-hidden origin-bottom-right transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isOpen
                ? 'scale-100 translate-y-0 opacity-100 pointer-events-auto'
                : 'scale-95 translate-y-2 opacity-0 pointer-events-none'
            }`}
          >
            <ul className="divide-y divide-[#EDF2F8]">
              {items.map((item) => {
                const Icon = item.icon;
                const isCurrent = subView === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      tabIndex={isOpen ? 0 : -1}
                      onClick={() => {
                        setIsOpen(false);
                        item.onSelect();
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors ${
                        isCurrent
                          ? 'bg-[#E8EFFA]'
                          : 'hover:bg-[#F4F7FB]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.accentClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-[#162235] truncate">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium tabular-nums text-[#526480] shrink-0">
                        {item.meta}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Floating Action Button */}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={
              isOpen ? 'Cerrar accesos rápidos' : 'Abrir herramientas rápidas'
            }
            onClick={() => setIsOpen((v) => !v)}
            className={`pointer-events-auto relative w-12 h-12 rounded-2xl text-white flex items-center justify-center transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 ${
              isOpen
                ? 'bg-[#30476B] hover:bg-[#243754]'
                : 'bg-[#6B5830] hover:bg-[#574726]'
            }`}
          >
            <span
              className={`inline-flex transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isOpen ? 'rotate-90' : 'rotate-0'
              }`}
            >
              {isOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <LayoutGrid className="w-5 h-5" />
              )}
            </span>
            {!isOpen && pendingInbox > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#30476B] border-2 border-[#FFFFFF]" />
            )}
          </button>
        </div>
      </div>
    </>
  );
};
