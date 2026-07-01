// ─── Vows & Venues — Shared TypeScript Types ────────────────────────────────

export interface UserPhoto {
  id: number;
  image: string;
  is_primary: boolean;
  order: number;
  uploaded_at: string;
}

export interface UserProfile {
  id?: number;
  first_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string | null;
  height: number | null;
  bio: string;
  district: string;
  province: string;
  religion: string;
  caste: string;
  denomination: string;
  education: string;
  profession: string;
  employer: string;
  income_range: string;
  migration_intent: string;
  personality_tags: string[];
  profile_visibility: string;
  age?: number | null;
  completion_percent?: number;
}

export interface FamilyDetails {
  id?: number;
  family_type: string;
  family_status: string;
  father_occupation: string;
  mother_occupation: string;
  siblings_count: number | null;
  family_values: string;
  about_family: string;
}

export interface ReligiousDetails {
  id?: number;
  nakshatra: string;
  rasi: string;
  lagnam: string;
  kuja_dosha: string;
  horoscope_chart_data: Record<string, unknown> | null;
  horoscope_matching_enabled: boolean;
}

export interface LifestyleDetails {
  id?: number;
  hobbies: string[];
  diet: string;
  smoking: string;
  drinking: string;
  exercise_freq: string;
  travel_freq: string;
  pets: boolean | null;
}

export interface PartnerPreferences {
  id?: number;
  min_age: number | null;
  max_age: number | null;
  min_height: number | null;
  max_height: number | null;
  preferred_religions: string[];
  preferred_castes: string[];
  preferred_districts: string[];
  preferred_education: string;
  preferred_income: string;
  preferred_diet: string[];
  migration_preference: string;
  religion_importance: number;
  caste_importance: number;
  education_importance: number;
  location_importance: number;
  age_importance: number;
  height_importance: number;
  lifestyle_importance: number;
  career_importance: number;
  family_importance: number;
}

export interface User {
  id: string;
  email: string;
  username: string;
  email_verified: boolean;
  is_admin_approved: boolean;
  is_banned: boolean;
  is_staff: boolean;
  created_at: string;
  profile: UserProfile | null;
  family_details: FamilyDetails | null;
  religious_details: ReligiousDetails | null;
  lifestyle_details: LifestyleDetails | null;
  partner_preferences: PartnerPreferences | null;
  photos: UserPhoto[];
}

export interface PublicUser {
  id: string;
  profile: UserProfile | null;
  religious_details: ReligiousDetails | null;
  lifestyle_details: LifestyleDetails | null;
  family_details: FamilyDetails | null;
  photos: UserPhoto[];
}

export interface SubScores {
  religion: number;
  caste: number;
  education: number;
  location: number;
  family_background: number;
  horoscope: number;
  lifestyle: number;
  career: number;
  age: number;
  height: number;
  personality: number;
  migration: number;
}

export interface MatchScore {
  id: number;
  candidate: PublicUser;
  overall_score: number;
  sub_scores: SubScores;
  reasons: string[];
  suggestions: string[];
  computed_at: string;
}

export interface Conversation {
  id: string;
  other_user: PublicUser;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}

export interface Message {
  id: string;
  sender: string; // user id
  sender_id?: string;
  content: string;
  image: string | null;
  read_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  notification_type: string;
  title: string;
  body: string;
  is_read: boolean;
  related_user: string | null;
  created_at: string;
}

export interface SurveyWeight {
  id: number;
  factor: string;
  label: string;
  weight: number;
}

export interface ProfileCompletion {
  overall: number;
  sections: {
    personal: number;
    family: number;
    religion: number;
    lifestyle: number;
    preferences: number;
    photos: number;
  };
}

export interface AdminStats {
  total_users: number;
  pending_approval: number;
  banned: number;
  email_verified: number;
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  email_verified: boolean;
  is_admin_approved: boolean;
  is_banned: boolean;
  created_at: string;
  profile: UserProfile | null;
}

// ─── Auth Tokens ─────────────────────────────────────────────────────────────
export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  user: User;
  access: string;
  refresh: string;
}

// ─── Search Params ───────────────────────────────────────────────────────────
export interface SearchParams {
  religion?: string;
  caste?: string;
  district?: string;
  education?: string;
  gender?: string;
  age_min?: string;
  age_max?: string;
}
