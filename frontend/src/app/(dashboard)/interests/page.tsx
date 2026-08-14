/**
 * Interests page — received and sent interests with accept/decline.
 */
"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Send, CheckCircle, XCircle, Clock, User, MessageCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { cn, timeAgo } from "@/lib/utils";
import {
  useReceivedInterests,
  useRespondToInterest,
} from "@/hooks/useMatches";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import Link from "next/link";

type Tab = "received" | "sent";

const STATUS_CONFIG = {
  pending:  { label: "Pending",  color: "text-amber-600 bg-amber-50  border-amber-200",  icon: <Clock className="w-3 h-3" /> },
  accepted: { label: "Accepted", color: "text-green-600 bg-green-50  border-green-200",  icon: <CheckCircle className="w-3 h-3" /> },
  declined: { label: "Declined", color: "text-red-600   bg-red-50    border-red-200",    icon: <XCircle className="w-3 h-3" /> },
  expired:  { label: "Expired",  color: "text-gray-500  bg-gray-50   border-gray-200",   icon: <Clock className="w-3 h-3" /> },
};

export default function InterestsPage() {
  const [tab, setTab] = useState<Tab>("received");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const respondMutation = useRespondToInterest();

  // Received interests
  const { data: receivedData, isLoading: loadingReceived } = useReceivedInterests();
  const received = receivedData?.pages.flatMap((p) => (p as { interests: unknown[] }).interests) ?? [];

  // Sent interests
  const { data: sentData, isLoading: loadingSent } = useQuery({
    queryKey: ["interests", "sent"],
    queryFn: async () => {
      const res = await apiClient.get("/matches/interests/sent", { params: { page_size: 50 } });
      return res.data as { interests: unknown[] };
    },
    enabled: tab === "sent",
  });
  const sent = sentData?.interests ?? [];

  const handleRespond = async (interestId: string, accept: boolean) => {
    setRespondingId(interestId);
    try {
      await respondMutation.mutateAsync({ interestId, accept });
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="section-heading flex items-center gap-2">
            <Heart className="w-6 h-6 text-primary-500" />
            Interests
          </h1>
          <p className="section-subheading">
            Manage interests you've received and sent
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6">
          {(["received", "sent"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize",
                tab === t ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"
              )}
            >
              {t === "received" ? (
                <span className="flex items-center justify-center gap-1.5">
                  <Heart className="w-3.5 h-3.5" /> Received
                  {received.filter((i: unknown) => (i as { status: string }).status === "pending").length > 0 && (
                    <span className="bg-primary-500 text-white text-xs px-1.5 rounded-full">
                      {received.filter((i: unknown) => (i as { status: string }).status === "pending").length}
                    </span>
                  )}
                </span>
              ) : (
                <span className="flex items-center justify-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> Sent
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
          >
            {(tab === "received" ? loadingReceived : loadingSent) ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl h-24 animate-pulse" />
              ))
            ) : (tab === "received" ? received : sent).length === 0 ? (
              <div className="bg-white rounded-2xl shadow-card p-12 text-center">
                <Heart className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <h3 className="font-bold text-gray-700 mb-1">
                  {tab === "received" ? "No interests received yet" : "No interests sent yet"}
                </h3>
                <p className="text-sm text-gray-400 mb-5">
                  {tab === "received"
                    ? "When someone is interested in your profile, it will appear here."
                    : "Browse matches and send interest to people you'd like to connect with."}
                </p>
                {tab === "sent" && (
                  <Link href="/matches">
                    <Button size="sm" leftIcon={<Heart className="w-4 h-4" />}>
                      Browse Matches
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              (tab === "received" ? received : sent).map((interest: unknown) => {
                const i = interest as {
                  id: string;
                  sender_id?: string;
                  receiver_id?: string;
                  status: "pending" | "accepted" | "declined" | "expired";
                  message?: string;
                  created_at: string;
                  conversation_id?: string;
                  profile?: {
                    display_name?: string;
                    age?: number;
                    city?: string;
                    profile_photo_url?: string;
                  };
                };
                const cfg = STATUS_CONFIG[i.status] ?? STATUS_CONFIG.pending;
                const isPending  = i.status === "pending";
                const isAccepted = i.status === "accepted";

                return (
                  <motion.div
                    key={i.id}
                    layout
                    className="bg-white rounded-2xl shadow-card p-5"
                  >
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {i.profile?.profile_photo_url ? (
                          <img
                            src={i.profile.profile_photo_url}
                            alt={i.profile.display_name ?? "User"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-6 h-6 text-primary-400" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {i.profile?.display_name ?? "Anonymous"}
                              {i.profile?.age && (
                                <span className="text-gray-400 font-normal ml-1">, {i.profile.age}</span>
                              )}
                            </p>
                            {i.profile?.city && (
                              <p className="text-xs text-gray-500 mt-0.5">{i.profile.city}</p>
                            )}
                          </div>
                          <span className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border flex-shrink-0",
                            cfg.color
                          )}>
                            {cfg.icon}
                            {cfg.label}
                          </span>
                        </div>

                        {/* Message */}
                        {i.message && (
                          <p className="mt-2 text-sm text-gray-600 italic bg-gray-50 rounded-lg px-3 py-2 leading-relaxed">
                            "{i.message}"
                          </p>
                        )}

                        <p className="text-xs text-gray-400 mt-2">{timeAgo(i.created_at)}</p>
                      </div>
                    </div>

                    {/* Actions for received pending interests */}
                    {tab === "received" && isPending && (
                      <div className="flex gap-2 mt-4 pt-4 border-t border-gray-50">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 border-red-200 text-red-500 hover:bg-red-50"
                          onClick={() => handleRespond(i.id, false)}
                          isLoading={respondingId === i.id && !respondMutation.variables?.accept}
                          leftIcon={<XCircle className="w-4 h-4" />}
                        >
                          Decline
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleRespond(i.id, true)}
                          isLoading={respondingId === i.id && respondMutation.variables?.accept}
                          leftIcon={<CheckCircle className="w-4 h-4" />}
                        >
                          Accept & Chat
                        </Button>
                      </div>
                    )}

                    {/* Open chat for accepted */}
                    {isAccepted && i.conversation_id && (
                      <div className="mt-4 pt-4 border-t border-gray-50">
                        <Link href="/messages">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            leftIcon={<MessageCircle className="w-4 h-4" />}
                          >
                            Open Chat
                          </Button>
                        </Link>
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
