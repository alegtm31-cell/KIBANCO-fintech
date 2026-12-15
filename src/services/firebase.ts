import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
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
  setDoc,
  deleteDoc,
  collection,
  getDocs,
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
  FinancialProfile,
  QuincenaBudget,
  RatesSettings,
  SavingsGoal,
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

export async function loadUserFirestoreData(uid: string) {
  if (!db) return null;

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
  ] = await Promise.all([
    getDoc(doc(db, 'users', uid, 'settings', 'rates')),
    getDoc(doc(db, 'users', uid, 'settings', 'financial_profile')),
    getDoc(doc(db, 'users', uid, 'settings', 'cashea_profile')),
    getDocs(collection(db, 'users', uid, 'accounts')),
    getDocs(collection(db, 'users', uid, 'categories')),
    getDocs(collection(db, 'users', uid, 'transactions')),
    getDocs(collection(db, 'users', uid, 'cashea_purchases')),
    getDocs(collection(db, 'users', uid, 'savings_goals')),
    getDocs(collection(db, 'users', uid, 'budgets')),
    getDoc(doc(db, 'users', uid, 'ai_cache', 'daily_briefing')),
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

export async function persistRates(uid: string, rates: RatesSettings) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'settings', 'rates'), rates, { merge: true });
}

export async function persistFinancialProfile(
  uid: string,
  profile: FinancialProfile
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'settings', 'financial_profile'), profile, {
    merge: true,
  });
}

export async function persistAccount(uid: string, account: Account) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'accounts', account.id), account, {
    merge: true,
  });
}

export async function persistTransaction(uid: string, tx: Transaction) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'transactions', tx.id), tx);
}

export async function persistCasheaPurchase(
  uid: string,
  purchase: CasheaPurchase
) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'cashea_purchases', purchase.id), purchase);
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

export async function markBankInboxProcessed(uid: string, msgId: string) {
  if (!db) return;
  await setDoc(
    doc(db, 'users', uid, 'bank_inbox', msgId),
    { processed: true },
    { merge: true }
  );
}
