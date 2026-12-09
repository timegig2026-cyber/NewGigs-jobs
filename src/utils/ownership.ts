import { GiG, Seeker, UserProfile } from '../types';

export function isOwnSeekerPost(
  seeker: Seeker,
  currentUser: UserProfile | null | undefined
): boolean {
  if (!currentUser) return false;
  if (seeker.userId) {
    return seeker.userId === currentUser.id;
  }
  const seekerName = (seeker.name || '').trim().toLowerCase();
  const userName = (currentUser.name || '').trim().toLowerCase();
  return Boolean(seekerName) && seekerName === userName;
}

export function isOwnGigPost(
  gig: GiG,
  currentUser: UserProfile | null | undefined
): boolean {
  if (!currentUser) return false;
  if (gig.posterId) {
    return gig.posterId === currentUser.id;
  }
  const posterName = (gig.posterName || '').trim().toLowerCase();
  const userName = (currentUser.name || '').trim().toLowerCase();
  return posterName === 'you' || (Boolean(posterName) && posterName === userName);
}
