/**
 * Notifications page — in-app notifications with read/unread state.
 */
"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell, Heart, MessageCircle, Shield, Sparkles,
  Gift, CheckCheck, Trash2, ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { cn, timeAgo } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import toast from "react-hot-toast";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  is_read: boolean;
  created_at: string;
}

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; color: string; bg: string }> = {
  new_interest:      { icon: <Heart className="w-4 h-4" />,         color: "text-rose-500",    bg: "bg-rose-50" },
  mutual_match:      { icon: <Sparkles className="w-4 h-4" />,      color: "text-primary-500", bg: "bg-primary-50" },
  interest_accepted: { icon: <MessageCircle className="w-4 h-4" />, color: "text-blue-500",    bg: "bg-blue-50" },
  virtual_gift:      { icon: <Gift className="w-4 h-4" />,          color: "text-amber-500",   bg: "bg-amber-50" },
  success_story:     { icon: <Heart className="w-4 h-4" />,         color: "text-green-500",   bg: "bg-green-50" },
  profile_approved:  { icon: <Shield className="w-4 h-4" />,        color: "text-emerald-500", bg: "bg-emerald-50" },
  default:           { icon: <Bell className="w-4 h-4" />,          color: "text-gray-400",    bg: "bg-gray-50" },
};

function getNotifAction(n: Notification): { label: string; href: string } | null {
  if (n.type === "new_interest" || n.type === "mutual_match") {
    return { label: "View Match", href: "/matches" };
  }
  if (n.type === "interest_accepted" && n.data?.conversation_id) {
    return { label: "Open Chat", href: "/messages" };
  }
  if (n.type === "virtual_gift") {
    return { label: "View Gift", href: "/matches" };
  }
  return null;
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", filter],
    queryFn: async () => {
      const res = await apiClient.get("/notifications", {
        params: { filter, page_size: 50 },
      });
      return res.data as { notifications: Notification[]; unread_count: number };
    },
    refetchInterval: 30_000,
  });

  const markAllRead = useMutation({
    mutationFn: () => apiClient.post("/notifications/mark-all-read"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All notifications marked as read");
    },
  });

  const markOneRead = useMutation({
    mutationFn: (id: string) => apiClient.patch(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const deleteNotif = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/notifications/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const notifications = data?.notifications ?? [];
  const unreadCount   = data?.unread_count ?? 0;
  const displayed     = filter === "unread" ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-heading flex items-center gap-2">
            <Bell className="w-6 h-6 text-primary-500" />
            Notifications
            {unreadCount > 0 && (
              <span className="text-sm font-normal bg-primary-500 text-white px-2 py-0.5 rounded-full ml-1">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="section-subheading">Stay up to date with your matches and messages</p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => markAllRead.mutate()}
            isLoading={markAllRead.isPending}
            leftIcon={<CheckCheck className="w-4 h-4" />}
          >
            Mark all read
          </Button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
        {(["all", "unread"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
              filter === f
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            {f === "all" ? "All" : `Unread${unreadCount > 0 ? ` (${unreadCount})` : ""}`}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-20 animate-pulse" />
          ))
        ) : displayed.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card p-12 text-center">
            <Bell className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-bold text-gray-700 mb-1">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </h3>
            <p className="text-sm text-gray-400">
              {filter === "unread"
                ? "You're all caught up!"
                : "When you receive matches and messages, they'll appear here."}
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {displayed.map((n) => {
              const cfg = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.default;
              const action = getNotifAction(n);

              return (
                <motion.div
                  key={n.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "bg-white rounded-2xl shadow-card p-4 flex items-start gap-4 group",
                    "transition-all hover:shadow-card-hover",
                    !n.is_read && "border-l-4 border-primary-400"
                  )}
                >
                  {/* Icon */}
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                    cfg.bg, cfg.color
                  )}>
                    {cfg.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={cn(
                          "text-sm leading-snug",
                          n.is_read ? "text-gray-700" : "font-semibold text-gray-900"
                        )}>
                          {n.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{n.body}</p>
                      </div>
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        {timeAgo(n.created_at)}
                      </span>
                    </div>

                    {/* Action */}
                    {action && (
                      <Link
                        href={action.href}
                        className={cn(
                          "inline-flex items-center gap-1 mt-2 text-xs font-semibold",
                          cfg.color, "hover:underline"
                        )}
                        onClick={() => !n.is_read && markOneRead.mutate(n.id)}
                      >
                        {action.label}
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    {!n.is_read && (
                      <button
                        onClick={() => markOneRead.mutate(n.id)}
                        title="Mark as read"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-primary-500 hover:bg-primary-50 transition-colors"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotif.mutate(n.id)}
                      title="Delete notification"
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </DashboardLayout>
  );
}
