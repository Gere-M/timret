/**
 * Wizard Step 4 — Family background: type, siblings, involvement.
 */
"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { RadioGroup } from "@/components/forms/RadioGroup";
import { Select } from "@/components/forms/Select";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { useProfileStore } from "@/store/profileStore";
import toast from "react-hot-toast";

const step4Schema = z.object({
  family_type: z.string().optional(),
  number_of_siblings: z.number().min(0).max(20).optional(),
  birth_order: z.string().optional(),
  family_involvement: z.string().optional(),
  lives_with_family: z.boolean().optional(),
  father_occupation: z.string().max(100).optional(),
  mother_occupation: z.string().max(100).optional(),
});

type Step4Data = z.infer<typeof step4Schema>;

const BIRTH_ORDER_OPTIONS = [
  { value: "first",  label: "👶 First Born" },
  { value: "middle", label: "🧒 Middle Child" },
  { value: "last",   label: "🧒 Last Born" },
  { value: "only",   label: "⭐ Only Child" },
];

const INVOLVEMENT_OPTIONS = [
  {
    value: "full_control",
    label: "Full Family Decision",
    description: "My family will make the final decision together with me.",
  },
  {
    value: "advisory",
    label: "Family Advisory",
    description: "My family's opinion is very important and I will consult them.",
  },
  {
    value: "informed",
    label: "Family Informed",
    description: "I will inform my family but make my own decision.",
  },
  {
    value: "independent",
    label: "Independent",
    description: "This is my personal decision — I decide alone.",
  },
];

interface Props { onNext: () => void; onPrev: () => void; }

export function WizardStep4Family({ onNext, onPrev }: Props) {
  const { profile, updateProfile, isSaving, setSaving } = useProfileStore();
  const [familyType, setFamilyType] = useState(profile?.family_type ?? "");
  const [siblings, setSiblings] = useState<number>(profile?.number_of_siblings ?? 2);
  const [birthOrder, setBirthOrder] = useState(profile?.birth_order ?? "");
  const [involvement, setInvolvement] = useState(profile?.family_involvement ?? "");
  const [livesWithFamily, setLivesWithFamily] = useState<boolean | undefined>(
    profile?.lives_with_family as boolean | undefined
  );
  const [fatherOcc, setFatherOcc] = useState(profile?.father_occupation ?? "");
  const [motherOcc, setMotherOcc] = useState(profile?.mother_occupation ?? "");

  const handleNext = async () => {
    setSaving(true);
    try {
      const payload: Step4Data = {
        family_type: familyType || undefined,
        number_of_siblings: siblings,
        birth_order: birthOrder || undefined,
        family_involvement: involvement || undefined,
        lives_with_family: livesWithFamily,
        father_occupation: fatherOcc || undefined,
        mother_occupation: motherOcc || undefined,
      };
      await apiClient.put("/profiles/me/step/4", payload);
      updateProfile(payload as Record<string, unknown>);
      onNext();
    } catch {
      toast.error("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Family Type */}
      <RadioGroup
        name="family_type"
        label="Family Type"
        layout="cards"
        value={familyType}
        onChange={setFamilyType}
        options={[
          { value: "nuclear",     label: "Nuclear",    icon: <span className="text-xl">👨‍👩‍👧‍👦</span>, description: "Parents + children" },
          { value: "extended",    label: "Extended",   icon: <span className="text-xl">🏘️</span>,  description: "Multiple generations" },
          { value: "single_parent", label: "Single Parent", icon: <span className="text-xl">👩‍👧</span>, description: "One parent household" },
        ]}
      />

      {/* Siblings */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Number of Siblings
          <span className="ml-2 text-primary-600 font-bold">{siblings}</span>
        </label>
        <input
          type="range"
          min={0}
          max={15}
          value={siblings}
          onChange={(e) => setSiblings(Number(e.target.value))}
          className="w-full accent-primary-500"
          aria-label="Number of siblings"
          aria-valuenow={siblings}
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>0 — Only child</span>
          <span>15+</span>
        </div>
      </div>

      {/* Birth Order */}
      <RadioGroup
        name="birth_order"
        label="Birth Order"
        layout="inline"
        value={birthOrder}
        onChange={setBirthOrder}
        options={BIRTH_ORDER_OPTIONS}
      />

      {/* Lives With Family */}
      <RadioGroup
        name="lives_with_family"
        label="Do you currently live with your family?"
        layout="inline"
        value={livesWithFamily === undefined ? "" : livesWithFamily ? "yes" : "no"}
        onChange={(v) => setLivesWithFamily(v === "yes")}
        options={[
          { value: "yes", label: "Yes, I do" },
          { value: "no",  label: "No, I live independently" },
        ]}
      />

      {/* Parents' Occupations */}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Father's Occupation"
          placeholder="e.g. Farmer, Teacher..."
          value={fatherOcc}
          onChange={(e) => setFatherOcc(e.target.value)}
          maxLength={100}
        />
        <Input
          label="Mother's Occupation"
          placeholder="e.g. Merchant, Nurse..."
          value={motherOcc}
          onChange={(e) => setMotherOcc(e.target.value)}
          maxLength={100}
        />
      </div>

      {/* Family Involvement */}
      <RadioGroup
        name="family_involvement"
        label="How involved is your family in your marriage decision?"
        layout="list"
        value={involvement}
        onChange={setInvolvement}
        options={INVOLVEMENT_OPTIONS}
        helperText="This helps match you with someone whose family expectations are compatible."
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
