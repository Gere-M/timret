/**
 * Admin dashboard — platform analytics and management overview.
 */
"use client";
import { useQuery } from "@tanstack/react-query";
import {
  Users, Heart, Shield, CheckCircle,
  TrendingUp, AlertTriangle, MessageCircle, Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { apiClient } from "@/lib/api/client";

interface DashboardStats {
  total_users: number;
  active_users: number;
  online_users: number;
  pending_verifications: number;
  total_matches: number;
  success_stories: number;
}

const statCards = (stats: DashboardStats) => [
  {
    title: "Total Users",
    value: stats.total_users.toLocaleString(),
    icon: <Users className="w-6 h-6 text-blue-500" />,
    bg: "bg-blue-50",
    change: "+12% this week",
    positive: true,
  },
  {
    title: "Active Users",
    value: stats.active_users.toLocaleString(),
    icon: <CheckCircle className="w-6 h-6 text-green-500" />,
    bg: "bg-green-50",
    change: `${stats.online_users} online now`,
    positive: true,
  },
  {
    title: "Pending Verifications",
    value: stats.pending_verifications.toLocaleString(),
    icon: <Shield className="w-6 h-6 text-amber-500" />,
    bg: "bg-amber-50",
    change: "Needs review",
    positive: false,
  },
  {
    title: "Total Matches",
    value: stats.total_matches.toLocaleString(),
    icon: <Sparkles className="w-6 h-6 text-primary-500" />,
    bg: "bg-primary-50",
    change: "AI computed",
    positive: true,
  },
  {
    title: "Success Stories",
    value: stats.success_stories.toLocaleString(),
    icon: <Heart className="w-6 h-6 text-rose-500" />,
    bg: "bg-rose-50",
    change: "Couples together",
    positive: true,
  },
];

export default function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["admin", "dashboard"],
    queryFn: async () => {
      const res = await apiClient.get("/admin/dashboard");
      return res.data;
    },
    refetchInterval: 30000,
  });

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8">
        <h1 className="section-heading flex items-center gap-2">
          <Shield className="w-6 h-6 text-amber-500" />
          Admin Dashboard
        </h1>
        <p className="section-subheading">Platform overview and management</p>
      </div>

      {/* Stats Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
          {statCards(stats).map((card) => (
            <div key={card.title} className="bg-white rounded-2xl shadow-card p-5">
              <div className={`w-10 h-10 ${card.bg} rounded-xl flex items-center justify-center mb-3`}>
                {card.icon}
              </div>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{card.title}</p>
              <p className={`text-xs mt-1 font-medium ${card.positive ? "text-green-500" : "text-amber-500"}`}>
                {card.change}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4">
        {[
          {
            title: "Review Verifications",
            desc: `${stats?.pending_verifications || 0} pending ID reviews`,
            href: "/admin/verifications",
            icon: <Shield className="w-5 h-5 text-amber-500" />,
            urgent: (stats?.pending_verifications || 0) > 0,
          },
          {
            title: "Manage Users",
            desc: "View, suspend, or ban users",
            href: "/admin/users",
            icon: <Users className="w-5 h-5 text-blue-500" />,
            urgent: false,
          },
          {
            title: "Success Stories",
            desc: `${stats?.success_stories || 0} couples together`,
            href: "/admin/success-stories",
            icon: <Heart className="w-5 h-5 text-rose-500" />,
            urgent: false,
          },
        ].map((action) => (
          <a
            key={action.title}
            href={action.href}
            className="bg-white rounded-2xl shadow-card p-5 hover:shadow-card-hover transition-all flex items-start gap-4 group"
          >
            <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              {action.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-900">{action.title}</h3>
                {action.urgent && (
                  <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{action.desc}</p>
            </div>
          </a>
        ))}
      </div>
    </DashboardLayout>
  );
}
