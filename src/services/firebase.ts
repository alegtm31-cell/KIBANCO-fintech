import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  Account,
  BankInboxMessage,
  CasheaProfile,
  CasheaPurchase,
  Category,
  DailyBriefingCache,
  DebtItem,
  FinancialProfile,
  KibancoBackupPayload,
  QuincenaBudget,
  RatesSettings,
  RecurringPayment,
  SavingsGoal,
  ShoppingList,
  SubscriptionSettings,
  Transaction,
} from '../types/finance';
import {
  DEFAULT_CASHEA_PROFILE,
  DEFAULT_CATEGORIES,
  DEFAULT_RATES,
  DEFAULT_SUBSCRIPTION,
  NEW_USER_ACCOUNTS,
  NEW_USER_FINANCIAL_PROFILE,
} from './seedData';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  // 100% Offline-First Firestore cache
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
}

export { app, auth, db };

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) return null;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<User | null> {
  if (!auth) return null;
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim() });
  }
  return cred.user;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User | null> {
  if (!auth) return null;
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function listenAuthState(cb: (user: User | null) => void): Unsubscribe {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

/**
 * Automatically seeds base accounts (BNC, Efectivo Bs, Binance USDT, Efectivo USD),
 * founder subscription profile, rates, cashea profile, and Spanish categories
 * when a new authenticated user signs in for the first time.
 */
export async function seedNewUserIfNeeded(uid: string): Promise<boolean> {
  if (!db) return false;
  const subRef = doc(db, 'users', uid, 'settings', 'subscription');
  const subSnap = await getDoc(subRef);
  if (subSnap.exists()) return false;

  const batch = writeBatch(db);
  batch.set(subRef, DEFAULT_SUBSCRIPTION);
  batch.set(doc(db, 'users', uid, 'settings', 'rates'), DEFAULT_RATES);
  batch.set(
    doc(db, 'users', uid, 'settings', 'financial_profile'),
    NEW_USER_FINANCIAL_PROFILE
  );
  batch.set(
    doc(db, 'users', uid, 'settings', 'cashea_profile'),
    DEFAULT_CASHEA_PROFILE
  );

  for (const account of NEW_USER_ACCOUNTS) {
    batch.set(doc(db, 'users', uid, 'accounts', account.id), account);
  }

  for (const cat of DEFAULT_CATEGORIES) {
    batch.set(doc(db, 'users', uid, 'categories', cat.id), cat);
  }

  await batch.commit();
  return true;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function loadUserFirestoreData(uid: string) {
  if (!db) return null;

  const preferServer = typeof navigator === 'undefined' || navigator.onLine;
  const fetchDoc = async (ref: ReturnType<typeof doc>) => {
    if (preferServer) {
      try {
        return await getDocFromServer(ref);
      } catch {
        return await getDoc(ref);
      }
    }
    return await getDoc(ref);
  };
  const fetchCol = async (ref: ReturnType<typeof collection>) => {
    if (preferServer) {
      try {
        return await getDocsFromServer(ref);
      } catch {
        return await getDocs(ref);
      }
    }
    return await getDocs(ref);
  };

  const [
    ratesSnap,
    profileSnap,
    casheaProfileSnap,
    accountsSnap,
    categoriesSnap,
    txSnap,
    casheaPurchasesSnap,
    savingsGoalsSnap,
    budgetsSnap,
    briefingSnap,
    debtsSnap,
    shoppingListsSnap,
    recurringSnap,
  ] = await Promise.all([
    fetchDoc(doc(db, 'users', uid, 'settings', 'rates')),
    fetchDoc(doc(db, 'users', uid, 'settings', 'financial_profile')),
    fetchDoc(doc(db, 'users', uid, 'settings', 'cashea_profile')),
    fetchCol(collection(db, 'users', uid, 'accounts')),
    fetchCol(collection(db, 'users', uid, 'categories')),
    fetchCol(collection(db, 'users', uid, 'transactions')),
    fetchCol(collection(db, 'users', uid, 'cashea_purchases')),
    fetchCol(collection(db, 'users', uid, 'savings_goals')),
    fetchCol(collection(db, 'users', uid, 'budgets')),
    fetchDoc(doc(db, 'users', uid, 'ai_cache', 'daily_briefing')),
    fetchCol(collection(db, 'users', uid, 'debts')),
    fetchCol(collection(db, 'users', uid, 'shopping_lists')),
    fetchCol(collection(db, 'users', uid, 'recurring_payments')),
  ]);

  const budgetsMap: Record<string, QuincenaBudget> = {};
  for (const bDoc of budgetsSnap.docs) {
    const bData = bDoc.data() as QuincenaBudget;
    budgetsMap[bData.quincenaKey || bDoc.id] = bData;
  }

  return {
    rates: ratesSnap.exists() ? (ratesSnap.data() as RatesSettings) : null,
    financialProfile: profileSnap.exists()
      ? (profileSnap.data() as FinancialProfile)
      : null,
    casheaProfile: casheaProfileSnap.exists()
      ? (casheaProfileSnap.data() as CasheaProfile)
      : null,
    accounts: accountsSnap.docs.map((d) => d.data() as Account),
    categories: categoriesSnap.docs.map((d) => d.data() as Category),
    transactions: txSnap.docs
      .map((d) => d.data() as Transaction)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    casheaPurchases: casheaPurchasesSnap.docs.map(
      (d) => d.data() as CasheaPurchase
    ),
    savingsGoals: savingsGoalsSnap.docs.map((d) => d.data() as SavingsGoal),
    budgets: budgetsMap,
    dailyBriefing: briefingSnap.exists()
      ? (briefingSnap.data() as DailyBriefingCache)
      : null,
    debts: debtsSnap.docs.map((d) => d.data() as DebtItem),
    shoppingLists: shoppingListsSnap.docs.map((d) => d.data() as ShoppingList),
    recurringPayments: recurringSnap.docs.map(
      (d) => d.data() as RecurringPayment
    ),
  };
}

/**
 * Real-time listener on users/{uid}/bank_inbox for read-only BNC email/Apps Script notifications.
 */
export function subscribeBankInbox(
  uid: string,
  onMessages: (messages: BankInboxMessage[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const inboxCol = collection(db, 'users', uid, 'bank_inbox');
  return onSnapshot(inboxCol, (snap) => {
    const items = snap.docs
      .map((d) => ({ ...(d.data() as Omit<BankInboxMessage, 'id'>), id: d.id }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    onMessages(items);
  });
}

export interface UserFirestorePatch {
  rates?: RatesSettings;
  financialProfile?: FinancialProfile;
  casheaProfile?: CasheaProfile;
  accounts?: Account[];
  categories?: Category[];
  transactions?: Transaction[];
  casheaPurchases?: CasheaPurchase[];
  savingsGoals?: SavingsGoal[];
  budgets?: Record<string, QuincenaBudget>;
  debts?: DebtItem[];
  shoppingLists?: ShoppingList[];
  recurringPayments?: RecurringPayment[];
}

/**
 * Real-time multi-device sync for all user collections & settings.
 */
export function subscribeUserFirestoreData(
  uid: string,
  onPatch: (patch: UserFirestorePatch) => void
): Unsubscribe {
  if (!db) return () => {};

  const unsubs: Unsubscribe[] = [
    onSnapshot(doc(db, 'users', uid, 'settings', 'rates'), (snap) => {
      if (snap.exists()) onPatch({ rates: snap.data() as RatesSettings });
    }),
    onSnapshot(doc(db, 'users', uid, 'settings', 'financial_profile'), (snap) => {
      if (snap.exists()) {
        onPatch({ financialProfile: snap.data() as FinancialProfile });
      }
    }),
    onSnapshot(doc(db, 'users', uid, 'settings', 'cashea_profile'), (snap) => {
      if (snap.exists()) {
        onPatch({ casheaProfile: snap.data() as CasheaProfile });
      }
    }),
    onSnapshot(collection(db, 'users', uid, 'accounts'), (snap) => {
      const items = snap.docs.map((d) => d.data() as Account);
      if (items.length > 0) onPatch({ accounts: items });
    }),
    onSnapshot(collection(db, 'users', uid, 'categories'), (snap) => {
      const items = snap.docs.map((d) => d.data() as Category);
      if (items.length > 0) onPatch({ categories: items });
    }),
    onSnapshot(collection(db, 'users', uid, 'transactions'), (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Transaction)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      onPatch({ transactions: items });
    }),
    onSnapshot(collection(db, 'users', uid, 'cashea_purchases'), (snap) => {
      onPatch({
        casheaPurchases: snap.docs.map((d) => d.data() as CasheaPurchase),
      });
    }),
    onSnapshot(collection(db, 'users', uid, 'savings_goals'), (snap) => {
      onPatch({
        savingsGoals: snap.docs.map((d) => d.data() as SavingsGoal),
      });
    }),
    onSnapshot(collection(db, 'users', uid, 'budgets'), (snap) => {
      const budgetsMap: Record<string, QuincenaBudget> = {};
      for (const bDoc of snap.docs) {
        const bData = bDoc.data() as QuincenaBudget;
        budgetsMap[bData.quincenaKey || bDoc.id] = bData;
      }
      onPatch({ budgets: budgetsMap });
    }),
    onSnapshot(collection(db, 'users', uid, 'debts'), (snap) => {
      onPatch({ debts: snap.docs.map((d) => d.data() as DebtItem) });
    }),
    onSnapshot(collection(db, 'users', uid, 'shopping_lists'), (snap) => {
      onPatch({
        shoppingLists: snap.docs.map((d) => d.data() as ShoppingList),
      });
    }),
    onSnapshot(collection(db, 'users', uid, 'recurring_payments'), (snap) => {
      onPatch({
        recurringPayments: snap.docs.map((d) => d.data() as RecurringPayment),
      });
    }),
  ];

  return () => {
    for (const unsub of unsubs) unsub();
  };
}

export async function persistRates(uid: string, rates: RatesSettings) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'settings', 'rates'), stripUndefined(rates), { merge: true });
}

export async function persistFinancialProfile(
  uid: string,
  profile: FinancialProfile
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'settings', 'financial_profile'), stripUndefined(profile), {
    merge: true,
  });
}

export async function persistAccount(uid: string, account: Account) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'accounts', account.id), stripUndefined(account), {
    merge: true,
  });
}

export async function deleteAccountDoc(uid: string, accountId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'accounts', accountId));
}

export async function persistCategory(uid: string, category: Category) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'categories', category.id), stripUndefined(category), {
    merge: true,
  });
}

export async function deleteCategoryDoc(uid: string, categoryId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
}

export async function persistTransaction(uid: string, tx: Transaction) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'transactions', tx.id), stripUndefined(tx));
}

export async function deleteTransactionDoc(uid: string, txId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
}

export async function persistCasheaPurchase(
  uid: string,
  purchase: CasheaPurchase
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'cashea_purchases', purchase.id), stripUndefined(purchase));
}

export async function deleteCasheaPurchaseDoc(
  uid: string,
  purchaseId: string
) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'cashea_purchases', purchaseId));
}

export async function persistSavingsGoal(uid: string, goal: SavingsGoal) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'savings_goals', goal.id), goal, {
    merge: true,
  });
}

export async function deleteSavingsGoalDoc(uid: string, goalId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'savings_goals', goalId));
}

export async function persistQuincenaBudget(
  uid: string,
  budget: QuincenaBudget
) {
  if (!db) return;
  await setDoc(
    doc(db, 'users', uid, 'budgets', budget.quincenaKey),
    budget,
    { merge: true }
  );
}

export async function persistDailyBriefing(
  uid: string,
  briefing: DailyBriefingCache
) {
  if (!db) return;
  await setDoc(
    doc(db, 'users', uid, 'ai_cache', 'daily_briefing'),
    briefing,
    { merge: true }
  );
}

export async function persistSubscription(
  uid: string,
  sub: SubscriptionSettings
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'settings', 'subscription'), sub, {
    merge: true,
  });
}

export async function persistCasheaProfile(
  uid: string,
  profile: CasheaProfile
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'settings', 'cashea_profile'), profile, {
    merge: true,
  });
}

export async function persistDebt(uid: string, debt: DebtItem) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'debts', debt.id), debt, { merge: true });
}

export async function deleteDebtDoc(uid: string, debtId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'debts', debtId));
}

export async function persistShoppingList(uid: string, list: ShoppingList) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'shopping_lists', list.id), list, {
    merge: true,
  });
}

export async function deleteShoppingListDoc(uid: string, listId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'shopping_lists', listId));
}

export async function persistRecurringPayment(
  uid: string,
  rec: RecurringPayment
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'recurring_payments', rec.id), rec, {
    merge: true,
  });
}

export async function deleteRecurringPaymentDoc(uid: string, recId: string) {
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'recurring_payments', recId));
}

export async function persistFullBackupToFirestore(
  uid: string,
  payload: KibancoBackupPayload
) {
  if (!db) return;
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid, 'settings', 'rates'), payload.rates);
  batch.set(
    doc(db, 'users', uid, 'settings', 'financial_profile'),
    payload.financialProfile
  );
  batch.set(
    doc(db, 'users', uid, 'settings', 'cashea_profile'),
    payload.casheaProfile
  );

  for (const acc of payload.accounts) {
    batch.set(doc(db, 'users', uid, 'accounts', acc.id), acc);
  }
  for (const cat of payload.categories) {
    batch.set(doc(db, 'users', uid, 'categories', cat.id), cat);
  }
  for (const goal of payload.savingsGoals) {
    batch.set(doc(db, 'users', uid, 'savings_goals', goal.id), goal);
  }
  for (const purchase of payload.casheaPurchases) {
    batch.set(doc(db, 'users', uid, 'cashea_purchases', purchase.id), purchase);
  }
  for (const budget of Object.values(payload.budgets)) {
    batch.set(doc(db, 'users', uid, 'budgets', budget.quincenaKey), budget);
  }
  for (const debt of payload.debts) {
    batch.set(doc(db, 'users', uid, 'debts', debt.id), debt);
  }
  for (const list of payload.shoppingLists) {
    batch.set(doc(db, 'users', uid, 'shopping_lists', list.id), list);
  }
  for (const rec of payload.recurringPayments) {
    batch.set(doc(db, 'users', uid, 'recurring_payments', rec.id), rec);
  }
  // Batch up to first 350 transactions safely under Firestore 500-op batch limit
  for (const tx of payload.transactions.slice(0, 350)) {
    batch.set(doc(db, 'users', uid, 'transactions', tx.id), tx);
  }
  await batch.commit();
}

export async function markBankInboxProcessed(uid: string, msgId: string) {
  if (!db) return;
  await setDoc(
    doc(db, 'users', uid, 'bank_inbox', msgId),
    { processed: true },
    { merge: true }
  );
}
