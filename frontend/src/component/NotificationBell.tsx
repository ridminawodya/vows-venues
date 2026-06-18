"use client"; // CRITICAL: Enables useState, click actions, and framer-motion animations

import React, { useState } from 'react';
import { Bell, X, Heart, Users, Shield, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion'; // Cleaned up import path

export interface Notification {
  id: string;
  type: 'proposal' | 'consent' | 'family' | 'system';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface NotificationBellProps {
  notifications: Notification[];
  onMarkAsRead?: (id: string) => void;
  onClearAll?: () => void;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'proposal':
      return <Heart className="w-5 h-5 text-[#7d1f3f]" />;
    case 'consent':
      return <Shield className="w-5 h-5 text-green-600" />;
    case 'family':
      return <Users className="w-5 h-5 text-[#d4af37]" />;
    case 'system':
      return <AlertTriangle className="w-5 h-5 text-orange-600" />;
    default:
      return <Bell className="w-5 h-5 text-gray-600" />;
  }
};

export default function NotificationBell({
  notifications = [], // Safeguard: Default to an empty array to prevent filtering errors
  onMarkAsRead,
  onClearAll,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative text-black">
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-[#fef9f3] rounded-full transition-colors focus:outline-none"
      >
        <Bell className="w-6 h-6 text-[#7d1f3f]" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-5 h-5 bg-[#c41e3a] text-white text-xs rounded-full flex items-center justify-center font-semibold"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      {/* Notification Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Clickable Backdrop to Close Dropdown */}
            <div
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setIsOpen(false)}
            />

            {/* Notification Panel Container */}
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 mt-2 w-96 bg-white rounded-xl border-2 border-[#d4af37] shadow-2xl z-50 overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-[#7d1f3f] to-[#9c5050] p-4 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-lg text-white">Notifications</h3>
                    <p className="text-sm text-white/80">
                      {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-1 hover:bg-white/20 rounded-full transition-colors text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Notifications Scroll Box */}
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No notifications</p>
                  </div>
                ) : (
                  <>
                    {notifications.map((notification) => (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-4 border-b border-gray-100 hover:bg-[#fef9f3] transition-colors cursor-pointer ${
                          !notification.read ? 'bg-amber-50/60' : ''
                        }`}
                        onClick={() => {
                          onMarkAsRead?.(notification.id);
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-white border border-[#d4af37]/30 flex items-center justify-center flex-shrink-0">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h4 className="font-semibold text-[#7d1f3f] text-sm truncate">
                                {notification.title}
                              </h4>
                              {!notification.read && (
                                <div className="w-2 h-2 rounded-full bg-[#c41e3a] flex-shrink-0 mt-1.5" />
                              )}
                            </div>
                            <p className="text-sm text-gray-700 mb-2 break-words">{notification.message}</p>
                            <p className="text-xs text-gray-500">{notification.timestamp}</p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </>
                )}
              </div>

              {/* Footer Panel */}
              {notifications.length > 0 && (
                <div className="p-3 bg-[#fef9f3] border-t border-[#d4af37]/30">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll?.();
                      setIsOpen(false);
                    }}
                    className="w-full px-4 py-2 text-sm text-[#7d1f3f] hover:bg-white rounded-lg transition-colors font-medium text-center"
                  >
                    Clear All Notifications
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}