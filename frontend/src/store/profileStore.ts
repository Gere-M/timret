/**
 * Profile wizard state management.
 * Tracks current step and all form data across the 8-step wizard.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Profile, PartnerRequirements } from "@/types";

interface ProfileStore {
  profile: Partial<Profile> | null;
  requirements: Partial<PartnerRequirements> | null;
  currentStep: number;
  isSaving: boolean;
  setProfile: (profile: Partial<Profile>) => void;
  updateProfile: (updates: Partial<Profile>) => void;
  setRequirements: (req: Partial<PartnerRequirements>) => void;
  setCurrentStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setSaving: (saving: boolean) => void;
  reset: () => void;
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set, get) => ({
      profile: null,
      requirements: null,
      currentStep: 1,
      isSaving: false,

      setProfile: (profile) => set({ profile }),
      updateProfile: (updates) =>
        set({ profile: { ...get().profile, ...updates } }),
      setRequirements: (req) =>
        set({ requirements: { ...get().requirements, ...req } }),
      setCurrentStep: (step) => set({ currentStep: step }),
      nextStep: () => set({ currentStep: Math.min(get().currentStep + 1, 8) }),
      prevStep: () => set({ currentStep: Math.max(get().currentStep - 1, 1) }),
      setSaving: (isSaving) => set({ isSaving }),
      reset: () =>
        set({ profile: null, requirements: null, currentStep: 1, isSaving: false }),
    }),
    {
      name: "timret-profile-wizard",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? localStorage : ({} as Storage)
      ),
    }
  )
);
