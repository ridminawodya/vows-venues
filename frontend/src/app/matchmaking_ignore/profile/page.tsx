"use client";
import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import ProfileScreen from "./ProfileScreen";
import ProfileForm from "./ProfileForm";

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

const CORE_FIELDS: (keyof SeekerProfile)[] = [
  "gender",
  "date_of_birth",
  "height",
  "education",
  "profession",
  "location",
  "religion",
  "caste",
  "bio",
];

function computeCompletion(profile: SeekerProfile | null): number {
  if (!profile) return 0;
  const filled = CORE_FIELDS.filter((f) => {
    const v = profile[f];
    return v !== null && v !== undefined && v !== "";
  }).length;
  const hasHardConstraints = !!profile.hard_constraints?.religions?.length;
  const hasHoroscope = !!profile.horoscope_details?.nakshatra;
  const total = CORE_FIELDS.length + 2;
  const done = filled + (hasHardConstraints ? 1 : 0) + (hasHoroscope ? 1 : 0);
  return Math.round((done / total) * 100);
}

export default function MatchmakingProfilePage() {
  const [profile, setProfile] = useState<SeekerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/matchmaking/profiles/me/");
      setProfile(res.data);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setProfile(null);
      } else {
        setError("Failed to load your profile. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async (data: Partial<SeekerProfile>) => {
    const res = await api.patch("/matchmaking/profiles/me/", data);
    setProfile(res.data);
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-sm font-sans" style={{ color: "var(--color-text-muted)" }}>
          Loading your profile…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="luxury-card p-6 text-center max-w-sm">
          <p className="text-sm font-sans mb-3" style={{ color: "var(--color-text-muted)" }}>
            {error}
          </p>
          <button onClick={fetchProfile} className="btn-gold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!profile || editing) {
    return (
      <ProfileForm
        profile={profile}
        onCancel={profile ? () => setEditing(false) : undefined}
        onSaved={handleSave}
      />
    );
  }

  return (
    <ProfileScreen
      profile={profile}
      completionPct={computeCompletion(profile)}
      onEdit={() => setEditing(true)}
    />
  );
}