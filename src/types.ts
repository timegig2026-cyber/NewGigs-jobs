export type ScreenType = 'auth' | 'marketplace' | 'seekers' | 'gigs' | 'notifications' | 'profile' | null;

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'seeker' | 'poster' | 'both';
  avatar: string; // User live face selfie
  hasFaceSelfie?: boolean;
  idDocumentName?: string;
  idDocumentUrl?: string;
  termsAccepted?: boolean;
  verificationStatus?: 'under_review' | 'verified';
  reviewHoursTotal?: number;
  reviewHoursRemaining?: number;
  location: string;
  rating: number;
  completedGigs: number;
  bio: string;
}

export interface MarketplaceItem {
  id: string;
  title: string;
  price: number;
  currencyCode?: string;
  location: string;
  province?: string;
  coordinates?: [number, number];
  category: string;
  image: string;
  images?: string[];
  description: string;
  sellerName: string;
  sellerId?: string;
  sellerEmail?: string;
  sellerAvatar?: string;
  datePosted: string;
  condition: 'New' | 'Used - Like New' | 'Used - Good' | 'Used - Fair';
  saved?: boolean;
  status?: 'available' | 'viewing_arranged' | 'sold';
}

export interface Seeker {
  id: string;
  userId?: string;
  name: string;
  role: string;
  skills: string[];
  hourlyRate: string;
  rating: number;
  reviewsCount: number;
  location: string;
  province: string;
  coordinates: [number, number];
  availableNow: boolean;
  avatar: string;
  bio: string;
  hired?: boolean;
  hiredById?: string;
  hiredByName?: string;
  hiredByAvatar?: string;
  hiredTask?: string;
}

export interface GiG {
  id: string;
  posterId?: string;
  posterAvatar?: string;
  title: string;
  posterName: string;
  category: string;
  pay: string;
  payType: 'Fixed' | 'Hourly';
  location: string;
  province: string;
  coordinates: [number, number];
  urgent: boolean;
  postedTime: string;
  description: string;
  requirements: string[];
  applied?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  unread: boolean;
  type: 'gig' | 'seeker' | 'system' | 'message';
}

export interface SearchResult {
  place_id: number;
  osm_id: number;
  lat: string;
  lon: string;
  display_name: string;
  type: string;
  address?: {
    road?: string;
    suburb?: string;
    city?: string;
    town?: string;
    state?: string;
    country?: string;
  };
}
