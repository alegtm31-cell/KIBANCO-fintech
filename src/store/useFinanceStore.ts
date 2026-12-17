import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Account,
  AppTab,
  BankInboxMessage,
  BinanceIntegrationConfig,
  CasheaInstallmentCount,
  CasheaLineType,
  CasheaProfile,
  CasheaPurchase,
  Category,
  DailyBriefingCache,
  DebtItem,
  DisplayCurrency,
  FinancialProfile,
  GoalCategory,
  GoalPriority,
  KibancoBackupPayload,
  QuincenaBudget,
  RateMode,
  RatesSettings,
  RecurringPayment,
  SavingsGoal,
  ShoppingList,
  SubView,
  SubscriptionSettings,
  Transaction,
  WeeklyBaselineExpense,
} from '../types/finance';
import {
  DEFAULT_CASHEA_PROFILE,
  DEFAULT_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_RATES,
  DEFAULT_SUBSCRIPTION,
  DEMO_ACCOUNTS,
  DEMO_BANK_INBOX,
  DEMO_BUDGETS,
  DEMO_CASHEA_PURCHASES,
  DEMO_DEBTS,
  DEMO_FINANCIAL_PROFILE,
  DEMO_RECURRING_PAYMENTS,
  DEMO_SAVINGS_GOALS,
  DEMO_SHOPPING_LISTS,
  DEMO_TRANSACTIONS,
  NEW_USER_ACCOUNTS,
  NEW_USER_FINANCIAL_PROFILE,
} from '../services/seedData';
import { fetchLiveRates } from '../services/ratesService';
import {
  deleteAccountDoc,
  deleteCasheaPurchaseDoc,
  deleteCategoryDoc,
  deleteDebtDoc,
  deleteRecurringPaymentDoc,
  deleteSavingsGoalDoc,
  deleteShoppingListDoc,
  deleteTransactionDoc,
  isFirebaseConfigured,
  loadUserFirestoreData,
  markBankInboxProcessed,
  persistAccount,
  persistCasheaProfile,
  persistCasheaPurchase,
  persistCategory,
  persistDailyBriefing,
  persistDebt,
  persistFinancialProfile,
  persistFullBackupToFirestore,
  persistQuincenaBudget,
  persistRates,
  persistRecurringPayment,
  persistSavingsGoal,
  persistShoppingList,
  persistSubscription,
  persistTransaction,
  seedNewUserIfNeeded,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  subscribeBankInbox,
  subscribeUserFirestoreData,
} from '../services/firebase';
import { buildDailyKibaBriefing } from '../services/aiService';
import {
  fetchBinanceReadOnlyBalances,
  type BinanceSyncResult,
} from '../services/binanceService';
import { calculateCasheaSummary, simulateCasheaPurchase } from '../utils/casheaCalculator';
import { convertToUsd, convertUsdToVes, formatCurrency, formatRate } from '../utils/currency';
import { getQuincenaKey } from '../utils/quincena';

interface AuthUserSummary {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface PendingDeletePrompt {
  title: string;
  detail: string;
  onConfirm: () => void;
}

export interface UndoToastState {
  id: number;
  message: string;
  onUndo: () => void;
}

interface FinanceState {
  // Navigation & UI state
  activeTab: AppTab;
  subView: SubView;
  selectedAccountId: string | null;
  accountSheetId: string | null;
  quickAddDefaultAccountId: string | null;
  isKibaOpen: boolean;
  isQuickAddOpen: boolean;
  isSmsModalOpen: boolean;
  isRatesModalOpen: boolean;
  isLoadingRates: boolean;
  ratesSource: 'dolarapi' | 'manual' | 'fallback';
  hasCompletedOnboarding: boolean;
  isTutorialOpen: boolean;
  dismissedGuides: Record<string, boolean>;
  theme: 'light' | 'dark';
  binanceConfig: BinanceIntegrationConfig;
  pendingDelete: PendingDeletePrompt | null;
  undoToast: UndoToastState | null;

  // Auth & Mode
  authUser: AuthUserSummary | null;
  authResolved: boolean;
  isDemoMode: boolean;
  hasChosenDemo: boolean;

  // Core Financial Data
  rates: RatesSettings;
  financialProfile: FinancialProfile;
  casheaProfile: CasheaProfile;
  subscription: SubscriptionSettings;
  accounts: Account[];
  categories: Category[];
  paymentMethods: string[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  casheaPurchases: CasheaPurchase[];
  budgets: Record<string, QuincenaBudget>;
  debts: DebtItem[];
  shoppingLists: ShoppingList[];
  recurringPayments: RecurringPayment[];
  bankInbox: BankInboxMessage[];
  dailyBriefing: DailyBriefingCache | null;
  isGeneratingBriefing: boolean;

  // Actions — UI
  setActiveTab: (tab: AppTab) => void;
  openSubView: (view: SubView) => void;
  openAccountsView: (accountId?: string | null) => void;
  setAccountSheetId: (accountId: string | null) => void;
  openQuickAddForAccount: (accountId: string) => void;
  closeSubView: () => void;
  setKibaOpen: (open: boolean) => void;
  setQuickAddOpen: (open: boolean) => void;
  setSmsModalOpen: (open: boolean) => void;
  setRatesModalOpen: (open: boolean) => void;
  setTutorialOpen: (open: boolean) => void;
  completeOnboarding: () => void;
  toggleSectionGuide: (sectionId: string, dismissed: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  confirmPendingDelete: () => void;
  cancelPendingDelete: () => void;
  undoLastDelete: () => void;
  dismissUndoToast: () => void;
  updateBinanceConfig: (patch: Partial<BinanceIntegrationConfig>) => void;
  syncBinanceNow: () => Promise<BinanceSyncResult>;

  // Actions — Rates
  setActiveRateMode: (mode: RateMode) => void;
  setActiveDisplayCurrency: (currency: DisplayCurrency) => void;
  refreshLiveRates: () => Promise<void>;
  overrideRatesManually: (bcvUsd: number, parallelUsdt: number, eurBcv: number) => void;

  // Actions — Financial Profile & Weekly Baseline Expenses
  updateIncomeSettings: (patch: {
    expectedIncomeAmount?: number;
    expectedIncomeCurrency?: 'VES' | 'USD' | 'USDT';
    incomeFrequency?: FinancialProfile['incomeFrequency'];
    targetEndOfMonthSavings?: number;
  }) => void;
  addWeeklyBaselineExpense: (item: Omit<WeeklyBaselineExpense, 'id'>) => void;
  removeWeeklyBaselineExpense: (id: string) => void;

  // Actions — Budgets, Goals & Cashea Quincena management
  setCategoryBudgetAllocation: (
    quincenaKey: string,
    categoryId: string,
    amountUsd: number
  ) => void;
  toggleGoalInSafeToSpend: (goalId: string) => void;
  addSavingsGoal: (payload: {
    name: string;
    category: GoalCategory;
    amount: number;
    currency: 'USD' | 'VES';
    targetDate: string | null;
    priority: GoalPriority;
  }) => void;
  contributeToSavingsGoal: (payload: {
    goalId: string;
    amount: number;
    currency: 'USD' | 'VES' | 'USDT';
    accountId: string | null;
  }) => void;
  postponeSavingsGoal: (goalId: string, newTargetDate: string | null) => void;
  deleteSavingsGoal: (goalId: string) => void;
  payCasheaInstallment: (payload: {
    purchaseId: string;
    installmentNumber: number;
    accountId: string;
  }) => void;
  markCasheaInstallmentPaidWithoutDebit: (payload: {
    purchaseId: string;
    installmentNumber: number;
  }) => void;
  revertCasheaInstallmentPayment: (payload: {
    purchaseId: string;
    installmentNumber: number;
  }) => void;
  deleteCasheaPurchase: (purchaseId: string) => void;

  // Actions — Accounts, Movements, Transfers, Cashea & 1-Click BNC Reconciliation
  reconcileAccountBalance: (
    accountId: string,
    realBalance: number,
    note?: string,
    skipTransaction?: boolean
  ) => void;
  addQuickTransaction: (payload: {
    type: 'income' | 'expense';
    amountOriginal: number;
    currencyOriginal: Account['currency'];
    accountId: string;
    categoryId: string | null;
    subcategoryId?: string | null;
    goalId?: string | null;
    goalAction?: 'contribute' | 'execute';
    paymentMethod?: string | null;
    source?: Transaction['source'];
    date?: string;
    note: string;
  }) => void;
  addAccount: (payload: Omit<Account, 'id' | 'costBasisUsd'>) => void;
  updateAccount: (accountId: string, patch: Partial<Omit<Account, 'id'>>) => void;
  deleteAccount: (accountId: string) => void;
  deleteTransaction: (txId: string) => void;

  addCategory: (payload: {
    name: string;
    type: 'income' | 'expense';
    color: string;
    subcategories?: string[];
  }) => void;
  updateCategory: (
    categoryId: string,
    patch: { name?: string; color?: string }
  ) => void;
  deleteCategory: (categoryId: string) => void;
  addSubcategory: (categoryId: string, name: string) => void;
  removeSubcategory: (categoryId: string, subcategoryId: string) => void;

  addPaymentMethod: (label: string) => void;
  removePaymentMethod: (label: string) => void;
  addMulticurrencyTransfer: (payload: {
    fromAccountId: string;
    toAccountId: string;
    amountFrom: number;
    exchangeRate: number;
    note: string;
  }) => void;
  addCasheaPurchase: (payload: {
    merchant: string;
    lineType?: CasheaLineType;
    totalAmountUsd: number;
    downPaymentPct: number;
    installmentsCount: CasheaInstallmentCount;
    paymentAccountId?: string;
    categoryId: string | null;
    note: string;
    isHistorical?: boolean;
    alreadyPaidCount?: number;
    nextDueDate?: string; // YYYY-MM-DD
  }) => void;

  // Actions — Bank Inbox (Read-only BNC sync)
  processBankInboxMessage: (
    msgId: string,
    targetAccountId: string,
    categoryId: string
  ) => void;
  dismissBankInboxMessage: (msgId: string) => void;
  simulateBncInboxNotification: () => void;

  // Actions — Phase 6 Advanced Tools (Cashea Profile, Debts, Shopping Lists, Recurring, Backup)
  updateCasheaProfile: (patch: Partial<CasheaProfile>) => void;
  addDebtItem: (payload: {
    person: string;
    direction: 'payable' | 'receivable';
    amount: number;
    currency: 'USD' | 'VES' | 'USDT';
    note: string;
    dueDate: string | null;
  }) => void;
  registerDebtPayment: (payload: {
    debtId: string;
    amount: number;
    currency: 'USD' | 'VES' | 'USDT';
    accountId: string | null;
  }) => void;
  deleteDebtItem: (debtId: string) => void;

  createShoppingList: (title: string) => void;
  deleteShoppingList: (listId: string) => void;
  addShoppingListItem: (
    listId: string,
    name: string,
    amount: number,
    currency: 'USD' | 'VES'
  ) => void;
  toggleShoppingListItem: (listId: string, itemId: string) => void;
  removeShoppingListItem: (listId: string, itemId: string) => void;
  checkoutCheckedShoppingItems: (listId: string, accountId: string) => void;
  forceSyncFromCloud: () => Promise<boolean>;

  addRecurringPayment: (payload: Omit<RecurringPayment, 'id'>) => void;
  toggleRecurringPayment: (recId: string) => void;
  deleteRecurringPayment: (recId: string) => void;
  executeRecurringPaymentNow: (recId: string, accountId: string) => void;

  restoreFullBackup: (payload: KibancoBackupPayload) => Promise<void>;

  // Actions — Kiba AI Briefing & Usage
  ensureDailyBriefing: (force?: boolean) => Promise<void>;
  recordAiQueryUsage: () => void;

  // Actions — Auth & Sync
  hydrateFirebaseUser: (user: AuthUserSummary | null) => Promise<void>;
  loginGoogle: () => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  loginEmail: (email: string, password: string) => Promise<void>;
  logoutGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  openAuthGate: () => void;
  resetDemoData: () => void;
}

let bankInboxUnsub: (() => void) | null = null;
let userDataUnsub: (() => void) | null = null;
let undoToastTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleUndoToast(
  setFn: (partial: Partial<FinanceState>) => void,
  message: string,
  onUndo: () => void
) {
  if (undoToastTimer) {
    clearTimeout(undoToastTimer);
    undoToastTimer = null;
  }
  const id = Date.now();
  setFn({
    undoToast: { id, message, onUndo },
  });
  undoToastTimer = setTimeout(() => {
    setFn({ undoToast: null });
    undoToastTimer = null;
  }, 7000);
}

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      activeTab: 'inicio',
      subView: 'none',
      selectedAccountId: null,
      accountSheetId: null,
      quickAddDefaultAccountId: null,
      isKibaOpen: false,
      isQuickAddOpen: false,
      isSmsModalOpen: false,
      isRatesModalOpen: false,
      isLoadingRates: false,
      ratesSource: 'fallback',
      hasCompletedOnboarding: false,
      isTutorialOpen: false,
      dismissedGuides: {},
      theme: 'light',
      pendingDelete: null,
      undoToast: null,
      binanceConfig: {
        proxyUrl: (import.meta.env.VITE_BINANCE_PROXY_URL as string | undefined) ?? '',
        apiKey: '',
        apiSecret: '',
        targetAccountId: 'acc-binance',
        lastSyncedAt: null,
        lastSpotUsdt: 0,
        lastFundingUsdt: 0,
      },

      authUser: null,
      authResolved: !isFirebaseConfigured,
      isDemoMode: !isFirebaseConfigured,
      hasChosenDemo: !isFirebaseConfigured,

      rates: DEFAULT_RATES,
      financialProfile: isFirebaseConfigured
        ? NEW_USER_FINANCIAL_PROFILE
        : DEMO_FINANCIAL_PROFILE,
      casheaProfile: DEFAULT_CASHEA_PROFILE,
      subscription: DEFAULT_SUBSCRIPTION,
      accounts: isFirebaseConfigured ? NEW_USER_ACCOUNTS : DEMO_ACCOUNTS,
      categories: DEFAULT_CATEGORIES,
      paymentMethods: DEFAULT_PAYMENT_METHODS,
      transactions: isFirebaseConfigured ? [] : DEMO_TRANSACTIONS,
      savingsGoals: isFirebaseConfigured ? [] : DEMO_SAVINGS_GOALS,
      casheaPurchases: isFirebaseConfigured ? [] : DEMO_CASHEA_PURCHASES,
      budgets: isFirebaseConfigured ? {} : DEMO_BUDGETS,
      debts: isFirebaseConfigured ? [] : DEMO_DEBTS,
      shoppingLists: isFirebaseConfigured ? [] : DEMO_SHOPPING_LISTS,
      recurringPayments: isFirebaseConfigured ? [] : DEMO_RECURRING_PAYMENTS,
      bankInbox: isFirebaseConfigured ? [] : DEMO_BANK_INBOX,
      dailyBriefing: null,
      isGeneratingBriefing: false,

      setActiveTab: (tab) => set({ activeTab: tab, subView: 'none' }),
      openSubView: (view) => set({ subView: view }),
      openAccountsView: (accountId = null) =>
        set({ subView: 'cuentas', selectedAccountId: accountId }),
      setAccountSheetId: (accountId) => set({ accountSheetId: accountId }),
      openQuickAddForAccount: (accountId) =>
        set({
          accountSheetId: null,
          quickAddDefaultAccountId: accountId,
          isQuickAddOpen: true,
        }),
      closeSubView: () => set({ subView: 'none', selectedAccountId: null }),
      setKibaOpen: (open) => set({ isKibaOpen: open }),
      setQuickAddOpen: (open) =>
        set(
          open
            ? { isQuickAddOpen: true }
            : { isQuickAddOpen: false, quickAddDefaultAccountId: null }
        ),
      setSmsModalOpen: (open) => set({ isSmsModalOpen: open }),
      setRatesModalOpen: (open) => set({ isRatesModalOpen: open }),
      setTutorialOpen: (open) => set({ isTutorialOpen: open }),
      completeOnboarding: () =>
        set({ hasCompletedOnboarding: true, isTutorialOpen: false }),
      toggleSectionGuide: (sectionId, dismissed) =>
        set((state) => ({
          dismissedGuides: {
            ...state.dismissedGuides,
            [sectionId]: dismissed,
          },
        })),
      setTheme: (theme) => set({ theme }),

      confirmPendingDelete: () => {
        const pending = get().pendingDelete;
        set({ pendingDelete: null });
        if (pending) {
          pending.onConfirm();
        }
      },

      cancelPendingDelete: () => set({ pendingDelete: null }),

      undoLastDelete: () => {
        if (undoToastTimer) {
          clearTimeout(undoToastTimer);
          undoToastTimer = null;
        }
        const toast = get().undoToast;
        set({ undoToast: null });
        if (toast) {
          toast.onUndo();
        }
      },

      dismissUndoToast: () => {
        if (undoToastTimer) {
          clearTimeout(undoToastTimer);
          undoToastTimer = null;
        }
        set({ undoToast: null });
      },

      updateBinanceConfig: (patch) =>
        set((state) => ({
          binanceConfig: { ...state.binanceConfig, ...patch },
        })),

      syncBinanceNow: async () => {
        const state = get();
        const cfg = state.binanceConfig;
        const envProxy =
          (import.meta.env.VITE_BINANCE_PROXY_URL as string | undefined) ?? '';
        // Auto-upgrade legacy Cloudflare workers.dev URL (blocked by Binance 451 US) to EU Vercel proxy
        const effectiveProxy =
          !cfg.proxyUrl.trim() || cfg.proxyUrl.includes('workers.dev')
            ? envProxy
            : cfg.proxyUrl.trim();
        const result = await fetchBinanceReadOnlyBalances({
          proxyUrl: effectiveProxy,
          apiKey: cfg.apiKey,
          apiSecret: cfg.apiSecret,
        });

        const targetAcc =
          state.accounts.find((a) => a.id === cfg.targetAccountId) ??
          state.accounts.find((a) => a.currency === 'USDT');

        if (targetAcc) {
          get().reconcileAccountBalance(
            targetAcc.id,
            result.totalUsdt,
            `Sync Binance Solo Lectura (Spot $${result.spotUsdt} + Fondos $${result.fundingUsdt})`
          );
        }

        set((prev) => ({
          binanceConfig: {
            ...prev.binanceConfig,
            lastSyncedAt: result.syncedAt,
            lastSpotUsdt: result.spotUsdt,
            lastFundingUsdt: result.fundingUsdt,
          },
        }));

        return result;
      },

      setActiveRateMode: (mode) => {
        const nextRates: RatesSettings = { ...get().rates, activeRateMode: mode };
        set({ rates: nextRates });
        const uid = get().authUser?.uid;
        if (uid) void persistRates(uid, nextRates);
      },

      setActiveDisplayCurrency: (currency: DisplayCurrency) => {
        const nextRates: RatesSettings = {
          ...get().rates,
          activeDisplayCurrency: currency,
        };
        set({ rates: nextRates });
        const uid = get().authUser?.uid;
        if (uid) void persistRates(uid, nextRates);
      },

      refreshLiveRates: async () => {
        set({ isLoadingRates: true });
        const current = get().rates;
        const live = await fetchLiveRates(current);
        const nextRates: RatesSettings = {
          ...current,
          bcvUsd: live.bcvUsd,
          parallelUsdt: live.parallelUsdt,
          eurBcv: live.eurBcv,
          lastUpdated: live.lastUpdated,
          isManualOverride: false,
        };
        set({
          rates: nextRates,
          isLoadingRates: false,
          ratesSource: live.source,
        });
        const uid = get().authUser?.uid;
        if (uid) void persistRates(uid, nextRates);
      },

      overrideRatesManually: (bcvUsd, parallelUsdt, eurBcv) => {
        const nextRates: RatesSettings = {
          ...get().rates,
          bcvUsd,
          parallelUsdt,
          eurBcv,
          lastUpdated: new Date().toISOString(),
          isManualOverride: true,
        };
        set({ rates: nextRates, ratesSource: 'manual', isRatesModalOpen: false });
        const uid = get().authUser?.uid;
        if (uid) void persistRates(uid, nextRates);
      },

      updateIncomeSettings: (patch) => {
        const nextProfile: FinancialProfile = {
          ...get().financialProfile,
          ...patch,
        };
        set({ financialProfile: nextProfile });
        const uid = get().authUser?.uid;
        if (uid) void persistFinancialProfile(uid, nextProfile);
      },

      addWeeklyBaselineExpense: (item) => {
        const current = get().financialProfile;
        const newItem: WeeklyBaselineExpense = {
          ...item,
          id: `wbe-${Date.now()}`,
        };
        const nextProfile: FinancialProfile = {
          ...current,
          weeklyBaselineExpenses: [...current.weeklyBaselineExpenses, newItem],
        };
        set({ financialProfile: nextProfile });
        const uid = get().authUser?.uid;
        if (uid) void persistFinancialProfile(uid, nextProfile);
      },

      removeWeeklyBaselineExpense: (id) => {
        const current = get().financialProfile;
        const target = current.weeklyBaselineExpenses.find((x) => x.id === id);
        if (!target) return;
        set({
          pendingDelete: {
            title: `¿Eliminar gasto base "${target.name}"?`,
            detail: `${formatCurrency(target.amount, target.currency)} / semana dejará de descontarse de tu presupuesto diario.`,
            onConfirm: () => {
              const prevProfile = get().financialProfile;
              const nextProfile: FinancialProfile = {
                ...prevProfile,
                weeklyBaselineExpenses: prevProfile.weeklyBaselineExpenses.filter(
                  (x) => x.id !== id
                ),
              };
              set({ financialProfile: nextProfile });
              const uid = get().authUser?.uid;
              if (uid) void persistFinancialProfile(uid, nextProfile);

              scheduleUndoToast(set, `Gasto base "${target.name}" eliminado`, () => {
                set({ financialProfile: prevProfile });
                const currentUid = get().authUser?.uid;
                if (currentUid) void persistFinancialProfile(currentUid, prevProfile);
              });
            },
          },
        });
      },

      setCategoryBudgetAllocation: (quincenaKey, categoryId, amountUsd) => {
        const state = get();
        const existing = state.budgets[quincenaKey] ?? {
          quincenaKey,
          allocations: {},
        };
        const nextAllocations = { ...existing.allocations };
        if (amountUsd <= 0) {
          delete nextAllocations[categoryId];
        } else {
          nextAllocations[categoryId] = Number(amountUsd.toFixed(2));
        }
        const nextBudget: QuincenaBudget = {
          quincenaKey,
          allocations: nextAllocations,
        };
        set({
          budgets: {
            ...state.budgets,
            [quincenaKey]: nextBudget,
          },
        });
        const uid = state.authUser?.uid;
        if (uid) void persistQuincenaBudget(uid, nextBudget);
      },

      toggleGoalInSafeToSpend: (goalId) => {
        const state = get();
        let updated: SavingsGoal | null = null;
        const nextGoals = state.savingsGoals.map((g) => {
          if (g.id !== goalId) return g;
          updated = { ...g, includeInSafeToSpend: !g.includeInSafeToSpend };
          return updated;
        });
        set({ savingsGoals: nextGoals });
        const uid = state.authUser?.uid;
        if (uid && updated) void persistSavingsGoal(uid, updated);
      },

      addSavingsGoal: (payload) => {
        const state = get();
        if (!payload.name.trim() || payload.amount <= 0) return;
        const targetUsd =
          payload.currency === 'VES'
            ? convertToUsd(
                payload.amount,
                'VES',
                state.rates,
                state.rates.activeRateMode
              )
            : payload.amount;

        const newGoal: SavingsGoal = {
          id: `goal-${Date.now()}`,
          name: payload.name.trim(),
          category: payload.category,
          targetAmountUsd: Number(targetUsd.toFixed(2)),
          savedAmountUsd: 0,
          targetDate: payload.targetDate,
          priority: payload.priority,
          status: 'active',
          includeInSafeToSpend: true,
        };

        set({ savingsGoals: [newGoal, ...state.savingsGoals] });
        const uid = state.authUser?.uid;
        if (uid) void persistSavingsGoal(uid, newGoal);
      },

      contributeToSavingsGoal: (payload) => {
        const state = get();
        const goal = state.savingsGoals.find((g) => g.id === payload.goalId);
        if (!goal || payload.amount <= 0) return;

        if (payload.accountId) {
          get().addQuickTransaction({
            type: 'expense',
            amountOriginal: payload.amount,
            currencyOriginal: payload.currency,
            accountId: payload.accountId,
            categoryId: 'cat-metas',
            subcategoryId:
              goal.category === 'gift' ? 'sub-regalos' : 'sub-eventos',
            goalId: goal.id,
            goalAction: 'contribute',
            note: `Abono a meta · ${goal.name}`,
          });
          return;
        }

        const addedUsd = convertToUsd(
          payload.amount,
          payload.currency,
          state.rates,
          state.rates.activeRateMode
        );
        const nextSaved = Number((goal.savedAmountUsd + addedUsd).toFixed(2));
        const updatedGoal: SavingsGoal = {
          ...goal,
          savedAmountUsd: nextSaved,
          status: nextSaved >= goal.targetAmountUsd ? 'completed' : goal.status,
        };
        set({
          savingsGoals: state.savingsGoals.map((g) =>
            g.id === goal.id ? updatedGoal : g
          ),
        });
        const uid = state.authUser?.uid;
        if (uid) void persistSavingsGoal(uid, updatedGoal);
      },

      postponeSavingsGoal: (goalId, newTargetDate) => {
        const state = get();
        const goal = state.savingsGoals.find((g) => g.id === goalId);
        if (!goal) return;
        const updatedGoal: SavingsGoal = {
          ...goal,
          targetDate: newTargetDate,
          status: 'active',
        };
        set({
          savingsGoals: state.savingsGoals.map((g) =>
            g.id === goalId ? updatedGoal : g
          ),
        });
        const uid = state.authUser?.uid;
        if (uid) void persistSavingsGoal(uid, updatedGoal);
      },

      deleteSavingsGoal: (goalId) => {
        const goal = get().savingsGoals.find((g) => g.id === goalId);
        if (!goal) return;
        set({
          pendingDelete: {
            title: `¿Eliminar meta "${goal.name}"?`,
            detail: `Meta de ${formatCurrency(goal.targetAmountUsd, 'USD')} (ahorrado ${formatCurrency(goal.savedAmountUsd, 'USD')}).`,
            onConfirm: () => {
              const state = get();
              set({
                savingsGoals: state.savingsGoals.filter((g) => g.id !== goalId),
              });
              const uid = state.authUser?.uid;
              if (uid) void deleteSavingsGoalDoc(uid, goalId);

              scheduleUndoToast(set, `Meta "${goal.name}" eliminada`, () => {
                set((s) => ({
                  savingsGoals: [goal, ...s.savingsGoals.filter((g) => g.id !== goal.id)],
                }));
                const currentUid = get().authUser?.uid;
                if (currentUid) void persistSavingsGoal(currentUid, goal);
              });
            },
          },
        });
      },

      payCasheaInstallment: (payload) => {
        const state = get();
        const purchase = state.casheaPurchases.find(
          (p) => p.id === payload.purchaseId
        );
        const account = state.accounts.find((a) => a.id === payload.accountId);
        if (!purchase || !account) return;

        const targetInst = purchase.installments.find(
          (i) => i.number === payload.installmentNumber && i.status === 'pending'
        );
        if (!targetInst) return;

        const now = new Date();
        let debitNative = targetInst.amountUsd;
        if (account.currency === 'VES') {
          // Cashea installments paid in Bs always liquidate at BCV rate of the day
          debitNative = Number(
            (targetInst.amountUsd * state.rates.bcvUsd).toFixed(2)
          );
        } else if (account.currency === 'EUR') {
          const eurToUsd =
            state.rates.bcvUsd > 0 && state.rates.eurBcv > 0
              ? state.rates.eurBcv / state.rates.bcvUsd
              : 1.08;
          debitNative = Number((targetInst.amountUsd / eurToUsd).toFixed(2));
        }

        const nextBalance = Math.max(
          0,
          Number((account.balance - debitNative).toFixed(2))
        );
        const nextCostBasis =
          account.currency === 'VES'
            ? account.balance > 0
              ? account.costBasisUsd * (nextBalance / account.balance)
              : 0
            : convertToUsd(
                nextBalance,
                account.currency,
                state.rates,
                account.rateType
              );

        const updatedAccount: Account = {
          ...account,
          balance: nextBalance,
          costBasisUsd: Number(nextCostBasis.toFixed(2)),
        };

        const updatedPurchase: CasheaPurchase = {
          ...purchase,
          installments: purchase.installments.map((inst) =>
            inst.number === payload.installmentNumber
              ? {
                  ...inst,
                  status: 'paid' as const,
                  paidDate: now.toISOString(),
                }
              : inst
          ),
        };

        const isEarly =
          new Date(targetInst.dueDate).getTime() - now.getTime() >
          2 * 86400000;
        const payTx: Transaction = {
          id: `tx-cashea-pay-${Date.now()}`,
          type: 'expense',
          amountOriginal: debitNative,
          currencyOriginal: account.currency,
          ratesSnapshot: {
            bcv: state.rates.bcvUsd,
            parallel: state.rates.parallelUsdt,
            eur: state.rates.eurBcv,
          },
          amountUsdEquivalent: Number(targetInst.amountUsd.toFixed(2)),
          accountId: account.id,
          toAccountId: null,
          categoryId: 'cat-cashea',
          subcategoryId: 'sub-cashea-cuota',
          goalId: null,
          note: `${isEarly ? 'Adelanto' : 'Pago'} cuota #${targetInst.number}/${purchase.installmentsCount} Cashea · ${purchase.merchant}`,
          source: 'cashea',
          date: now.toISOString(),
          quincenaKey: getQuincenaKey(now),
        };

        set({
          accounts: state.accounts.map((a) =>
            a.id === updatedAccount.id ? updatedAccount : a
          ),
          casheaPurchases: state.casheaPurchases.map((p) =>
            p.id === updatedPurchase.id ? updatedPurchase : p
          ),
          transactions: [payTx, ...state.transactions],
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedAccount);
          void persistCasheaPurchase(uid, updatedPurchase);
          void persistTransaction(uid, payTx);
        }
      },

      markCasheaInstallmentPaidWithoutDebit: ({ purchaseId, installmentNumber }) => {
        const state = get();
        const purchase = state.casheaPurchases.find((p) => p.id === purchaseId);
        if (!purchase) return;
        const targetInst = purchase.installments.find(
          (i) => i.number === installmentNumber && i.status === 'pending'
        );
        if (!targetInst) return;

        const updatedPurchase: CasheaPurchase = {
          ...purchase,
          installments: purchase.installments.map((inst) =>
            inst.number === installmentNumber
              ? {
                  ...inst,
                  status: 'paid' as const,
                  paidDate: new Date().toISOString(),
                }
              : inst
          ),
        };

        set({
          casheaPurchases: state.casheaPurchases.map((p) =>
            p.id === updatedPurchase.id ? updatedPurchase : p
          ),
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistCasheaPurchase(uid, updatedPurchase);
        }
      },

      revertCasheaInstallmentPayment: ({ purchaseId, installmentNumber }) => {
        const state = get();
        const purchase = state.casheaPurchases.find((p) => p.id === purchaseId);
        if (!purchase) return;
        const targetInst = purchase.installments.find(
          (i) => i.number === installmentNumber && i.status === 'paid'
        );
        if (!targetInst) return;

        const updatedPurchase: CasheaPurchase = {
          ...purchase,
          installments: purchase.installments.map((inst) =>
            inst.number === installmentNumber
              ? {
                  number: inst.number,
                  dueDate: inst.dueDate,
                  amountUsd: inst.amountUsd,
                  status: 'pending' as const,
                  quincenaKey: inst.quincenaKey,
                }
              : inst
          ),
        };

        set({
          casheaPurchases: state.casheaPurchases.map((p) =>
            p.id === updatedPurchase.id ? updatedPurchase : p
          ),
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistCasheaPurchase(uid, updatedPurchase);
        }

        const expectedToken = `cuota #${installmentNumber}/${purchase.installmentsCount} Cashea · ${purchase.merchant}`;
        const matchingTx = state.transactions.find(
          (t) => t.source === 'cashea' && t.note.includes(expectedToken)
        );
        if (matchingTx) {
          const cur = get();
          const updatedAccounts: Account[] = [];
          const nextAccounts = cur.accounts.map((acc) => {
            if (matchingTx.type === 'expense' && acc.id === matchingTx.accountId) {
              const nextBal = Number((acc.balance + matchingTx.amountOriginal).toFixed(2));
              const nextCost =
                acc.currency === 'VES'
                  ? Number((acc.costBasisUsd + matchingTx.amountUsdEquivalent).toFixed(2))
                  : convertToUsd(nextBal, acc.currency, cur.rates, acc.rateType);
              const updated = { ...acc, balance: nextBal, costBasisUsd: nextCost };
              updatedAccounts.push(updated);
              return updated;
            }
            return acc;
          });
          set({
            accounts: nextAccounts,
            transactions: cur.transactions.filter((t) => t.id !== matchingTx.id),
          });
          const curUid = cur.authUser?.uid;
          if (curUid) {
            void deleteTransactionDoc(curUid, matchingTx.id);
            for (const acc of updatedAccounts) {
              void persistAccount(curUid, acc);
            }
          }
        }
      },

      deleteCasheaPurchase: (purchaseId: string) => {
        const purchase = get().casheaPurchases.find((p) => p.id === purchaseId);
        if (!purchase) return;
        const pendingCount = purchase.installments.filter(
          (i) => i.status === 'pending'
        ).length;
        set({
          pendingDelete: {
            title: `¿Eliminar compra Cashea "${purchase.merchant}"?`,
            detail:
              pendingCount > 0
                ? `Tiene ${pendingCount} ${pendingCount === 1 ? 'cuota pendiente' : 'cuotas pendientes'} y liberará ese cupo.`
                : `Compra completada por ${formatCurrency(purchase.totalAmountUsd, 'USD')}.`,
            onConfirm: () => {
              const state = get();
              set({
                casheaPurchases: state.casheaPurchases.filter(
                  (p) => p.id !== purchaseId
                ),
              });
              const uid = state.authUser?.uid;
              if (uid) {
                void deleteCasheaPurchaseDoc(uid, purchaseId);
              }

              scheduleUndoToast(
                set,
                `Compra "${purchase.merchant}" eliminada`,
                () => {
                  set((s) => ({
                    casheaPurchases: [
                      purchase,
                      ...s.casheaPurchases.filter((p) => p.id !== purchase.id),
                    ],
                  }));
                  const currentUid = get().authUser?.uid;
                  if (currentUid) void persistCasheaPurchase(currentUid, purchase);
                }
              );
            },
          },
        });
      },

      deleteTransaction: (txId) => {
        const tx = get().transactions.find((t) => t.id === txId);
        if (!tx) return;
        const label = tx.note?.trim() || 'Movimiento';
        set({
          pendingDelete: {
            title: '¿Eliminar este movimiento?',
            detail: `${label} (${formatCurrency(tx.amountOriginal, tx.currencyOriginal)}) — se revertirá el efecto en el saldo de la cuenta.`,
            onConfirm: () => {
              const state = get();
              const targetTx = state.transactions.find((t) => t.id === txId);
              if (!targetTx) return;

              const prevAccountSnapshot = state.accounts.find(
                (a) => a.id === targetTx.accountId
              );
              const updatedAccounts: Account[] = [];
              const nextAccounts = state.accounts.map((acc) => {
                if (targetTx.type === 'expense' && acc.id === targetTx.accountId) {
                  const nextBal = Number(
                    (acc.balance + targetTx.amountOriginal).toFixed(2)
                  );
                  const nextCost =
                    acc.currency === 'VES'
                      ? Number(
                          (
                            acc.costBasisUsd + targetTx.amountUsdEquivalent
                          ).toFixed(2)
                        )
                      : convertToUsd(
                          nextBal,
                          acc.currency,
                          state.rates,
                          acc.rateType
                        );
                  const updated = {
                    ...acc,
                    balance: nextBal,
                    costBasisUsd: nextCost,
                  };
                  updatedAccounts.push(updated);
                  return updated;
                }
                if (targetTx.type === 'income' && acc.id === targetTx.accountId) {
                  const nextBal = Math.max(
                    0,
                    Number((acc.balance - targetTx.amountOriginal).toFixed(2))
                  );
                  const nextCost =
                    acc.currency === 'VES'
                      ? Math.max(
                          0,
                          Number(
                            (
                              acc.costBasisUsd - targetTx.amountUsdEquivalent
                            ).toFixed(2)
                          )
                        )
                      : convertToUsd(
                          nextBal,
                          acc.currency,
                          state.rates,
                          acc.rateType
                        );
                  const updated = {
                    ...acc,
                    balance: nextBal,
                    costBasisUsd: nextCost,
                  };
                  updatedAccounts.push(updated);
                  return updated;
                }
                return acc;
              });

              set({
                accounts: nextAccounts,
                transactions: state.transactions.filter((t) => t.id !== txId),
              });

              const uid = state.authUser?.uid;
              if (uid) {
                void deleteTransactionDoc(uid, txId);
                for (const acc of updatedAccounts) {
                  void persistAccount(uid, acc);
                }
              }

              scheduleUndoToast(set, `Movimiento eliminado`, () => {
                const s = get();
                const restoredAccounts: Account[] = [];
                const nextAccs = s.accounts.map((acc) => {
                  if (acc.id !== targetTx.accountId) return acc;
                  if (prevAccountSnapshot) {
                    restoredAccounts.push(prevAccountSnapshot);
                    return prevAccountSnapshot;
                  }
                  return acc;
                });
                const nextTxs = [
                  targetTx,
                  ...s.transactions.filter((t) => t.id !== targetTx.id),
                ].sort(
                  (a, b) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime()
                );
                set({ accounts: nextAccs, transactions: nextTxs });
                const currentUid = s.authUser?.uid;
                if (currentUid) {
                  void persistTransaction(currentUid, targetTx);
                  for (const acc of restoredAccounts) {
                    void persistAccount(currentUid, acc);
                  }
                }
              });
            },
          },
        });
      },

      reconcileAccountBalance: (accountId, realBalance, note, skipTransaction) => {
        const state = get();
        const target = state.accounts.find((a) => a.id === accountId);
        if (!target) return;

        const diff = realBalance - target.balance;
        if (Math.abs(diff) < 0.001) return;

        const txType: 'income' | 'expense' = diff > 0 ? 'income' : 'expense';
        const absDiff = Math.abs(diff);
        const diffUsd = convertToUsd(
          absDiff,
          target.currency,
          state.rates,
          target.rateType
        );

        const newCostBasisUsd =
          target.currency === 'VES'
            ? diff > 0
              ? target.costBasisUsd + diffUsd
              : Math.max(
                  0,
                  target.balance > 0
                    ? target.costBasisUsd * (realBalance / target.balance)
                    : 0
                )
            : convertToUsd(realBalance, target.currency, state.rates, target.rateType);

        const updatedAccount: Account = {
          ...target,
          balance: Number(realBalance.toFixed(2)),
          costBasisUsd: Number(newCostBasisUsd.toFixed(2)),
        };

        if (skipTransaction) {
          set({
            accounts: state.accounts.map((a) =>
              a.id === accountId ? updatedAccount : a
            ),
          });
          const uid = state.authUser?.uid;
          if (uid) {
            void persistAccount(uid, updatedAccount);
          }
          return;
        }

        const now = new Date();
        const adjustmentTx: Transaction = {
          id: `tx-adj-${Date.now()}`,
          type: txType,
          amountOriginal: Number(absDiff.toFixed(2)),
          currencyOriginal: target.currency,
          ratesSnapshot: {
            bcv: state.rates.bcvUsd,
            parallel: state.rates.parallelUsdt,
            eur: state.rates.eurBcv,
          },
          amountUsdEquivalent: Number(diffUsd.toFixed(2)),
          accountId: target.id,
          toAccountId: null,
          categoryId: txType === 'income' ? 'cat-extra' : 'cat-servicios',
          subcategoryId: null,
          goalId: null,
          note: note?.trim() || `Reconciliación 1-Clic (${target.name})`,
          source: 'manual',
          date: now.toISOString(),
          quincenaKey: getQuincenaKey(now),
        };

        set({
          accounts: state.accounts.map((a) =>
            a.id === accountId ? updatedAccount : a
          ),
          transactions: [adjustmentTx, ...state.transactions],
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedAccount);
          void persistTransaction(uid, adjustmentTx);
        }
      },

      addQuickTransaction: (payload) => {
        const state = get();
        const acc = state.accounts.find((a) => a.id === payload.accountId);
        if (!acc || payload.amountOriginal <= 0) return;

        const usdEq = convertToUsd(
          payload.amountOriginal,
          payload.currencyOriginal,
          state.rates,
          acc.rateType
        );

        let nativeDeltaAbs = payload.amountOriginal;
        if (payload.currencyOriginal !== acc.currency) {
          if (acc.currency === 'VES') {
            nativeDeltaAbs = convertUsdToVes(usdEq, state.rates, acc.rateType);
          } else if (acc.currency === 'EUR') {
            const eurToUsd =
              state.rates.bcvUsd > 0 && state.rates.eurBcv > 0
                ? state.rates.eurBcv / state.rates.bcvUsd
                : 1.08;
            nativeDeltaAbs = usdEq / eurToUsd;
          } else {
            nativeDeltaAbs = usdEq;
          }
        }

        const signedDelta =
          payload.type === 'income' ? nativeDeltaAbs : -nativeDeltaAbs;
        const nextBalance = Math.max(0, Number((acc.balance + signedDelta).toFixed(2)));
        const nextCostBasis =
          acc.currency === 'VES'
            ? payload.type === 'income'
              ? acc.costBasisUsd + usdEq
              : acc.balance > 0
                ? acc.costBasisUsd * (nextBalance / acc.balance)
                : 0
            : convertToUsd(nextBalance, acc.currency, state.rates, acc.rateType);

        const updatedAccount: Account = {
          ...acc,
          balance: nextBalance,
          costBasisUsd: Number(nextCostBasis.toFixed(2)),
        };

        const txDate = payload.date ? new Date(payload.date) : new Date();
        const safeDate = Number.isNaN(txDate.getTime()) ? new Date() : txDate;

        const newTx: Transaction = {
          id: `tx-${Date.now()}`,
          type: payload.type,
          amountOriginal: Number(payload.amountOriginal.toFixed(2)),
          currencyOriginal: payload.currencyOriginal,
          ratesSnapshot: {
            bcv: state.rates.bcvUsd,
            parallel: state.rates.parallelUsdt,
            eur: state.rates.eurBcv,
          },
          amountUsdEquivalent: Number(usdEq.toFixed(2)),
          accountId: acc.id,
          toAccountId: null,
          categoryId: payload.categoryId,
          subcategoryId: payload.subcategoryId ?? null,
          goalId: payload.goalId ?? null,
          paymentMethod: payload.paymentMethod ?? null,
          note:
            payload.note.trim() ||
            (payload.type === 'income' ? 'Ingreso registrado' : 'Gasto registrado'),
          source: payload.source ?? 'manual',
          date: safeDate.toISOString(),
          quincenaKey: getQuincenaKey(safeDate),
        };

        let updatedGoal: SavingsGoal | null = null;
        let nextGoals = state.savingsGoals;
        if (payload.goalId) {
          const targetGoal = state.savingsGoals.find((g) => g.id === payload.goalId);
          if (targetGoal) {
            const action = payload.goalAction ?? 'contribute';
            if (action === 'contribute') {
              const nextSaved = Number((targetGoal.savedAmountUsd + usdEq).toFixed(2));
              updatedGoal = {
                ...targetGoal,
                savedAmountUsd: nextSaved,
                status:
                  nextSaved >= targetGoal.targetAmountUsd
                    ? 'completed'
                    : targetGoal.status,
              };
            } else {
              updatedGoal = {
                ...targetGoal,
                status:
                  usdEq >= targetGoal.targetAmountUsd - targetGoal.savedAmountUsd
                    ? 'completed'
                    : targetGoal.status,
              };
            }
            nextGoals = state.savingsGoals.map((g) =>
              g.id === targetGoal.id && updatedGoal ? updatedGoal : g
            );
          }
        }

        set({
          accounts: state.accounts.map((a) => (a.id === acc.id ? updatedAccount : a)),
          transactions: [newTx, ...state.transactions].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          ),
          savingsGoals: nextGoals,
          isQuickAddOpen: false,
          isSmsModalOpen: false,
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedAccount);
          void persistTransaction(uid, newTx);
          if (updatedGoal) void persistSavingsGoal(uid, updatedGoal);
        }
      },

      addAccount: (payload) => {
        const state = get();
        if (!payload.name.trim()) return;
        const costBasis = convertToUsd(
          payload.balance,
          payload.currency,
          state.rates,
          payload.rateType
        );
        const newAcc: Account = {
          ...payload,
          id: `acc-${Date.now()}`,
          name: payload.name.trim(),
          costBasisUsd: Number(costBasis.toFixed(2)),
        };
        const nextAccounts = payload.isPrimary
          ? state.accounts
              .map((a) => ({ ...a, isPrimary: false }))
              .concat(newAcc)
          : [...state.accounts, newAcc];
        set({ accounts: nextAccounts });
        const uid = state.authUser?.uid;
        if (uid) void persistAccount(uid, newAcc);
      },

      updateAccount: (accountId, patch) => {
        const state = get();
        let updated: Account | null = null;
        const nextAccounts = state.accounts.map((a) => {
          if (a.id === accountId) {
            updated = { ...a, ...patch };
            return updated;
          }
          return patch.isPrimary ? { ...a, isPrimary: false } : a;
        });
        set({ accounts: nextAccounts });
        const uid = state.authUser?.uid;
        if (uid && updated) void persistAccount(uid, updated);
      },

      deleteAccount: (accountId) => {
        const state = get();
        if (state.accounts.length <= 1) return;
        const account = state.accounts.find((a) => a.id === accountId);
        if (!account) return;
        set({
          pendingDelete: {
            title: `¿Eliminar cuenta "${account.name}"?`,
            detail: `Saldo actual: ${formatCurrency(account.balance, account.currency)}.`,
            onConfirm: () => {
              const cur = get();
              if (cur.accounts.length <= 1) return;
              set({ accounts: cur.accounts.filter((a) => a.id !== accountId) });
              const uid = cur.authUser?.uid;
              if (uid) void deleteAccountDoc(uid, accountId);

              scheduleUndoToast(set, `Cuenta "${account.name}" eliminada`, () => {
                set((s) => ({
                  accounts: [
                    ...s.accounts.filter((a) => a.id !== account.id),
                    account,
                  ],
                }));
                const currentUid = get().authUser?.uid;
                if (currentUid) void persistAccount(currentUid, account);
              });
            },
          },
        });
      },

      addCategory: (payload) => {
        const state = get();
        const cleanName = payload.name.trim();
        if (!cleanName) return;
        const newCat: Category = {
          id: `cat-${Date.now()}`,
          name: cleanName,
          type: payload.type,
          icon: 'Tag',
          color: payload.color || '#10B981',
          subcategories: (payload.subcategories ?? [])
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s, idx) => ({
              id: `sub-${Date.now()}-${idx}`,
              name: s,
              icon: 'Tag',
            })),
        };
        set({ categories: [...state.categories, newCat] });
        const uid = state.authUser?.uid;
        if (uid) void persistCategory(uid, newCat);
      },

      updateCategory: (categoryId, patch) => {
        const state = get();
        let updated: Category | null = null;
        const next = state.categories.map((c) => {
          if (c.id !== categoryId) return c;
          updated = { ...c, ...patch };
          return updated;
        });
        set({ categories: next });
        const uid = state.authUser?.uid;
        if (uid && updated) void persistCategory(uid, updated);
      },

      deleteCategory: (categoryId) => {
        const cat = get().categories.find((c) => c.id === categoryId);
        if (!cat) return;
        set({
          pendingDelete: {
            title: `¿Eliminar categoría "${cat.name}"?`,
            detail: 'Se quitará de la lista de categorías disponibles.',
            onConfirm: () => {
              set((state) => ({
                categories: state.categories.filter((c) => c.id !== categoryId),
              }));
              const uid = get().authUser?.uid;
              if (uid) void deleteCategoryDoc(uid, categoryId);

              scheduleUndoToast(set, `Categoría "${cat.name}" eliminada`, () => {
                set((s) => ({
                  categories: [
                    ...s.categories.filter((c) => c.id !== cat.id),
                    cat,
                  ],
                }));
                const currentUid = get().authUser?.uid;
                if (currentUid) void persistCategory(currentUid, cat);
              });
            },
          },
        });
      },

      addSubcategory: (categoryId, name) => {
        const clean = name.trim();
        if (!clean) return;
        const state = get();
        let updated: Category | null = null;
        const next = state.categories.map((c) => {
          if (c.id !== categoryId) return c;
          updated = {
            ...c,
            subcategories: [
              ...c.subcategories,
              { id: `sub-${Date.now()}`, name: clean, icon: 'Tag' },
            ],
          };
          return updated;
        });
        set({ categories: next });
        const uid = state.authUser?.uid;
        if (uid && updated) void persistCategory(uid, updated);
      },

      removeSubcategory: (categoryId, subcategoryId) => {
        const prevCat = get().categories.find((c) => c.id === categoryId);
        const sub = prevCat?.subcategories.find((s) => s.id === subcategoryId);
        if (!prevCat || !sub) return;
        set({
          pendingDelete: {
            title: `¿Eliminar subcategoría "${sub.name}"?`,
            detail: `Pertenece a la categoría "${prevCat.name}".`,
            onConfirm: () => {
              const state = get();
              let updated: Category | null = null;
              const next = state.categories.map((c) => {
                if (c.id !== categoryId) return c;
                updated = {
                  ...c,
                  subcategories: c.subcategories.filter(
                    (s) => s.id !== subcategoryId
                  ),
                };
                return updated;
              });
              set({ categories: next });
              const uid = state.authUser?.uid;
              if (uid && updated) void persistCategory(uid, updated);

              scheduleUndoToast(
                set,
                `Subcategoría "${sub.name}" eliminada`,
                () => {
                  set((s) => ({
                    categories: s.categories.map((c) =>
                      c.id === prevCat.id ? prevCat : c
                    ),
                  }));
                  const currentUid = get().authUser?.uid;
                  if (currentUid) void persistCategory(currentUid, prevCat);
                }
              );
            },
          },
        });
      },

      addPaymentMethod: (label) => {
        const clean = label.trim();
        if (!clean) return;
        set((state) => ({
          paymentMethods: state.paymentMethods.includes(clean)
            ? state.paymentMethods
            : [...state.paymentMethods, clean],
        }));
      },

      removePaymentMethod: (label) => {
        if (!get().paymentMethods.includes(label)) return;
        set({
          pendingDelete: {
            title: `¿Eliminar método "${label}"?`,
            detail: 'Se quitará de los métodos rápidos de pago.',
            onConfirm: () => {
              set((state) => ({
                paymentMethods: state.paymentMethods.filter((m) => m !== label),
              }));
              scheduleUndoToast(set, `Método "${label}" eliminado`, () => {
                set((s) => ({
                  paymentMethods: s.paymentMethods.includes(label)
                    ? s.paymentMethods
                    : [...s.paymentMethods, label],
                }));
              });
            },
          },
        });
      },

      addMulticurrencyTransfer: (payload) => {
        const state = get();
        const fromAcc = state.accounts.find((a) => a.id === payload.fromAccountId);
        const toAcc = state.accounts.find((a) => a.id === payload.toAccountId);
        if (
          !fromAcc ||
          !toAcc ||
          fromAcc.id === toAcc.id ||
          payload.amountFrom <= 0
        ) {
          return;
        }

        const safeRate =
          payload.exchangeRate > 0
            ? payload.exchangeRate
            : state.rates.parallelUsdt;

        let amountTo = payload.amountFrom;
        let usdEq = convertToUsd(
          payload.amountFrom,
          fromAcc.currency,
          state.rates,
          fromAcc.rateType
        );

        if (fromAcc.currency !== toAcc.currency) {
          if (fromAcc.currency !== 'VES' && toAcc.currency === 'VES') {
            // Divisa -> Bolívares (exchangeRate = Bs por 1 Divisa)
            amountTo = Number((payload.amountFrom * safeRate).toFixed(2));
          } else if (fromAcc.currency === 'VES' && toAcc.currency !== 'VES') {
            // Bolívares -> Divisa (exchangeRate = Bs por 1 Divisa)
            amountTo = Number((payload.amountFrom / safeRate).toFixed(2));
            usdEq = convertToUsd(amountTo, toAcc.currency, state.rates, toAcc.rateType);
          } else {
            // Divisa -> otra Divisa (ej. EUR -> USD)
            amountTo = Number((payload.amountFrom * safeRate).toFixed(2));
          }
        }

        const nextFromBalance = Math.max(
          0,
          Number((fromAcc.balance - payload.amountFrom).toFixed(2))
        );
        const nextFromCostBasis =
          fromAcc.currency === 'VES'
            ? fromAcc.balance > 0
              ? fromAcc.costBasisUsd * (nextFromBalance / fromAcc.balance)
              : 0
            : convertToUsd(
                nextFromBalance,
                fromAcc.currency,
                state.rates,
                fromAcc.rateType
              );

        const nextToBalance = Number((toAcc.balance + amountTo).toFixed(2));
        const nextToCostBasis =
          toAcc.currency === 'VES'
            ? toAcc.costBasisUsd + usdEq
            : convertToUsd(nextToBalance, toAcc.currency, state.rates, toAcc.rateType);

        const updatedFrom: Account = {
          ...fromAcc,
          balance: nextFromBalance,
          costBasisUsd: Number(nextFromCostBasis.toFixed(2)),
        };
        const updatedTo: Account = {
          ...toAcc,
          balance: nextToBalance,
          costBasisUsd: Number(nextToCostBasis.toFixed(2)),
        };

        const now = new Date();
        const autoSummary =
          fromAcc.currency === toAcc.currency
            ? `Transferencia ${fromAcc.name} → ${toAcc.name}`
            : `Cambio ${fromAcc.name} → ${toAcc.name} (+${formatCurrency(amountTo, toAcc.currency)} @ ${formatRate(safeRate)})`;

        const transferTx: Transaction = {
          id: `tx-trf-${Date.now()}`,
          type: 'transfer',
          amountOriginal: Number(payload.amountFrom.toFixed(2)),
          currencyOriginal: fromAcc.currency,
          ratesSnapshot: {
            bcv: state.rates.bcvUsd,
            parallel: state.rates.parallelUsdt,
            eur: state.rates.eurBcv,
          },
          amountUsdEquivalent: Number(usdEq.toFixed(2)),
          accountId: fromAcc.id,
          toAccountId: toAcc.id,
          categoryId: null,
          subcategoryId: null,
          goalId: null,
          note: payload.note.trim() ? `${payload.note.trim()} · ${autoSummary}` : autoSummary,
          source: 'manual',
          date: now.toISOString(),
          quincenaKey: getQuincenaKey(now),
        };

        set({
          accounts: state.accounts.map((a) => {
            if (a.id === updatedFrom.id) return updatedFrom;
            if (a.id === updatedTo.id) return updatedTo;
            return a;
          }),
          transactions: [transferTx, ...state.transactions],
          isQuickAddOpen: false,
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedFrom);
          void persistAccount(uid, updatedTo);
          void persistTransaction(uid, transferTx);
        }
      },

      addCasheaPurchase: (payload) => {
        const state = get();
        const isHistorical = Boolean(payload.isHistorical);
        const payAcc = payload.paymentAccountId
          ? state.accounts.find((a) => a.id === payload.paymentAccountId)
          : undefined;
        if ((!isHistorical && !payAcc) || payload.totalAmountUsd <= 0 || !payload.merchant.trim()) {
          return;
        }

        const now = new Date();
        const currentQ = getQuincenaKey(now);
        const lineType: CasheaLineType = payload.lineType ?? 'principal';
        const summary = calculateCasheaSummary(
          state.casheaProfile,
          state.casheaPurchases,
          currentQ,
          now
        );
        const lineAvailableUsd =
          lineType === 'cotidiana' ? summary.dailyAvailableUsd : summary.availableUsd;

        const sim = simulateCasheaPurchase(
          payload.totalAmountUsd,
          payload.downPaymentPct,
          payload.installmentsCount,
          lineAvailableUsd
        );

        const downPaymentUsd = Number(sim.totalCashTodayUsd.toFixed(2));
        const financedUsd = Number(sim.actualFinancedUsd.toFixed(2));

        // Build 14-day installments with automatic quincenaKey
        const baseInstallment =
          payload.installmentsCount > 0
            ? Math.floor((financedUsd / payload.installmentsCount) * 100) / 100
            : 0;

        const alreadyPaidCount = isHistorical
          ? Math.max(0, Math.min(payload.installmentsCount - 1, payload.alreadyPaidCount ?? 0))
          : 0;

        const parsedNextDue =
          isHistorical && payload.nextDueDate
            ? new Date(`${payload.nextDueDate}T12:00:00`)
            : null;
        const hasValidNextDue =
          parsedNextDue !== null && !Number.isNaN(parsedNextDue.getTime());

        const installments = Array.from(
          { length: payload.installmentsCount },
          (_, idx) => {
            const num = idx + 1;
            const isPaid = num <= alreadyPaidCount;
            const dueDate = hasValidNextDue
              ? new Date(
                  parsedNextDue.getTime() +
                    (num - (alreadyPaidCount + 1)) * 14 * 86400000
                )
              : new Date(now.getTime() + num * 14 * 86400000);
            const isLast = num === payload.installmentsCount;
            const amountUsd = isLast
              ? Number(
                  (
                    financedUsd -
                    baseInstallment * (payload.installmentsCount - 1)
                  ).toFixed(2)
                )
              : Number(baseInstallment.toFixed(2));

            return {
              number: num,
              dueDate: dueDate.toISOString(),
              amountUsd: Math.max(0, amountUsd),
              status: isPaid ? ('paid' as const) : ('pending' as const),
              quincenaKey: getQuincenaKey(dueDate),
              ...(isPaid ? { paidDate: dueDate.toISOString() } : {}),
            };
          }
        ).filter((inst) => inst.amountUsd > 0);

        const newPurchase: CasheaPurchase = {
          id: `cashea-${Date.now()}`,
          merchant: payload.merchant.trim(),
          lineType,
          totalAmountUsd: Number(payload.totalAmountUsd.toFixed(2)),
          downPaymentUsd,
          financedAmountUsd: financedUsd,
          installmentsCount: payload.installmentsCount,
          purchaseDate: now.toISOString(),
          installments,
        };

        if (isHistorical || !payAcc) {
          set({
            casheaPurchases: [newPurchase, ...state.casheaPurchases],
            isQuickAddOpen: false,
          });
          const uid = state.authUser?.uid;
          if (uid) {
            void persistCasheaPurchase(uid, newPurchase);
          }
          return;
        }

        // Debit ONLY the down payment today from selected account (at BCV if VES)
        let debitNative = downPaymentUsd;
        if (payAcc.currency === 'VES') {
          debitNative = Number((downPaymentUsd * state.rates.bcvUsd).toFixed(2));
        } else if (payAcc.currency === 'EUR') {
          const eurToUsd =
            state.rates.bcvUsd > 0 && state.rates.eurBcv > 0
              ? state.rates.eurBcv / state.rates.bcvUsd
              : 1.08;
          debitNative = Number((downPaymentUsd / eurToUsd).toFixed(2));
        }

        const nextBalance = Math.max(
          0,
          Number((payAcc.balance - debitNative).toFixed(2))
        );
        const nextCostBasis =
          payAcc.currency === 'VES'
            ? payAcc.balance > 0
              ? payAcc.costBasisUsd * (nextBalance / payAcc.balance)
              : 0
            : convertToUsd(nextBalance, payAcc.currency, state.rates, payAcc.rateType);

        const updatedAccount: Account = {
          ...payAcc,
          balance: nextBalance,
          costBasisUsd: Number(nextCostBasis.toFixed(2)),
        };

        const downPaymentTx: Transaction = {
          id: `tx-cashea-${Date.now()}`,
          type: 'expense',
          amountOriginal: debitNative,
          currencyOriginal: payAcc.currency,
          ratesSnapshot: {
            bcv: state.rates.bcvUsd,
            parallel: state.rates.parallelUsdt,
            eur: state.rates.eurBcv,
          },
          amountUsdEquivalent: downPaymentUsd,
          accountId: payAcc.id,
          toAccountId: null,
          categoryId: payload.categoryId ?? 'cat-cashea',
          subcategoryId: 'sub-cashea-inicial',
          goalId: null,
          note: payload.note.trim()
            ? `Inicial Cashea · ${payload.merchant.trim()} (${payload.note.trim()})`
            : `Inicial Cashea · ${payload.merchant.trim()} (${payload.installmentsCount} cuotas)`,
          source: 'cashea',
          date: now.toISOString(),
          quincenaKey: currentQ,
        };

        set({
          accounts: state.accounts.map((a) =>
            a.id === updatedAccount.id ? updatedAccount : a
          ),
          casheaPurchases: [newPurchase, ...state.casheaPurchases],
          transactions: [downPaymentTx, ...state.transactions],
          isQuickAddOpen: false,
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedAccount);
          void persistCasheaPurchase(uid, newPurchase);
          void persistTransaction(uid, downPaymentTx);
        }
      },

      processBankInboxMessage: (msgId, targetAccountId, categoryId) => {
        const state = get();
        const msg = state.bankInbox.find((m) => m.id === msgId);
        const acc = state.accounts.find((a) => a.id === targetAccountId);
        if (!msg || msg.processed || !acc) return;

        const usdEq = convertToUsd(msg.amount, 'VES', state.rates, acc.rateType);
        const delta = msg.type === 'income' ? msg.amount : -msg.amount;
        const nextBalance = Math.max(0, Number((acc.balance + delta).toFixed(2)));
        const nextCostBasis =
          msg.type === 'income'
            ? acc.costBasisUsd + usdEq
            : acc.balance > 0
              ? acc.costBasisUsd * (nextBalance / acc.balance)
              : 0;

        const updatedAccount: Account = {
          ...acc,
          balance: nextBalance,
          costBasisUsd: Number(nextCostBasis.toFixed(2)),
        };

        const txDate = new Date(msg.date);
        const newTx: Transaction = {
          id: `tx-bank-${Date.now()}`,
          type: msg.type,
          amountOriginal: msg.amount,
          currencyOriginal: 'VES',
          ratesSnapshot: {
            bcv: state.rates.bcvUsd,
            parallel: state.rates.parallelUsdt,
            eur: state.rates.eurBcv,
          },
          amountUsdEquivalent: Number(usdEq.toFixed(2)),
          accountId: acc.id,
          toAccountId: null,
          categoryId,
          subcategoryId: null,
          goalId: null,
          note: `BNC Sync · Ref ${msg.reference}`,
          source: 'bank_sync',
          date: msg.date,
          quincenaKey: getQuincenaKey(txDate),
        };

        set({
          accounts: state.accounts.map((a) => (a.id === acc.id ? updatedAccount : a)),
          transactions: [newTx, ...state.transactions],
          bankInbox: state.bankInbox.map((m) =>
            m.id === msgId ? { ...m, processed: true } : m
          ),
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedAccount);
          void persistTransaction(uid, newTx);
          void markBankInboxProcessed(uid, msgId);
        }
      },

      dismissBankInboxMessage: (msgId) => {
        set((state) => ({
          bankInbox: state.bankInbox.map((m) =>
            m.id === msgId ? { ...m, processed: true } : m
          ),
        }));
        const uid = get().authUser?.uid;
        if (uid) void markBankInboxProcessed(uid, msgId);
      },

      simulateBncInboxNotification: () => {
        const samples = [
          {
            amount: 520,
            type: 'expense' as const,
            text: 'BNC Informa: Compra Punto de Venta por Bs. 520,00 en Panadería La Esquina Ref: 993104.',
            ref: '993104',
          },
          {
            amount: 1380,
            type: 'expense' as const,
            text: 'BNC Informa: Pago Móvil enviado por Bs. 1.380,00 Ref: 774219.',
            ref: '774219',
          },
          {
            amount: 1900,
            type: 'income' as const,
            text: 'BNC Informa: Recibiste Pago Móvil por Bs. 1.900,00 Ref: 882105.',
            ref: '882105',
          },
        ];
        const pick = samples[Math.floor(Math.random() * samples.length)];
        const msg: BankInboxMessage = {
          id: `inbox-${Date.now()}`,
          rawText: pick.text,
          amount: pick.amount,
          type: pick.type,
          reference: pick.ref,
          processed: false,
          date: new Date().toISOString(),
          bank: 'BNC',
        };
        set((state) => ({ bankInbox: [msg, ...state.bankInbox] }));
      },

      updateCasheaProfile: (patch) => {
        const next: CasheaProfile = {
          ...get().casheaProfile,
          ...patch,
        };
        set({ casheaProfile: next });
        const uid = get().authUser?.uid;
        if (uid) void persistCasheaProfile(uid, next);
      },

      addDebtItem: (payload) => {
        const state = get();
        if (!payload.person.trim() || payload.amount <= 0) return;
        const usdTotal = convertToUsd(
          payload.amount,
          payload.currency,
          state.rates,
          state.rates.activeRateMode
        );
        const newDebt: DebtItem = {
          id: `debt-${Date.now()}`,
          person: payload.person.trim(),
          direction: payload.direction,
          totalAmountUsd: Number(usdTotal.toFixed(2)),
          paidAmountUsd: 0,
          note: payload.note.trim(),
          dueDate: payload.dueDate,
          status: 'open',
        };
        set({ debts: [newDebt, ...state.debts] });
        const uid = state.authUser?.uid;
        if (uid) void persistDebt(uid, newDebt);
      },

      registerDebtPayment: (payload) => {
        const state = get();
        const debt = state.debts.find((d) => d.id === payload.debtId);
        if (!debt || payload.amount <= 0) return;

        const paidUsd = convertToUsd(
          payload.amount,
          payload.currency,
          state.rates,
          state.rates.activeRateMode
        );
        const nextPaid = Math.min(
          debt.totalAmountUsd,
          Number((debt.paidAmountUsd + paidUsd).toFixed(2))
        );
        const updatedDebt: DebtItem = {
          ...debt,
          paidAmountUsd: nextPaid,
          status: nextPaid >= debt.totalAmountUsd ? 'settled' : 'open',
        };

        set({
          debts: state.debts.map((d) =>
            d.id === updatedDebt.id ? updatedDebt : d
          ),
        });

        const uid = state.authUser?.uid;
        if (uid) void persistDebt(uid, updatedDebt);

        if (payload.accountId) {
          get().addQuickTransaction({
            type: debt.direction === 'receivable' ? 'income' : 'expense',
            amountOriginal: payload.amount,
            currencyOriginal: payload.currency,
            accountId: payload.accountId,
            categoryId:
              debt.direction === 'receivable' ? 'cat-extra' : 'cat-servicios',
            note: `${debt.direction === 'receivable' ? 'Cobro abono' : 'Pago abono'} · ${debt.person}`,
          });
        }
      },

      deleteDebtItem: (debtId) => {
        const debt = get().debts.find((d) => d.id === debtId);
        if (!debt) return;
        set({
          pendingDelete: {
            title: `¿Eliminar registro de "${debt.person}"?`,
            detail: `${debt.direction === 'receivable' ? 'Por cobrar' : 'Por pagar'}: ${formatCurrency(debt.totalAmountUsd, 'USD')}.`,
            onConfirm: () => {
              set((state) => ({
                debts: state.debts.filter((d) => d.id !== debtId),
              }));
              const uid = get().authUser?.uid;
              if (uid) void deleteDebtDoc(uid, debtId);

              scheduleUndoToast(
                set,
                `Registro de "${debt.person}" eliminado`,
                () => {
                  set((s) => ({
                    debts: [debt, ...s.debts.filter((d) => d.id !== debt.id)],
                  }));
                  const currentUid = get().authUser?.uid;
                  if (currentUid) void persistDebt(currentUid, debt);
                }
              );
            },
          },
        });
      },

      createShoppingList: (title) => {
        const clean = title.trim();
        if (!clean) return;
        const newList: ShoppingList = {
          id: `list-${Date.now()}`,
          title: clean,
          createdAt: new Date().toISOString(),
          items: [],
        };
        set((state) => ({ shoppingLists: [newList, ...state.shoppingLists] }));
        const uid = get().authUser?.uid;
        if (uid) void persistShoppingList(uid, newList);
      },

      deleteShoppingList: (listId) => {
        const list = get().shoppingLists.find((l) => l.id === listId);
        if (!list) return;
        set({
          pendingDelete: {
            title: `¿Eliminar lista "${list.title}"?`,
            detail: `Contiene ${list.items.length} ${list.items.length === 1 ? 'ítem' : 'ítems'}.`,
            onConfirm: () => {
              set((state) => ({
                shoppingLists: state.shoppingLists.filter(
                  (l) => l.id !== listId
                ),
              }));
              const uid = get().authUser?.uid;
              if (uid) void deleteShoppingListDoc(uid, listId);

              scheduleUndoToast(set, `Lista "${list.title}" eliminada`, () => {
                set((s) => ({
                  shoppingLists: [
                    list,
                    ...s.shoppingLists.filter((l) => l.id !== list.id),
                  ],
                }));
                const currentUid = get().authUser?.uid;
                if (currentUid) void persistShoppingList(currentUid, list);
              });
            },
          },
        });
      },

      addShoppingListItem: (listId, name, amount, currency) => {
        const state = get();
        const target = state.shoppingLists.find((l) => l.id === listId);
        if (!target || !name.trim() || amount <= 0) return;

        const estUsd =
          currency === 'VES'
            ? convertToUsd(
                amount,
                'VES',
                state.rates,
                state.rates.activeRateMode
              )
            : amount;

        const updated: ShoppingList = {
          ...target,
          items: [
            ...target.items,
            {
              id: `sitem-${Date.now()}`,
              name: name.trim(),
              estimatedUsd: Number(estUsd.toFixed(2)),
              checked: false,
            },
          ],
        };
        set({
          shoppingLists: state.shoppingLists.map((l) =>
            l.id === listId ? updated : l
          ),
        });
        const uid = state.authUser?.uid;
        if (uid) void persistShoppingList(uid, updated);
      },

      toggleShoppingListItem: (listId, itemId) => {
        const state = get();
        const target = state.shoppingLists.find((l) => l.id === listId);
        if (!target) return;
        const updated: ShoppingList = {
          ...target,
          items: target.items.map((it) =>
            it.id === itemId ? { ...it, checked: !it.checked } : it
          ),
        };
        set({
          shoppingLists: state.shoppingLists.map((l) =>
            l.id === listId ? updated : l
          ),
        });
        const uid = state.authUser?.uid;
        if (uid) void persistShoppingList(uid, updated);
      },

      removeShoppingListItem: (listId, itemId) => {
        const prevList = get().shoppingLists.find((l) => l.id === listId);
        const item = prevList?.items.find((it) => it.id === itemId);
        if (!prevList || !item) return;
        set({
          pendingDelete: {
            title: `¿Eliminar "${item.name}" de la lista?`,
            detail: `Estimado: ${formatCurrency(item.estimatedUsd, 'USD')}.`,
            onConfirm: () => {
              const state = get();
              const target = state.shoppingLists.find((l) => l.id === listId);
              if (!target) return;
              const updated: ShoppingList = {
                ...target,
                items: target.items.filter((it) => it.id !== itemId),
              };
              set({
                shoppingLists: state.shoppingLists.map((l) =>
                  l.id === listId ? updated : l
                ),
              });
              const uid = state.authUser?.uid;
              if (uid) void persistShoppingList(uid, updated);

              scheduleUndoToast(set, `"${item.name}" eliminado`, () => {
                set((s) => ({
                  shoppingLists: s.shoppingLists.map((l) =>
                    l.id === prevList.id ? prevList : l
                  ),
                }));
                const currentUid = get().authUser?.uid;
                if (currentUid) void persistShoppingList(currentUid, prevList);
              });
            },
          },
        });
      },

      checkoutCheckedShoppingItems: (listId, accountId) => {
        const state = get();
        const target = state.shoppingLists.find((l) => l.id === listId);
        const acc = state.accounts.find((a) => a.id === accountId);
        if (!target || !acc) return;

        const checkedItems = target.items.filter((i) => i.checked);
        const totalUsd = checkedItems.reduce((s, i) => s + i.estimatedUsd, 0);
        if (totalUsd <= 0) return;

        const amountInAcc =
          acc.currency === 'VES'
            ? Number(
                convertUsdToVes(totalUsd, state.rates, acc.rateType).toFixed(2)
              )
            : Number(totalUsd.toFixed(2));

        get().addQuickTransaction({
          type: 'expense',
          amountOriginal: amountInAcc,
          currencyOriginal: acc.currency === 'VES' ? 'VES' : 'USD',
          accountId: acc.id,
          categoryId: 'cat-alimentacion',
          subcategoryId: 'sub-mercado',
          note: `Mercado · ${target.title} (${checkedItems.length} ítems)`,
        });

        // Uncheck or keep remaining unchecked items in list
        const updatedList: ShoppingList = {
          ...target,
          items: target.items.filter((i) => !i.checked),
        };
        set({
          shoppingLists: get().shoppingLists.map((l) =>
            l.id === listId ? updatedList : l
          ),
        });
        const uid = state.authUser?.uid;
        if (uid) void persistShoppingList(uid, updatedList);
      },

      addRecurringPayment: (payload) => {
        const state = get();
        if (!payload.name.trim() || payload.amount <= 0) return;
        const newRec: RecurringPayment = {
          ...payload,
          id: `rec-${Date.now()}`,
          name: payload.name.trim(),
        };
        set({ recurringPayments: [...state.recurringPayments, newRec] });
        const uid = state.authUser?.uid;
        if (uid) void persistRecurringPayment(uid, newRec);
      },

      toggleRecurringPayment: (recId) => {
        const state = get();
        let updated: RecurringPayment | null = null;
        const nextList = state.recurringPayments.map((r) => {
          if (r.id !== recId) return r;
          updated = { ...r, active: !r.active };
          return updated;
        });
        set({ recurringPayments: nextList });
        const uid = state.authUser?.uid;
        if (uid && updated) void persistRecurringPayment(uid, updated);
      },

      deleteRecurringPayment: (recId) => {
        const rec = get().recurringPayments.find((r) => r.id === recId);
        if (!rec) return;
        set({
          pendingDelete: {
            title: `¿Eliminar pago recurrente "${rec.name}"?`,
            detail: `${formatCurrency(rec.amount, rec.currency)} el día ${rec.dayOfMonth} de cada mes.`,
            onConfirm: () => {
              set((state) => ({
                recurringPayments: state.recurringPayments.filter(
                  (r) => r.id !== recId
                ),
              }));
              const uid = get().authUser?.uid;
              if (uid) void deleteRecurringPaymentDoc(uid, recId);

              scheduleUndoToast(
                set,
                `Pago recurrente "${rec.name}" eliminado`,
                () => {
                  set((s) => ({
                    recurringPayments: [
                      ...s.recurringPayments.filter((r) => r.id !== rec.id),
                      rec,
                    ],
                  }));
                  const currentUid = get().authUser?.uid;
                  if (currentUid) void persistRecurringPayment(currentUid, rec);
                }
              );
            },
          },
        });
      },

      executeRecurringPaymentNow: (recId, accountId) => {
        const state = get();
        const rec = state.recurringPayments.find((r) => r.id === recId);
        if (!rec) return;
        get().addQuickTransaction({
          type: 'expense',
          amountOriginal: rec.amount,
          currencyOriginal: rec.currency,
          accountId,
          categoryId: rec.categoryId,
          note: `Pago recurrente · ${rec.name}`,
        });
      },

      restoreFullBackup: async (payload) => {
        set({
          rates: payload.rates,
          financialProfile: payload.financialProfile,
          casheaProfile: payload.casheaProfile,
          accounts: payload.accounts,
          categories: payload.categories.length
            ? payload.categories
            : DEFAULT_CATEGORIES,
          transactions: payload.transactions,
          savingsGoals: payload.savingsGoals,
          casheaPurchases: payload.casheaPurchases,
          budgets: payload.budgets,
          debts: payload.debts,
          shoppingLists: payload.shoppingLists,
          recurringPayments: payload.recurringPayments,
          dailyBriefing: null,
        });
        const uid = get().authUser?.uid;
        if (uid) {
          await persistFullBackupToFirestore(uid, payload);
        }
      },

      ensureDailyBriefing: async (force = false) => {
        const state = get();
        if (state.isGeneratingBriefing) return;
        const now = new Date();
        const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        if (
          !force &&
          state.dailyBriefing &&
          state.dailyBriefing.dateKey === todayKey
        ) {
          return;
        }

        set({ isGeneratingBriefing: true });
        try {
          const briefing = await buildDailyKibaBriefing({
            accounts: state.accounts,
            rates: state.rates,
            profile: state.financialProfile,
            casheaProfile: state.casheaProfile,
            casheaPurchases: state.casheaPurchases,
            savingsGoals: state.savingsGoals,
            transactions: state.transactions,
            categories: state.categories,
            budgets: state.budgets,
          });
          set({ dailyBriefing: briefing, isGeneratingBriefing: false });
          const uid = get().authUser?.uid;
          if (uid) void persistDailyBriefing(uid, briefing);
        } catch {
          set({ isGeneratingBriefing: false });
        }
      },

      recordAiQueryUsage: () => {
        const state = get();
        const today = new Date().toISOString().slice(0, 10);
        const usedToday =
          state.subscription.lastQueryDate === today
            ? state.subscription.dailyAiQueriesUsed + 1
            : 1;
        const nextSub: SubscriptionSettings = {
          ...state.subscription,
          dailyAiQueriesUsed: usedToday,
          lastQueryDate: today,
        };
        set({ subscription: nextSub });
        const uid = state.authUser?.uid;
        if (uid) void persistSubscription(uid, nextSub);
      },

      hydrateFirebaseUser: async (user) => {
        if (bankInboxUnsub) {
          bankInboxUnsub();
          bankInboxUnsub = null;
        }
        if (userDataUnsub) {
          userDataUnsub();
          userDataUnsub = null;
        }
        if (!user) {
          set({
            authUser: null,
            authResolved: true,
            isDemoMode: true,
          });
          return;
        }
        set({
          authUser: user,
          authResolved: true,
          isDemoMode: false,
          hasChosenDemo: false,
        });
        await seedNewUserIfNeeded(user.uid);
        const data = await loadUserFirestoreData(user.uid);
        if (data) {
          set((state) => ({
            rates: data.rates ?? state.rates,
            financialProfile: data.financialProfile ?? state.financialProfile,
            casheaProfile: data.casheaProfile ?? state.casheaProfile,
            accounts: data.accounts.length ? data.accounts : state.accounts,
            categories: data.categories.length ? data.categories : state.categories,
            transactions: data.transactions,
            casheaPurchases: data.casheaPurchases,
            savingsGoals: data.savingsGoals,
            budgets: data.budgets,
            dailyBriefing: data.dailyBriefing,
            debts: data.debts,
            shoppingLists: data.shoppingLists,
            recurringPayments: data.recurringPayments,
          }));
        }
        bankInboxUnsub = subscribeBankInbox(user.uid, (messages) => {
          set({ bankInbox: messages });
        });
        userDataUnsub = subscribeUserFirestoreData(user.uid, (patch) => {
          set((state) => ({ ...state, ...patch }));
        });
      },

      forceSyncFromCloud: async () => {
        const uid = get().authUser?.uid;
        if (!uid) return false;
        const data = await loadUserFirestoreData(uid);
        if (!data) return false;
        set((state) => ({
          rates: data.rates ?? state.rates,
          financialProfile: data.financialProfile ?? state.financialProfile,
          casheaProfile: data.casheaProfile ?? state.casheaProfile,
          accounts: data.accounts.length ? data.accounts : state.accounts,
          categories: data.categories.length ? data.categories : state.categories,
          transactions: data.transactions,
          casheaPurchases: data.casheaPurchases,
          savingsGoals: data.savingsGoals,
          budgets: data.budgets,
          dailyBriefing: data.dailyBriefing,
          debts: data.debts,
          shoppingLists: data.shoppingLists,
          recurringPayments: data.recurringPayments,
        }));
        return true;
      },

      loginGoogle: async () => {
        if (!isFirebaseConfigured) return;
        const user = await signInWithGoogle();
        if (user) {
          await get().hydrateFirebaseUser({
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
          });
        }
      },

      registerEmail: async (name, email, password) => {
        if (!isFirebaseConfigured) return;
        const user = await signUpWithEmail(name, email, password);
        if (user) {
          await get().hydrateFirebaseUser({
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
          });
        }
      },

      loginEmail: async (email, password) => {
        if (!isFirebaseConfigured) return;
        const user = await signInWithEmail(email, password);
        if (user) {
          await get().hydrateFirebaseUser({
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
          });
        }
      },

      logoutGoogle: async () => {
        if (bankInboxUnsub) {
          bankInboxUnsub();
          bankInboxUnsub = null;
        }
        if (userDataUnsub) {
          userDataUnsub();
          userDataUnsub = null;
        }
        await signOutUser();
        set((state) => ({
          authUser: null,
          hasChosenDemo: false,
          accounts: NEW_USER_ACCOUNTS,
          financialProfile: NEW_USER_FINANCIAL_PROFILE,
          transactions: [],
          savingsGoals: [],
          casheaPurchases: [],
          budgets: {},
          debts: [],
          shoppingLists: [],
          recurringPayments: [],
          bankInbox: [],
          dailyBriefing: null,
          binanceConfig: {
            ...state.binanceConfig,
            apiKey: '',
            apiSecret: '',
            lastSyncedAt: null,
            lastSpotUsdt: 0,
            lastFundingUsdt: 0,
          },
        }));
      },

      enterDemoMode: () => {
        set({
          hasChosenDemo: true,
          isDemoMode: true,
          accounts: DEMO_ACCOUNTS,
          financialProfile: DEMO_FINANCIAL_PROFILE,
          transactions: DEMO_TRANSACTIONS,
          savingsGoals: DEMO_SAVINGS_GOALS,
          casheaPurchases: DEMO_CASHEA_PURCHASES,
          budgets: DEMO_BUDGETS,
          debts: DEMO_DEBTS,
          shoppingLists: DEMO_SHOPPING_LISTS,
          recurringPayments: DEMO_RECURRING_PAYMENTS,
          bankInbox: DEMO_BANK_INBOX,
          categories: DEFAULT_CATEGORIES,
          dailyBriefing: null,
        });
      },

      openAuthGate: () => {
        set({ hasChosenDemo: false });
      },

      resetDemoData: () => {
        set({
          accounts: DEMO_ACCOUNTS,
          financialProfile: DEMO_FINANCIAL_PROFILE,
          transactions: DEMO_TRANSACTIONS,
          savingsGoals: DEMO_SAVINGS_GOALS,
          casheaPurchases: DEMO_CASHEA_PURCHASES,
          budgets: DEMO_BUDGETS,
          debts: DEMO_DEBTS,
          shoppingLists: DEMO_SHOPPING_LISTS,
          recurringPayments: DEMO_RECURRING_PAYMENTS,
          bankInbox: DEMO_BANK_INBOX,
          categories: DEFAULT_CATEGORIES,
          dailyBriefing: null,
        });
      },
    }),
    {
      name: 'kibanco-store-v1',
      partialize: (state) => ({
        rates: state.rates,
        financialProfile: state.financialProfile,
        casheaProfile: state.casheaProfile,
        subscription: state.subscription,
        accounts: state.accounts,
        categories: state.categories,
        paymentMethods: state.paymentMethods,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        dismissedGuides: state.dismissedGuides,
        theme: state.theme,
        binanceConfig: {
          ...state.binanceConfig,
          apiSecret: '',
        },
        transactions: state.transactions,
        savingsGoals: state.savingsGoals,
        casheaPurchases: state.casheaPurchases,
        budgets: state.budgets,
        debts: state.debts,
        shoppingLists: state.shoppingLists,
        recurringPayments: state.recurringPayments,
        bankInbox: state.bankInbox,
        dailyBriefing: state.dailyBriefing,
      }),
    }
  )
);
