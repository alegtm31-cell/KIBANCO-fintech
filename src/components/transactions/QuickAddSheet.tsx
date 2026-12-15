import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  CreditCard,
  Delete,
  MessageSquareText,
  Mic,
  MicOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Target,
  X,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import type { CurrencyCode } from '../../types/finance';
import {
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

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'DEL'];

export const QuickAddSheet: React.FC = () => {
  const {
    isQuickAddOpen,
    setQuickAddOpen,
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
  const [showKeypad, setShowKeypad] = useState(true);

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
  const [merchant, setMerchant] = useState('');
  const [downPaymentPct, setDownPaymentPct] = useState<number>(
    casheaProfile.defaultDownPaymentPct
  );
  const [installmentsCount, setInstallmentsCount] = useState<3 | 6 | 9 | 12>(3);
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
    } else {
      stopVoiceRef.current?.();
      setIsListening(false);
    }
  }, [isQuickAddOpen, casheaProfile.defaultDownPaymentPct]);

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

  const handleKeypadPress = (key: string) => {
    if (key === 'DEL') {
      setAmountStr((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.') {
      if (amountStr.includes('.')) return;
      setAmountStr((prev) => (prev === '' ? '0.' : `${prev}.`));
      return;
    }
    const dotIdx = amountStr.indexOf('.');
    if (dotIdx !== -1 && amountStr.length - dotIdx > 2) return;
    if (amountStr === '0') {
      setAmountStr(key);
    } else {
      setAmountStr((prev) => `${prev}${key}`);
    }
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
  const casheaSim = simulateCasheaPurchase(
    numericAmount,
    downPaymentPct,
    installmentsCount,
    casheaSummary.availableUsd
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
      if (!casheaPayAccount || !merchant.trim()) return;
      addCasheaPurchase({
        merchant: merchant.trim(),
        totalAmountUsd: numericAmount,
        downPaymentPct,
        installmentsCount,
        paymentAccountId: casheaPayAccount.id,
        categoryId: 'cat-cashea',
        note,
      });
      setAmountStr('');
      setMerchant('');
      setNote('');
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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center">
      <div className="w-full max-w-md max-h-[92dvh] bg-[#111827] border-t border-x border-[#1F2937] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar with Voice + SMS */}
        <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2 border-b border-[#1F2937]/70">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-bold text-[#F9FAFB]">
              Nuevo Movimiento
            </h2>
            <button
              type="button"
              onClick={handleToggleVoice}
              title="Dictar movimiento por voz"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                isListening
                  ? 'bg-[#F87171]/20 border-[#F87171] text-[#F87171] animate-pulse'
                  : 'bg-[#10B981]/15 border-[#10B981]/35 text-[#34D399] hover:bg-[#10B981]/25'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-3 h-3" /> Detener
                </>
              ) : (
                <>
                  <Mic className="w-3 h-3" /> Voz
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickAddOpen(false);
                setSmsModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/30 text-[11px] font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/25 transition-colors"
            >
              <MessageSquareText className="w-3 h-3" />
              SMS
            </button>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-8 h-8 rounded-full bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#9CA3AF] hover:text-[#F9FAFB]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Voice Feedback Strip */}
        {voiceFeedback && (
          <div className="mx-4 mt-2 rounded-xl bg-[#090D16] border border-[#10B981]/40 px-3 py-1.5 text-[11px] text-[#34D399]">
            {voiceFeedback}
          </div>
        )}

        {/* 4-Mode Selector */}
        <div className="px-4 pt-2.5">
          <div className="grid grid-cols-4 gap-1.5 bg-[#090D16] p-1 rounded-2xl border border-[#1F2937]">
            <button
              type="button"
              onClick={() => setMode('expense')}
              className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                mode === 'expense'
                  ? 'bg-[#F87171]/20 text-[#F87171] border border-[#F87171]/40'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Egreso
            </button>
            <button
              type="button"
              onClick={() => setMode('income')}
              className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                mode === 'income'
                  ? 'bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/40'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Ingreso
            </button>
            <button
              type="button"
              onClick={() => setMode('transfer')}
              className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                mode === 'transfer'
                  ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Cambiar
            </button>
            <button
              type="button"
              onClick={() => setMode('cashea')}
              className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                mode === 'cashea'
                  ? 'bg-[#FBBF24]/20 text-[#FBBF24] border border-[#FBBF24]/40'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Cashea
            </button>
          </div>
        </div>

        {/* Scrollable Form + Fast Keypad */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-4 pt-3 pb-safe space-y-3"
        >
          {/* Live Amount Display + Currency Toggle */}
          <div className="rounded-2xl bg-[#090D16] border border-[#1F2937] px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#9CA3AF]">
                {mode === 'cashea'
                  ? 'Precio total (USD)'
                  : mode === 'transfer'
                    ? `Monto a enviar (${fromAccount?.currency ?? 'USD'})`
                    : 'Monto del movimiento'}
              </span>

              {(mode === 'expense' || mode === 'income') && (
                <div className="flex bg-[#111827] border border-[#1F2937] rounded-lg p-0.5">
                  {(['VES', 'USD', 'USDT'] as CurrencyCode[]).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setInputCurrency(cur)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                        inputCurrency === cur
                          ? 'bg-[#10B981]/20 text-[#34D399]'
                          : 'text-[#9CA3AF]'
                      }`}
                    >
                      {cur === 'VES' ? 'Bs' : cur}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowKeypad((v) => !v)}
                className="text-[10px] text-[#38BDF8] hover:underline"
              >
                {showKeypad ? 'Ocultar teclado' : 'Teclado'}
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 mt-1">
              <span className="text-xs font-bold text-[#9CA3AF]">
                {currentDisplayUnit === 'VES' ? 'Bs' : currentDisplayUnit}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                  setAmountStr(cleaned);
                }}
                placeholder="0.00"
                className="w-full bg-transparent text-right text-2xl font-extrabold font-mono text-[#F9FAFB] focus:outline-none"
              />
            </div>

            {(mode === 'expense' || mode === 'income') && numericAmount > 0 && (
              <p className="text-[11px] font-mono text-[#38BDF8] text-right mt-0.5">
                {inputCurrency === 'VES'
                  ? `≈ ${formatCurrency(txUsdPreview, 'USD')} (${effectiveRateMode})`
                  : `≈ ${formatCurrency(txVesPreview, 'VES')} (${effectiveRateMode})`}
              </p>
            )}
          </div>

          {/* Fast Tactile Numeric Keypad */}
          {showKeypad && (
            <div className="grid grid-cols-3 gap-1.5">
              {KEYPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKeypadPress(key)}
                  className="py-2 rounded-xl bg-[#090D16] border border-[#1F2937] text-sm font-bold font-mono text-[#F9FAFB] hover:border-[#10B981]/50 active:bg-[#10B981]/15 active:scale-[0.98] flex items-center justify-center transition-all"
                >
                  {key === 'DEL' ? <Delete className="w-4 h-4 text-[#9CA3AF]" /> : key}
                </button>
              ))}
            </div>
          )}

          {/* MODE 1 & 2: EGRESO / INGRESO */}
          {(mode === 'expense' || mode === 'income') && (
            <div className="space-y-2.5">
              {/* Account / Bank + Payment Method */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-[#9CA3AF]">
                      Banco / Cuenta
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(false);
                        openSubView('cuentas');
                      }}
                      className="text-[10px] text-[#38BDF8] hover:underline"
                    >
                      + Bancos
                    </button>
                  </div>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(acc.balance, acc.currency, true)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-[#9CA3AF]">
                      Tipo de pago
                    </label>
                    <button
                      type="button"
                      onClick={() => setAddingPayMethod((v) => !v)}
                      className="text-[10px] text-[#38BDF8] hover:underline"
                    >
                      {addingPayMethod ? 'Listo' : '+ Nuevo'}
                    </button>
                  </div>
                  {addingPayMethod ? (
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={newPayMethodText}
                        onChange={(e) => setNewPayMethodText(e.target.value)}
                        placeholder="Ej. Biopago"
                        className="w-full rounded-xl bg-[#090D16] border border-[#38BDF8] px-2 py-1.5 text-xs text-[#F9FAFB]"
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
                        className="px-2 rounded-xl bg-[#10B981] text-[#090D16]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB] focus:outline-none focus:border-[#10B981]"
                    >
                      {paymentMethods.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Interactive Category & Subcategory Search */}
              <div className="rounded-2xl bg-[#090D16]/80 border border-[#1F2937] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Buscar categoría o subcategoría (ej. farmacia, delivery)..."
                      className="w-full rounded-xl bg-[#111827] border border-[#1F2937] pl-8 pr-2.5 py-1.5 text-[11px] text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddOpen(false);
                      openSubView('categorias');
                    }}
                    title="Editar o crear categorías"
                    className="px-2.5 py-1.5 rounded-xl bg-[#111827] border border-[#1F2937] text-[10px] font-bold text-[#38BDF8] flex items-center gap-1 shrink-0 hover:border-[#38BDF8]"
                  >
                    <Pencil className="w-3 h-3" />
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
                        className="px-2.5 py-1 rounded-full bg-[#111827] border border-[#38BDF8]/40 text-[10px] font-semibold text-[#F9FAFB] hover:bg-[#38BDF8]/15"
                      >
                        {hit.catName} → <span className="text-[#38BDF8]">{hit.subName}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#9CA3AF] block mb-1">
                      Categoría
                    </label>
                    <select
                      value={activeCategory?.id ?? ''}
                      onChange={(e) => {
                        const nextCat = filteredCategories.find(
                          (c) => c.id === e.target.value
                        );
                        setCategoryId(e.target.value);
                        setSubcategoryId(nextCat?.subcategories[0]?.id ?? '');
                      }}
                      className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                    >
                      {filteredCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-[#9CA3AF] block mb-1">
                      Subcategoría
                    </label>
                    <select
                      value={subcategoryId}
                      onChange={(e) => setSubcategoryId(e.target.value)}
                      className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                    >
                      <option value="">General</option>
                      {(activeCategory?.subcategories ?? []).map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Optional Goal Link */}
              <div>
                <label className="text-[11px] text-[#9CA3AF] flex items-center gap-1 mb-1">
                  <Target className="w-3 h-3 text-[#34D399]" />
                  Vincular a Meta / Evento (opcional)
                </label>
                <select
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB]"
                >
                  <option value="">Ninguna</option>
                  {activeGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              {goalId && (
                <div className="rounded-xl bg-[#090D16] border border-[#10B981]/30 p-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#9CA3AF]">
                    Efecto sobre la meta:
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setGoalAction('contribute')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                        goalAction === 'contribute'
                          ? 'bg-[#10B981]/20 text-[#34D399]'
                          : 'text-[#9CA3AF]'
                      }`}
                    >
                      Abonar ahorro
                    </button>
                    <button
                      type="button"
                      onClick={() => setGoalAction('execute')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                        goalAction === 'execute'
                          ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                          : 'text-[#9CA3AF]'
                      }`}
                    >
                      Ejecutar evento
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 3: TRANSFERIR / CAMBIAR MULTIMONEDA */}
          {mode === 'transfer' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                <div>
                  <label className="text-[11px] text-[#9CA3AF] block mb-1">
                    Desde cuenta
                  </label>
                  <select
                    value={fromAccount?.id ?? ''}
                    onChange={(e) => setFromAccountId(e.target.value)}
                    className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.currency})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={swapTransferAccounts}
                  title="Invertir cuentas"
                  className="mb-0.5 w-9 h-9 rounded-xl bg-[#090D16] border border-[#1F2937] flex items-center justify-center text-[#38BDF8] hover:border-[#38BDF8]"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>

                <div>
                  <label className="text-[11px] text-[#9CA3AF] block mb-1">
                    Hacia cuenta
                  </label>
                  <select
                    value={toAccount?.id ?? ''}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB]"
                  >
                    {accounts
                      .filter((acc) => acc.id !== fromAccount?.id)
                      .map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.currency})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {isCrossCurrency && (
                <div className="rounded-2xl bg-[#090D16] border border-[#38BDF8]/30 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-[#F9FAFB]">
                      Tasa real de la operación (Bs / Divisa)
                    </label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setTransferRateStr(String(rates.bcvUsd))}
                        className="px-2 py-0.5 rounded-md bg-[#111827] border border-[#1F2937] text-[10px] font-mono text-[#34D399]"
                      >
                        BCV {formatRate(rates.bcvUsd)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTransferRateStr(String(rates.parallelUsdt))
                        }
                        className="px-2 py-0.5 rounded-md bg-[#111827] border border-[#1F2937] text-[10px] font-mono text-[#38BDF8]"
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
                    className="w-full rounded-xl bg-[#111827] border border-[#1F2937] px-3 py-2 text-sm font-mono font-bold text-[#38BDF8]"
                  />

                  {numericAmount > 0 && toAccount && (
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-[#9CA3AF]">
                        Recibes en {toAccount.name}:
                      </span>
                      <span className="font-mono font-extrabold text-[#34D399]">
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
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-[#9CA3AF] block mb-1">
                    Comercio aliado
                  </label>
                  <input
                    type="text"
                    required
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    placeholder="Ej. Farmatodo, IVOO..."
                    className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#9CA3AF] block mb-1">
                    Cuenta pago inicial
                  </label>
                  <select
                    value={casheaPayAccount?.id ?? ''}
                    onChange={(e) => setCasheaPayAccountId(e.target.value)}
                    className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-2.5 py-2 text-xs text-[#F9FAFB]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.currency})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-[#9CA3AF] block mb-1">
                    % Inicial ({downPaymentPct}%)
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {[40, 50, 60].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDownPaymentPct(pct)}
                        className={`py-1.5 rounded-lg text-xs font-bold border ${
                          downPaymentPct === pct
                            ? 'bg-[#FBBF24]/20 border-[#FBBF24] text-[#FBBF24]'
                            : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-[#9CA3AF] block mb-1">
                    Cuotas (cada 14 días)
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {([3, 6, 9, 12] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setInstallmentsCount(cnt)}
                        className={`py-1.5 rounded-lg text-xs font-bold border ${
                          installmentsCount === cnt
                            ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                            : 'bg-[#090D16] border-[#1F2937] text-[#9CA3AF]'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#090D16] border border-[#FBBF24]/30 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Línea Cashea disponible</span>
                  <span className="font-mono text-[#F9FAFB]">
                    {formatCurrency(casheaSummary.availableUsd, 'USD')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F9FAFB] font-semibold">
                    Se debita HOY ({downPaymentPct}%
                    {casheaSim.excessCashUsd > 0 ? ' + excedente' : ''})
                  </span>
                  <div className="text-right">
                    <p className="font-mono font-extrabold text-[#FBBF24]">
                      {formatCurrency(casheaSim.totalCashTodayUsd, 'USD')}
                    </p>
                    {casheaPayAccount?.currency === 'VES' && (
                      <p className="text-[10px] font-mono text-[#38BDF8]">
                        ≈ {formatCurrency(casheaInitialVes, 'VES')} (BCV)
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex justify-between text-[#9CA3AF] pt-1 border-t border-[#1F2937]">
                  <span>
                    {installmentsCount} cuotas cada 14 días (1ª el{' '}
                    {formatShortDate(
                      new Date(Date.now() + 14 * 86400000).toISOString()
                    )}
                    )
                  </span>
                  <span className="font-mono font-bold text-[#34D399]">
                    {formatCurrency(casheaSim.installmentAmountUsd, 'USD')} c/u
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Note Input */}
          <div>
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
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3 py-2 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <button
            type="submit"
            disabled={numericAmount <= 0 || (mode === 'cashea' && !merchant.trim())}
            className="w-full py-3 rounded-xl bg-[#10B981] text-[#090D16] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] disabled:opacity-40 transition-all"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            {mode === 'cashea'
              ? 'Debitar Inicial y Programar Cuotas'
              : mode === 'transfer'
                ? 'Ejecutar Transferencia / Cambio'
                : 'Guardar Movimiento'}
          </button>
        </form>
      </div>
    </div>
  );
};
