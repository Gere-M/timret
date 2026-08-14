/**
 * Privacy Policy page — data handling for Timret platform.
 */
import Link from "next/link";
import { Heart, Shield } from "lucide-react";

const sections = [
  {
    title: "1. Information We Collect",
    content: [
      "Account information: phone number, email address, and password (stored as a one-way hash — never in plain text).",
      "Profile information: name, date of birth, photos, education, occupation, religion, lifestyle details, and partner preferences that you voluntarily provide.",
      "Verification documents: government-issued ID and selfie photos submitted for identity verification. These are stored securely and deleted 90 days after review.",
      "Usage data: pages visited, features used, match interactions, and session duration — used to improve the platform.",
      "Device information: IP address, browser type, and operating system for security and fraud prevention.",
      "Communications: messages exchanged within the platform are stored encrypted and used solely to provide the messaging service.",
    ],
  },
  {
    title: "2. How We Use Your Information",
    content: [
      "To create and maintain your account and provide the matchmaking service.",
      "To compute compatibility scores using our AI matching engine — your profile data is processed locally and never sold to third parties.",
      "To verify your identity and prevent fake profiles and fraud.",
      "To send notifications about matches, messages, and platform updates.",
      "To improve our matching algorithm using anonymised, aggregated data.",
      "To comply with applicable Ethiopian and international laws.",
    ],
  },
  {
    title: "3. Information Sharing",
    content: [
      "We do not sell your personal data to any third party.",
      "Profile information is shared only with other verified members on the platform, subject to your privacy settings.",
      "Blurred photos: your photos are blurred to all users until mutual interest is established, unless you opt for public photos.",
      "Verification documents are seen only by our moderation team and are never shared with other users.",
      "We may share data with law enforcement if legally required to do so.",
      "Anonymous aggregated statistics may be shared publicly (e.g., 'over 500 members in Tigray').",
    ],
  },
  {
    title: "4. Data Security",
    content: [
      "All data is transmitted over HTTPS (TLS 1.3) — never over unencrypted connections.",
      "Passwords are hashed using bcrypt with a work factor of 12 — your password cannot be recovered even by our team.",
      "Messages are encrypted at rest using AES-256.",
      "Access to production systems is restricted to authorised personnel with two-factor authentication.",
      "We conduct regular security audits and penetration tests.",
      "Verification documents are stored in encrypted, isolated storage separate from general application data.",
    ],
  },
  {
    title: "5. Your Rights",
    content: [
      "Access: you may request a copy of all personal data we hold about you.",
      "Correction: you may update any inaccurate information in your profile at any time.",
      "Deletion: you may delete your account and all associated data at any time from Settings → Delete Account.",
      "Portability: you may request your profile data in a machine-readable format.",
      "Opt-out: you may opt out of non-essential notifications at any time in Settings.",
      "Complaints: if you believe your data rights have been violated, you may contact us at privacy@timret.com.",
    ],
  },
  {
    title: "6. Data Retention",
    content: [
      "Active account data is retained as long as your account is active.",
      "If you delete your account, your personal data is permanently deleted within 30 days.",
      "Anonymised, aggregated analytics data may be retained indefinitely.",
      "Verification documents are deleted 90 days after the verification decision.",
      "Message content is deleted when both parties leave the conversation or after 2 years of inactivity.",
    ],
  },
  {
    title: "7. Children's Privacy",
    content: [
      "Timret is strictly for adults aged 18 and over.",
      "We do not knowingly collect data from anyone under 18.",
      "If we discover a user is under 18, their account and all associated data will be immediately deleted.",
      "Age verification is part of our identity verification process.",
    ],
  },
  {
    title: "8. Contact Us",
    content: [
      "For privacy questions, data requests, or complaints, contact us at privacy@timret.com.",
      "For urgent safety concerns, contact support@timret.com.",
      "Physical address: Mekelle, Tigray, Ethiopia.",
      "We will respond to all privacy requests within 30 days.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-white">
      <nav className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="page-container flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-primary-500 rounded-lg flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900">Timret</span>
          </Link>
          <Link href="/contact" className="text-sm text-gray-500 hover:text-primary-500 transition-colors">
            Questions? Contact us
          </Link>
        </div>
      </nav>

      <div className="page-container py-16 px-4">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-start gap-4 mb-10">
            <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Shield className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Privacy Policy</h1>
              <p className="text-gray-500 mt-1">Last updated: January 2026</p>
              <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                Your privacy matters deeply to us. This policy explains exactly what data
                we collect, why, how we protect it, and your rights over it.
              </p>
            </div>
          </div>

          {/* Sections */}
          <div className="space-y-10">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b border-gray-100">
                  {section.title}
                </h2>
                <ul className="space-y-3">
                  {section.content.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-gray-600 text-sm leading-relaxed">
                      <div className="w-1.5 h-1.5 bg-primary-400 rounded-full mt-2 flex-shrink-0" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Footer links */}
          <div className="mt-12 pt-8 border-t border-gray-100 flex flex-wrap gap-4 text-sm text-gray-500">
            <Link href="/terms"   className="hover:text-primary-500 transition-colors">Terms of Service</Link>
            <Link href="/contact" className="hover:text-primary-500 transition-colors">Contact Us</Link>
            <Link href="/"        className="hover:text-primary-500 transition-colors">Back to Home</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
