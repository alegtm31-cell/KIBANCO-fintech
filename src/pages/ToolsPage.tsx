import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudOff,
  CreditCard,
  DatabaseBackup,
  Download,
  FileJson,
  HandCoins,
  Landmark,
  LogIn,
  LogOut,
  Repeat,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { SectionGuideBanner } from '../components/layout/SectionGuideBanner';
import { isFirebaseConfigured } from '../services/firebase';
import {
  buildFullDatabaseJson,
  exportTransactionsToCsv,
  parseAndValidateBackupJson,
  triggerFileDownload,
} from '../services/exportService';
import { calculateCasheaSummary } from '../utils/casheaCalculator';
import { formatCurrency, getExchangeGapPct } from '../utils/currency';
import { getQuincenaKey } from '../utils/quincena';

export const ToolsPage: React.FC = () => {
  const {
    openAccountsView,
    openSubView,
    authUser,
    loginGoogle,
    logoutGoogle,
    rates,
    financialProfile,
    casheaProfile,
    casheaPurchases,
    accounts,
    categories,
    transactions,
    savingsGoals,
    budgets,
    debts,
    shoppingLists,
    recurringPayments,
    bankInbox,
    subscription,
    resetDemoData,
    restoreFullBackup,
  } = useFinanceStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreFeedback, setRestoreFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);

  const pendingInbox = bankInbox.filter((m) => !m.processed).length;
  const casheaSummary = calculateCasheaSummary(
    casheaProfile,
    casheaPurchases,
    getQuincenaKey()
  );
  const gapPct = getExchangeGapPct(rates);
  const openDebtsCount = debts.filter((d) => d.status === 'open').length;
  const activeRecurringCount = recurringPayments.filter((r) => r.active).length;

  const handleCsvDownload = () => {
    const csv = exportTransactionsToCsv(transactions, accounts, categories);
    triggerFileDownload(
      csv,
      `kibanco-movimientos-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleJsonBackupDownload = () => {
    const json = buildFullDatabaseJson({
      rates,
      financialProfile,
      casheaProfile,
      accounts,
      categories,
      transactions,
      savingsGoals,
      casheaPurchases,
      budgets,
      debts,
      shoppingLists,
      recurringPayments,
    });
    triggerFileDownload(
      json,
      `kibanco-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8;'
    );
  };

  const handleJsonFileRestore = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const rawText = await file.text();
      const validated = parseAndValidateBackupJson(rawText);
      await restoreFullBackup(validated);
      setRestoreFeedback({
        type: 'ok',
        message: `Respaldo restaurado con éxito (${validated.accounts.length} cuentas, ${validated.transactions.length} movimientos).`,
      });
    } catch (err) {
      setRestoreFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo leer el archivo JSON seleccionado.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-[#F9FAFB]">Herramientas</h1>
        <span className="text-[11px] text-[#9CA3AF]">Suite Financiera VE</span>
      </div>

      <SectionGuideBanner
        sectionId="herramientas"
        title="Tu suite financiera completa"
        description="Conecta tu cuenta de Google para sincronizar en la nube, administra tus bancos, personaliza categorías y tipos de pago o usa las calculadoras venezolanas."
        steps={[
          'Toca "Conectar con Google" para guardar tus datos en Firestore y verlos desde casa o el trabajo.',
          'Entra a "Categorías y Tipos de Pago" para editar o agregar nuevas categorías y métodos.',
          'Usa Gestor Cashea, Arbitraje VE o Exportar .CSV / .JSON en cualquier momento.',
        ]}
      />

      {/* Cloud Sync & Subscription Status */}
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
                Plan{' '}
                <strong className="uppercase text-[#34D399]">
                  {subscription.plan}
                </strong>{' '}
                ·{' '}
                {isFirebaseConfigured
                  ? authUser
                    ? 'Cloud Firestore sincronizado'
                    : 'Firebase listo para conectar'
                  : 'Persistencia local activa'}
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

      {/* Main Advanced Modules */}
      <section className="space-y-2.5">
        {/* 1. Cuentas & Sync Bancario */}
        <button
          onClick={() => openAccountsView(null)}
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#38BDF8]/50 p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#F9FAFB]">
                  Cuentas, Bancos & Sync
                </p>
                {pendingInbox > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#38BDF8]/20 text-[#38BDF8]">
                    {pendingInbox} nuevos
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Agrega bancos (BDV, Mercantil, Banesco, BNC), wallets y cuadra saldos
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>

        {/* 1b. Categorías, Subcategorías y Tipos de Pago */}
        <button
          onClick={() => openSubView('categorias')}
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#10B981]/50 p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#34D399] flex items-center justify-center">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#F9FAFB]">
                Categorías y Tipos de Pago
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Edita categorías, subcategorías y formas de pago ({categories.length} cat.)
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>

        {/* 2. Gestor Completo de Cashea */}
        <button
          onClick={() => openSubView('cashea')}
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#FBBF24]/50 p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FBBF24]/15 text-[#FBBF24] flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#F9FAFB]">
                  Gestor Cashea & Excedente
                </p>
                <span className="text-[10px] font-mono font-bold text-[#34D399]">
                  {formatCurrency(casheaSummary.availableUsd, 'USD')} disp.
                </span>
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Línea aprobada, calculadora en caja y adelanto de cuotas
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>

        {/* 3. Calculadora de Arbitraje / Brecha Cambiaria */}
        <button
          onClick={() => openSubView('arbitraje')}
          className="w-full rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#10B981]/50 p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#34D399] flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#F9FAFB]">
                  Calculadora de Arbitraje Cambiario
                </p>
                <span className="text-[10px] font-mono font-bold text-[#FBBF24]">
                  +{gapPct.toFixed(1)}%
                </span>
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Compara Bs vs Divisas, tasa implícita y ahorro real
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>

        {/* Grid of 3 Practical Organizers: Pagar/Cobrar | Lista de Compras | Recurrentes */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => openSubView('deudas')}
            className="rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#34D399]/50 p-3 text-left transition-all"
          >
            <HandCoins className="w-5 h-5 text-[#34D399] mb-2" />
            <p className="text-xs font-bold text-[#F9FAFB]">Pagar / Cobrar</p>
            <p className="text-[10px] text-[#9CA3AF] mt-0.5">
              {openDebtsCount} activas
            </p>
          </button>

          <button
            onClick={() => openSubView('compras')}
            className="rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#38BDF8]/50 p-3 text-left transition-all"
          >
            <ShoppingCart className="w-5 h-5 text-[#38BDF8] mb-2" />
            <p className="text-xs font-bold text-[#F9FAFB]">Compras</p>
            <p className="text-[10px] text-[#9CA3AF] mt-0.5">
              {shoppingLists.length} listas + gráfica
            </p>
          </button>

          <button
            onClick={() => openSubView('recurrentes')}
            className="rounded-2xl bg-[#111827] border border-[#1F2937] hover:border-[#A78BFA]/50 p-3 text-left transition-all"
          >
            <Repeat className="w-5 h-5 text-[#A78BFA] mb-2" />
            <p className="text-xs font-bold text-[#F9FAFB]">Recurrentes</p>
            <p className="text-[10px] text-[#9CA3AF] mt-0.5">
              {activeRecurringCount} fijos/mes
            </p>
          </button>
        </div>
      </section>

      {/* Exportación Total (100% Libre — CSV & JSON Backup/Restore) */}
      <section className="rounded-3xl bg-[#111827] border border-[#1F2937] p-4 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#F9FAFB]">
            Exportación y Respaldo Libre (100% Tuyo)
          </h2>
          <p className="text-[11px] text-[#9CA3AF]">
            Descarga tus datos para Excel o guarda/restaura tu base completa
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={handleCsvDownload}
            className="w-full py-2.5 px-3.5 rounded-xl bg-[#090D16] border border-[#1F2937] hover:border-[#10B981]/50 text-xs font-bold text-[#34D399] flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Descargar Movimientos (.CSV para Excel)
            </span>
            <span className="text-[10px] font-mono text-[#9CA3AF]">
              {transactions.length} filas
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleJsonBackupDownload}
              className="py-2.5 px-3 rounded-xl bg-[#090D16] border border-[#1F2937] hover:border-[#38BDF8]/50 text-xs font-bold text-[#38BDF8] flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileJson className="w-4 h-4" />
              Respaldar (.JSON)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-2.5 px-3 rounded-xl bg-[#090D16] border border-[#1F2937] hover:border-[#FBBF24]/50 text-xs font-bold text-[#FBBF24] flex items-center justify-center gap-1.5 transition-colors"
            >
              <DatabaseBackup className="w-4 h-4" />
              Restaurar (.JSON)
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleJsonFileRestore(e)}
            className="hidden"
          />
        </div>

        {restoreFeedback && (
          <div
            className={`rounded-2xl p-3 flex items-center gap-2 text-xs border ${
              restoreFeedback.type === 'ok'
                ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#34D399]'
                : 'bg-[#F87171]/10 border-[#F87171]/35 text-[#F87171]'
            }`}
          >
            {restoreFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{restoreFeedback.message}</span>
          </div>
        )}
      </section>

      {/* Aviso Legal e Independencia */}
      <section className="rounded-3xl bg-[#090D16] border border-[#1F2937] p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#9CA3AF] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-[#F9FAFB]">
            Aviso Legal e Independencia
          </h3>
          <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
            <strong>Kibanco</strong> es una herramienta independiente de gestión y planificación financiera personal. No posee afiliación, patrocinio, representación ni conexión bancaria oficial con ninguna entidad financiera ni plataforma comercial mencionada por el usuario en sus registros (incluyendo BNC, BDV, Mercantil, Banesco, Cashea o Binance).
          </p>
        </div>
      </section>
    </div>
  );
};
