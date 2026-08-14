/**
 * Public profile view page.
 * Shows another user's profile with match score, send interest, report, and block.
 */
"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Heart, MapPin, GraduationCap, Briefcase,
  Star, Flag, Ban, ChevronRight, ChevronLeft,
  CheckCircle, Share2, Users, BookOpen, Coffee, Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/forms/Textarea";
import { RadioGroup } from "@/components/forms/RadioGroup";
import { cn, compatibilityColor, compatibilityLabel, getInitials } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import toast from "react-hot-toast";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PublicProfile {
  user_id: string;
  first_name: string;
  last_name: string;
  display_name?: string;
  age?: number;
  gender?: string;
  city?: string;
  region?: string;
  country?: string;
  religion?: string;
  religious_practice?: string;
  ethnic_group?: string;
  education_level?: string;
  field_of_study?: string;
  profession?: string;
  employment_status?: string;
  smoking?: string;
  alcohol?: string;
  diet?: string;
  hobbies?: string[];
  core_values?: string[];
  relationship_goal?: string;
  wants_children?: boolean;
  marital_status?: string;
  family_involvement?: string;
  height_cm?: number;
  body_type?: string;
  bio?: string;
  profile_photo_url?: string;
  photo_gallery?: string[];
  photos_private: boolean;
  is_online: boolean;
  match_score?: number;
  match_explanation?: string;
  compatibility_highlights?: string[];
  identity_verified: boolean;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function PhotoGallery({ photos, name }: { photos: string[]; name: string }) {
  const [active, setActive] = useState(0);
  if (!photos.length) return null;

  return (
    <div>
      {/* Main photo */}
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 mb-2">
        <AnimatePresence mode="wait">
          <motion.img
            key={active}
            src={photos[active]}
            alt={`${name} photo ${active + 1}`}
            className="w-full h-full object-cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        </AnimatePresence>

        {/* Arrows */}
        {photos.length > 1 && (
          <>
            <button
              onClick={() => setActive((p) => Math.max(0, p - 1))}
              disabled={active === 0}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center disabled:opacity-30 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActive((p) => Math.min(photos.length - 1, p + 1))}
              disabled={active === photos.length - 1}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center disabled:opacity-30 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Counter */}
        <div className="absolute bottom-3 right-3 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full">
          {active + 1}/{photos.length}
        </div>
      </div>

      {/* Thumbnails */}
      {photos.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {photos.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`View photo ${i + 1}`}
              className={cn(
                "flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition-all",
                i === active ? "border-primary-500" : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileSection({ title, icon, children }: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-card p-5">
      <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
        <span className="text-primary-500">{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | number | boolean | null }) {
  if (!value && value !== 0) return null;
  const display = typeof value === "boolean"
    ? (value ? "Yes" : "No")
    : String(value).replace(/_/g, " ");
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-800 capitalize">{display}</span>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function PublicProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason]       = useState("");
  const [reportDescription, setReportDescription] = useState("");

  // Fetch profile
  const { data: profile, isLoading } = useQuery<PublicProfile>({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const res = await apiClient.get(`/profiles/${userId}`);
      return res.data;
    },
    enabled: !!userId,
  });

  // Fetch match score
  const { data: matchData } = useQuery({
    queryKey: ["match-score", userId],
    queryFn: async () => {
      const res = await apiClient.get(`/matches/score/${userId}`);
      return res.data as {
        total_score: number;
        explanation: string;
        highlights: string[];
      };
    },
    enabled: !!userId,
  });

  // Send interest
  const sendInterest = useMutation({
    mutationFn: (message?: string) =>
      apiClient.post("/matches/interests", { receiver_id: userId, message }),
    onSuccess: (data) => {
      const d = data.data as { conversation_id?: string; message: string };
      if (d.conversation_id) {
        toast.success("🎉 Mutual match! Chat is now open.");
      } else {
        toast.success("Interest sent!");
      }
      queryClient.invalidateQueries({ queryKey: ["matches"] });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { detail?: string } } })
        .response?.data?.detail ?? "Could not send interest.";
      toast.error(msg);
    },
  });

  // Block user
  const blockUser = useMutation({
    mutationFn: () => apiClient.post("/users/block", { blocked_id: userId }),
    onSuccess: () => {
      toast.success("User blocked.");
      router.push("/matches");
    },
  });

  // Report user
  const reportUser = useMutation({
    mutationFn: () =>
      apiClient.post("/users/report", {
        reported_user_id: userId,
        reason: reportReason,
        description: reportDescription,
      }),
    onSuccess: () => {
      toast.success("Report submitted. We'll review within 24 hours.");
      setShowReportModal(false);
    },
  });

  const score = matchData?.total_score ?? profile?.match_score;
  const highlights = matchData?.highlights ?? profile?.compatibility_highlights ?? [];
  const explanation = matchData?.explanation ?? profile?.match_explanation;
  const displayName = profile?.display_name ?? profile?.first_name ?? "Anonymous";
  const photos = (profile?.photo_gallery?.length && !profile.photos_private)
    ? profile.photo_gallery
    : [];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto space-y-4 animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-32" />
          <div className="h-64 bg-gray-100 rounded-2xl" />
          <div className="h-40 bg-gray-100 rounded-2xl" />
          <div className="h-40 bg-gray-100 rounded-2xl" />
        </div>
      </DashboardLayout>
    );
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto text-center py-20">
          <p className="text-gray-500">Profile not found or no longer available.</p>
          <Link href="/matches">
            <Button variant="ghost" className="mt-4" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to Matches
            </Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        {/* Back */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="space-y-4">
          {/* ── Hero card ──────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl shadow-card overflow-hidden">
            {/* Photos */}
            <div className="p-4 pb-0">
              {photos.length > 0 ? (
                <PhotoGallery photos={photos} name={displayName} />
              ) : (
                <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
                  {profile.photos_private ? (
                    <div className="text-center">
                      <div className="w-20 h-20 rounded-full bg-white/60 flex items-center justify-center mx-auto mb-2 shadow-sm">
                        <span className="text-3xl font-bold text-primary-400">
                          {getInitials(displayName)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">Photos private until matched</p>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-white/60 flex items-center justify-center shadow-sm">
                      <span className="text-3xl font-bold text-primary-400">
                        {getInitials(displayName)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Identity */}
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-bold text-gray-900">{displayName}</h1>
                    {profile.age && (
                      <span className="text-xl text-gray-400 font-normal">, {profile.age}</span>
                    )}
                    {profile.identity_verified && (
                      <span
                        title="Identity Verified"
                        className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-medium"
                      >
                        <CheckCircle className="w-3 h-3" /> Verified
                      </span>
                    )}
                    {profile.is_online && (
                      <span className="flex items-center gap-1 text-xs text-green-500">
                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                        Online
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 mt-2">
                    {profile.city && (
                      <span className="flex items-center gap-1 text-sm text-gray-500">
                        <MapPin className="w-3.5 h-3.5" />
                        {[profile.city, profile.region].filter(Boolean).join(", ")}
                      </span>
                    )}
                    {profile.education_level && (
                      <span className="flex items-center gap-1 text-sm text-gray-500">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {profile.education_level.replace("_", " ")}
                      </span>
                    )}
                    {profile.profession && (
                      <span className="flex items-center gap-1 text-sm text-gray-500">
                        <Briefcase className="w-3.5 h-3.5" />
                        {profile.profession}
                      </span>
                    )}
                  </div>
                </div>

                {/* Share */}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    toast.success("Profile link copied");
                  }}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
                  aria-label="Share profile"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              {/* Bio */}
              {profile.bio && (
                <p className="mt-4 text-sm text-gray-600 leading-relaxed bg-gray-50 rounded-xl p-3">
                  {profile.bio}
                </p>
              )}

              {/* Match Score */}
              {score != null && (
                <div className={cn(
                  "mt-4 p-4 rounded-xl flex items-start gap-3",
                  compatibilityColor(score)
                )}>
                  <Sparkles className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-base">
                      {Math.round(score)}% — {compatibilityLabel(score)}
                    </p>
                    {explanation && (
                      <p className="text-sm mt-1 leading-relaxed opacity-90">{explanation}</p>
                    )}
                    {highlights.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {highlights.map((h, i) => (
                          <span key={i} className="text-xs bg-white/50 px-2 py-0.5 rounded-full">
                            {h}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CTA buttons */}
              <div className="grid grid-cols-2 gap-3 mt-5">
                <Button
                  size="lg"
                  onClick={() => sendInterest.mutate()}
                  isLoading={sendInterest.isPending}
                  leftIcon={<Heart className="w-5 h-5" />}
                >
                  Send Interest
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  leftIcon={<Star className="w-5 h-5" />}
                  onClick={() => {
                    /* save / shortlist */
                    toast.success("Profile saved to shortlist");
                  }}
                >
                  Save Profile
                </Button>
              </div>
            </div>
          </div>

          {/* ── Faith & culture ───────────────────────────────────── */}
          {(profile.religion || profile.ethnic_group) && (
            <ProfileSection title="Faith & Culture" icon={<BookOpen className="w-5 h-5" />}>
              <InfoRow label="Religion"          value={profile.religion} />
              <InfoRow label="Practice Level"    value={profile.religious_practice} />
              <InfoRow label="Ethnic Group"       value={profile.ethnic_group} />
            </ProfileSection>
          )}

          {/* ── Education & Career ────────────────────────────────── */}
          {(profile.education_level || profile.profession) && (
            <ProfileSection title="Education & Career" icon={<GraduationCap className="w-5 h-5" />}>
              <InfoRow label="Education"          value={profile.education_level} />
              <InfoRow label="Field of Study"     value={profile.field_of_study} />
              <InfoRow label="Profession"         value={profile.profession} />
              <InfoRow label="Employment"         value={profile.employment_status} />
            </ProfileSection>
          )}

          {/* ── Lifestyle ─────────────────────────────────────────── */}
          {(profile.smoking || profile.diet) && (
            <ProfileSection title="Lifestyle" icon={<Coffee className="w-5 h-5" />}>
              <InfoRow label="Smoking"            value={profile.smoking} />
              <InfoRow label="Alcohol"            value={profile.alcohol} />
              <InfoRow label="Diet"               value={profile.diet} />
              <InfoRow label="Height"             value={profile.height_cm ? `${profile.height_cm} cm` : null} />
              <InfoRow label="Body Type"          value={profile.body_type} />
            </ProfileSection>
          )}

          {/* ── Values & Goals ────────────────────────────────────── */}
          {(profile.core_values?.length || profile.relationship_goal) && (
            <ProfileSection title="Values & Goals" icon={<Heart className="w-5 h-5" />}>
              {profile.relationship_goal && (
                <InfoRow label="Looking For"      value={profile.relationship_goal} />
              )}
              <InfoRow label="Wants Children"     value={profile.wants_children} />
              <InfoRow label="Marital Status"     value={profile.marital_status} />
              <InfoRow label="Family Involvement" value={profile.family_involvement} />

              {profile.core_values?.length > 0 && (
                <div className="pt-3">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Core Values
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.core_values.map((v) => (
                      <span key={v} className="text-xs bg-primary-50 text-primary-700 px-2.5 py-1 rounded-full font-medium">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </ProfileSection>
          )}

          {/* ── Hobbies ───────────────────────────────────────────── */}
          {profile.hobbies?.length > 0 && (
            <ProfileSection title="Hobbies & Interests" icon={<Users className="w-5 h-5" />}>
              <div className="flex flex-wrap gap-1.5">
                {profile.hobbies.map((h) => (
                  <span key={h} className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full capitalize">
                    {h.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </ProfileSection>
          )}

          {/* ── Safety Actions ────────────────────────────────────── */}
          <div className="bg-white rounded-2xl shadow-card p-5">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Safety Options
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setShowReportModal(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-orange-600 border border-orange-200 rounded-xl hover:bg-orange-50 transition-colors"
              >
                <Flag className="w-4 h-4" />
                Report
              </button>
              <button
                onClick={() => {
                  if (confirm(`Block this user? They will no longer be able to see or message you.`)) {
                    blockUser.mutate();
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 border border-red-200 rounded-xl hover:bg-red-50 transition-colors"
              >
                <Ban className="w-4 h-4" />
                Block
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Report Modal ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showReportModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40"
              onClick={() => setShowReportModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-x-4 bottom-4 z-50 bg-white rounded-2xl shadow-2xl p-6 max-w-lg mx-auto"
            >
              <h3 className="font-bold text-gray-900 text-lg mb-1">Report Profile</h3>
              <p className="text-sm text-gray-500 mb-5">
                Help keep Timret safe. We review every report within 24 hours.
              </p>

              <RadioGroup
                name="report_reason"
                label="Reason for reporting"
                layout="list"
                value={reportReason}
                onChange={setReportReason}
                options={[
                  { value: "fake_profile",          label: "Fake or misleading profile" },
                  { value: "inappropriate_photos",  label: "Inappropriate photos" },
                  { value: "harassment",            label: "Harassment or abusive behaviour" },
                  { value: "spam",                  label: "Spam or commercial solicitation" },
                  { value: "underage",              label: "User appears to be underage" },
                  { value: "other",                 label: "Other" },
                ]}
              />

              <div className="mt-4">
                <Textarea
                  label="Additional details (optional)"
                  placeholder="Describe what you experienced..."
                  rows={3}
                  showCount
                  maxLength={500}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                />
              </div>

              <div className="flex gap-3 mt-5">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowReportModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  className="flex-1"
                  disabled={!reportReason}
                  isLoading={reportUser.isPending}
                  leftIcon={<Flag className="w-4 h-4" />}
                  onClick={() => reportUser.mutate()}
                >
                  Submit Report
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
