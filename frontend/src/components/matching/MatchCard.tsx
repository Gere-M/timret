/**
 * Match card component — displays compatibility score and profile preview.
 * Used in the match browsing feed.
 */
"use client";
import { motion } from "framer-motion";
import Image from "next/image";
import { MapPin, GraduationCap, Heart, Star, MessageCircle } from "lucide-react";
import { cn, compatibilityLabel, compatibilityColor, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { MatchCard as MatchCardType } from "@/types";

interface MatchCardProps {
  match: MatchCardType;
  onSendInterest: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  isSendingInterest?: boolean;
  index?: number;
}

export function MatchCard({
  match,
  onSendInterest,
  onViewProfile,
  isSendingInterest,
  index = 0,
}: MatchCardProps) {
  const { profile, compatibility_percentage, match_explanation, compatibility_highlights } = match;
  const colorClass = compatibilityColor(compatibility_percentage);
  const label = compatibilityLabel(compatibility_percentage);

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      whileHover={{ y: -2 }}
      className="bg-white rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden"
      aria-label={`Match: ${profile.display_name}, ${compatibility_percentage}% compatibility`}
    >
      {/* Photo Section */}
      <div className="relative h-52 bg-gradient-to-br from-primary-50 to-secondary-50">
        {profile.profile_photo_url && !profile.photos_blurred ? (
          <Image
            src={profile.profile_photo_url}
            alt={`${profile.display_name}'s profile photo`}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 400px"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-2xl font-bold text-primary-500">
                {getInitials(profile.display_name)}
              </span>
            </div>
            {profile.photos_blurred && (
              <div className="absolute inset-0 backdrop-blur-sm bg-white/20 flex items-end justify-center pb-3">
                <span className="text-xs text-gray-600 bg-white/80 px-2 py-1 rounded-full">
                  🔒 Send interest to see photo
                </span>
              </div>
            )}
          </div>
        )}

        {/* Compatibility Score Badge */}
        <div
          className={cn(
            "absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold",
            colorClass
          )}
          aria-label={`${compatibility_percentage}% match`}
        >
          ✨ {compatibility_percentage}%
        </div>
      </div>

      {/* Content Section */}
      <div className="p-4">
        {/* Name & Basic Info */}
        <div className="mb-3">
          <h3 className="font-bold text-gray-900 text-lg leading-tight">
            {profile.display_name}
            {profile.age && (
              <span className="text-gray-400 font-normal ml-1 text-base">
                , {profile.age}
              </span>
            )}
          </h3>

          <div className="flex flex-wrap gap-2 mt-1.5">
            {profile.city && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="w-3 h-3" aria-hidden="true" />
                {profile.city}
              </span>
            )}
            {profile.education_level && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <GraduationCap className="w-3 h-3" aria-hidden="true" />
                {profile.education_level.replace("_", " ")}
              </span>
            )}
          </div>
        </div>

        {/* Match Explanation */}
        {match_explanation && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2 leading-relaxed">
            {match_explanation}
          </p>
        )}

        {/* Compatibility Highlights */}
        {compatibility_highlights.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4" aria-label="Compatibility highlights">
            {compatibility_highlights.slice(0, 3).map((highlight, i) => (
              <span
                key={i}
                className="text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full"
              >
                {highlight}
              </span>
            ))}
          </div>
        )}

        {/* Match Quality Label */}
        <div className={cn("text-xs font-semibold px-2 py-1 rounded-lg inline-block mb-4", colorClass)}>
          {label}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onViewProfile(profile.user_id)}
            leftIcon={<Star className="w-3.5 h-3.5" />}
          >
            View
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={() => onSendInterest(profile.user_id)}
            isLoading={isSendingInterest}
            leftIcon={<Heart className="w-3.5 h-3.5" />}
            aria-label={`Send interest to ${profile.display_name}`}
          >
            Interest
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
