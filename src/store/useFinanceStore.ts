import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Account,
  AppTab,
  BankInboxMessage,
  CasheaProfile,
  CasheaPurchase,
  Category,
  DisplayCurrency,
  FinancialProfile,
  RateMode,
  RatesSettings,
  RecurringPayment,
  SavingsGoal,
  SubView,
  SubscriptionSettings,
  Transaction,
  WeeklyBaselineExpense,
} from '../types/finance';
import {
  DEFAULT_CASHEA_PROFILE,
  DEFAULT_CATEGORIES,
  DEFAULT_RATES,
  DEFAULT_SUBSCRIPTION,
  DEMO_ACCOUNTS,
  DEMO_BANK_INBOX,
  DEMO_CASHEA_PURCHASES,
  DEMO_FINANCIAL_PROFILE,
  DEMO_SAVINGS_GOALS,
  DEMO_TRANSACTIONS,
} from '../services/seedData';
import { fetchLiveRates } from '../services/ratesService';
import {
  isFirebaseConfigured,
  loadUserFirestoreData,
  markBankInboxProcessed,
  persistAccount,
  persistFinancialProfile,
  persistRates,
  persistTransaction,
  seedNewUserIfNeeded,
  signInWithGoogle,
  signOutUser,
  subscribeBankInbox,
} from '../services/firebase';
import { convertToUsd } from '../utils/currency';
import { getQuincenaKey } from '../utils/quincena';

interface AuthUserSummary {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface FinanceState {
  // Navigation & UI state
  activeTab: AppTab;
  subView: SubView;
  selectedAccountId: string | null;
  isKibaOpen: boolean;
  isQuickAddOpen: boolean;
  isRatesModalOpen: boolean;
  isLoadingRates: boolean;
  ratesSource: 'dolarapi' | 'manual' | 'fallback';

  // Auth & Mode
  authUser: AuthUserSummary | null;
  isDemoMode: boolean;

  // Core Financial Data
  rates: RatesSettings;
  financialProfile: FinancialProfile;
  casheaProfile: CasheaProfile;
  subscription: SubscriptionSettings;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  casheaPurchases: CasheaPurchase[];
  recurringPayments: RecurringPayment[];
  bankInbox: BankInboxMessage[];

  // Actions — UI
  setActiveTab: (tab: AppTab) => void;
  openAccountsView: (accountId?: string | null) => void;
  closeSubView: () => void;
  setKibaOpen: (open: boolean) => void;
  setQuickAddOpen: (open: boolean) => void;
  setRatesModalOpen: (open: boolean) => void;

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

  // Actions — Goals toggle (for live Safe-to-Spend preview)
  toggleGoalInSafeToSpend: (goalId: string) => void;

  // Actions — Accounts & 1-Click BNC Reconciliation
  reconcileAccountBalance: (accountId: string, realBalance: number, note?: string) => void;
  addQuickTransaction: (payload: {
    type: 'income' | 'expense';
    amountOriginal: number;
    currencyOriginal: Account['currency'];
    accountId: string;
    categoryId: string | null;
    note: string;
  }) => void;

  // Actions — Bank Inbox (Read-only BNC sync)
  processBankInboxMessage: (
    msgId: string,
    targetAccountId: string,
    categoryId: string
  ) => void;
  dismissBankInboxMessage: (msgId: string) => void;
  simulateBncInboxNotification: () => void;

  // Actions — Auth & Sync
  hydrateFirebaseUser: (user: AuthUserSummary | null) => Promise<void>;
  loginGoogle: () => Promise<void>;
  logoutGoogle: () => Promise<void>;
  resetDemoData: () => void;
}

let bankInboxUnsub: (() => void) | null = null;

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      activeTab: 'inicio',
      subView: 'none',
      selectedAccountId: null,
      isKibaOpen: false,
      isQuickAddOpen: false,
      isRatesModalOpen: false,
      isLoadingRates: false,
      ratesSource: 'fallback',

      authUser: null,
      isDemoMode: !isFirebaseConfigured,

      rates: DEFAULT_RATES,
      financialProfile: DEMO_FINANCIAL_PROFILE,
      casheaProfile: DEFAULT_CASHEA_PROFILE,
      subscription: DEFAULT_SUBSCRIPTION,
      accounts: DEMO_ACCOUNTS,
      categories: DEFAULT_CATEGORIES,
      transactions: DEMO_TRANSACTIONS,
      savingsGoals: DEMO_SAVINGS_GOALS,
      casheaPurchases: DEMO_CASHEA_PURCHASES,
      recurringPayments: [],
      bankInbox: DEMO_BANK_INBOX,

      setActiveTab: (tab) => set({ activeTab: tab, subView: 'none' }),
      openAccountsView: (accountId = null) =>
        set({ subView: 'cuentas', selectedAccountId: accountId }),
      closeSubView: () => set({ subView: 'none', selectedAccountId: null }),
      setKibaOpen: (open) => set({ isKibaOpen: open }),
      setQuickAddOpen: (open) => set({ isQuickAddOpen: open }),
      setRatesModalOpen: (open) => set({ isRatesModalOpen: open }),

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
        const nextProfile: FinancialProfile = {
          ...current,
          weeklyBaselineExpenses: current.weeklyBaselineExpenses.filter(
            (x) => x.id !== id
          ),
        };
        set({ financialProfile: nextProfile });
        const uid = get().authUser?.uid;
        if (uid) void persistFinancialProfile(uid, nextProfile);
      },

      toggleGoalInSafeToSpend: (goalId) => {
        set((state) => ({
          savingsGoals: state.savingsGoals.map((g) =>
            g.id === goalId
              ? { ...g, includeInSafeToSpend: !g.includeInSafeToSpend }
              : g
          ),
        }));
      },

      reconcileAccountBalance: (accountId, realBalance, note) => {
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
        const signedDelta =
          payload.type === 'income'
            ? payload.amountOriginal
            : -payload.amountOriginal;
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

        const now = new Date();
        const newTx: Transaction = {
          id: `tx-${Date.now()}`,
          type: payload.type,
          amountOriginal: payload.amountOriginal,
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
          subcategoryId: null,
          goalId: null,
          note: payload.note || (payload.type === 'income' ? 'Ingreso rápido' : 'Gasto rápido'),
          source: 'manual',
          date: now.toISOString(),
          quincenaKey: getQuincenaKey(now),
        };

        set({
          accounts: state.accounts.map((a) => (a.id === acc.id ? updatedAccount : a)),
          transactions: [newTx, ...state.transactions],
          isQuickAddOpen: false,
        });

        const uid = state.authUser?.uid;
        if (uid) {
          void persistAccount(uid, updatedAccount);
          void persistTransaction(uid, newTx);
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

      hydrateFirebaseUser: async (user) => {
        if (bankInboxUnsub) {
          bankInboxUnsub();
          bankInboxUnsub = null;
        }
        if (!user) {
          set({ authUser: null, isDemoMode: true });
          return;
        }
        set({ authUser: user, isDemoMode: false });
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
          }));
        }
        bankInboxUnsub = subscribeBankInbox(user.uid, (messages) => {
          set({ bankInbox: messages });
        });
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

      logoutGoogle: async () => {
        await signOutUser();
        await get().hydrateFirebaseUser(null);
      },

      resetDemoData: () => {
        set({
          accounts: DEMO_ACCOUNTS,
          financialProfile: DEMO_FINANCIAL_PROFILE,
          transactions: DEMO_TRANSACTIONS,
          savingsGoals: DEMO_SAVINGS_GOALS,
          casheaPurchases: DEMO_CASHEA_PURCHASES,
          bankInbox: DEMO_BANK_INBOX,
          categories: DEFAULT_CATEGORIES,
        });
      },
    }),
    {
      name: 'kibanco-store-v1',
      partialize: (state) => ({
        rates: state.rates,
        financialProfile: state.financialProfile,
        casheaProfile: state.casheaProfile,
        accounts: state.accounts,
        transactions: state.transactions,
        savingsGoals: state.savingsGoals,
        casheaPurchases: state.casheaPurchases,
        bankInbox: state.bankInbox,
      }),
    }
  )
);
