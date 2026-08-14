/**
 * Settings page — account, notifications, privacy, subscription, danger zone.
 */
"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Settings, Bell, Shield, CreditCard, Trash2,
  Lock, Eye, EyeOff, ChevronRight, LogOut,
  Globe, Moon, AlertTriangle, CheckCircle,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@/components/forms/Checkbox";
import { Select } from "@/components/forms/Select";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/authStore";
import { apiClient } from "@/lib/api/client";
import toast from "react-hot-toast";

// ─── Password change schema ───────────────────────────────────────────────────
const passwordSchema = z.object({
  current_password: z.string().min(1, "Current password required"),
  new_password: z.string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "One uppercase letter")
    .regex(/[a-z]/, "One lowercase letter")
    .regex(/\d/, "One number"),
  confirm_password: z.string(),
}).refine((d) => d.new_password === d.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
});

type PasswordForm = z.infer<typeof passwordSchema>;

// ─── Section wrapper ──────────────────────────────────────────────────────────
function SettingsSection({
  icon, title, description, children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl shadow-card p-6">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-9 h-9 bg-gray-50 rounded-xl flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        <div>
          <h2 className="font-bold text-gray-900">{title}</h2>
          {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

// ─── Toggle row ───────────────────────────────────────────────────────────────
function ToggleRow({
  label, description, checked, onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
      <div>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
          checked ? "bg-primary-500" : "bg-gray-200"
        )}
      >
        <span className={cn(
          "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200",
          checked && "translate-x-5"
        )} />
        <span className="sr-only">{label}</span>
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { logout } = useAuth();
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw]         = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [isDeleting, setIsDeleting]       = useState(false);
  const [language, setLanguage]           = useState("en");

  // Notification preferences
  const [notifPrefs, setNotifPrefs] = useState({
    new_matches:      true,
    new_interests:    true,
    messages:         true,
    interest_replies: true,
    tips:             false,
    newsletter:       false,
  });

  // Privacy preferences
  const [privacyPrefs, setPrivacyPrefs] = useState({
    show_online_status: true,
    show_last_active:   true,
    allow_profile_view: true,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  const newPwValue = watch("new_password", "");

  const onPasswordSubmit = async (data: PasswordForm) => {
    try {
      await apiClient.post("/auth/change-password", {
        current_password: data.current_password,
        new_password: data.new_password,
      });
      toast.success("Password changed. Please sign in again.");
      reset();
      await logout();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })
        .response?.data?.detail ?? "Failed to change password.";
      toast.error(msg);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") return;
    setIsDeleting(true);
    try {
      await apiClient.delete("/users/me");
      toast.success("Account deleted. We're sorry to see you go.");
      await logout();
    } catch {
      toast.error("Failed to delete account. Please contact support.");
    } finally {
      setIsDeleting(false);
    }
  };

  const saveNotifPrefs = async () => {
    try {
      await apiClient.patch("/users/me/notification-preferences", notifPrefs);
      toast.success("Notification preferences saved");
    } catch {
      toast.error("Failed to save preferences");
    }
  };

  const savePrivacyPrefs = async () => {
    try {
      await apiClient.patch("/users/me/privacy-preferences", privacyPrefs);
      toast.success("Privacy preferences saved");
    } catch {
      toast.error("Failed to save preferences");
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="section-heading flex items-center gap-2">
            <Settings className="w-6 h-6 text-gray-500" />
            Settings
          </h1>
          <p className="section-subheading">Manage your account, privacy, and preferences</p>
        </div>

        {/* Account Info */}
        <SettingsSection
          icon={<Shield className="w-5 h-5 text-blue-500" />}
          title="Account Information"
          description="Your account details and verification status"
        >
          <div className="space-y-3">
            {[
              { label: "Phone", value: user?.phone },
              { label: "Email", value: user?.email ?? "Not set" },
              { label: "Account Status", value: user?.status?.replace("_", " ") },
              { label: "Subscription", value: user?.subscription_tier },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                <span className="text-sm text-gray-500">{row.label}</span>
                <span className="text-sm font-medium text-gray-800 capitalize">{row.value}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1">
              <div className="flex gap-2">
                {user?.phone_verified && (
                  <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-medium">
                    <CheckCircle className="w-3 h-3" /> Phone verified
                  </span>
                )}
                {user?.identity_verified && (
                  <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-medium">
                    <CheckCircle className="w-3 h-3" /> ID verified
                  </span>
                )}
              </div>
            </div>
          </div>
        </SettingsSection>

        {/* Language */}
        <SettingsSection
          icon={<Globe className="w-5 h-5 text-indigo-500" />}
          title="Language & Region"
        >
          <Select
            label="Display Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={[
              { value: "en",  label: "English" },
              { value: "ti",  label: "Tigrinya — ትግርኛ" },
              { value: "am",  label: "Amharic — አማርኛ" },
            ]}
          />
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection
          icon={<Bell className="w-5 h-5 text-amber-500" />}
          title="Notification Preferences"
          description="Choose what you want to be notified about"
        >
          <div className="space-y-0">
            {(Object.entries(notifPrefs) as [keyof typeof notifPrefs, boolean][]).map(([key, val]) => (
              <ToggleRow
                key={key}
                label={key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
                description={
                  key === "new_matches"   ? "When AI computes new matches for you" :
                  key === "new_interests" ? "When someone sends you interest" :
                  key === "messages"      ? "When you receive a new message" :
                  key === "tips"          ? "Profile improvement and platform tips" :
                  undefined
                }
                checked={val}
                onChange={(v) => setNotifPrefs((p) => ({ ...p, [key]: v }))}
              />
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-4" onClick={saveNotifPrefs}>
            Save Preferences
          </Button>
        </SettingsSection>

        {/* Privacy */}
        <SettingsSection
          icon={<Eye className="w-5 h-5 text-purple-500" />}
          title="Privacy Settings"
          description="Control what others can see about you"
        >
          <div className="space-y-0">
            <ToggleRow
              label="Show online status"
              description="Let others see when you're active on the platform"
              checked={privacyPrefs.show_online_status}
              onChange={(v) => setPrivacyPrefs((p) => ({ ...p, show_online_status: v }))}
            />
            <ToggleRow
              label="Show last active time"
              description="Display when you were last seen to matches"
              checked={privacyPrefs.show_last_active}
              onChange={(v) => setPrivacyPrefs((p) => ({ ...p, show_last_active: v }))}
            />
            <ToggleRow
              label="Allow profile browsing"
              description="Let approved members find your profile in match recommendations"
              checked={privacyPrefs.allow_profile_view}
              onChange={(v) => setPrivacyPrefs((p) => ({ ...p, allow_profile_view: v }))}
            />
          </div>
          <Button variant="outline" size="sm" className="mt-4" onClick={savePrivacyPrefs}>
            Save Privacy Settings
          </Button>
        </SettingsSection>

        {/* Change Password */}
        <SettingsSection
          icon={<Lock className="w-5 h-5 text-gray-500" />}
          title="Change Password"
          description="Use a strong, unique password to keep your account safe"
        >
          <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-4" noValidate>
            <Input
              {...register("current_password")}
              type={showCurrentPw ? "text" : "password"}
              label="Current Password"
              placeholder="Enter current password"
              error={errors.current_password?.message}
              required
              autoComplete="current-password"
              rightIcon={
                <button type="button" onClick={() => setShowCurrentPw((v) => !v)}
                  aria-label={showCurrentPw ? "Hide" : "Show"}>
                  {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
            <Input
              {...register("new_password")}
              type={showNewPw ? "text" : "password"}
              label="New Password"
              placeholder="At least 8 characters"
              error={errors.new_password?.message}
              required
              autoComplete="new-password"
              rightIcon={
                <button type="button" onClick={() => setShowNewPw((v) => !v)}
                  aria-label={showNewPw ? "Hide" : "Show"}>
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            {/* Password strength */}
            {newPwValue && (
              <div className="grid grid-cols-2 gap-1">
                {[
                  { test: newPwValue.length >= 8,  label: "8+ characters" },
                  { test: /[A-Z]/.test(newPwValue), label: "Uppercase letter" },
                  { test: /[a-z]/.test(newPwValue), label: "Lowercase letter" },
                  { test: /\d/.test(newPwValue),    label: "Number" },
                ].map((req) => (
                  <div key={req.label} className={cn(
                    "flex items-center gap-1 text-xs",
                    req.test ? "text-green-500" : "text-gray-400"
                  )}>
                    <CheckCircle className="w-3 h-3 flex-shrink-0" />
                    {req.label}
                  </div>
                ))}
              </div>
            )}

            <Input
              {...register("confirm_password")}
              type="password"
              label="Confirm New Password"
              placeholder="Re-enter new password"
              error={errors.confirm_password?.message}
              required
              autoComplete="new-password"
            />

            <Button type="submit" variant="outline" size="sm" isLoading={isSubmitting}>
              Update Password
            </Button>
          </form>
        </SettingsSection>

        {/* Subscription */}
        <SettingsSection
          icon={<CreditCard className="w-5 h-5 text-green-500" />}
          title="Subscription"
          description="Manage your plan and billing"
        >
          <div className={cn(
            "flex items-center justify-between p-4 rounded-xl border-2 mb-4",
            user?.subscription_tier === "free"
              ? "border-gray-200 bg-gray-50"
              : "border-primary-200 bg-primary-50"
          )}>
            <div>
              <p className="font-bold text-gray-900 capitalize">{user?.subscription_tier} Plan</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {user?.subscription_tier === "free"
                  ? "5 matches per day, limited features"
                  : "Unlimited matches, all features unlocked"}
              </p>
            </div>
            {user?.subscription_tier === "free" && (
              <Button size="sm" rightIcon={<ChevronRight className="w-4 h-4" />}>
                Upgrade
              </Button>
            )}
          </div>

          {user?.subscription_tier === "free" && (
            <div className="grid grid-cols-1 gap-3">
              {[
                { name: "Premium", price: "200 ETB/month", features: "50 matches/day · Priority placement · Video calls", tier: "premium" },
                { name: "Diaspora", price: "$15/month", features: "All premium · International matching · USD billing", tier: "diaspora" },
              ].map((plan) => (
                <div key={plan.tier} className="border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{plan.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{plan.features}</p>
                    <p className="text-sm font-bold text-primary-600 mt-1">{plan.price}</p>
                  </div>
                  <Button size="sm" variant="outline">Choose</Button>
                </div>
              ))}
            </div>
          )}
        </SettingsSection>

        {/* Sign Out */}
        <div className="bg-white rounded-2xl shadow-card p-6">
          <Button
            variant="ghost"
            className="w-full text-gray-600 hover:text-red-600 hover:bg-red-50 justify-start gap-3"
            onClick={logout}
            leftIcon={<LogOut className="w-5 h-5" />}
          >
            Sign Out of Timret
          </Button>
        </div>

        {/* Danger Zone */}
        <SettingsSection
          icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
          title="Danger Zone"
          description="Permanent and irreversible actions"
        >
          <div className="border border-red-200 rounded-xl p-5 bg-red-50">
            <p className="text-sm font-semibold text-red-800 mb-1">Delete Account</p>
            <p className="text-xs text-red-600 mb-4 leading-relaxed">
              This will permanently delete your account, profile, photos, matches, and all
              conversations. This cannot be undone.
            </p>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              className="mb-3 font-mono"
              aria-label="Type DELETE to confirm account deletion"
            />
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteAccount}
              isLoading={isDeleting}
              disabled={deleteConfirm !== "DELETE"}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              Permanently Delete My Account
            </Button>
          </div>
        </SettingsSection>
      </div>
    </DashboardLayout>
  );
}
