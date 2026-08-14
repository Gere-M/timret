/**
 * Family Portal — separate entry point for family members to browse
 * and suggest matches on behalf of a member, with the member's permission.
 */
"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Heart, Link as LinkIcon, Search, Send,
  CheckCircle, Clock, Eye, ArrowRight, MapPin,
  GraduationCap, Shield, Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/forms/Textarea";
import { cn, timeAgo, compatibilityColor, compatibilityLabel } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import { setTokens } from "@/lib/api/client";
import toast from "react-hot-toast";

// ─── Login schema for family member ──────────────────────────────────────────
const loginSchema = z.object({
  link_code: z.string().min(6, "Enter the 6-character link code"),
  password:  z.string().min(1, "Password required"),
});
type LoginForm = z.infer<typeof loginSchema>;

// ─── Sub-types ────────────────────────────────────────────────────────────────
interface FamilyMemberProfile {
  member_id: string;
  member_name: string;
  member_age: number;
  member_gender: string;
  relationship: string;
  permissions: {
    can_browse_matches: boolean;
    can_suggest_matches: boolean;
    can_view_conversations: boolean;
  };
}

interface MatchSuggestion {
  id: string;
  suggested_user_id: string;
  profile: {
    display_name: string;
    age?: number;
    city?: string;
    religion?: string;
    education_level?: string;
    profession?: string;
    profile_photo_url?: string;
  };
  message: string;
  status: "pending" | "viewed" | "accepted" | "declined";
  created_at: string;
  compatibility_score?: number;
}

// ─── Info card ────────────────────────────────────────────────────────────────
function InfoBanner() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-8">
      <div className="flex items-start gap-3">
        <Shield className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-semibold text-amber-800 text-sm mb-1">Family Portal — Privacy Notice</p>
          <p className="text-xs text-amber-700 leading-relaxed">
            This portal is only accessible with a link code provided by a Timret member who has
            explicitly invited you. All actions are recorded and visible to the member.
            You are acting on their behalf with their consent.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Match card for family view ───────────────────────────────────────────────
function FamilyMatchCard({
  match,
  onSuggest,
  isSuggesting,
}: {
  match: {
    match_id: string;
    profile: MatchSuggestion["profile"];
    total_score: number;
    compatibility_highlights: string[];
  };
  onSuggest: (userId: string, message: string) => void;
  isSuggesting: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage]   = useState("");
  const colorClass = compatibilityColor(match.total_score);
  const label      = compatibilityLabel(match.total_score);

  return (
    <div className="bg-white rounded-2xl shadow-card overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Photo */}
          <div className="w-14 h-14 rounded-xl bg-primary-100 flex-shrink-0 overflow-hidden">
            {match.profile.profile_photo_url ? (
              <img
                src={match.profile.profile_photo_url}
                alt={match.profile.display_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="font-bold text-primary-500">
                  {match.profile.display_name?.[0]?.toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 truncate">
                {match.profile.display_name}
                {match.profile.age && <span className="text-gray-400 font-normal ml-1">, {match.profile.age}</span>}
              </h3>
              <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full", colorClass)}>
                {Math.round(match.total_score)}%
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mt-1">
              {match.profile.city && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />{match.profile.city}
                </span>
              )}
              {match.profile.education_level && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <GraduationCap className="w-3 h-3" />
                  {match.profile.education_level.replace("_", " ")}
                </span>
              )}
            </div>

            {match.compatibility_highlights.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {match.compatibility_highlights.slice(0, 2).map((h, i) => (
                  <span key={i} className="text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full">
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Suggest section */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-4 border-t border-gray-100 space-y-3">
                <Textarea
                  label="Message to family member (optional)"
                  placeholder="Why do you think this person is a good match? Your message helps..."
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={300}
                  showCount
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setExpanded(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    isLoading={isSuggesting}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                    onClick={() => {
                      onSuggest(match.profile.display_name, message);
                      setExpanded(false);
                      setMessage("");
                    }}
                  >
                    Suggest This Match
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!expanded && (
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-3"
            onClick={() => setExpanded(true)}
            leftIcon={<Heart className="w-3.5 h-3.5" />}
          >
            Suggest to Family Member
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function FamilyPortalPage() {
  const [isLoggedIn, setIsLoggedIn]           = useState(false);
  const [familyMember, setFamilyMember]       = useState<FamilyMemberProfile | null>(null);
  const [activeTab, setActiveTab]             = useState<"browse" | "suggestions" | "profile">("browse");
  const [search, setSearch]                   = useState("");
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  // Login with family link code
  const onLogin = async (data: LoginForm) => {
    try {
      const res = await apiClient.post("/family-portal/login", data);
      const d = res.data as {
        access_token: string;
        refresh_token: string;
        member: FamilyMemberProfile;
      };
      setTokens(d.access_token, d.refresh_token);
      setFamilyMember(d.member);
      setIsLoggedIn(true);
      toast.success(`Logged in as family of ${d.member.member_name}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })
        .response?.data?.detail ?? "Invalid link code or password.";
      toast.error(msg);
    }
  };

  // Fetch matches for member
  const { data: matchesData, isLoading: loadingMatches } = useQuery({
    queryKey: ["family-matches"],
    queryFn: async () => {
      const res = await apiClient.get("/family-portal/matches");
      return res.data as {
        matches: Array<{
          match_id: string;
          profile: MatchSuggestion["profile"];
          total_score: number;
          compatibility_highlights: string[];
        }>;
      };
    },
    enabled: isLoggedIn && activeTab === "browse",
  });

  // Fetch suggestions history
  const { data: suggestionsData } = useQuery({
    queryKey: ["family-suggestions"],
    queryFn: async () => {
      const res = await apiClient.get("/family-portal/suggestions");
      return res.data as { suggestions: MatchSuggestion[] };
    },
    enabled: isLoggedIn && activeTab === "suggestions",
  });

  // Send suggestion
  const suggestMutation = useMutation({
    mutationFn: ({ userId, message }: { userId: string; message: string }) =>
      apiClient.post("/family-portal/suggest", {
        suggested_user_id: userId,
        message,
      }),
    onSuccess: () => {
      toast.success("Suggestion sent to family member!");
      queryClient.invalidateQueries({ queryKey: ["family-suggestions"] });
    },
    onError: () => toast.error("Failed to send suggestion"),
  });

  const allMatches = matchesData?.matches ?? [];
  const filtered   = search
    ? allMatches.filter((m) =>
        m.profile.display_name?.toLowerCase().includes(search.toLowerCase()) ||
        m.profile.city?.toLowerCase().includes(search.toLowerCase())
      )
    : allMatches;
  const suggestions = suggestionsData?.suggestions ?? [];

  // ── Login Screen ────────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Users className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Family Portal</h1>
            <p className="text-gray-500 text-sm mt-1">
              Browse matches on behalf of your family member
            </p>
          </div>

          <InfoBanner />

          <div className="bg-white rounded-2xl shadow-card p-8">
            <form onSubmit={handleSubmit(onLogin)} className="space-y-5" noValidate>
              <Input
                {...register("link_code")}
                label="Family Link Code"
                placeholder="e.g. ABC123"
                leftIcon={<LinkIcon className="w-4 h-4" />}
                error={errors.link_code?.message}
                required
                helperText="Ask your family member to share their link code from Settings"
                className="uppercase tracking-widest"
              />
              <Input
                {...register("password")}
                type="password"
                label="Your Portal Password"
                placeholder="Set by family member when sharing"
                error={errors.password?.message}
                required
                autoComplete="current-password"
              />
              <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                Access Family Portal
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-400 leading-relaxed">
                Don't have a link code? Ask your family member to generate one from{" "}
                <span className="font-medium text-gray-600">Settings → Family Portal → Generate Link</span>.
              </p>
            </div>
          </div>

          <div className="text-center mt-6">
            <Link href="/" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
              ← Back to Timret Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ── Portal Dashboard ─────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-neutral-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-100 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-500 rounded-xl flex items-center justify-center">
              <Users className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm">Family Portal</p>
              <p className="text-xs text-gray-500">
                Browsing for <span className="font-medium text-primary-600">{familyMember?.member_name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => { setIsLoggedIn(false); setFamilyMember(null); }}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Member card */}
        {familyMember && (
          <div className="bg-white rounded-2xl shadow-card p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
              <span className="text-xl font-bold text-primary-500">
                {familyMember.member_name[0]}
              </span>
            </div>
            <div className="flex-1">
              <p className="font-bold text-gray-900">{familyMember.member_name}</p>
              <p className="text-xs text-gray-500">
                {familyMember.member_age} years old ·{" "}
                <span className="capitalize">{familyMember.member_gender}</span> ·{" "}
                <span className="capitalize">{familyMember.relationship}</span>
              </p>
              <div className="flex gap-2 mt-1.5">
                {familyMember.permissions.can_browse_matches && (
                  <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                    Can browse
                  </span>
                )}
                {familyMember.permissions.can_suggest_matches && (
                  <span className="text-xs text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                    Can suggest
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {(["browse", "suggestions"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={cn(
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize",
                activeTab === t ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"
              )}
            >
              {t === "browse" ? (
                <span className="flex items-center justify-center gap-1.5">
                  <Search className="w-3.5 h-3.5" /> Browse Matches
                </span>
              ) : (
                <span className="flex items-center justify-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> My Suggestions
                  {suggestions.filter((s) => s.status === "pending").length > 0 && (
                    <span className="bg-primary-500 text-white text-xs px-1.5 rounded-full">
                      {suggestions.filter((s) => s.status === "pending").length}
                    </span>
                  )}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Browse Tab */}
        {activeTab === "browse" && (
          <div className="space-y-3">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or city..."
              leftIcon={<Search className="w-4 h-4" />}
            />

            {loadingMatches ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl h-36 animate-pulse" />
              ))
            ) : filtered.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-card p-10 text-center">
                <Sparkles className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <h3 className="font-bold text-gray-700 mb-1">No matches found</h3>
                <p className="text-sm text-gray-400">
                  {search ? "Try a different search term." : "Check back later as new members join."}
                </p>
              </div>
            ) : (
              filtered.map((match) => (
                <FamilyMatchCard
                  key={match.match_id}
                  match={match}
                  onSuggest={(userId, message) =>
                    suggestMutation.mutate({ userId, message })
                  }
                  isSuggesting={
                    suggestMutation.isPending &&
                    suggestMutation.variables?.userId === match.profile.display_name
                  }
                />
              ))
            )}
          </div>
        )}

        {/* Suggestions Tab */}
        {activeTab === "suggestions" && (
          <div className="space-y-3">
            {suggestions.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-card p-10 text-center">
                <Send className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <h3 className="font-bold text-gray-700 mb-1">No suggestions yet</h3>
                <p className="text-sm text-gray-400 mb-4">
                  Browse matches and suggest profiles to your family member.
                </p>
                <Button size="sm" variant="outline" onClick={() => setActiveTab("browse")}
                  rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Browse Matches
                </Button>
              </div>
            ) : (
              suggestions.map((s) => {
                const statusConfig = {
                  pending:  { icon: <Clock className="w-3 h-3" />,         color: "text-amber-600 bg-amber-50 border-amber-200",  label: "Pending" },
                  viewed:   { icon: <Eye className="w-3 h-3" />,           color: "text-blue-600  bg-blue-50  border-blue-200",   label: "Viewed" },
                  accepted: { icon: <CheckCircle className="w-3 h-3" />,   color: "text-green-600 bg-green-50 border-green-200",  label: "Accepted" },
                  declined: { icon: <Heart className="w-3 h-3" />,         color: "text-gray-500  bg-gray-50  border-gray-200",   label: "Declined" },
                }[s.status];

                return (
                  <div key={s.id} className="bg-white rounded-2xl shadow-card p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-primary-100 flex-shrink-0 overflow-hidden">
                        {s.profile.profile_photo_url ? (
                          <img src={s.profile.profile_photo_url} alt={s.profile.display_name}
                            className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="font-bold text-primary-400 text-sm">
                              {s.profile.display_name?.[0]?.toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-gray-900 text-sm">
                            {s.profile.display_name}
                            {s.profile.age && <span className="text-gray-400 font-normal ml-1">, {s.profile.age}</span>}
                          </p>
                          <span className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border flex-shrink-0",
                            statusConfig.color
                          )}>
                            {statusConfig.icon} {statusConfig.label}
                          </span>
                        </div>
                        {s.profile.city && (
                          <p className="text-xs text-gray-500 mt-0.5">{s.profile.city}</p>
                        )}
                        {s.message && (
                          <p className="text-xs text-gray-500 mt-2 italic bg-gray-50 rounded-lg px-2.5 py-1.5">
                            "{s.message}"
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1.5">{timeAgo(s.created_at)}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Privacy reminder */}
        <p className="text-xs text-gray-400 text-center pb-6">
          All actions in this portal are visible to {familyMember?.member_name}.
          Act with care and respect.
        </p>
      </div>
    </main>
  );
}
