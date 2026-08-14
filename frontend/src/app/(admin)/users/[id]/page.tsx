/**
 * Admin User Detail — full profile view with activity, verification status, and actions.
 */
"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, Phone, Mail, Shield, CheckCircle,
  Clock, AlertTriangle, User, Calendar, Globe,
  Ban, ShieldCheck, RefreshCw,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { cn, timeAgo, formatDate } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import toast from "react-hot-toast";
import Link from "next/link";

export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ["admin", "user", id],
    queryFn: async () => {
      const res = await apiClient.get(`/admin/users/${id}`);
      return res.data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ status, reason }: { status: string; reason?: string }) => {
      await apiClient.patch(`/admin/users/${id}/status`, null, {
        params: { new_status: status, reason },
      });
    },
    onSuccess: (_, { status }) => {
      toast.success(`Status updated to ${status}`);
      queryClient.invalidateQueries({ queryKey: ["admin", "user", id] });
    },
  });

  const approveProfile = useMutation({
    mutationFn: async () => {
      await apiClient.post(`/admin/users/${id}/approve-profile`);
    },
    onSuccess: () => {
      toast.success("Profile approved — user will now receive matches");
      queryClient.invalidateQueries({ queryKey: ["admin", "user", id] });
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-32" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-gray-500">User not found</p>
          <Link href="/admin/users">
            <Button variant="ghost" className="mt-4" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to Users
            </Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const isActive = user.status === "active";
  const isSuspended = user.status === "suspended";
  const isBanned = user.status === "banned";

  return (
    <DashboardLayout>
      {/* Back */}
      <Link href="/admin/users" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to Users
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column — Profile overview + actions */}
        <div className="lg:col-span-1 space-y-4">
          {/* Profile Card */}
          <div className="bg-white rounded-2xl shadow-card p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-2xl bg-primary-100 flex items-center justify-center mb-3">
                <User className="w-10 h-10 text-primary-400" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">
                {user.profile?.first_name
                  ? `${user.profile.first_name} ${user.profile.last_name}`
                  : "No Name"}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">{user.phone}</p>
              {user.email && <p className="text-xs text-gray-400">{user.email}</p>}

              {/* Status badge */}
              <span className={cn(
                "mt-3 px-3 py-1 rounded-full text-xs font-semibold border",
                isActive ? "text-green-700 bg-green-50 border-green-200" :
                isSuspended ? "text-orange-700 bg-orange-50 border-orange-200" :
                isBanned ? "text-red-700 bg-red-50 border-red-200" :
                "text-gray-600 bg-gray-50 border-gray-200"
              )}>
                {user.status.replace("_", " ").toUpperCase()}
              </span>
            </div>

            {/* Stats */}
            <div className="mt-5 grid grid-cols-2 gap-3 pt-5 border-t border-gray-100">
              {[
                { label: "Role", value: user.role },
                { label: "Tier", value: user.subscription_tier },
                { label: "Joined", value: formatDate(user.created_at) },
                { label: "Last Login", value: user.last_login_at ? timeAgo(user.last_login_at) : "Never" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-xs text-gray-400">{s.label}</p>
                  <p className="text-sm font-semibold text-gray-700 capitalize">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Actions */}
          <div className="bg-white rounded-2xl shadow-card p-6">
            <h3 className="font-bold text-gray-900 mb-4">Admin Actions</h3>
            <div className="space-y-2">
              {!user.profile_approved && (
                <Button
                  className="w-full"
                  variant="outline"
                  size="sm"
                  onClick={() => approveProfile.mutate()}
                  isLoading={approveProfile.isPending}
                  leftIcon={<ShieldCheck className="w-4 h-4" />}
                >
                  Approve Profile
                </Button>
              )}
              {isActive && (
                <Button
                  className="w-full"
                  variant="outline"
                  size="sm"
                  onClick={() => updateStatus.mutate({ status: "suspended" })}
                  leftIcon={<AlertTriangle className="w-4 h-4 text-orange-500" />}
                >
                  Suspend Account
                </Button>
              )}
              {isSuspended && (
                <Button
                  className="w-full"
                  variant="outline"
                  size="sm"
                  onClick={() => updateStatus.mutate({ status: "active" })}
                  leftIcon={<RefreshCw className="w-4 h-4 text-green-500" />}
                >
                  Reinstate Account
                </Button>
              )}
              {!isBanned && (
                <Button
                  className="w-full"
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (confirm("Permanently ban this user? This cannot be undone.")) {
                      updateStatus.mutate({ status: "banned" });
                    }
                  }}
                  leftIcon={<Ban className="w-4 h-4" />}
                >
                  Permanently Ban
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column — Verification, profile details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Verification Status */}
          <div className="bg-white rounded-2xl shadow-card p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-500" />
              Verification Status
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Phone Verified", value: user.phone_verified, icon: <Phone className="w-4 h-4" /> },
                { label: "Identity Verified", value: user.identity_verified, icon: <Shield className="w-4 h-4" /> },
                { label: "Profile Approved", value: user.profile_approved, icon: <CheckCircle className="w-4 h-4" /> },
              ].map((item) => (
                <div key={item.label} className={cn(
                  "p-4 rounded-xl border-2 text-center",
                  item.value
                    ? "bg-green-50 border-green-200"
                    : "bg-gray-50 border-gray-200"
                )}>
                  <div className={cn("flex justify-center mb-2", item.value ? "text-green-500" : "text-gray-400")}>
                    {item.value
                      ? <CheckCircle className="w-5 h-5" />
                      : <Clock className="w-5 h-5" />}
                  </div>
                  <p className={cn("text-xs font-semibold", item.value ? "text-green-700" : "text-gray-500")}>
                    {item.label}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {item.value ? "Verified" : "Pending"}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Profile Details */}
          {user.profile && (
            <div className="bg-white rounded-2xl shadow-card p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary-500" />
                Profile Details
              </h3>

              {/* Completion */}
              <div className="mb-5">
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-gray-500">Profile Completion</span>
                  <span className="font-bold text-gray-900">{user.profile.completion_percentage}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-500 rounded-full transition-all"
                    style={{ width: `${user.profile.completion_percentage}%` }}
                  />
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-4">
                {Object.entries(user.profile).map(([key, value]) => {
                  if (!value || typeof value === "boolean") return null;
                  const formattedKey = key.replace(/_/g, " ");
                  return (
                    <div key={key}>
                      <dt className="text-xs text-gray-400 capitalize">{formattedKey}</dt>
                      <dd className="text-sm font-medium text-gray-700 capitalize mt-0.5">
                        {String(value)}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}

          {/* Security Info */}
          <div className="bg-white rounded-2xl shadow-card p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-500" />
              Security & Activity
            </h3>
            <dl className="grid grid-cols-2 gap-4">
              {[
                { label: "Failed Login Attempts", value: user.failed_login_attempts ?? 0 },
                { label: "Account Created", value: formatDate(user.created_at) },
                { label: "Last Active", value: user.last_login_at ? formatDate(user.last_login_at) : "Never" },
                { label: "User ID", value: user.id.slice(0, 8) + "..." },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-gray-400">{item.label}</dt>
                  <dd className="text-sm font-medium text-gray-700 mt-0.5">{String(item.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
