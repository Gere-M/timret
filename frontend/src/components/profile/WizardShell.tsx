/**
 * WizardShell — shared wrapper for all wizard steps.
 * Handles progress bar, step title, step indicator, and prev/next nav logic.
 */
"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProfileStore } from "@/store/profileStore";

export const WIZARD_STEPS = [
  { id: 1, title: "Basic Info",      description: "Who are you?",              emoji: "👤" },
  { id: 2, title: "Photos",          description: "Your appearance",           emoji: "📸" },
  { id: 3, title: "Faith & Culture", description: "Your background",           emoji: "⛪" },
  { id: 4, title: "Family",          description: "Your family life",          emoji: "👨‍👩‍👧" },
  { id: 5, title: "Education",       description: "Career & studies",          emoji: "🎓" },
  { id: 6, title: "Lifestyle",       description: "How you live",              emoji: "🌿" },
  { id: 7, title: "Values",          description: "What matters to you",       emoji: "❤️" },
  { id: 8, title: "Partner",         description: "Who you're looking for",    emoji: "💑" },
];

interface WizardShellProps {
  children: React.ReactNode;
  direction?: number;
}

export function WizardShell({ children, direction = 1 }: WizardShellProps) {
  const { currentStep } = useProfileStore();
  const step = WIZARD_STEPS[currentStep - 1];
  const progressPct = ((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-8 h-8 bg-primary-500 rounded-xl flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-900">Timret</span>
          <span className="text-primary-500 font-ethiopic">ጥምርት</span>
        </div>

        {/* Progress header */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-700">
              Step {currentStep} of {WIZARD_STEPS.length}
            </span>
            <span className="text-sm text-gray-400">{Math.round(progressPct)}% complete</span>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary-500 rounded-full"
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>

          {/* Step pill indicators */}
          <div className="flex justify-between mt-3 px-0.5">
            {WIZARD_STEPS.map((s) => (
              <div
                key={s.id}
                title={s.title}
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
                  "transition-all duration-300",
                  s.id < currentStep
                    ? "bg-primary-500 text-white shadow-sm"
                    : s.id === currentStep
                    ? "bg-white border-2 border-primary-500 text-primary-600 shadow"
                    : "bg-gray-100 text-gray-400"
                )}
              >
                {s.id < currentStep ? <Check className="w-3.5 h-3.5" /> : s.id}
              </div>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-card overflow-hidden">
          {/* Step header */}
          <div className="px-8 pt-8 pb-4 border-b border-gray-50">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{step.emoji}</span>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{step.title}</h2>
                <p className="text-sm text-gray-500">{step.description}</p>
              </div>
            </div>
          </div>

          {/* Animated step content */}
          <div className="px-8 py-6">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentStep}
                custom={direction}
                initial={{ opacity: 0, x: direction * 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -30 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
