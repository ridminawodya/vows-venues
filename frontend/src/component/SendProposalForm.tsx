"use client"; // CRITICAL: Required for state mutations and layout lifecycle tracking

import React, { useState } from 'react';
import { Send, User, Heart, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion'; // Corrected standard package path

export interface SendProposalFormProps {
  onSend?: (data: {
    receiverName: string;
    message: string;
  }) => void;
  onCancel?: () => void;  
}

export default function SendProposalForm({ onSend, onCancel }: SendProposalFormProps) {
  const [receiverName, setReceiverName] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSend?.({ receiverName, message });
  };

  return (
    <div className="max-w-2xl mx-auto p-6 w-full text-black">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border-2 border-[#d4af37] shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#7d1f3f] to-[#9c5050] p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <Heart className="w-8 h-8 text-white" />
            <h2 className="text-2xl font-bold text-white">Send Proposal</h2>
          </div>
          <p className="text-white/90">Express your interest in a meaningful connection</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-6">
            {/* Receiver Name */}
            <div>
              <label className="block text-sm font-medium text-[#7d1f3f] mb-2">
                <div className="flex items-center gap-2 font-semibold">
                  <User className="w-4 h-4 text-[#7d1f3f]" />
                  Recipient Profile ID or Name
                </div>
              </label>
              <input
                type="text"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="Enter profile ID or name"
                className="w-full px-4 py-3 border-2 border-[#d4af37]/30 rounded-xl focus:border-[#7d1f3f] focus:outline-none focus:ring-2 focus:ring-[#7d1f3f]/20 transition-all bg-[#fef9f3]"
                required
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-sm font-medium text-[#7d1f3f] mb-2">
                <div className="flex items-center gap-2 font-semibold">
                  <MessageSquare className="w-4 h-4 text-[#7d1f3f]" />
                  Personal Message (Optional)
                </div>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a thoughtful message to introduce yourself..."
                rows={5}
                className="w-full px-4 py-3 border-2 border-[#d4af37]/30 rounded-xl focus:border-[#7d1f3f] focus:outline-none focus:ring-2 focus:ring-[#7d1f3f]/20 transition-all bg-[#fef9f3] resize-none"
              />
              <p className="text-xs text-gray-500 mt-2">
                Tip: Share your values, interests, or what drew you to their profile
              </p>
            </div>

            {/* Info Box */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <Heart className="w-4 h-4 text-amber-600 fill-current" />
                </div>
                <div>
                  <p className="font-bold text-amber-900 mb-1">Before you send:</p>
                  <ul className="text-sm text-amber-800 space-y-1">
                    <li>• Your proposal will be reviewed by their family guardian</li>
                    <li>• Full identity remains private until mutual consent</li>
                    <li>• Be respectful, genuine, and honest in your approach</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-gradient-to-r from-[#7d1f3f] to-[#9c5050] text-white rounded-xl hover:shadow-lg transition-all font-bold flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5 text-white" />
                Send Proposal
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}