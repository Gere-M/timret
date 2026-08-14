/**
 * Wizard Step 6 — Lifestyle: smoking, alcohol, diet, hobbies, marital status.
 */
"use client";
import { useState } from "react";
import { RadioGroup } from "@/components/forms/RadioGroup";
import { MultiSelect } from "@/components/forms/MultiSelect";
import { Checkbox } from "@/components/forms/Checkbox";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { useProfileStore } from "@/store/profileStore";
import toast from "react-hot-toast";

const HOBBIES = [
  "Reading", "Cooking", "Music", "Travel", "Sports", "Farming",
  "Art & Drawing", "Prayer / Worship", "Community service", "Business",
  "Technology", "Dancing", "Hiking", "Photography", "Teaching",
  "Gardening", "Handicrafts", "Volunteering", "Football", "Running",
].map((h) => ({ value: h.toLowerCase().replace(/[^a-z0-9]/g, "_"), label: h }));

const DIET_OPTIONS = [
  { value: "anything",    label: "No restrictions", icon: <span>🍽️</span> },
  { value: "vegetarian",  label: "Vegetarian",      icon: <span>🥦</span> },
  { value: "vegan",       label: "Vegan",           icon: <span>🌱</span> },
  { value: "halal",       label: "Halal only",      icon: <span>☪️</span> },
  { value: "fasting",     label: "Observes fasting",icon: <span>✝️</span> },
];

const EXERCISE_OPTIONS = [
  { value: "daily",   label: "Daily" },
  { value: "weekly",  label: "Few times/week" },
  { value: "monthly", label: "Occasionally" },
  { value: "never",   label: "Rarely" },
];

const SOCIAL_OPTIONS = [
  { value: "homebody",  label: "🏠 Homebody",  description: "I prefer staying home" },
  { value: "social",    label: "🎉 Social",     description: "I love being out and meeting people" },
  { value: "balanced",  label: "⚖️ Balanced",   description: "Mix of both depending on mood" },
];

interface Props { onNext: () => void; onPrev: () => void; }

export function WizardStep6Lifestyle({ onNext, onPrev }: Props) {
  const { profile, updateProfile, isSaving, setSaving } = useProfileStore();
  const [smoking, setSmoking]       = useState(profile?.smoking ?? "no");
  const [alcohol, setAlcohol]       = useState(profile?.alcohol ?? "no");
  const [diet, setDiet]             = useState(profile?.diet ?? "anything");
  const [exercise, setExercise]     = useState(profile?.exercise_habit ?? "weekly");
  const [social, setSocial]         = useState(profile?.social_preference ?? "balanced");
  const [hobbies, setHobbies]       = useState<string[]>((profile?.hobbies as string[]) ?? []);
  const [hasChildren, setHasChildren]     = useState<boolean>(!!profile?.has_children);
  const [childrenCount, setChildrenCount] = useState(profile?.number_of_children ?? 0);
  const [maritalStatus, setMaritalStatus] = useState(profile?.marital_status ?? "never_married");

  const handleNext = async () => {
    setSaving(true);
    try {
      const payload = {
        smoking,
        alcohol,
        diet,
        exercise_habit: exercise,
        social_preference: social,
        hobbies,
        has_children: hasChildren,
        number_of_children: hasChildren ? childrenCount : 0,
        marital_status: maritalStatus,
      };
      await apiClient.put("/profiles/me/step/6", payload);
      updateProfile(payload);
      onNext();
    } catch {
      toast.error("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Marital Status */}
      <RadioGroup
        name="marital_status"
        label="Marital Status"
        layout="cards"
        value={maritalStatus}
        onChange={setMaritalStatus}
        options={[
          { value: "never_married", label: "Never Married", icon: <span className="text-xl">💍</span> },
          { value: "divorced",      label: "Divorced",      icon: <span className="text-xl">📋</span> },
          { value: "widowed",       label: "Widowed",       icon: <span className="text-xl">🕊️</span> },
        ]}
      />

      {/* Children */}
      <div>
        <Checkbox
          label="I have children from a previous relationship"
          checked={hasChildren}
          onChange={(e) => setHasChildren(e.target.checked)}
        />
        {hasChildren && (
          <div className="mt-3 ml-8">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              How many children?
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={childrenCount}
              onChange={(e) => setChildrenCount(Number(e.target.value))}
              className="w-20 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        )}
      </div>

      {/* Smoking */}
      <RadioGroup
        name="smoking"
        label="Do you smoke?"
        layout="inline"
        value={smoking}
        onChange={setSmoking}
        options={[
          { value: "no",           label: "🚭 No" },
          { value: "occasionally", label: "💨 Occasionally" },
          { value: "yes",          label: "🚬 Yes" },
        ]}
      />

      {/* Alcohol */}
      <RadioGroup
        name="alcohol"
        label="Do you drink alcohol?"
        layout="inline"
        value={alcohol}
        onChange={setAlcohol}
        options={[
          { value: "no",           label: "🙅 No" },
          { value: "occasionally", label: "🍷 Occasionally" },
          { value: "yes",          label: "🍺 Yes" },
        ]}
      />

      {/* Diet */}
      <RadioGroup
        name="diet"
        label="Dietary Preference"
        layout="cards"
        value={diet}
        onChange={setDiet}
        options={DIET_OPTIONS}
      />

      {/* Exercise */}
      <RadioGroup
        name="exercise"
        label="Exercise Habits"
        layout="inline"
        value={exercise}
        onChange={setExercise}
        options={EXERCISE_OPTIONS}
      />

      {/* Social Preference */}
      <RadioGroup
        name="social"
        label="Social Preference"
        layout="list"
        value={social}
        onChange={setSocial}
        options={SOCIAL_OPTIONS}
      />

      {/* Hobbies */}
      <MultiSelect
        label="Hobbies & Interests"
        options={HOBBIES}
        value={hobbies}
        onChange={setHobbies}
        placeholder="Select your hobbies..."
        maxSelections={10}
        searchable
        helperText="Select up to 10 hobbies that you enjoy"
      />

      {/* Navigation */}
      <div className="flex gap-3 pt-4 border-t border-gray-100">
        <Button type="button" variant="outline" className="flex-1" onClick={onPrev}
          leftIcon={<ChevronLeft className="w-4 h-4" />}>
          Back
        </Button>
        <Button className="flex-1" onClick={handleNext} isLoading={isSaving}
          rightIcon={<ChevronRight className="w-4 h-4" />}>
          Continue
        </Button>
      </div>
    </div>
  );
}
