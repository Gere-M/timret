/**
 * Profile page — view and edit personal profile.
 */
"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { User, Edit, CheckCircle, Clock, Camera } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/store/authStore";
import type { Profile } from "@/types";

const BACKEND = process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "http://localhost:8000";

function photoUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${BACKEND}${url}`;
}

export default function ProfilePage() {
  const { user } = useAuthStore();

  const { data: profile, isLoading } = useQuery<Profile>({
    queryKey: ["profile", "me"],
    queryFn: async () => {
      const res = await apiClient.get("/profiles/me");
      return res.data;
    },
  });

  const completionColor =
    (profile?.completion_percentage || 0) >= 80
      ? "bg-green-500"
      : (profile?.completion_percentage || 0) >= 50
      ? "bg-amber-400"
      : "bg-red-400";

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="section-heading flex items-center gap-2">
              <User className="w-6 h-6 text-primary-500" />
              My Profile
            </h1>
            <p className="section-subheading">Manage your profile information</p>
          </div>
          <Link href="/profile/setup">
            <Button variant="outline" size="sm" leftIcon={<Edit className="w-4 h-4" />}>
              Edit Profile
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-32 animate-pulse" />
            ))}
          </div>
        ) : profile ? (
          <div className="space-y-4">
            {/* Profile Header Card */}
            <div className="bg-white rounded-2xl shadow-card p-6">
              <div className="flex items-start gap-4">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-primary-100 flex items-center justify-center overflow-hidden">
                    {photoUrl(profile.profile_photo_url) ? (
                      <img src={photoUrl(profile.profile_photo_url)!} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10 text-primary-400" />
                    )}
                  </div>
                  <Link href="/profile/photos" className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-500 rounded-full flex items-center justify-center shadow-md">
                    <Camera className="w-3.5 h-3.5 text-white" />
                  </Link>
                </div>

                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900">
                    {profile.first_name} {profile.last_name}
                    {profile.age && <span className="text-gray-400 font-normal ml-1">, {profile.age}</span>}
                  </h2>
                  <p className="text-gray-500 text-sm">
                    {[profile.city, profile.region].filter(Boolean).join(", ")}
                  </p>

                  {/* Verification badges */}
                  <div className="flex gap-2 mt-2">
                    {user?.phone_verified && (
                      <span className="badge-success flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Phone Verified
                      </span>
                    )}
                    {user?.identity_verified && (
                      <span className="badge-success flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> ID Verified
                      </span>
                    )}
                    {!user?.profile_approved && (
                      <span className="badge-warning flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Pending Approval
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Completion bar */}
              <div className="mt-5">
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-gray-700">Profile Completion</span>
                  <span className={`font-bold ${profile.completion_percentage >= 80 ? "text-green-600" : "text-amber-500"}`}>
                    {profile.completion_percentage}%
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${completionColor} rounded-full transition-all duration-500`}
                    style={{ width: `${profile.completion_percentage}%` }}
                  />
                </div>
                {profile.completion_percentage < 80 && (
                  <p className="text-xs text-gray-400 mt-1.5">
                    Complete your profile to receive more matches
                  </p>
                )}
              </div>
            </div>

            {/* Profile Details */}
            {[
              {
                title: "Faith & Culture",
                fields: [
                  { label: "Religion", value: profile.religion?.replace("_", " ") },
                  { label: "Practice", value: profile.religious_practice?.replace("_", " ") },
                  { label: "Ethnic Group", value: profile.ethnic_group },
                ],
              },
              {
                title: "Education & Career",
                fields: [
                  { label: "Education", value: profile.education_level?.replace("_", " ") },
                  { label: "Profession", value: profile.profession },
                  { label: "Employment", value: profile.employment_status?.replace("_", " ") },
                ],
              },
              {
                title: "About Me",
                fields: [
                  { label: "Bio", value: profile.bio },
                  { label: "Relationship Goal", value: profile.relationship_goal?.replace("_", " ") },
                  { label: "Values", value: profile.core_values?.slice(0, 5).join(", ") },
                ],
              },
            ].map((section) => (
              <div key={section.title} className="bg-white rounded-2xl shadow-card p-6">
                <h3 className="font-bold text-gray-900 mb-4">{section.title}</h3>
                <dl className="space-y-3">
                  {section.fields.map((field) => field.value && (
                    <div key={field.label} className="flex gap-3">
                      <dt className="text-sm text-gray-400 w-28 flex-shrink-0">{field.label}</dt>
                      <dd className="text-sm text-gray-700 capitalize flex-1">{field.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl shadow-card">
            <div className="text-5xl mb-4">👤</div>
            <h3 className="font-bold text-gray-900 mb-2">No Profile Yet</h3>
            <p className="text-gray-500 mb-6">Complete your profile to start receiving matches.</p>
            <Link href="/profile/setup">
              <Button>Build My Profile</Button>
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
