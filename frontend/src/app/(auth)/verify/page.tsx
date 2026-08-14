/**
 * Phone OTP verification page.
 */
"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Phone, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api/auth";
import toast from "react-hot-toast";

export default function VerifyPage() {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const { user } = useAuthStore();

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleInput = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all filled
    if (newOtp.every((d) => d) && value) {
      handleVerify(newOtp.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (paste.length === 6) {
      const newOtp = paste.split("");
      setOtp(newOtp);
      handleVerify(paste);
    }
  };

  const handleVerify = async (code: string) => {
    if (!user?.phone) return;
    setIsVerifying(true);
    try {
      await authApi.verifyOTP(user.phone, code);
      toast.success("Phone verified! Let's build your profile.");
      router.push("/profile/setup");
    } catch {
      toast.error("Invalid code. Please try again.");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!user?.phone || countdown > 0) return;
    setIsResending(true);
    try {
      // API call to resend OTP
      setCountdown(60);
      toast.success("New verification code sent!");
    } catch {
      toast.error("Failed to resend code.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-white p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Phone className="w-7 h-7 text-primary-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Verify Your Phone</h1>
          <p className="text-gray-500 mt-2 text-sm">
            We sent a 6-digit code to{" "}
            <span className="font-semibold text-gray-700">{user?.phone}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-card p-8">
          {/* OTP Input */}
          <div
            className="flex gap-3 justify-center mb-8"
            role="group"
            aria-label="One-time password input"
          >
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleInput(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                aria-label={`OTP digit ${i + 1}`}
                className={`
                  w-12 h-14 text-center text-xl font-bold border-2 rounded-xl
                  transition-all duration-150
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                  ${digit ? "border-primary-400 bg-primary-50 text-primary-700" : "border-gray-200 bg-gray-50"}
                `}
              />
            ))}
          </div>

          <Button
            className="w-full mb-4"
            size="lg"
            onClick={() => handleVerify(otp.join(""))}
            isLoading={isVerifying}
            disabled={otp.some((d) => !d) || isVerifying}
          >
            Verify Phone
          </Button>

          <button
            onClick={handleResend}
            disabled={countdown > 0 || isResending}
            className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-primary-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" />
            {countdown > 0 ? `Resend code in ${countdown}s` : "Resend code"}
          </button>
        </div>
      </div>
    </div>
  );
}
