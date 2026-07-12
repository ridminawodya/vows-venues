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
        <div className="w-16 h-[2px] bg-gradient-to-r from-transparent via-[#eaa488] to-[#eaa488]" />
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rotate-45 bg-[#a93c49]" />
          <div className="w-3 h-3 rotate-45 bg-gradient-to-br from-[#a93c49] to-[#eaa488]" />
          <div className="w-2 h-2 rotate-45 bg-[#eaa488]" />
        </div>
        <div className="w-16 h-[2px] bg-gradient-to-l from-transparent via-[#eaa488] to-[#eaa488]" />
      </motion.div>
    </div>
  );
}