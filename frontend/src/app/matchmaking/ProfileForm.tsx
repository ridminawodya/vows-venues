"use client";

import React, { useState, useEffect } from "react";
import ProfileScreen from "./ProfileScreen"; // Adjust if ProfileScreen is in a components folder
import ProfileForm from "./ProfileForm";     // Adjust if ProfileForm is in a components folder

// Define your Profile structure to match the layout models exactly
interface SeekerProfile {
  id: string;
  seeker_code: string;
  gender: string;
  date_of_birth: string;
  age: number;
  height: number;
  education: string;
  profession: string;
  location: string;
  religion: string;
  caste: string;
  bio: string;
  is_active: boolean;
  hard_constraints?: any;
  soft_constraints?: any;
  horoscope_details?: any;
}

export default function MatchmakingProfilePage() {
  const [profile, setProfile] = useState<SeekerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [completionPct, setCompletionPct] = useState(0);

  // ── 1. Fetch data on initialization securely ──
  useEffect(() => {
    async function fetchSeekerProfile() {
      try {
        // Replace with your actual backend path (e.g., '/api/seeker/profile')
        const response = await fetch("/api/profile");
        
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
          calculateCompleteness(data);
        } else {
          // Fallback placeholder dataset if the user is unauthenticated or loading fails
          // This keeps the app from crashing during frontend design/auth setups
          const fallbackData: SeekerProfile = {
            id: "mock-id-123",
            seeker_code: "SEEKER-VOWS99",
            gender: "Female",
            date_of_birth: "1996-08-15",
            age: 30,
            height: 165,
            education: "BSc in Software Engineering",
            profession: "Senior Product Designer",
            location: "Colombo, Sri Lanka",
            religion: "Buddhism",
            caste: "Govi",
            bio: "Passionate about travel, design systems, and traditional architecture. Looking for someone grounded and kind.",
            is_active: true,
            hard_constraints: { religions: ["Buddhism"] },
            horoscope_details: { nakshatra: "Rohini" }
          };
          setProfile(fallbackData);
          calculateCompleteness(fallbackData);
        }
      } catch (error) {
        console.error("Failed to load backend profile data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSeekerProfile();
  }, []);

  // ── 2. Dynamically calculate profile completion metrics ──
  const calculateCompleteness = (data: SeekerProfile) => {
    let score = 0;
    if (data.gender && data.profession) score += 40; // Base details
    if (data.hard_constraints?.religions?.length || data.hard_constraints) score += 30; // Matchmaker criteria
    if (data.horoscope_details?.nakshatra) score += 30; // Horoscope specs
    setCompletionPct(score);
  };

  // ── 3. Save updates from ProfileForm backend sync ──
  const handleSaveProfile = async (updatedProfile: SeekerProfile) => {
    try {
      // Opt-in API hookup example:
      // await fetch('/api/profile/update', { method: 'POST', body: JSON.stringify(updatedProfile) });
      
      setProfile(updatedProfile);
      calculateCompleteness(updatedProfile);
      setIsEditing(false); // Drop back down to screen dashboard
    } catch (err) {
      console.error("Error committing changes to storage:", err);
    }
  };

  // ── 4. The Runtime Gatekeeper ──
  // Stops execution before lines evaluate variables on raw undefined values
  if (loading || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50/50 p-6">
        <div className="w-10 h-10 rounded-full border-4 border-[var(--brand-gold,#c5a059)] border-t-transparent animate-spin" />
        <p className="mt-4 text-sm font-sans text-gray-500 animate-pulse tracking-wide">
          Syncing profile metadata...
        </p>
      </div>
    );
  }

  // ── 5. Safe Rendering once data wrapper context is locked ──
  return (
    <main className="min-h-screen bg-gray-50/30 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {isEditing ? (
          <ProfileForm
            profile={profile}
            onSave={handleSaveProfile}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <ProfileScreen
            profile={profile}
            completionPct={completionPct}
            onEdit={() => setIsEditing(true)}
          />
        )}
      </div>
    </main>
  );
}