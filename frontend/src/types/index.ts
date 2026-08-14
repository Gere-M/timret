/**
 * Shared TypeScript types used throughout the application.
 */

// ─── Authentication ──────────────────────────────────────────────────────────

export interface User {
  id: string;
  phone: string;
  email?: string;
  role: "user" | "admin" | "moderator" | "matchmaker";
  status: "pending_verification" | "active" | "suspended" | "banned" | "deactivated";
  subscription_tier: "free" | "premium" | "diaspora";
  phone_verified: boolean;
  identity_verified: boolean;
  profile_approved: boolean;
  is_online: boolean;
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthState {
  user: User | null;
  tokens: Tokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// ─── Profile ────────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  display_name?: string;
  gender?: string;
  age?: number;
  date_of_birth?: string;
  city?: string;
  region?: string;
  country?: string;
  religion?: string;
  religious_practice?: string;
  ethnic_group?: string;
  observes_fasting?: boolean;
  education_level?: string;
  profession?: string;
  employment_status?: string;
  income_range?: string;
  smoking?: string;
  alcohol?: string;
  hobbies?: string[];
  core_values?: string[];
  relationship_goal?: string;
  wants_children?: boolean;
  marital_status?: string;
  has_children?: boolean;
  family_involvement?: string;
  personality_scores?: Record<string, number>;
  profile_photo_url?: string;
  photos_private: boolean;
  photo_gallery?: string[];
  bio?: string;
  completion_percentage: number;
  is_complete: boolean;
}

export interface PartnerRequirements {
  min_age?: number;
  max_age?: number;
  required_religion?: string[];
  preferred_ethnic_groups?: string[];
  preferred_locations?: string[];
  acceptable_marital_status?: string[];
  children_dealbreaker: boolean;
  smoking_dealbreaker: boolean;
  alcohol_dealbreaker: boolean;
  min_height_cm?: number;
  max_height_cm?: number;
  preferred_education?: string[];
  ideal_partner_description?: string;
  religion_weight: number;
  location_weight: number;
  education_weight: number;
  lifestyle_weight: number;
  personality_weight: number;
}

// ─── Matching ────────────────────────────────────────────────────────────────

export interface MatchCard {
  match_id: string;
  matched_user_id: string;
  profile: {
    user_id: string;
    display_name: string;
    age?: number;
    city?: string;
    religion?: string;
    education_level?: string;
    profession?: string;
    profile_photo_url?: string;
    photos_blurred: boolean;
    bio_preview?: string;
  };
  total_score: number;
  compatibility_percentage: number;
  match_explanation?: string;
  compatibility_highlights: string[];
  computed_at: string;
}

export interface Interest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted" | "declined" | "expired";
  message?: string;
  created_at: string;
  expires_at?: string;
}

export type RelationshipStage =
  | "matched"
  | "chatting"
  | "video_called"
  | "met_in_person"
  | "dating"
  | "together"
  | "not_compatible";

// ─── Messaging ───────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  message_type: "text" | "image" | "voice_note" | "system" | "gift";
  content?: string;
  media_url?: string;
  status: "sent" | "delivered" | "read";
  created_at: string;
  read_at?: string;
}

export interface Conversation {
  id: string;
  participants: {
    user_id: string;
    display_name: string;
    profile_photo_url?: string;
    is_online: boolean;
  }[];
  last_message_at?: string;
  last_message_preview?: string;
  unread_count: number;
  is_active: boolean;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  is_read: boolean;
  created_at: string;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface ApiError {
  detail: string;
  status_code?: number;
}
