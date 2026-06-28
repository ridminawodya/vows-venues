"use client"; // CRITICAL: Enables state hooks and layout presence workflows on the client client side

import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Lock, Unlock, Heart, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion'; // Corrected standard package path

export interface ConsentStatus {
  youConsented: boolean;
  theyConsented: boolean;
  identityRevealed: boolean;
}

export interface MutualConsentFlowProps {
  profileName: string;
  status: ConsentStatus;
  onGiveConsent?: () => void;
  onRevokeConsent?: () => void;
  revealedProfile?: {
    fullName: string;
    phone: string;
    email: string;
    photo: string;
  };
}

export default function MutualConsentFlow({
  profileName,
  status,
  onGiveConsent,
  onRevokeConsent,
  revealedProfile,
}: MutualConsentFlowProps) {
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleConsent = () => {
    setShowConfirmation(true);
    setTimeout(() => {
      onGiveConsent?.();
      setShowConfirmation(false);
    }, 2000);
  };

  return (
    <div className="max-w-2xl mx-auto p-6 w-full text-black">
      <div className="bg-white rounded-2xl border-2 border-[#d4af37] shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#7d1f3f] to-[#9c5050] p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8 text-white" />
            <h2 className="text-2xl font-bold text-white">Mutual Consent</h2>
          </div>
          <p className="text-white/90">Privacy-first identity reveal process</p>
        </div>

        {/* Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {!status.identityRevealed ? (
              <motion.div
                key="consent-pending"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Consent Status Cards */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {/* Your Status */}
                  <div
                    className={`p-4 rounded-xl border-2 transition-all ${
                      status.youConsented
                        ? 'bg-green-50 border-green-300'
                        : 'bg-gray-50 border-gray-300'
                    }`}
                  >
                    <div className="text-center">
                      {status.youConsented ? (
                        <Eye className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      ) : (
                        <EyeOff className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      )}
                      <p className="font-semibold text-gray-800 mb-1">Your Consent</p>
                      <p className="text-sm text-gray-600">
                        {status.youConsented ? 'Given' : 'Pending'}
                      </p>
                    </div>
                  </div>

                  {/* Their Status */}
                  <div
                    className={`p-4 rounded-xl border-2 transition-all ${
                      status.theyConsented
                        ? 'bg-green-50 border-green-300'
                        : 'bg-gray-50 border-gray-300'
                    }`}
                  >
                    <div className="text-center">
                      {status.theyConsented ? (
                        <Eye className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      ) : (
                        <EyeOff className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      )}
                      <p className="font-semibold text-gray-800 mb-1">{profileName}'s Consent</p>
                      <p className="text-sm text-gray-600">
                        {status.theyConsented ? 'Given' : 'Pending'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Consent Progress</span>
                    <span className="text-sm font-bold text-[#7d1f3f]">
                      {(status.youConsented ? 50 : 0) + (status.theyConsented ? 50 : 0)}%
                    </span>
                  </div>
                  <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${(status.youConsented ? 50 : 0) + (status.theyConsented ? 50 : 0)}%`,
                      }}
                      className="h-full bg-gradient-to-r from-[#7d1f3f] to-[#d4af37] rounded-full"
                    />
                  </div>
                </div>

                {/* Information Box */}
                <div className="bg-[#fef9f3] border border-[#d4af37]/30 rounded-xl p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-[#7d1f3f] mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-800 mb-2">How it works:</p>
                      <ul className="text-sm text-gray-700 space-y-1">
                        <li>• Both parties must consent to reveal full contact details</li>
                        <li>• Identity remains private until mutual consent is achieved</li>
                        <li>• You can revoke consent at any time before reveal</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                {!status.youConsented ? (
                  <button
                    type="button"
                    onClick={handleConsent}
                    className="w-full py-4 bg-gradient-to-r from-[#7d1f3f] to-[#9c5050] text-white rounded-xl hover:shadow-lg transition-all font-semibold text-lg"
                  >
                    Give Consent to Reveal Identity
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onRevokeConsent}
                    className="w-full py-4 bg-white border-2 border-[#c41e3a] text-[#c41e3a] rounded-xl hover:bg-red-50 transition-colors font-semibold"
                  >
                    Revoke Consent
                  </button>
                )}

                {/* Confirmation Animation Overlay */}
                <AnimatePresence>
                  {showConfirmation && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 p-4"
                    >
                      <div className="bg-white rounded-2xl p-8 text-center max-w-sm w-full shadow-2xl">
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 200 }}
                        >
                          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4" />
                        </motion.div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">Consent Given!</h3>
                        <p className="text-gray-600">Waiting for {profileName} to consent...</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div
                key="identity-revealed"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
              >
                {/* Success Animation Banner */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 150 }}
                  className="mb-6"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-r from-[#7d1f3f] to-[#d4af37] flex items-center justify-center mx-auto mb-4">
                    <Unlock className="w-10 h-10 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#7d1f3f] mb-2">Identity Revealed!</h3>
                  <p className="text-gray-600">Both parties have given consent</p>
                </motion.div>

                {/* Revealed Profile Details Card */}
                {revealedProfile && (
                  <div className="bg-gradient-to-br from-[#fef9f3] to-white border-2 border-[#d4af37] rounded-2xl p-6 text-left">
                    <div className="flex items-start gap-4 mb-6">
                      <div
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#7d1f3f] to-[#9c5050] flex items-center justify-center text-white text-2xl sm:text-3xl flex-shrink-0 font-bold"
                      >
                        {revealedProfile.fullName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-xl sm:text-2xl font-bold text-[#7d1f3f] mb-1">
                          {revealedProfile.fullName}
                        </h4>
                        <div className="flex items-center gap-2 text-[#d4af37]">
                          <Heart className="w-4 h-4 fill-current" />
                          <span className="text-sm font-medium">Contact details unlocked</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="p-3 bg-white rounded-lg border border-[#d4af37]/30">
                        <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Phone Number</p>
                        <p className="font-semibold text-gray-800">{revealedProfile.phone}</p>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-[#d4af37]/30">
                        <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Email Address</p>
                        <p className="font-semibold text-gray-800 break-all">{revealedProfile.email}</p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}