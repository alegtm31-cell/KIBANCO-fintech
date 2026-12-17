import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { TAB_BACK_LABELS } from '../../types/finance';
import {
  buildPrefilledGmailScript,
  CLOUDFLARE_WORKER_SNIPPET,
  type BinanceSyncResult,
} from '../../services/binanceService';
import { formatCurrency } from '../../utils/currency';
import { SectionGuideBanner } from '../../components/layout/SectionGuideBanner';

export const IntegrationsPage: React.FC = () => {
  const {
    accounts,
    authUser,
    binanceConfig,
    activeTab,
    closeSubView,
    openAccountsView,
    updateBinanceConfig,
    syncBinanceNow,
  } = useFinanceStore();

  const [tab, setTab] = useState<'binance' | 'gmail'>('binance');
  const [showSecret, setShowSecret] = useState(false);
  const [showAdvancedProxy, setShowAdvancedProxy] = useState(false);
  const defaultEnvProxy =
    (import.meta.env.VITE_BINANCE_PROXY_URL as string | undefined) ?? '';
  const hasDefaultProxy = Boolean(defaultEnvProxy.trim());
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<BinanceSyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const usdtAccounts = accounts.filter(
    (a) => a.currency === 'USDT' || a.currency === 'USD'
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSyncBinance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError(null);
    setSyncResult(null);
    setSyncing(true);
    try {
      const res = await syncBinanceNow();
      setSyncResult(res);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : 'No se pudo sincronizar con Binance.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const prefilledGmailScript = buildPrefilledGmailScript({
    projectId:
      (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined) ||
      'kibanco',
    userUid: authUser?.uid ?? '',
  });

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={closeSubView}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526480] hover:text-[#162235]"
        >
          <ArrowLeft className="w-4 h-4" />
          {TAB_BACK_LABELS[activeTab]}
        </button>
        <h1 className="text-sm font-bold text-[#162235]">
          Conectar Binance y Cashea
        </h1>
        <span className="text-[11px] font-semibold text-[#1F6E58]">
          Solo lectura
        </span>
      </div>

      <SectionGuideBanner
        sectionId="integraciones"
        title="Automatiza tus saldos y alertas de forma segura"
        description="Conecta Binance mediante API oficial de solo lectura (sin permisos de retiro) y automatiza tus correos de Cashea y bancos venezolanos desde tu propio Gmail."
        steps={[
          'En Binance: crea una API Key marcando únicamente "Enable Reading".',
          'En Cashea y Bancos: copia el script ya pre-rellenado con tu usuario y pégalo en script.google.com.',
        ]}
      />

      {/* 2-Tab Selector */}
      <div className="grid grid-cols-2 gap-1.5 bg-[#EDF2F8] p-1 rounded-2xl border border-[#DCE4F0]">
        <button
          type="button"
          onClick={() => setTab('binance')}
          className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            tab === 'binance'
              ? 'bg-[#30476B] text-white'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          Binance (USDT)
        </button>
        <button
          type="button"
          onClick={() => setTab('gmail')}
          className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            tab === 'gmail'
              ? 'bg-[#6B5830] text-white'
              : 'text-[#526480] hover:text-[#162235]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          Cashea + Bancos
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: BINANCE READ-ONLY CONNECTION                      */}
      {/* ======================================================== */}
      {tab === 'binance' && (
        <div className="space-y-4">
          {/* Security Banner */}
          <div className="rounded-2xl bg-[#E7F4F0] border border-[#C2E2D8] p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#1F6E58] shrink-0 mt-0.5" />
            <p className="text-xs text-[#162235] leading-relaxed">
              <strong>100% seguro:</strong> usa únicamente una API Key con{' '}
              <strong>Enable Reading</strong> activado. Mantén desactivados
              Spot Trading y Retiros. Tus claves se guardan solo en tu
              dispositivo.
            </p>
          </div>

          {/* Easy 3-Step Visual Guide */}
          <section className="kb-card rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#162235]">
              Configuración rápida en 3 pasos
            </h2>
            <ol className="space-y-2.5 text-xs text-[#526480]">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#30476B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  1
                </span>
                <span>
                  En Binance ve a <strong>Perfil → Gestión de API → Crear API</strong>{' '}
                  (generada por el sistema), ponle nombre <code className="text-[#30476B]">Kibanco</code>{' '}
                  y deja marcada solo la casilla <strong>Habilitar lectura</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#30476B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  2
                </span>
                <div className="space-y-1.5">
                  <span>
                    Si aún no tienes URL de proxy: abre{' '}
                    <strong>dash.cloudflare.com → Workers → Create Worker</strong>,
                    pega nuestro código gratuito y pulsa Deploy.
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy('worker', CLOUDFLARE_WORKER_SNIPPET)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] hover:bg-[#DCE7F7]"
                    >
                      {copiedId === 'worker' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1F6E58]" />
                          Código del Worker copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar código Cloudflare Worker
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#30476B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  3
                </span>
                <span>
                  Pega tus datos abajo y presiona{' '}
                  <strong>Sincronizar saldo Binance</strong> para actualizar tu
                  cuenta automáticamente.
                </span>
              </li>
            </ol>
          </section>

          {/* Binance Credentials & Sync Form */}
          <form
            onSubmit={(e) => void handleSyncBinance(e)}
            className="kb-card rounded-2xl p-4 space-y-3"
          >
            <div>
              <label className="text-xs font-medium text-[#526480] block mb-1">
                Cuenta de Kibanco a actualizar
              </label>
              <select
                value={binanceConfig.targetAccountId}
                onChange={(e) =>
                  updateBinanceConfig({ targetAccountId: e.target.value })
                }
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
              >
                {(usdtAccounts.length ? usdtAccounts : accounts).map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatCurrency(acc.balance, acc.currency)})
                  </option>
                ))}
              </select>
            </div>

            {(!hasDefaultProxy || showAdvancedProxy) ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#526480]">
                    URL del Cloudflare Worker (proxy)
                  </label>
                  {hasDefaultProxy && (
                    <button
                      type="button"
                      onClick={() => setShowAdvancedProxy(false)}
                      className="text-[11px] text-[#30476B] hover:underline"
                    >
                      Ocultar
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  required={!hasDefaultProxy}
                  value={binanceConfig.proxyUrl || defaultEnvProxy}
                  onChange={(e) =>
                    updateBinanceConfig({ proxyUrl: e.target.value })
                  }
                  placeholder="https://kibanco-binance.tu-usuario.workers.dev"
                  className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235] placeholder:text-[#788BAB]"
                />
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] text-[#526480]">
                <span>Servidor puente configurado automáticamente</span>
                <button
                  type="button"
                  onClick={() => setShowAdvancedProxy(true)}
                  className="text-[#30476B] font-semibold hover:underline"
                >
                  Cambiar URL
                </button>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-[#526480] block mb-1">
                Binance API Key (Solo lectura)
              </label>
              <input
                type="text"
                required
                value={binanceConfig.apiKey}
                onChange={(e) => updateBinanceConfig({ apiKey: e.target.value })}
                placeholder="Pega tu API Key de Binance"
                className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs tabular-nums text-[#162235] placeholder:text-[#788BAB]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#526480] block mb-1">
                Binance API Secret
              </label>
              <div className="relative">
                <input
                  type={showSecret ? 'text' : 'password'}
                  required
                  value={binanceConfig.apiSecret}
                  onChange={(e) =>
                    updateBinanceConfig({ apiSecret: e.target.value })
                  }
                  placeholder="Pega tu Secret Key de Binance"
                  className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] pl-3 pr-10 py-2 text-xs tabular-nums text-[#162235] placeholder:text-[#788BAB]"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#788BAB] hover:text-[#30476B]"
                >
                  {showSecret ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {syncError && (
              <div className="rounded-xl bg-[#FBECEC] border border-[#ECCACA] p-3 flex items-start gap-2 text-xs text-[#9E3B3B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{syncError}</span>
              </div>
            )}

            {(syncResult || binanceConfig.lastSyncedAt) && (
              <div className="rounded-xl bg-[#E7F4F0] border border-[#C2E2D8] p-3 space-y-1 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#1F6E58]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saldo sincronizado
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      syncResult
                        ? syncResult.totalUsdt
                        : binanceConfig.lastSpotUsdt +
                            binanceConfig.lastFundingUsdt,
                      'USDT'
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-[#526480] tabular-nums">
                  Spot:{' '}
                  {formatCurrency(
                    syncResult ? syncResult.spotUsdt : binanceConfig.lastSpotUsdt,
                    'USDT'
                  )}{' '}
                  · Fondos/P2P:{' '}
                  {formatCurrency(
                    syncResult
                      ? syncResult.fundingUsdt
                      : binanceConfig.lastFundingUsdt,
                    'USDT'
                  )}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={syncing}
              className="w-full py-3 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              {syncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {syncing
                ? 'Consultando Spot y Fondos en Binance...'
                : 'Sincronizar saldo Binance ahora'}
            </button>
          </form>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: CASHEA + VENEZUELAN BANKS VIA GMAIL APPS SCRIPT   */}
      {/* ======================================================== */}
      {tab === 'gmail' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#F5F0E5] border border-[#C0B296] p-3.5 space-y-1">
            <p className="text-xs font-bold text-[#6B5830]">
              ¿Cómo funciona con Cashea y tus bancos?
            </p>
            <p className="text-xs text-[#526480] leading-relaxed">
              Como Cashea y los bancos venezolanos no ofrecen API pública, este
              script gratuito corre dentro de <strong>tu propio Gmail</strong>{' '}
              (Google Apps Script) cada 5 minutos: lee solo los correos de
              confirmación de <strong>Cashea, BNC, BDV, Mercantil y Banesco</strong>{' '}
              y los envía a tu Bandeja Bancaria de Kibanco.
            </p>
          </div>

          {/* Personal UID Card */}
          <section className="kb-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#162235]">
                  Tu identificador de usuario (UID)
                </p>
                <p className="text-[11px] text-[#526480] tabular-nums break-all mt-0.5">
                  {authUser?.uid ??
                    'Inicia sesión con Google para ver tu UID personal'}
                </p>
              </div>
              {authUser?.uid && (
                <button
                  type="button"
                  onClick={() => void handleCopy('uid', authUser.uid)}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] flex items-center gap-1"
                >
                  {copiedId === 'uid' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1F6E58]" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copiar UID
                    </>
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleCopy('gmail', prefilledGmailScript)}
              className="w-full py-3 rounded-xl bg-[#6B5830] hover:bg-[#574726] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {copiedId === 'gmail' ? (
                <>
                  <Check className="w-4 h-4" />
                  Script pre-configurado copiado al portapapeles
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar Script de Gmail (ya listo con tu UID)
                </>
              )}
            </button>
          </section>

          {/* 3-Step Setup */}
          <section className="kb-card rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#162235]">
              Activación en 3 pasos (1 sola vez)
            </h2>
            <ol className="space-y-2.5 text-xs text-[#526480]">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#6B5830] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  1
                </span>
                <span>
                  Entra a <strong>script.google.com</strong> con el Gmail donde
                  recibes tus correos de Cashea y bancos, crea un{' '}
                  <strong>Nuevo proyecto</strong> y pega el script que copiaste.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#6B5830] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  2
                </span>
                <span>
                  Guarda y presiona <strong>Ejecutar</strong> una vez sobre{' '}
                  <code className="text-[#30476B]">syncKibancoEmails</code> para
                  darle permiso de lectura a tu propio Gmail.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#6B5830] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  3
                </span>
                <span>
                  En el menú izquierdo toca <strong>Activadores (reloj)</strong>{' '}
                  → <strong>Añadir activador</strong> → Temporizador cada 5 o 10
                  minutos.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => openAccountsView(null)}
              className="w-full py-2.5 rounded-xl bg-[#E8EFFA] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] hover:bg-[#DCE7F7]"
            >
              Ir a Cuentas y Bandeja Bancaria
            </button>
          </section>
        </div>
      )}
    </div>
  );
};
