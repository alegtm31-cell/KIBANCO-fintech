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
  HelpCircle,
  Landmark,
  Link2,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Repeat,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShoppingCart,
  Sun,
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
    theme,
    setTheme,
    authUser,
    loginGoogle,
    logoutGoogle,
    openAuthGate,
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
    forceSyncFromCloud,
    setTutorialOpen,
  } = useFinanceStore();
  const [isSyncingNow, setIsSyncingNow] = useState(false);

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
        <h1 className="text-base font-bold text-[#162235]">Herramientas</h1>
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

      {/* Apariencia: Modo Claro / Modo Oscuro */}
      <section className="kb-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E8EFFA] text-[#30476B] flex items-center justify-center">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-[#162235]">Apariencia</p>
            <p className="text-[11px] text-[#526480]">
              {theme === 'dark' ? 'Modo oscuro activo' : 'Modo claro activo'}
            </p>
          </div>
        </div>

        <div className="flex bg-[#EDF2F8] border border-[#DCE4F0] rounded-xl p-0.5">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
              theme === 'light'
                ? 'bg-[#30476B] text-white'
                : 'text-[#526480] hover:text-[#162235]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Claro
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
              theme === 'dark'
                ? 'bg-[#30476B] text-white'
                : 'text-[#526480] hover:text-[#162235]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Oscuro
          </button>
        </div>
      </section>

      {/* Cloud Sync & Subscription Status */}
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                authUser
                  ? 'bg-[#E8EFFA] text-[#1F6E58]'
                  : 'bg-[#E8EFFA] text-[#30476B]'
              }`}
            >
              {authUser ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-[#162235]">
                {authUser
                  ? authUser.displayName ?? authUser.email
                  : 'Modo Local Offline-First'}
              </p>
              {authUser?.email && (
                <p className="text-[10px] text-[#526480]">{authUser.email}</p>
              )}
              <p className="text-[11px] text-[#526480]">
                Plan{' '}
                <strong className="uppercase text-[#1F6E58]">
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
              <>
                <button
                  onClick={async () => {
                    setIsSyncingNow(true);
                    try {
                      await forceSyncFromCloud();
                    } finally {
                      setIsSyncingNow(false);
                    }
                  }}
                  disabled={isSyncingNow}
                  className="flex-1 py-2 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingNow ? 'animate-spin' : ''}`} />
                  {isSyncingNow ? 'Sincronizando...' : 'Sincronizar ahora'}
                </button>
                <button
                  onClick={() => void logoutGoogle()}
                  className="py-2 px-3 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] text-xs font-semibold text-[#9E3B3B] flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Salir
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => void loginGoogle()}
                  className="flex-1 py-2 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Google
                </button>
                <button
                  onClick={openAuthGate}
                  className="flex-1 py-2 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-[#30476B] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Correo / Registro
                </button>
              </>
            )
          ) : (
            <button
              onClick={resetDemoData}
              className="flex-1 py-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] text-xs font-semibold text-[#526480] hover:text-[#162235] flex items-center justify-center gap-1.5"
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
          className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#788BAB] p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8EFFA] text-[#30476B] flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#162235]">
                  Cuentas, Bancos & Sync
                </p>
                {pendingInbox > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#E8EFFA] text-[#30476B]">
                    {pendingInbox} nuevos
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#526480]">
                Bancos, wallets y saldos
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#526480]" />
        </button>

        {/* 1b. Categorías, Subcategorías y Tipos de Pago */}
        <button
          onClick={() => openSubView('categorias')}
          className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#788BAB] p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8EFFA] text-[#1F6E58] flex items-center justify-center">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#162235]">
                Categorías y Tipos de Pago
              </p>
              <p className="text-[11px] text-[#526480]">
                {categories.length} categorías editables
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#526480]" />
        </button>

        {/* 1c. Conectar Binance (Solo Lectura) y Gmail (Cashea + Bancos) */}
        <button
          onClick={() => openSubView('integraciones')}
          className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#788BAB] p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5F0E5] text-[#6B5830] flex items-center justify-center">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#162235]">
                Binance y Cashea
              </p>
              <p className="text-[11px] text-[#526480]">
                Sincronización solo lectura
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#526480]" />
        </button>

        {/* 2. Gestor Completo de Cashea */}
        <button
          onClick={() => openSubView('cashea')}
          className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#C0B296] p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5F0E5] text-[#6B5830] flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#162235]">
                  Gestor Cashea & Excedente
                </p>
                <span className="text-[10px] tabular-nums font-bold text-[#1F6E58]">
                  {formatCurrency(casheaSummary.availableUsd, 'USD')} disp.
                </span>
              </div>
              <p className="text-[11px] text-[#526480]">
                Cupo, excedente y cuotas
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#526480]" />
        </button>

        {/* 3. Calculadora de Arbitraje / Brecha Cambiaria */}
        <button
          onClick={() => openSubView('arbitraje')}
          className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#788BAB] p-3.5 flex items-center justify-between text-left transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8EFFA] text-[#1F6E58] flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#162235]">
                  Calculadora de Arbitraje Cambiario
                </p>
                <span className="text-[10px] tabular-nums font-bold text-[#6B5830]">
                  +{gapPct.toFixed(1)}%
                </span>
              </div>
              <p className="text-[11px] text-[#526480]">
                Bs vs Divisas
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#526480]" />
        </button>

        {/* Grid of 3 Practical Organizers: Pagar/Cobrar | Lista de Compras | Recurrentes */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => openSubView('deudas')}
            className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#C2E2D8] p-3 text-left transition-all"
          >
            <HandCoins className="w-5 h-5 text-[#1F6E58] mb-2" />
            <p className="text-xs font-bold text-[#162235]">Pagar / Cobrar</p>
            <p className="text-[10px] text-[#526480] mt-0.5">
              {openDebtsCount} activas
            </p>
          </button>

          <button
            onClick={() => openSubView('compras')}
            className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#788BAB] p-3 text-left transition-all"
          >
            <ShoppingCart className="w-5 h-5 text-[#30476B] mb-2" />
            <p className="text-xs font-bold text-[#162235]">Compras</p>
            <p className="text-[10px] text-[#526480] mt-0.5">
              {shoppingLists.length} listas + gráfica
            </p>
          </button>

          <button
            onClick={() => openSubView('recurrentes')}
            className="rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] hover:border-[#788BAB] p-3 text-left transition-all"
          >
            <Repeat className="w-5 h-5 text-[#788BAB] mb-2" />
            <p className="text-xs font-bold text-[#162235]">Recurrentes</p>
            <p className="text-[10px] text-[#526480] mt-0.5">
              {activeRecurringCount} fijos/mes
            </p>
          </button>
        </div>
      </section>

      {/* Exportación y Respaldo (Compact 3-button row) */}
      <section className="kb-card rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#162235]">
          Exportar y respaldar
        </h2>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCsvDownload}
            className="py-2.5 px-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] hover:border-[#788BAB] text-xs font-semibold text-[#1F6E58] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={handleJsonBackupDownload}
            className="py-2.5 px-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] hover:border-[#788BAB] text-xs font-semibold text-[#30476B] flex items-center justify-center gap-1.5 transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" />
            Respaldar
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-2 rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] hover:border-[#C0B296] text-xs font-semibold text-[#6B5830] flex items-center justify-center gap-1.5 transition-colors"
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            Restaurar
          </button>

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
                ? 'bg-[#E7F4F0] border-[#C7D5EB] text-[#1F6E58]'
                : 'bg-[#FBECEC] border-[#ECCACA] text-[#9E3B3B]'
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

      {/* Tutorial de Bienvenida */}
      <button
        type="button"
        onClick={() => setTutorialOpen(true)}
        className="w-full rounded-2xl bg-[#FFFFFF] border border-[#DCE4F0] p-4 flex items-center justify-between gap-3 text-left hover:border-[#C7D5EB] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E8EFFA] text-[#30476B] flex items-center justify-center shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#162235]">
              Tutorial de bienvenida
            </p>
            <p className="text-[11px] text-[#526480]">
              Repasa en 3 pasos cómo sacar provecho a Kibanco
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#788BAB] shrink-0" />
      </button>

      {/* Aviso Legal e Independencia */}
      <section className="rounded-3xl bg-[#F4F7FB] border border-[#DCE4F0] p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#526480] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-[#162235]">
            Aviso Legal e Independencia
          </h3>
          <p className="text-[11px] text-[#526480] leading-relaxed">
            <strong>Kibanco</strong> es una herramienta independiente de gestión y planificación financiera personal. No posee afiliación, patrocinio, representación ni conexión bancaria oficial con ninguna entidad financiera ni plataforma comercial mencionada por el usuario en sus registros (incluyendo BNC, BDV, Mercantil, Banesco, Cashea o Binance).
          </p>
        </div>
      </section>
    </div>
  );
};
