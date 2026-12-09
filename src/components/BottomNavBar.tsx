import React from 'react';
import { Store, LogIn, Users, Zap, Bell, User } from 'lucide-react';
import { ScreenType } from '../types';

interface BottomNavBarProps {
  activeScreen: ScreenType;
  onSelectScreen: (screen: ScreenType) => void;
  unreadCount?: number;
  isLoggedIn?: boolean;
}

export default function BottomNavBar({
  activeScreen,
  onSelectScreen,
  unreadCount = 0,
  isLoggedIn = false
}: BottomNavBarProps) {
  const navItems = [
    isLoggedIn
      ? {
          id: 'marketplace' as const,
          label: 'Market',
          icon: Store,
        }
      : {
          id: 'auth' as const,
          label: 'Sign Up/In',
          icon: LogIn,
        },
    {
      id: 'seekers' as const,
      label: 'Seekers',
      icon: Users,
    },
    {
      id: 'gigs' as const,
      label: 'GiGs',
      icon: Zap,
    },
    {
      id: 'notifications' as const,
      label: 'Alerts',
      icon: Bell,
      badge: unreadCount,
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      icon: User,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[2500] bg-white/95 backdrop-blur-md border-t border-gray-200/90 shadow-[0_-2px_12px_rgba(0,0,0,0.05)] px-2 py-1">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          const isGigs = item.id === 'gigs';

          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectScreen(isActive ? null : item.id);
              }}
              className={`relative flex flex-col items-center justify-center py-0.5 px-2.5 rounded-xl transition-all duration-150 text-black ${
                isActive ? 'scale-105 font-bold' : 'font-medium'
              }`}
            >
              {/* Pure black icon container */}
              <div
                className={`p-1 rounded-lg transition-all text-black flex items-center justify-center ${
                  isActive ? 'bg-black/10' : 'bg-transparent'
                }`}
              >
                <Icon
                  className={
                    isGigs
                      ? 'w-7 h-7 stroke-[2.3] text-black'
                      : 'w-5 h-5 stroke-[2.2] text-black'
                  }
                />
              </div>

              {item.badge && item.badge > 0 ? (
                <span className="absolute top-0 right-1 flex items-center justify-center min-w-[15px] h-[15px] px-0.5 text-[9px] font-bold text-white bg-red-500 rounded-full border border-white shadow-xs">
                  {item.badge}
                </span>
              ) : null}

              <span className="text-[10px] tracking-tight leading-none mt-0.5 text-black">
                {item.label}
              </span>

              {isActive && (
                <span className="absolute -bottom-0.5 w-1 h-1 bg-black rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
