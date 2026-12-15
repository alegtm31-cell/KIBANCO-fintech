import React from 'react';
import {
  ChevronRight,
  Cloud,
  CloudOff,
  CreditCard,
  Download,
  Info,
  Landmark,
  LogIn,
  LogOut,
  RotateCcw,
  Scale,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { isFirebaseConfigured } from '../services/firebase';
import { exportTransactionsToCsv } from '../services/exportService';

export const ToolsPage: React.FC = () => {
  const {
    openAccountsView,
    authUser,
    loginGoogle,
    logoutGoogle,
    bankInbox,
    transactions,
    subscription,
    resetDemoData,
  } = useFinanceStore();

  const pendingInbox = bankInbox.filter((m) => !m.processed).length;

  const handleCsvDownload = () => {
    const csv = exportTransactionsToCsv(transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kibanco-movimientos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-base font-bold text-[#F9FAFB]">Herramientas</h1>

      {/* Cloud Sync / Auth Card */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                authUser
                  ? 'bg-[#10B981]/15 text-[#34D399]'
                  : 'bg-[#38BDF8]/15 text-[#38BDF8]'
              }`}
            >
              {authUser ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-[#F9FAFB]">
                {authUser
                  ? authUser.displayName ?? authUser.email
                  : 'Modo Local Offline-First'}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Plan <strong className="uppercase text-[#34D399]">{subscription.plan}</strong> ·{' '}
                {isFirebaseConfigured
                  ? authUser
                    ? 'Firestore sincronizado'
                    : 'Firebase listo para iniciar sesión'
                  : 'Configura .env.local para activar nube'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          {isFirebaseConfigured ? (
            authUser ? (
              <button
                onClick={() => void logoutGoogle()}
                className="flex-1 py-2 rounded-xl bg-[#090D16] border border-[#1F2937] text-xs font-semibold text-[#F87171] flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cerrar sesión
              </button>
            ) : (
              <button
                onClick={() => void loginGoogle()}
                className="flex-1 py-2 rounded-xl bg-[#10B981] text-[#090D16] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                Conectar con Google
              </button>
            )
          ) : (
            <button
              onClick={resetDemoData}
              className="flex-1 py-2 rounded-xl bg-[#090D16] border border-[#1F2937] text-xs font-semibold text-[#9CA3AF] hover:text-[#F9FAFB] flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar datos demo
            </button>
          )}
        </div>
      </section>

      {/* Active & Upcoming Tool Cards */}
      <div className="space-y-2.5">
        <button
          onClick={() => openAccountsView(null)}
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#38BDF8]/50 p-4 flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-[#F9FAFB]">
                  Cuentas & Sync BNC
                </p>
                {pendingInbox > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#38BDF8]/20 text-[#38BDF8]">
                    {pendingInbox}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Reconciliación 1-Clic, bandeja BNC y desglose por divisa
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>

        <button
          onClick={handleCsvDownload}
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#10B981]/50 p-4 flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#34D399] flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#F9FAFB]">
                Exportar Movimientos (.CSV)
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Exportación 100% libre compatible con Excel
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>

        {/* Preview of Phase 6 modules */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#111827]/60 border border-[#1F2937] p-3.5 opacity-80">
            <CreditCard className="w-5 h-5 text-[#FBBF24] mb-2" />
            <p className="text-xs font-bold text-[#F9FAFB]">Gestor Cashea</p>
            <p className="text-[10px] text-[#9CA3AF] mt-0.5">
              Línea y excedente · Fase 6
            </p>
          </div>
          <div className="rounded-2xl bg-[#111827]/60 border border-[#1F2937] p-3.5 opacity-80">
            <Scale className="w-5 h-5 text-[#38BDF8] mb-2" />
            <p className="text-xs font-bold text-[#F9FAFB]">Arbitraje VE</p>
            <p className="text-[10px] text-[#9CA3AF] mt-0.5">
              Brecha Bs vs Divisa · Fase 6
            </p>
          </div>
        </div>
      </div>

      {/* Legal Disclaimer */}
      <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] p-3.5 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#9CA3AF] shrink-0 mt-0.5" />
        <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
          <strong className="text-[#F9FAFB]">Aviso Legal e Independencia:</strong>{' '}
          Kibanco es una herramienta independiente de gestión financiera personal sin afiliación ni relación comercial con entidades bancarias ni plataformas externas (BNC, Cashea, Binance, etc.).
        </p>
      </div>
    </div>
  );
};
