import React from 'react';
import { ScreenType, UserProfile, Seeker, GiG, NotificationItem, MarketplaceItem } from '../types';
import { CurrencyInfo } from '../utils/currency';
import AuthScreen from './AuthScreen';
import MarketplaceScreen from './MarketplaceScreen';
import SeekersScreen from './SeekersScreen';
import GigsScreen from './GigsScreen';
import NotificationsScreen from './NotificationsScreen';
import ProfileScreen from './ProfileScreen';
import FloatingToolsWallpaper from './FloatingToolsWallpaper';

interface FullScreenViewProps {
  screen: ScreenType;
  onClose: () => void;
  user: UserProfile | null;
  currency: CurrencyInfo;
  userCoords: [number, number] | null;
  onLogin: (user: UserProfile) => void;
  onLogout: () => void;
  seekers: Seeker[];
  gigs: GiG[];
  notifications: NotificationItem[];
  marketplaceItems: MarketplaceItem[];
  onFlyToLocation: (lat: number, lon: number, title: string) => void;
  onRequestLocation: () => void;
  onPostGig: (gig: GiG) => void;
  onApplyGig: (gigId: string) => void;
  onMarkAllRead: () => void;
  onClearAllNotifications: () => void;
  onOpenAuth: () => void;
  onAddSeeker: (seeker: Seeker) => void;
  onHireSeeker: (seekerId: string, details: { task: string; hours: string; note: string }) => void;
  onAddMarketplaceItem: (item: MarketplaceItem) => void;
  onUpdateMarketplaceItem: (item: MarketplaceItem) => void;
  onDeleteMarketplaceItem: (itemId: string) => void;
  onToggleSaveMarketplaceItem: (id: string) => void;
  onArrangeViewing: (itemId: string, details: { date: string; time: string; note: string }) => void;
  onBuyMarketplaceItem: (itemId: string) => void;
  onOpenVerification: () => void;
  onUpdateProfile: (updatedUser: UserProfile) => void;
  onFullScreenOverlayChange: (open: boolean) => void;
}

export default function FullScreenView({
  screen,
  onClose,
  user,
  currency,
  userCoords,
  onLogin,
  onLogout,
  seekers,
  gigs,
  notifications,
  marketplaceItems,
  onFlyToLocation,
  onRequestLocation,
  onPostGig,
  onApplyGig,
  onMarkAllRead,
  onClearAllNotifications,
  onOpenAuth,
  onAddSeeker,
  onHireSeeker,
  onAddMarketplaceItem,
  onUpdateMarketplaceItem,
  onDeleteMarketplaceItem,
  onToggleSaveMarketplaceItem,
  onArrangeViewing,
  onBuyMarketplaceItem,
  onOpenVerification,
  onUpdateProfile,
  onFullScreenOverlayChange
}: FullScreenViewProps) {
  if (!screen) return null;

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-100/95 flex flex-col pb-14 animate-in fade-in duration-150 overflow-hidden">
      {/* Blurred Floating Tools Wallpaper in Background */}
      <FloatingToolsWallpaper />

      {/* Screen Body */}
      <div className="relative z-10 flex-1 flex flex-col overflow-y-auto">
        {screen === 'auth' && (
          <AuthScreen
            user={user}
            onLogin={onLogin}
            onLogout={onLogout}
            onClose={onClose}
          />
        )}

        {screen === 'marketplace' && (
          <MarketplaceScreen
            items={marketplaceItems}
            currency={currency}
            userCoords={userCoords}
            onRequestLocation={onRequestLocation}
            onFlyToLocation={onFlyToLocation}
            onAddItem={onAddMarketplaceItem}
            onUpdateItem={onUpdateMarketplaceItem}
            onDeleteItem={onDeleteMarketplaceItem}
            onToggleSaveItem={onToggleSaveMarketplaceItem}
            onArrangeViewing={onArrangeViewing}
            onBuyItem={onBuyMarketplaceItem}
            user={user}
            onFullScreenOverlayChange={onFullScreenOverlayChange}
          />
        )}

        {screen === 'seekers' && (
          <SeekersScreen
            seekers={seekers}
            user={user}
            currency={currency}
            userCoords={userCoords}
            onFlyToLocation={onFlyToLocation}
            onAddSeeker={onAddSeeker}
            onHireSeeker={onHireSeeker}
            onFullScreenOverlayChange={onFullScreenOverlayChange}
          />
        )}

        {screen === 'gigs' && (
          <GigsScreen
            gigs={gigs}
            user={user}
            currency={currency}
            userCoords={userCoords}
            onFlyToLocation={onFlyToLocation}
            onPostGig={onPostGig}
            onApplyGig={onApplyGig}
            onFullScreenOverlayChange={onFullScreenOverlayChange}
          />
        )}

        {screen === 'notifications' && (
          <NotificationsScreen
            notifications={notifications}
            onMarkAllRead={onMarkAllRead}
            onClearAll={onClearAllNotifications}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            user={user}
            onLogout={onLogout}
            onOpenAuth={onOpenAuth}
            onOpenVerification={onOpenVerification}
            onUpdateProfile={onUpdateProfile}
          />
        )}
      </div>
    </div>
  );
}
