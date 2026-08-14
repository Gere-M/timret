/**
 * Matches page — AI-powered match recommendations feed.
 */
"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Filter, RefreshCw } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { MatchCard } from "@/components/matching/MatchCard";
import { Button } from "@/components/ui/Button";
import { useMatches, useSendInterest } from "@/hooks/useMatches";
import { useAuthStore } from "@/store/authStore";

export default function MatchesPage() {
  const [minScore, setMinScore] = useState(40);
  const { user } = useAuthStore();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch } =
    useMatches(minScore);
  const sendInterest = useSendInterest();

  const allMatches = data?.pages.flatMap((page) => page.matches) ?? [];
  const totalMatches = data?.pages[0]?.total ?? 0;

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-heading flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary-500" />
            Your Matches
          </h1>
          <p className="section-subheading">
            {totalMatches > 0
              ? `${totalMatches} AI-computed matches for you`
              : "Complete your profile to see matches"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Score filter */}
          <select
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            aria-label="Minimum compatibility score filter"
          >
            <option value={40}>40%+ Match</option>
            <option value={55}>55%+ Match</option>
            <option value={70}>70%+ Match</option>
            <option value={85}>85%+ Match</option>
          </select>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            leftIcon={<RefreshCw className="w-4 h-4" />}
            aria-label="Refresh matches"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Profile incomplete warning */}
      {user && !user.profile_approved && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center gap-3">
          <span className="text-2xl">⏳</span>
          <div>
            <p className="font-semibold text-amber-800">Profile Pending Approval</p>
            <p className="text-sm text-amber-600">
              Your profile is under review. You&apos;ll receive matches once approved.
            </p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-80 animate-pulse" />
          ))}
        </div>
      )}

      {/* Match Grid */}
      {!isLoading && allMatches.length > 0 && (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {allMatches.map((match, index) => (
              <MatchCard
                key={match.match_id}
                match={match}
                index={index}
                onSendInterest={(userId) =>
                  sendInterest.mutate({ receiverId: userId })
                }
                onViewProfile={(userId) => {
                  window.location.href = `/profile/${userId}`;
                }}
                isSendingInterest={
                  sendInterest.isPending &&
                  sendInterest.variables?.receiverId === match.profile.user_id
                }
              />
            ))}
          </div>

          {/* Load More */}
          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <Button
                variant="outline"
                onClick={() => fetchNextPage()}
                isLoading={isFetchingNextPage}
              >
                Load More Matches
              </Button>
            </div>
          )}
        </>
      )}

      {/* Empty State */}
      {!isLoading && allMatches.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-20"
        >
          <div className="text-6xl mb-4">💭</div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Matches Yet</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">
            {user?.profile_approved
              ? "Try lowering the minimum compatibility score or check back later as new members join."
              : "Complete and submit your profile to start receiving AI-computed matches."}
          </p>
          <Button onClick={() => window.location.href = "/profile/setup"}>
            Complete Your Profile
          </Button>
        </motion.div>
      )}
    </DashboardLayout>
  );
}
