/**
 * Admin Users List — paginated, searchable, filterable user management.
 */
"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users, Search, Filter, MoreVertical,
  CheckCircle, XCircle, AlertTriangle, Clock,
  ChevronLeft, ChevronRight, Eye, Ban, ShieldCheck,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn, timeAgo } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import toast from "react-hot-toast";
import Link from "next/link";

type UserStatus = "pending_verification" | "active" | "suspended" | "banned" | "deactivated";
type UserRole = "user" | "admin" | "moderator" | "matchmaker";

interface AdminUser {
  id: string;
  phone: string;
  email?: string;
  role: UserRole;
  status: UserStatus;
  subscription_tier: string;
  phone_verified: boolean;
  identity_verified: boolean;
  profile_approved: boolean;
  created_at: string;
  last_login_at?: string;
  profile?: {
    first_name?: string;
    last_name?: string;
    completion_percentage: number;
    is_complete: boolean;
  };
}

const STATUS_CONFIG: Record<UserStatus, { label: string; color: string; icon: React.ReactNode }> = {
  active: { label: "Active", color: "text-green-700 bg-green-50 border-green-200", icon: <CheckCircle className="w-3 h-3" /> },
  pending_verification: { label: "Pending", color: "text-amber-700 bg-amber-50 border-amber-200", icon: <Clock className="w-3 h-3" /> },
  suspended: { label: "Suspended", color: "text-orange-700 bg-orange-50 border-orange-200", icon: <AlertTriangle className="w-3 h-3" /> },
  banned: { label: "Banned", color: "text-red-700 bg-red-50 border-red-200", icon: <XCircle className="w-3 h-3" /> },
  deactivated: { label: "Deactivated", color: "text-gray-600 bg-gray-50 border-gray-200", icon: <XCircle className="w-3 h-3" /> },
};

const PAGE_SIZE = 20;

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", page, search, statusFilter, roleFilter],
    queryFn: async () => {
      const res = await apiClient.get("/admin/users", {
        params: {
          page,
          page_size: PAGE_SIZE,
          status: statusFilter || undefined,
          role: roleFilter || undefined,
          search: search || undefined,
        },
      });
      return res.data as { users: AdminUser[]; total: number };
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ userId, status, reason }: { userId: string; status: string; reason?: string }) => {
      await apiClient.patch(`/admin/users/${userId}/status`, null, {
        params: { new_status: status, reason },
      });
    },
    onSuccess: (_, { status }) => {
      toast.success(`User status updated to ${status}`);
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setActionMenuId(null);
    },
    onError: () => toast.error("Failed to update user status"),
  });

  const approveProfile = useMutation({
    mutationFn: async (userId: string) => {
      await apiClient.post(`/admin/users/${userId}/approve-profile`);
    },
    onSuccess: () => {
      toast.success("Profile approved");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setActionMenuId(null);
    },
  });

  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-heading flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-500" />
            User Management
          </h1>
          <p className="section-subheading">
            {total.toLocaleString()} total users
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-card p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by phone or email..."
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
            aria-label="Filter by role"
          >
            <option value="">All Roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
            <option value="moderator">Moderator</option>
            <option value="matchmaker">Matchmaker</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="grid" aria-label="Users table">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">User</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Verification</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Profile</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Joined</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Last Login</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-50">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">
                    No users found
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const statusCfg = STATUS_CONFIG[user.status];
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                    >
                      {/* User */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-xs font-bold text-primary-600 flex-shrink-0">
                            {user.profile?.first_name?.[0] || user.phone.slice(-2)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {user.profile?.first_name
                                ? `${user.profile.first_name} ${user.profile.last_name}`
                                : "—"}
                            </p>
                            <p className="text-xs text-gray-400">{user.phone}</p>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", statusCfg.color)}>
                          {statusCfg.icon}
                          {statusCfg.label}
                        </span>
                      </td>

                      {/* Verification */}
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <span title="Phone" className={cn("w-2 h-2 rounded-full", user.phone_verified ? "bg-green-400" : "bg-gray-200")} />
                          <span title="Identity" className={cn("w-2 h-2 rounded-full", user.identity_verified ? "bg-green-400" : "bg-gray-200")} />
                          <span title="Profile approved" className={cn("w-2 h-2 rounded-full", user.profile_approved ? "bg-green-400" : "bg-gray-200")} />
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {[user.phone_verified && "Phone", user.identity_verified && "ID", user.profile_approved && "Profile"]
                            .filter(Boolean).join(" · ") || "None"}
                        </p>
                      </td>

                      {/* Profile completion */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-400 rounded-full"
                              style={{ width: `${user.profile?.completion_percentage ?? 0}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500">
                            {user.profile?.completion_percentage ?? 0}%
                          </span>
                        </div>
                      </td>

                      {/* Joined */}
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {timeAgo(user.created_at)}
                      </td>

                      {/* Last login */}
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {user.last_login_at ? timeAgo(user.last_login_at) : "Never"}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right relative">
                        <button
                          onClick={() => setActionMenuId(actionMenuId === user.id ? null : user.id)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                          aria-label={`Actions for ${user.phone}`}
                          aria-expanded={actionMenuId === user.id}
                        >
                          <MoreVertical className="w-4 h-4 text-gray-500" />
                        </button>

                        {actionMenuId === user.id && (
                          <div className="absolute right-4 top-10 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 min-w-[180px]">
                            <Link
                              href={`/admin/users/${user.id}`}
                              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                              onClick={() => setActionMenuId(null)}
                            >
                              <Eye className="w-4 h-4" />
                              View Details
                            </Link>

                            {!user.profile_approved && (
                              <button
                                onClick={() => approveProfile.mutate(user.id)}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-green-600 hover:bg-green-50"
                              >
                                <ShieldCheck className="w-4 h-4" />
                                Approve Profile
                              </button>
                            )}

                            {user.status === "active" && (
                              <button
                                onClick={() => updateStatus.mutate({ userId: user.id, status: "suspended" })}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-orange-600 hover:bg-orange-50"
                              >
                                <AlertTriangle className="w-4 h-4" />
                                Suspend
                              </button>
                            )}

                            {user.status === "suspended" && (
                              <button
                                onClick={() => updateStatus.mutate({ userId: user.id, status: "active" })}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-green-600 hover:bg-green-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                                Reinstate
                              </button>
                            )}

                            {user.status !== "banned" && (
                              <button
                                onClick={() => {
                                  if (confirm("Permanently ban this user?")) {
                                    updateStatus.mutate({ userId: user.id, status: "banned" });
                                  }
                                }}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                              >
                                <Ban className="w-4 h-4" />
                                Ban User
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Prev
              </Button>
              <span className="text-sm font-medium text-gray-700">
                {page} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Close action menu on outside click */}
      {actionMenuId && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setActionMenuId(null)}
          aria-hidden="true"
        />
      )}
    </DashboardLayout>
  );
}
