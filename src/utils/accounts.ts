import { UserProfile } from '../types';

export interface StoredAccountRecord {
  profile: UserProfile;
  password?: string;
  authProvider: 'email' | 'google';
  createdAt: number;
  updatedAt: number;
}

const ACCOUNTS_STORAGE_KEY = 'gigmap_accounts';

export function getSavedAccounts(): Record<string, StoredAccountRecord> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getSavedAccountsList(): StoredAccountRecord[] {
  const map = getSavedAccounts();
  return Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function findSavedAccountByEmail(email: string): StoredAccountRecord | null {
  const key = email.trim().toLowerCase();
  if (!key) return null;
  const accounts = getSavedAccounts();
  return accounts[key] || null;
}

export function saveUserAccount(
  profile: UserProfile,
  options?: { password?: string; authProvider?: 'email' | 'google' }
): void {
  const key = profile.email.trim().toLowerCase();
  if (!key) return;
  const accounts = getSavedAccounts();
  const existing = accounts[key];
  const now = Date.now();

  const updatedRecord: StoredAccountRecord = {
    profile,
    password: options?.password ?? existing?.password,
    authProvider: options?.authProvider ?? existing?.authProvider ?? 'email',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };

  const nextAccounts = {
    ...accounts,
    [key]: updatedRecord
  };

  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
  } catch {
    // If large ID document base64 pushes localStorage near quota, strip only heavy document preview binary while preserving profile, avatar, and verification flags
    try {
      const compactProfile: UserProfile = {
        ...profile,
        idDocumentUrl: undefined
      };
      nextAccounts[key] = {
        ...updatedRecord,
        profile: compactProfile
      };
      localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
    } catch {
      // Ignore unrecoverable storage quota errors gracefully
    }
  }
}
