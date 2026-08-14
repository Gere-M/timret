/**
 * Terms of Service page.
 */
import Link from "next/link";
import { Heart, FileText } from "lucide-react";

const sections = [
  {
    title: "1. Acceptance of Terms",
    content: [
      "By creating a Timret account, you agree to these Terms of Service and our Privacy Policy.",
      "You must be 18 years of age or older to use this service.",
      "If you do not agree to these terms, do not create an account or use the service.",
      "These terms constitute a legally binding agreement between you and Timret.",
    ],
  },
  {
    title: "2. Eligibility",
    content: [
      "You must be at least 18 years old.",
      "You must be a real person — accounts for bots, organisations, or fictional identities are not permitted.",
      "You must provide accurate, truthful information in your profile.",
      "You must be legally eligible to form a binding contract under Ethiopian law.",
    ],
  },
  {
    title: "3. Account Responsibilities",
    content: [
      "You are responsible for maintaining the security of your password.",
      "You must not share your account with any other person.",
      "You must notify us immediately at support@timret.com if you suspect unauthorised access.",
      "You are responsible for all activity that occurs under your account.",
    ],
  },
  {
    title: "4. Prohibited Conduct",
    content: [
      "Creating a false or misleading profile, including using someone else's photos.",
      "Harassing, threatening, or abusing any member of the platform.",
      "Soliciting money from other members in any form.",
      "Posting sexually explicit, violent, or otherwise inappropriate content.",
      "Using the platform for commercial solicitation or advertising.",
      "Attempting to bypass any security feature or access any data not intended for you.",
      "Creating multiple accounts.",
      "Using the platform if you are under 18.",
    ],
  },
  {
    title: "5. Content and Photos",
    content: [
      "All photos must be of you, taken recently, and accurately represent your current appearance.",
      "Photos must not contain nudity, graphic violence, or content that violates Ethiopian law.",
      "By uploading photos, you grant Timret a non-exclusive licence to display them to other members.",
      "We reserve the right to remove any photo that violates these standards without notice.",
    ],
  },
  {
    title: "6. Subscriptions and Payments",
    content: [
      "Some features require a paid subscription.",
      "Payments are processed via Telebirr and other supported payment methods.",
      "Subscriptions automatically renew unless cancelled before the renewal date.",
      "No refunds are provided for unused portions of a subscription period.",
      "We reserve the right to change pricing with 30 days notice to active subscribers.",
    ],
  },
  {
    title: "7. Account Termination",
    content: [
      "We reserve the right to suspend or terminate any account that violates these terms.",
      "You may delete your account at any time from Settings → Delete Account.",
      "Deleted accounts cannot be recovered.",
      "Upon termination, your right to use the service ends immediately.",
    ],
  },
  {
    title: "8. Limitation of Liability",
    content: [
      "Timret does not guarantee that you will find a match or partner through the service.",
      "We are not responsible for the conduct of any member on or off the platform.",
      "We are not liable for any indirect, incidental, or consequential damages.",
      "Our liability is limited to the amount paid for the service in the 3 months preceding any claim.",
    ],
  },
  {
    title: "9. Changes to Terms",
    content: [
      "We may update these terms periodically.",
      "Significant changes will be notified via email or in-app notification.",
      "Continued use of the service after changes constitutes acceptance of the new terms.",
      "The date of the most recent update is shown at the top of this page.",
    ],
  },
  {
    title: "10. Governing Law",
    content: [
      "These terms are governed by the laws of the Federal Democratic Republic of Ethiopia.",
      "Any disputes will be resolved in the courts of Mekelle, Tigray, Ethiopia.",
      "If any provision of these terms is found unenforceable, the remaining provisions continue in force.",
    ],
  },
];

export default function TermsPage() {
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
          <div className="flex items-start gap-4 mb-10">
            <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Terms of Service</h1>
              <p className="text-gray-500 mt-1">Last updated: January 2026</p>
              <p className="text-sm text-gray-500 mt-2">
                Please read these terms carefully before using Timret.
              </p>
            </div>
          </div>

          <div className="space-y-10">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b border-gray-100">
                  {section.title}
                </h2>
                <ul className="space-y-3">
                  {section.content.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-gray-600 text-sm leading-relaxed">
                      <div className="w-1.5 h-1.5 bg-primary-400 rounded-full mt-2 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-gray-100 flex flex-wrap gap-4 text-sm text-gray-500">
            <Link href="/privacy" className="hover:text-primary-500 transition-colors">Privacy Policy</Link>
            <Link href="/contact" className="hover:text-primary-500 transition-colors">Contact Us</Link>
            <Link href="/"        className="hover:text-primary-500 transition-colors">Back to Home</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
