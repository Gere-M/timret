/**
 * Landing page — marketing hero, features, and CTAs.
 */
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Heart, Shield, Sparkles, Users, Star, CheckCircle } from "lucide-react";

const features = [
  {
    icon: <Sparkles className="w-6 h-6 text-primary-500" />,
    title: "AI-Powered Matching",
    description:
      "Our engine scores compatibility across 8 dimensions — values, religion, personality, lifestyle, and more.",
  },
  {
    icon: <Shield className="w-6 h-6 text-primary-500" />,
    title: "Verified Profiles",
    description:
      "Every profile is reviewed by our team. ID verification ensures you connect with real, serious people.",
  },
  {
    icon: <Heart className="w-6 h-6 text-primary-500" />,
    title: "Culturally Designed",
    description:
      "Built specifically for Ethiopian and Tigrayan culture. Family involvement, fasting compatibility, and more.",
  },
  {
    icon: <Users className="w-6 h-6 text-primary-500" />,
    title: "Family Portal",
    description:
      "Families can be involved in the process — browse and suggest matches with your blessing.",
  },
];

const steps = [
  { step: "01", title: "Create Your Profile", desc: "Complete our 8-step deep profile wizard" },
  { step: "02", title: "Get Matched by AI", desc: "Our engine finds your most compatible partners" },
  { step: "03", title: "Connect & Chat", desc: "Send interest, chat, and meet in person" },
  { step: "04", title: "Find Your Partner", desc: "Begin your journey together" },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="page-container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-500 rounded-xl flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl text-gray-900">
              Timret <span className="text-primary-500 font-ethiopic">ጥምርት</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 bg-gradient-to-b from-primary-50 via-white to-white">
        <div className="page-container text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-100 text-primary-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" />
            AI-Powered Ethiopian Matchmaking
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight mb-6 text-balance">
            Find Your{" "}
            <span className="text-primary-500">Life Partner</span>{" "}
            with Confidence
          </h1>
          <p className="text-xl text-gray-500 mb-10 leading-relaxed">
            The first serious matchmaking platform built for Ethiopians. Deep compatibility matching that respects your culture, values, and family.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" leftIcon={<Heart className="w-5 h-5" />}>
                Start Your Journey
              </Button>
            </Link>
            <Link href="#how-it-works">
              <Button size="lg" variant="outline">
                How It Works
              </Button>
            </Link>
          </div>

          {/* Social proof */}
          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4 text-primary-400" />
              <span>1,000+ Members</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4 text-primary-400" />
              <span>50+ Success Stories</span>
            </div>
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 text-primary-400" />
              <span>4.9★ Rating</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-white">
        <div className="page-container">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Why Timret is Different
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Not a swipe app. A serious, culturally-aware matchmaking system built for meaningful relationships.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card hover:shadow-card-hover transition-shadow">
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mb-4">
                  {f.icon}
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 bg-neutral-50">
        <div className="page-container">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">How It Works</h2>
            <p className="text-gray-500">Your journey from profile to partnership</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <div key={s.step} className="text-center relative">
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-1/2 w-full h-0.5 bg-primary-100" />
                )}
                <div className="relative w-12 h-12 bg-primary-500 text-white rounded-2xl flex items-center justify-center font-bold text-lg mx-auto mb-4 shadow-lg">
                  {s.step}
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{s.title}</h3>
                <p className="text-sm text-gray-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-primary-500">
        <div className="page-container text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Find Your Partner?
          </h2>
          <p className="text-primary-100 mb-8 max-w-xl mx-auto">
            Join thousands of Ethiopians who found their life partners through Timret.
          </p>
          <Link href="/register">
            <Button
              size="lg"
              variant="secondary"
              className="bg-white text-primary-600 hover:bg-primary-50"
            >
              Create Free Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 px-4">
        <div className="page-container flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-primary-500" />
            <span className="text-white font-semibold">Timret</span>
            <span className="text-primary-400 font-ethiopic">ጥምርት</span>
          </div>
          <p className="text-sm">© 2026 Timret. All rights reserved. Made with ❤️ for Ethiopia.</p>
          <div className="flex gap-6 text-sm">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
