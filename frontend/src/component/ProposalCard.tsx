"use client"; // CRITICAL: Required for micro-interaction states and hover layout transitions

import React from 'react';
import { Heart, Clock, CheckCircle2, XCircle, Mail } from 'lucide-react';
import { motion } from 'framer-motion'; 

export interface ProposalCardProps {
  id: string;
  senderName: string;
  age: number;
  location: string;
  profession: string;
  compatibility: number;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  timestamp: string;
  message?: string;
  avatarColor: string;
  onAccept?: () => void;
  onDecline?: () => void; // MATCHED: Renamed from onReject to match page.tsx usage
  onView?: () => void;
}

export default function ProposalCard({
  senderName,
  age,
  location,
  profession,
  compatibility,
  status,
  timestamp,
  message,
  avatarColor,
  onAccept,
  onDecline, // MATCHED: Destructured onDecline here
  onView,
}: ProposalCardProps) {
  const getStatusBadge = () => {
    switch (status) {
      case 'accepted':
        return (
          <span className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
            <CheckCircle2 className="w-4 h-4" />
            Accepted
          </span>
        );
      case 'rejected':
        return (
          <span className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
            <XCircle className="w-4 h-4" />
            Declined
          </span>
        );
      case 'withdrawn':
        return (
          <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
            Withdrawn
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
            <Clock className="w-4 h-4" />
            Pending
          </span>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, boxShadow: '0 20px 40px rgba(125, 31, 63, 0.15)' }}
      className="relative bg-white rounded-xl border-2 border-[#d4af37]/30 shadow-lg hover:shadow-xl transition-all overflow-hidden group w-full text-black"
    >
      {/* Decorative corner accent */}
      <div className="absolute top-0 right-0 w-24 h-24 opacity-30 pointer-events-none">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path
            d="M100,0 L100,100 L0,0 Z"
            fill="url(#goldGradientCard)"
            opacity="0.3"
          />
          <defs>
            <linearGradient id="goldGradientCard" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#f0d76e" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Ornamental top border line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent opacity-60" />
      
      <div className="p-6 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
          <div className="flex items-start gap-4">
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="relative w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg flex-shrink-0"
              style={{ backgroundColor: avatarColor }}
            >
              {senderName.charAt(0)}
              <div className="absolute inset-0 rounded-full border-2 border-[#d4af37]/30" />
            </motion.div>
            <div>
              <h3 className="text-xl font-bold text-[#7d1f3f]">{senderName}</h3>
              <p className="text-sm text-gray-600 font-medium">
                {age} years • {location}
              </p>
              <p className="text-sm text-gray-500">{profession}</p>
            </div>
          </div>
          <div className="self-start sm:self-auto">
            {getStatusBadge()}
          </div>
        </div>

        {message && (
          <div className="mb-4 p-3 bg-[#fef9f3] border border-[#d4af37]/20 rounded-lg">
            <div className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-[#d4af37] mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700 italic">"{message}"</p>
            </div>
          </div>
        )}

        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Compatibility Score</span>
            <span className="text-sm font-bold text-[#7d1f3f]">{compatibility}%</span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${compatibility}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{
                background: `linear-gradient(90deg, #7d1f3f 0%, #d4af37 100%)`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Received {timestamp}
          </span>
        </div>

        {status === 'pending' ? (
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onDecline} // MATCHED: Triggering onDecline handler
              className="flex-1 min-w-[80px] px-3 sm:px-4 py-2 bg-white border-2 border-[#c41e3a] text-[#c41e3a] rounded-lg hover:bg-red-50 transition-colors font-semibold text-sm"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="flex-1 min-w-[80px] px-3 sm:px-4 py-2 bg-gradient-to-r from-[#7d1f3f] to-[#9c5050] text-white rounded-lg hover:shadow-lg transition-all font-semibold text-sm"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={onView}
              className="px-3 sm:px-4 py-2 bg-[#d4af37] text-[#3d1f1f] rounded-lg hover:bg-[#b8932f] transition-colors font-semibold text-sm"
            >
              View Details
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onView}
            className="w-full px-4 py-2.5 bg-[#d4af37] text-[#3d1f1f] rounded-lg hover:bg-[#b8932f] transition-colors font-semibold text-sm"
          >
            View Details
          </button>
        )}
      </div>
    </motion.div>
  );
}