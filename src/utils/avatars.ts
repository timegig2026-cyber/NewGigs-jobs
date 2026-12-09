import { GiG, Seeker, UserProfile } from '../types';
import { getSavedAccounts, StoredAccountRecord } from './accounts';

export function isRealFaceSelfie(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.includes('ui-avatars.com')) return false;
  if (trimmed.startsWith('data:image/svg+xml')) return false;
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function getInitialsSvgDataUrl(name: string, bgColor = '#242526'): string {
  const parts = (name || 'U').trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0] || 'U').slice(0, 2).toUpperCase();
  const safeInitials = initials.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${bgColor}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="46" font-weight="700">${safeInitials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getAccountsList(savedAccounts?: StoredAccountRecord[]): StoredAccountRecord[] {
  return savedAccounts ?? Object.values(getSavedAccounts());
}

export function resolveSeekerSelfie(
  seeker: Seeker,
  currentUser: UserProfile | null,
  savedAccounts?: StoredAccountRecord[]
): string {
  const accounts = getAccountsList(savedAccounts);
  const normalizedSeekerName = (seeker.name || '').trim().toLowerCase();
  const matchesCurrentUser =
    Boolean(currentUser) &&
    ((seeker.userId && seeker.userId === currentUser!.id) ||
      (!seeker.userId &&
        Boolean(normalizedSeekerName) &&
        normalizedSeekerName === currentUser!.name.trim().toLowerCase()));

  if (isRealFaceSelfie(seeker.avatar)) {
    return seeker.avatar;
  }

  if (matchesCurrentUser && isRealFaceSelfie(currentUser?.avatar)) {
    return currentUser!.avatar;
  }

  const matchedAccount = accounts.find(
    (acc) =>
      (seeker.userId && acc.profile.id === seeker.userId) ||
      (Boolean(normalizedSeekerName) &&
        acc.profile.name.trim().toLowerCase() === normalizedSeekerName)
  );
  if (matchedAccount && isRealFaceSelfie(matchedAccount.profile.avatar)) {
    return matchedAccount.profile.avatar;
  }

  // Fallback for legacy unlinked Seeker posts when user has a verified face selfie
  if (!seeker.userId && isRealFaceSelfie(currentUser?.avatar)) {
    return currentUser!.avatar;
  }

  if (!seeker.userId) {
    const firstSelfieAccount = accounts.find((acc) => isRealFaceSelfie(acc.profile.avatar));
    if (firstSelfieAccount) {
      return firstSelfieAccount.profile.avatar;
    }
  }

  return getInitialsSvgDataUrl(seeker.name || 'Seeker', '#242526');
}

export function resolveHirerSelfie(
  seeker: Seeker,
  currentUser: UserProfile | null,
  savedAccounts?: StoredAccountRecord[]
): string | undefined {
  if (!seeker.hired) return undefined;
  const accounts = getAccountsList(savedAccounts);
  const normalizedHirerName = (seeker.hiredByName || '').trim().toLowerCase();

  const matchesCurrentUser =
    Boolean(currentUser) &&
    ((seeker.hiredById && seeker.hiredById === currentUser!.id) ||
      (Boolean(normalizedHirerName) &&
        normalizedHirerName === currentUser!.name.trim().toLowerCase()));

  if (isRealFaceSelfie(seeker.hiredByAvatar)) {
    return seeker.hiredByAvatar;
  }

  if (matchesCurrentUser && isRealFaceSelfie(currentUser?.avatar)) {
    return currentUser!.avatar;
  }

  const matchedAccount = accounts.find(
    (acc) =>
      (seeker.hiredById && acc.profile.id === seeker.hiredById) ||
      (Boolean(normalizedHirerName) &&
        acc.profile.name.trim().toLowerCase() === normalizedHirerName)
  );
  if (matchedAccount && isRealFaceSelfie(matchedAccount.profile.avatar)) {
    return matchedAccount.profile.avatar;
  }

  if (seeker.hiredByAvatar && !seeker.hiredByAvatar.includes('ui-avatars.com')) {
    return seeker.hiredByAvatar;
  }

  return getInitialsSvgDataUrl(seeker.hiredByName || 'Hirer', '#2563eb');
}

export function resolveGigPosterSelfie(
  gig: GiG,
  currentUser: UserProfile | null,
  savedAccounts?: StoredAccountRecord[]
): string {
  const accounts = getAccountsList(savedAccounts);
  const normalizedPosterName = (gig.posterName || '').trim().toLowerCase();
  const matchesCurrentUser =
    Boolean(currentUser) &&
    ((gig.posterId && gig.posterId === currentUser!.id) ||
      (!gig.posterId &&
        (normalizedPosterName === currentUser!.name.trim().toLowerCase() ||
          normalizedPosterName === 'you')));

  if (isRealFaceSelfie(gig.posterAvatar)) {
    return gig.posterAvatar!;
  }

  if (matchesCurrentUser && isRealFaceSelfie(currentUser?.avatar)) {
    return currentUser!.avatar;
  }

  const matchedAccount = accounts.find(
    (acc) =>
      (gig.posterId && acc.profile.id === gig.posterId) ||
      (Boolean(normalizedPosterName) &&
        acc.profile.name.trim().toLowerCase() === normalizedPosterName)
  );
  if (matchedAccount && isRealFaceSelfie(matchedAccount.profile.avatar)) {
    return matchedAccount.profile.avatar;
  }

  if (!gig.posterId && isRealFaceSelfie(currentUser?.avatar)) {
    return currentUser!.avatar;
  }

  return getInitialsSvgDataUrl(gig.posterName || 'GiG', '#f59e0b');
}
