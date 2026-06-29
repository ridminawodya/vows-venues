"use client"; // CRITICAL: Required for client-side layout animations

import React from 'react';
import { motion } from 'framer-motion'; // Corrected standard package path

export default function OrnamentalDivider() {
  return (
    <div className="flex items-center justify-center py-6 w-full">
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="flex items-center gap-3 origin-center"
      >
        <div className="w-16 h-[2px] bg-gradient-to-r from-transparent via-[#d4af37] to-[#d4af37]" />
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rotate-45 bg-[#7d1f3f]" />
          <div className="w-3 h-3 rotate-45 bg-gradient-to-br from-[#7d1f3f] to-[#d4af37]" />
          <div className="w-2 h-2 rotate-45 bg-[#d4af37]" />
        </div>
        <div className="w-16 h-[2px] bg-gradient-to-l from-transparent via-[#d4af37] to-[#d4af37]" />
      </motion.div>
    </div>
  );
}