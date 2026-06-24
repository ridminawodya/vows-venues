"use client"; // CRITICAL: Required for micro-interactions, spring transitions, and event triggers

import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Users, FileText } from 'lucide-react';

// Define our valid icon string names
export type StatsIconType = 'heart' | 'users' | 'file-text';

interface StatsCardProps {
  icon: StatsIconType; // Changed from LucideIcon component to a serializeable string
  value: number;
  label: string;
  color: 'maroon' | 'gold' | 'green';
  onClick?: () => void;
  delay?: number;
}

// Map strings safely to components inside the Client boundary
const iconMap = {
  'heart': Heart,
  'users': Users,
  'file-text': FileText,
};

export default function StatsCard({ icon, value, label, color, onClick, delay = 0 }: StatsCardProps) {
  const colorClasses = {
    maroon: {
      gradient: 'from-[#7d1f3f] to-[#9c5050]',
      text: 'text-[#7d1f3f]',
      border: 'border-[#7d1f3f]/20',
      bg: 'bg-[#7d1f3f]/5',
    },
    gold: {
      gradient: 'from-[#d4af37] to-[#b8932f]',
      text: 'text-[#d4af37]',
      border: 'border-[#d4af37]/20',
      bg: 'bg-[#d4af37]/5',
    },
    green: {
      gradient: 'from-green-500 to-green-600',
      text: 'text-green-600',
      border: 'border-green-500/20',
      bg: 'bg-green-50',
    },
  };

  const colors = colorClasses[color];
  const SelectedIcon = iconMap[icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, type: 'spring', stiffness: 100 }}
      whileHover={{ scale: 1.05, y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative bg-white rounded-2xl border-2 ${colors.border} p-6 shadow-lg cursor-pointer overflow-hidden group w-full text-black`}
    >
      {/* Decorative corner elements */}
      <div className="absolute top-0 right-0 w-20 h-20 opacity-10 pointer-events-none">
        <div className={`absolute top-2 right-2 w-3 h-3 rounded-full bg-gradient-to-br ${colors.gradient}`} />
        <div className={`absolute top-4 right-6 w-2 h-2 rounded-full bg-gradient-to-br ${colors.gradient}`} />
        <div className={`absolute top-6 right-4 w-2 h-2 rounded-full bg-gradient-to-br ${colors.gradient}`} />
      </div>

      {/* Hover effect overlay background layer */}
      <div className={`absolute inset-0 ${colors.bg} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

      <div className="relative z-10 flex items-center gap-4">
        <motion.div
          whileHover={{ rotate: 360 }}
          transition={{ duration: 0.6 }}
          className={`w-14 h-14 rounded-xl bg-gradient-to-br ${colors.gradient} flex items-center justify-center shadow-lg flex-shrink-0`}
        >
          {SelectedIcon && <SelectedIcon className="w-7 h-7 text-white" />}
        </motion.div>
        <div>
          <motion.p
            key={value}
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`text-4xl font-bold ${colors.text} mb-1 tracking-tight`}
          >
            {value}
          </motion.p>
          <p className="text-gray-600 font-semibold text-sm sm:text-base">{label}</p>
        </div>
      </div>

      {/* Shimmer layout loop tracking linear gradient shift on hover status */}
      <motion.div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
        initial={false}
        animate={{ x: ['-100%', '100%'] }}
        transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1, ease: "linear" }}
      >
        <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12" />
      </motion.div>
    </motion.div>
  );
}