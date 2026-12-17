import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  CreditCard,
  Landmark,
  Layers,
  MessageSquareText,
  Mic,
  MicOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { KibancoSelect } from '../ui/KibancoSelect';
import { useFinanceStore } from '../../store/useFinanceStore';
import type {
  CasheaInstallmentCount,
  CasheaLineType,
  CurrencyCode,
} from '../../types/finance';
import {
  CASHEA_DOWN_PAYMENT_PRESETS,
  calculateCasheaSummary,
  simulateCasheaPurchase,
} from '../../utils/casheaCalculator';
import {
  convertToUsd,
  convertUsdToVes,
  formatCurrency,
  formatRate,
} from '../../utils/currency';
import { formatShortDate, getQuincenaKey } from '../../utils/quincena';
import {
  isSpeechRecognitionSupported,
  parseVoiceTransaction,
  startSpanishVoiceRecognition,
} from '../../utils/voiceParser';

type QuickMode = 'expense' | 'income' | 'transfer' | 'cashea';

export const QuickAddSheet: React.FC = () => {
  const {
    isQuickAddOpen,
    setQuickAddOpen,
    quickAddDefaultAccountId,
    setSmsModalOpen,
    openSubView,
    accounts,
    categories,
    paymentMethods,
    savingsGoals,
    rates,
    casheaProfile,
    casheaPurchases,
    addQuickTransaction,
    addMulticurrencyTransfer,
    addCasheaPurchase,
    addPaymentMethod,
  } = useFinanceStore();

  const [mode, setMode] = useState<QuickMode>('expense');
  const [amountStr, setAmountStr] = useState('');
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [usedVoiceSource, setUsedVoiceSource] = useState(false);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  // Standard income/expense fields
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 'acc-bnc');
  const [inputCurrency, setInputCurrency] = useState<CurrencyCode>(
    accounts[0]?.currency ?? 'VES'
  );
  const [categoryId, setCategoryId] = useState('cat-alimentacion');
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [catSearch, setCatSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(
    paymentMethods[0] ?? 'Pago Móvil'
  );
  const [addingPayMethod, setAddingPayMethod] = useState(false);
  const [newPayMethodText, setNewPayMethodText] = useState('');
  const [goalId, setGoalId] = useState<string>('');
  const [goalAction, setGoalAction] = useState<'contribute' | 'execute'>(
    'contribute'
  );
  const [note, setNote] = useState('');

  // Multi-currency transfer fields
  const [fromAccountId, setFromAccountId] = useState(
    accounts.find((a) => a.currency === 'USDT')?.id ?? accounts[0]?.id ?? ''
  );
  const [toAccountId, setToAccountId] = useState(
    accounts.find((a) => a.currency === 'VES')?.id ?? accounts[1]?.id ?? ''
  );
  const [transferRateStr, setTransferRateStr] = useState(
    String(rates.parallelUsdt)
  );

  // Cashea purchase fields
  const [casheaLineType, setCasheaLineType] =
    useState<CasheaLineType>('principal');
  const [merchant, setMerchant] = useState('');
  const [downPaymentPct, setDownPaymentPct] = useState<number>(
    casheaProfile.defaultDownPaymentPct
  );
  const [installmentsCount, setInstallmentsCount] =
    useState<CasheaInstallmentCount>(3);
  const [casheaHistorical, setCasheaHistorical] = useState(false);
  const [casheaAlreadyPaid, setCasheaAlreadyPaid] = useState(0);
  const [casheaNextDueDate, setCasheaNextDueDate] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [casheaPayAccountId, setCasheaPayAccountId] = useState(
    accounts.find((a) => a.currency === 'VES')?.id ?? accounts[0]?.id ?? ''
  );

  const selectedAccount =
    accounts.find((a) => a.id === accountId) ?? accounts[0];
  const fromAccount =
    accounts.find((a) => a.id === fromAccountId) ?? accounts[0];
  const toAccount =
    accounts.find((a) => a.id === toAccountId && a.id !== fromAccount?.id) ??
    accounts.find((a) => a.id !== fromAccount?.id) ??
    accounts[0];
  const casheaPayAccount =
    accounts.find((a) => a.id === casheaPayAccountId) ?? accounts[0];

  useEffect(() => {
    if (selectedAccount) {
      setInputCurrency(selectedAccount.currency);
    }
  }, [selectedAccount]);

  useEffect(() => {
    if (!fromAccount || !toAccount) return;
    const usesUsdt =
      fromAccount.currency === 'USDT' ||
      toAccount.currency === 'USDT' ||
      fromAccount.rateType === 'PARALLEL' ||
      toAccount.rateType === 'PARALLEL';
    const usesEur =
      fromAccount.currency === 'EUR' || toAccount.currency === 'EUR';

    if (usesEur && (fromAccount.currency === 'VES' || toAccount.currency === 'VES')) {
      setTransferRateStr(String(rates.eurBcv));
    } else if (usesUsdt) {
      setTransferRateStr(String(rates.parallelUsdt));
    } else {
      setTransferRateStr(String(rates.bcvUsd));
    }
  }, [
    fromAccount?.id,
    toAccount?.id,
    rates.parallelUsdt,
    rates.bcvUsd,
    rates.eurBcv,
    fromAccount,
    toAccount,
  ]);

  useEffect(() => {
    if (isQuickAddOpen) {
      setDownPaymentPct(casheaProfile.defaultDownPaymentPct);
      setVoiceFeedback(null);
      setUsedVoiceSource(false);
      if (quickAddDefaultAccountId) {
        const target = accounts.find((a) => a.id === quickAddDefaultAccountId);
        if (target) {
          setAccountId(target.id);
          setFromAccountId(target.id);
          setCasheaPayAccountId(target.id);
          setInputCurrency(target.currency);
          setMode('expense');
        }
      }
    } else {
      stopVoiceRef.current?.();
      setIsListening(false);
    }
  }, [
    isQuickAddOpen,
    quickAddDefaultAccountId,
    accounts,
    casheaProfile.defaultDownPaymentPct,
  ]);

  const filteredCategories = useMemo(() => {
    const targetType = mode === 'income' ? 'income' : 'expense';
    return categories.filter((c) => c.type === targetType);
  }, [categories, mode]);

  // Interactive search matches across categories AND subcategories
  const categorySearchHits = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return [];
    const hits: {
      catId: string;
      catName: string;
      catColor: string;
      subId: string;
      subName: string;
    }[] = [];

    for (const cat of filteredCategories) {
      if (cat.name.toLowerCase().includes(q)) {
        hits.push({
          catId: cat.id,
          catName: cat.name,
          catColor: cat.color,
          subId: cat.subcategories[0]?.id ?? '',
          subName: cat.subcategories[0]?.name ?? 'General',
        });
      }
      for (const sub of cat.subcategories) {
        if (sub.name.toLowerCase().includes(q)) {
          hits.push({
            catId: cat.id,
            catName: cat.name,
            catColor: cat.color,
            subId: sub.id,
            subName: sub.name,
          });
        }
      }
    }
    return hits.slice(0, 8);
  }, [catSearch, filteredCategories]);

  const activeCategory =
    filteredCategories.find((c) => c.id === categoryId) ?? filteredCategories[0];

  useEffect(() => {
    if (activeCategory) {
      setCategoryId(activeCategory.id);
      setSubcategoryId(activeCategory.subcategories[0]?.id ?? '');
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isQuickAddOpen) return null;

  const numericAmount = Number.parseFloat(amountStr) || 0;

  const handleToggleVoice = () => {
    if (isListening) {
      stopVoiceRef.current?.();
      setIsListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setVoiceFeedback(
        'Tu navegador no soporta dictado por voz (usa Chrome o Edge).'
      );
      return;
    }
    setVoiceFeedback('Escuchando... di ej. "Gasté 850 Bs en pasaje con pago móvil desde Mercantil"');
    setIsListening(true);
    stopVoiceRef.current = startSpanishVoiceRecognition({
      onResult: (transcript) => {
        const parsed = parseVoiceTransaction(
          transcript,
          accounts,
          categories,
          paymentMethods
        );
        setMode(parsed.type);
        if (parsed.amount !== null) setAmountStr(String(parsed.amount));
        if (parsed.accountId) setAccountId(parsed.accountId);
        if (parsed.currency) setInputCurrency(parsed.currency);
        if (parsed.categoryId) setCategoryId(parsed.categoryId);
        if (parsed.subcategoryId) setSubcategoryId(parsed.subcategoryId);
        if (parsed.paymentMethod) setPaymentMethod(parsed.paymentMethod);
        setNote(parsed.note);
        setUsedVoiceSource(true);
        setVoiceFeedback(`Dictado detectado: "${transcript}"`);
        setIsListening(false);
      },
      onError: () => {
        setVoiceFeedback('No se pudo escuchar con claridad. Intenta de nuevo.');
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
  };

  const effectiveRateMode = selectedAccount?.rateType ?? rates.activeRateMode;
  const txUsdPreview = convertToUsd(
    numericAmount,
    inputCurrency,
    rates,
    effectiveRateMode
  );
  const txVesPreview = convertUsdToVes(txUsdPreview, rates, effectiveRateMode);

  const isCrossCurrency =
    fromAccount && toAccount && fromAccount.currency !== toAccount.currency;
  const parsedTransferRate =
    Number.parseFloat(transferRateStr) || rates.parallelUsdt;
  let transferDestinationPreview = numericAmount;
  if (fromAccount && toAccount && isCrossCurrency) {
    if (fromAccount.currency !== 'VES' && toAccount.currency === 'VES') {
      transferDestinationPreview = numericAmount * parsedTransferRate;
    } else if (fromAccount.currency === 'VES' && toAccount.currency !== 'VES') {
      transferDestinationPreview =
        parsedTransferRate > 0 ? numericAmount / parsedTransferRate : 0;
    } else {
      transferDestinationPreview = numericAmount * parsedTransferRate;
    }
  }

  const casheaSummary = calculateCasheaSummary(
    casheaProfile,
    casheaPurchases,
    getQuincenaKey()
  );
  const casheaAvailableLine =
    casheaLineType === 'cotidiana'
      ? casheaSummary.dailyAvailableUsd
      : casheaSummary.availableUsd;
  const casheaSim = simulateCasheaPurchase(
    numericAmount,
    downPaymentPct,
    installmentsCount,
    casheaAvailableLine
  );
  const casheaInitialVes = casheaSim.totalCashTodayUsd * rates.bcvUsd;

  const activeGoals = savingsGoals.filter((g) => g.status === 'active');

  const resetAndClose = () => {
    setAmountStr('');
    setNote('');
    setMerchant('');
    setGoalId('');
    setCatSearch('');
    setQuickAddOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) return;

    if (mode === 'expense' || mode === 'income') {
      if (!selectedAccount) return;
      addQuickTransaction({
        type: mode,
        amountOriginal: numericAmount,
        currencyOriginal: inputCurrency,
        accountId: selectedAccount.id,
        categoryId: activeCategory?.id ?? null,
        subcategoryId: subcategoryId || null,
        goalId: goalId || null,
        goalAction,
        paymentMethod: paymentMethod || null,
        source: usedVoiceSource ? 'voice' : 'manual',
        note,
      });
      setAmountStr('');
      setNote('');
      setGoalId('');
      setCatSearch('');
      return;
    }

    if (mode === 'transfer') {
      if (!fromAccount || !toAccount || fromAccount.id === toAccount.id) return;
      addMulticurrencyTransfer({
        fromAccountId: fromAccount.id,
        toAccountId: toAccount.id,
        amountFrom: numericAmount,
        exchangeRate: parsedTransferRate,
        note,
      });
      setAmountStr('');
      setNote('');
      return;
    }

    if (mode === 'cashea') {
      if ((!casheaHistorical && !casheaPayAccount) || !merchant.trim()) return;
      addCasheaPurchase({
        merchant: merchant.trim(),
        lineType: casheaLineType,
        totalAmountUsd: numericAmount,
        downPaymentPct,
        installmentsCount,
        paymentAccountId: casheaPayAccount?.id,
        categoryId: 'cat-cashea',
        note,
        isHistorical: casheaHistorical,
        alreadyPaidCount: casheaHistorical ? casheaAlreadyPaid : 0,
        nextDueDate: casheaHistorical ? casheaNextDueDate : undefined,
      });
      setAmountStr('');
      setMerchant('');
      setNote('');
      setCasheaHistorical(false);
      setCasheaAlreadyPaid(0);
    }
  };

  const swapTransferAccounts = () => {
    if (!fromAccount || !toAccount) return;
    setFromAccountId(toAccount.id);
    setToAccountId(fromAccount.id);
  };

  const currentDisplayUnit: CurrencyCode =
    mode === 'cashea'
      ? 'USD'
      : mode === 'transfer'
        ? fromAccount?.currency ?? 'USD'
        : inputCurrency;

  return (
    <div
      className="kb-backdrop-enter fixed inset-0 z-50 bg-[#162235]/50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={resetAndClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Nuevo movimiento"
        className="kb-sheet-enter w-full max-w-xl max-h-[92dvh] bg-[#FFFFFF] border-t sm:border border-[#DCE4F0] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[#EDF2F8] shrink-0">
          <h2 className="text-base font-bold text-[#162235]">
            Nuevo movimiento
          </h2>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleVoice}
              title="Dictar movimiento por voz"
              className={`h-8 inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                isListening
                  ? 'bg-[#FBECEC] text-[#9E3B3B] animate-pulse'
                  : 'bg-[#EDF2F8] text-[#1F6E58] hover:bg-[#E8EFFA]'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-3.5 h-3.5" /> Detener
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" /> Voz
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickAddOpen(false);
                setSmsModalOpen(true);
              }}
              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#EDF2F8] text-xs font-semibold text-[#30476B] hover:bg-[#E8EFFA] transition-colors"
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              SMS
            </button>
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Cerrar"
              className="w-8 h-8 rounded-lg bg-[#EDF2F8] flex items-center justify-center text-[#526480] hover:text-[#162235] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Voice Feedback Strip */}
        {voiceFeedback && (
          <div className="px-4 py-2 bg-[#E7F4F0] border-b border-[#C2E2D8] text-xs font-medium text-[#1F6E58] shrink-0">
            {voiceFeedback}
          </div>
        )}

        {/* 4-Mode Segmented Control */}
        <div className="px-4 pt-3 shrink-0">
          <div className="grid grid-cols-4 gap-1 bg-[#EDF2F8] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('expense')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                mode === 'expense'
                  ? 'bg-[#FFFFFF] text-[#9E3B3B]'
                  : 'text-[#526480] hover:text-[#162235]'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Egreso
            </button>
            <button
              type="button"
              onClick={() => setMode('income')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                mode === 'income'
                  ? 'bg-[#FFFFFF] text-[#1F6E58]'
                  : 'text-[#526480] hover:text-[#162235]'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Ingreso
            </button>
            <button
              type="button"
              onClick={() => setMode('transfer')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                mode === 'transfer'
                  ? 'bg-[#FFFFFF] text-[#30476B]'
                  : 'text-[#526480] hover:text-[#162235]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Cambiar
            </button>
            <button
              type="button"
              onClick={() => setMode('cashea')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                mode === 'cashea'
                  ? 'bg-[#FFFFFF] text-[#6B5830]'
                  : 'text-[#526480] hover:text-[#162235]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Cashea
            </button>
          </div>
        </div>

        {/* Flush Amount Input Strip */}
        <div
          onClick={() => amountInputRef.current?.focus()}
          className="px-4 py-3 border-b border-[#EDF2F8] cursor-text shrink-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#526480]">
              {mode === 'cashea'
                ? 'Precio total (USD)'
                : mode === 'transfer'
                  ? `Monto origen (${fromAccount?.currency ?? 'USD'})`
                  : 'Monto'}
            </span>

            {(mode === 'expense' || mode === 'income') && (
              <div
                className="flex bg-[#EDF2F8] rounded-lg p-0.5 gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {(['VES', 'USD', 'USDT'] as CurrencyCode[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setInputCurrency(cur)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      inputCurrency === cur
                        ? 'bg-[#30476B] text-white'
                        : 'text-[#526480] hover:text-[#162235]'
                    }`}
                  >
                    {cur === 'VES' ? 'Bs' : cur}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="text-sm font-bold text-[#526480]">
              {currentDisplayUnit === 'VES' ? 'Bs' : currentDisplayUnit}
            </span>
            <input
              ref={amountInputRef}
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              value={amountStr}
              onChange={(e) => {
                const normalized = e.target.value
                  .replace(/,/g, '.')
                  .replace(/[^0-9.]/g, '');
                const parts = normalized.split('.');
                const cleaned =
                  parts.length > 2
                    ? `${parts[0]}.${parts.slice(1).join('')}`
                    : normalized;
                setAmountStr(cleaned);
              }}
              placeholder="0.00"
              className="w-full bg-transparent text-right text-3xl font-bold tabular-nums text-[#162235] focus:outline-none"
            />
          </div>

          {(mode === 'expense' || mode === 'income') && numericAmount > 0 && (
            <p className="text-[11px] tabular-nums text-[#30476B] text-right mt-0.5">
              {inputCurrency === 'VES'
                ? `≈ ${formatCurrency(txUsdPreview, 'USD')} (${effectiveRateMode})`
                : `≈ ${formatCurrency(txVesPreview, 'VES')} (${effectiveRateMode})`}
            </p>
          )}
        </div>

        {/* Scrollable Form */}
        <form
          id="quick-add-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4"
        >
          {/* MODE 1 & 2: EGRESO / INGRESO */}
          {(mode === 'expense' || mode === 'income') && (
            <div className="space-y-4">
              {/* Account + Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-semibold text-[#526480] flex items-center gap-1">
                      <Landmark className="w-3.5 h-3.5 text-[#30476B]" />
                      Cuenta
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(false);
                        openSubView('cuentas');
                      }}
                      className="text-[11px] font-semibold text-[#30476B] hover:underline"
                    >
                      + Bancos
                    </button>
                  </div>
                  <KibancoSelect
                    title="Seleccionar Banco / Cuenta"
                    value={accountId}
                    onChange={setAccountId}
                    icon={<Landmark className="w-4 h-4" />}
                    options={accounts.map((acc) => ({
                      value: acc.id,
                      label: acc.name,
                      sublabel: formatCurrency(acc.balance, acc.currency, true),
                      badge: acc.currency === 'VES' ? 'Bs' : acc.currency,
                      dotColor: acc.color,
                    }))}
                    footerAction={{
                      label: 'Agregar o gestionar bancos',
                      onClick: () => {
                        setQuickAddOpen(false);
                        openSubView('cuentas');
                      },
                    }}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-semibold text-[#526480] flex items-center gap-1">
                      <Wallet className="w-3.5 h-3.5 text-[#30476B]" />
                      Método
                    </label>
                    <button
                      type="button"
                      onClick={() => setAddingPayMethod((v) => !v)}
                      className="text-[11px] font-semibold text-[#30476B] hover:underline"
                    >
                      {addingPayMethod ? 'Listo' : '+ Nuevo'}
                    </button>
                  </div>
                  {addingPayMethod ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newPayMethodText}
                        onChange={(e) => setNewPayMethodText(e.target.value)}
                        placeholder="Ej. Biopago, Wally..."
                        className="w-full min-h-[46px] rounded-xl bg-[#F4F7FB] border border-[#30476B] px-3 py-2 text-xs text-[#162235]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newPayMethodText.trim()) {
                            addPaymentMethod(newPayMethodText.trim());
                            setPaymentMethod(newPayMethodText.trim());
                            setNewPayMethodText('');
                          }
                          setAddingPayMethod(false);
                        }}
                        className="min-h-[46px] px-3.5 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white shrink-0 flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <KibancoSelect
                      title="Tipo de pago"
                      value={paymentMethod}
                      onChange={setPaymentMethod}
                      icon={<Wallet className="w-4 h-4" />}
                      searchable
                      options={paymentMethods.map((pm) => ({
                        value: pm,
                        label: pm,
                      }))}
                      footerAction={{
                        label: 'Agregar nuevo tipo de pago',
                        onClick: () => setAddingPayMethod(true),
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Category & Subcategory (Flat section, no nested card) */}
              <div className="pt-3 border-t border-[#EDF2F8] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#526480] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Buscar categoría (ej. farmacia, delivery)..."
                      className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] pl-8 pr-3 py-2 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddOpen(false);
                      openSubView('categorias');
                    }}
                    className="px-2.5 py-2 rounded-xl bg-[#EDF2F8] text-xs font-semibold text-[#30476B] hover:bg-[#E8EFFA] inline-flex items-center gap-1 shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                </div>

                {categorySearchHits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {categorySearchHits.map((hit, idx) => (
                      <button
                        key={`${hit.catId}-${hit.subId}-${idx}`}
                        type="button"
                        onClick={() => {
                          setCategoryId(hit.catId);
                          setSubcategoryId(hit.subId);
                          setCatSearch('');
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#E8EFFA] text-[11px] font-semibold text-[#162235]"
                      >
                        {hit.catName} →{' '}
                        <span className="text-[#30476B]">{hit.subName}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-[#526480] flex items-center gap-1 mb-1">
                      <Tag className="w-3.5 h-3.5 text-[#30476B]" />
                      Categoría
                    </label>
                    <KibancoSelect
                      title="Seleccionar Categoría"
                      value={activeCategory?.id ?? ''}
                      searchable
                      icon={<Tag className="w-4 h-4" />}
                      onChange={(val) => {
                        const nextCat = filteredCategories.find(
                          (c) => c.id === val
                        );
                        setCategoryId(val);
                        setSubcategoryId(nextCat?.subcategories[0]?.id ?? '');
                      }}
                      options={filteredCategories.map((cat) => ({
                        value: cat.id,
                        label: cat.name,
                        sublabel: `${cat.subcategories.length} subcategorías`,
                        dotColor: cat.color,
                      }))}
                      footerAction={{
                        label: 'Editar o crear categorías',
                        onClick: () => {
                          setQuickAddOpen(false);
                          openSubView('categorias');
                        },
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[#526480] flex items-center gap-1 mb-1">
                      <Layers className="w-3.5 h-3.5 text-[#30476B]" />
                      Subcategoría
                    </label>
                    <KibancoSelect
                      title={`Subcategorías · ${activeCategory?.name ?? ''}`}
                      value={subcategoryId}
                      searchable
                      icon={<Layers className="w-4 h-4" />}
                      onChange={setSubcategoryId}
                      options={[
                        { value: '', label: 'General' },
                        ...(activeCategory?.subcategories ?? []).map((sub) => ({
                          value: sub.id,
                          label: sub.name,
                        })),
                      ]}
                      footerAction={{
                        label: 'Gestionar subcategorías',
                        onClick: () => {
                          setQuickAddOpen(false);
                          openSubView('categorias');
                        },
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Optional Goal Link */}
              {activeGoals.length > 0 && (
                <div className="pt-3 border-t border-[#EDF2F8] space-y-2">
                  <label className="text-[11px] font-semibold text-[#526480] flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-[#1F6E58]" />
                    Vincular a Meta / Evento (opcional)
                  </label>
                  <KibancoSelect
                    title="Vincular a Meta o Evento"
                    value={goalId}
                    onChange={setGoalId}
                    icon={<Target className="w-4 h-4" />}
                    options={[
                      {
                        value: '',
                        label: 'Ninguna',
                        sublabel: 'No vincular a ninguna meta',
                      },
                      ...activeGoals.map((g) => ({
                        value: g.id,
                        label: g.name,
                        sublabel: `Ahorrado ${formatCurrency(g.savedAmountUsd, 'USD')} / ${formatCurrency(g.targetAmountUsd, 'USD')}`,
                      })),
                    ]}
                  />

                  {goalId && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#526480]">Efecto en la meta:</span>
                      <div className="flex bg-[#EDF2F8] p-0.5 rounded-lg gap-0.5">
                        <button
                          type="button"
                          onClick={() => setGoalAction('contribute')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                            goalAction === 'contribute'
                              ? 'bg-[#FFFFFF] text-[#1F6E58]'
                              : 'text-[#526480]'
                          }`}
                        >
                          Abonar ahorro
                        </button>
                        <button
                          type="button"
                          onClick={() => setGoalAction('execute')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                            goalAction === 'execute'
                              ? 'bg-[#FFFFFF] text-[#30476B]'
                              : 'text-[#526480]'
                          }`}
                        >
                          Ejecutar evento
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MODE 3: TRANSFERIR / CAMBIAR MULTIMONEDA */}
          {mode === 'transfer' && (
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#526480] block mb-1">
                  Desde cuenta
                </label>
                <KibancoSelect
                  title="Cuenta de origen"
                  value={fromAccount?.id ?? ''}
                  onChange={setFromAccountId}
                  icon={<Landmark className="w-4 h-4" />}
                  options={accounts.map((acc) => ({
                    value: acc.id,
                    label: acc.name,
                    sublabel: formatCurrency(acc.balance, acc.currency, true),
                    badge: acc.currency === 'VES' ? 'Bs' : acc.currency,
                    dotColor: acc.color,
                  }))}
                />
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={swapTransferAccounts}
                  className="px-3.5 py-1.5 rounded-lg bg-[#EDF2F8] hover:bg-[#E8EFFA] inline-flex items-center gap-1.5 text-xs font-semibold text-[#30476B] transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Invertir cuentas
                </button>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#526480] block mb-1">
                  Hacia cuenta
                </label>
                <KibancoSelect
                  title="Cuenta de destino"
                  value={toAccount?.id ?? ''}
                  onChange={setToAccountId}
                  icon={<Landmark className="w-4 h-4" />}
                  options={accounts
                    .filter((acc) => acc.id !== fromAccount?.id)
                    .map((acc) => ({
                      value: acc.id,
                      label: acc.name,
                      sublabel: formatCurrency(acc.balance, acc.currency, true),
                      badge: acc.currency === 'VES' ? 'Bs' : acc.currency,
                      dotColor: acc.color,
                    }))}
                />
              </div>

              {isCrossCurrency && (
                <div className="pt-3 border-t border-[#EDF2F8] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-[#162235]">
                      Tasa de operación (Bs / Divisa)
                    </label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setTransferRateStr(String(rates.bcvUsd))}
                        className="px-2 py-0.5 rounded-md bg-[#E7F4F0] text-[11px] font-semibold tabular-nums text-[#1F6E58]"
                      >
                        BCV {formatRate(rates.bcvUsd)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTransferRateStr(String(rates.parallelUsdt))
                        }
                        className="px-2 py-0.5 rounded-md bg-[#E8EFFA] text-[11px] font-semibold tabular-nums text-[#30476B]"
                      >
                        USDT {formatRate(rates.parallelUsdt)}
                      </button>
                    </div>
                  </div>

                  <input
                    type="number"
                    step="0.01"
                    value={transferRateStr}
                    onChange={(e) => setTransferRateStr(e.target.value)}
                    className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-sm tabular-nums font-bold text-[#30476B]"
                  />

                  {numericAmount > 0 && toAccount && (
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[#526480]">
                        Recibes en {toAccount.name}:
                      </span>
                      <span className="tabular-nums font-bold text-[#1F6E58]">
                        +{formatCurrency(transferDestinationPreview, toAccount.currency)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MODE 4: COMPRA CASHEA AUTOMATIZADA */}
          {mode === 'cashea' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EDF2F8]">
                <button
                  type="button"
                  onClick={() => {
                    setCasheaLineType('principal');
                    if (installmentsCount === 1) setInstallmentsCount(3);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                    casheaLineType === 'principal'
                      ? 'bg-[#FFFFFF] text-[#30476B]'
                      : 'text-[#526480] hover:text-[#162235]'
                  }`}
                >
                  Línea Principal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCasheaLineType('cotidiana');
                    setInstallmentsCount(1);
                    setCasheaAlreadyPaid(0);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                    casheaLineType === 'cotidiana'
                      ? 'bg-[#FFFFFF] text-[#1F6E58]'
                      : 'text-[#526480] hover:text-[#162235]'
                  }`}
                >
                  Línea Cotidiana · 1 cuota
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-[#526480] block mb-1">
                    Comercio aliado
                  </label>
                  <input
                    type="text"
                    required
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    placeholder="Ej. Farmatodo, IVOO..."
                    className="w-full min-h-[46px] rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3 py-2 text-xs text-[#162235]"
                  />
                </div>
                {!casheaHistorical && (
                  <div>
                    <label className="text-[11px] font-semibold text-[#526480] block mb-1">
                      Cuenta pago inicial
                    </label>
                    <KibancoSelect
                      title="Cuenta para pagar inicial"
                      value={casheaPayAccount?.id ?? ''}
                      onChange={setCasheaPayAccountId}
                      icon={<Landmark className="w-4 h-4" />}
                      options={accounts.map((acc) => ({
                        value: acc.id,
                        label: acc.name,
                        sublabel: formatCurrency(acc.balance, acc.currency, true),
                        badge: acc.currency === 'VES' ? 'Bs' : acc.currency,
                        dotColor: acc.color,
                      }))}
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-[#526480]">
                    Inicial ({downPaymentPct}%)
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-[#526480]">Otro %:</span>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      step={1}
                      value={downPaymentPct}
                      onChange={(e) =>
                        setDownPaymentPct(
                          Math.max(0, Math.min(90, Number(e.target.value) || 0))
                        )
                      }
                      className="w-14 rounded-lg bg-[#F4F7FB] border border-[#DCE4F0] px-2 py-0.5 text-xs font-bold tabular-nums text-[#162235] text-right"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {CASHEA_DOWN_PAYMENT_PRESETS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDownPaymentPct(pct)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold tabular-nums transition-colors ${
                        downPaymentPct === pct
                          ? 'bg-[#6B5830] text-white'
                          : 'bg-[#EDF2F8] text-[#526480] hover:text-[#162235]'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#526480] block mb-1">
                  Cuotas (cada 14 días)
                </label>
                {casheaLineType === 'cotidiana' ? (
                  <div className="py-2 px-3 rounded-xl text-xs font-bold bg-[#E7F4F0] text-[#1F6E58] text-center">
                    1 cuota sin interés a 14 días
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5">
                    {([3, 6, 9, 12] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          setInstallmentsCount(cnt);
                          setCasheaAlreadyPaid((prev) =>
                            Math.min(prev, cnt - 1)
                          );
                        }}
                        className={`py-2 rounded-xl text-xs font-bold tabular-nums transition-colors ${
                          installmentsCount === cnt
                            ? 'bg-[#30476B] text-white'
                            : 'bg-[#EDF2F8] text-[#526480] hover:text-[#162235]'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[#EDF2F8] space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#162235] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={casheaHistorical}
                    onChange={(e) => setCasheaHistorical(e.target.checked)}
                    className="rounded border-[#C0B296] accent-[#6B5830] w-4 h-4"
                  />
                  Compra ya iniciada (no debitar hoy)
                </label>
                {casheaHistorical && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[#526480] block mb-1">
                        Cuotas ya pagadas
                      </label>
                      <select
                        value={casheaAlreadyPaid}
                        onChange={(e) =>
                          setCasheaAlreadyPaid(Number(e.target.value))
                        }
                        className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-xs text-[#162235]"
                      >
                        {Array.from(
                          { length: installmentsCount },
                          (_, i) => i
                        ).map((n) => (
                          <option key={n} value={n}>
                            {n} de {installmentsCount} pagadas
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-[#526480] block mb-1">
                        Próximo vencimiento
                      </label>
                      <input
                        type="date"
                        value={casheaNextDueDate}
                        onChange={(e) => setCasheaNextDueDate(e.target.value)}
                        className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-2.5 py-1.5 text-xs tabular-nums text-[#162235]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#526480]">
                  <span>
                    {casheaLineType === 'cotidiana'
                      ? 'Línea Cotidiana disponible'
                      : 'Línea Principal disponible'}
                  </span>
                  <span className="tabular-nums text-[#162235]">
                    {formatCurrency(casheaAvailableLine, 'USD')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#162235] font-semibold">
                    {casheaHistorical
                      ? 'Cargo hoy (solo deuda pendiente)'
                      : `Se debita HOY (${downPaymentPct}%${
                          casheaSim.excessCashUsd > 0 ? ' + excedente' : ''
                        })`}
                  </span>
                  <div className="text-right">
                    <p className="tabular-nums font-bold text-[#6B5830]">
                      {casheaHistorical
                        ? formatCurrency(0, 'USD')
                        : formatCurrency(casheaSim.totalCashTodayUsd, 'USD')}
                    </p>
                    {!casheaHistorical && casheaPayAccount?.currency === 'VES' && (
                      <p className="text-[10px] tabular-nums text-[#30476B]">
                        ≈ {formatCurrency(casheaInitialVes, 'VES')} (BCV)
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex justify-between text-[#526480] pt-1 border-t border-[#DCE4F0]">
                  <span>
                    {casheaHistorical
                      ? `${Math.max(1, installmentsCount - casheaAlreadyPaid)} cuotas pendientes`
                      : `${installmentsCount} cuotas cada 14 días (1ª el ${formatShortDate(
                          new Date(Date.now() + 14 * 86400000).toISOString()
                        )})`}
                  </span>
                  <span className="tabular-nums font-bold text-[#1F6E58]">
                    {formatCurrency(casheaSim.installmentAmountUsd, 'USD')} c/u
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Note Input */}
          <div className="pt-1">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === 'cashea'
                  ? 'Detalle de productos comprados (opcional)...'
                  : mode === 'transfer'
                    ? 'Nota del cambio / transferencia (opcional)...'
                    : 'Nota o concepto (ej. Café, Pago móvil, pasaje...)'
              }
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3.5 py-2.5 text-xs text-[#162235] placeholder:text-[#526480] focus:outline-none focus:border-[#30476B]"
            />
          </div>
        </form>

        {/* Sticky Primary Save CTA */}
        <div className="px-4 pt-2.5 pb-safe border-t border-[#EDF2F8] bg-[#FFFFFF] shrink-0">
          <button
            type="submit"
            form="quick-add-form"
            disabled={numericAmount <= 0 || (mode === 'cashea' && !merchant.trim())}
            className={`w-full min-h-[48px] py-3 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-40 transition-all ${
              mode === 'cashea'
                ? 'bg-[#6B5830] hover:bg-[#574726]'
                : 'bg-[#30476B] hover:bg-[#243754]'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            {mode === 'cashea'
              ? casheaHistorical
                ? 'Registrar cuotas pendientes (sin cargo hoy)'
                : 'Debitar Inicial y Programar Cuotas'
              : mode === 'transfer'
                ? 'Ejecutar Transferencia / Cambio'
                : mode === 'income'
                  ? 'Guardar Ingreso'
                  : 'Guardar Egreso'}
          </button>
        </div>
      </div>
    </div>
  );
};
