import React from 'react';
import { Bell, CheckCheck, Trash2, Briefcase, Users, Info, MessageSquare } from 'lucide-react';
import { NotificationItem } from '../types';

interface NotificationsScreenProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

export default function NotificationsScreen({
  notifications,
  onMarkAllRead,
  onClearAll
}: NotificationsScreenProps) {
  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'gig':
        return <Briefcase className="w-4 h-4 text-amber-600" />;
      case 'seeker':
        return <Users className="w-4 h-4 text-blue-600" />;
      case 'message':
        return <MessageSquare className="w-4 h-4 text-emerald-600" />;
      default:
        return <Info className="w-4 h-4 text-purple-600" />;
    }
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
      {/* Action Header without search bar */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#242526]" />
            Notifications
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
          </p>
        </div>

        {notifications.length > 0 && (
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#242526] hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark Read</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClearAll}
              className="p-1.5 text-gray-400 hover:text-red-600 rounded-xl hover:bg-gray-100 transition-colors"
              title="Clear all alerts"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.length > 0 ? (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                item.unread
                  ? 'bg-white border-blue-200 shadow-sm'
                  : 'bg-white/80 border-gray-100'
              }`}
            >
              <div
                className={`p-2 rounded-xl flex-shrink-0 ${
                  item.unread ? 'bg-blue-50' : 'bg-gray-100'
                }`}
              >
                {getIcon(item.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className={`text-sm font-semibold truncate ${item.unread ? 'text-gray-900' : 'text-gray-700'}`}>
                    {item.title}
                  </h4>
                  <span className="text-[11px] text-gray-400 whitespace-nowrap">
                    {item.time}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                  {item.message}
                </p>
              </div>

              {item.unread && (
                <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 mt-2" />
              )}
            </div>
          ))
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-100">
            <div className="w-12 h-12 bg-gray-100 text-[#242526] rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-gray-800">No Notifications</h3>
            <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
              You will receive real-time updates when gigs match your location or activity occurs.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
