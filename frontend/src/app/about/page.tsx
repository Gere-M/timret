/**
 * About page — mission, team, and values of Timret.
 */
import Link from "next/link";
import { Heart, Target, Shield, Users, Sparkles, Globe, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

const values = [
  {
    icon: <Shield className="w-6 h-6 text-primary-500" />,
    title: "Respect & Dignity",
    description:
      "Every person on our platform is treated with the full respect their culture and dignity deserves. We built Timret around Ethiopian values of honour and community.",
  },
  {
    icon: <Heart className="w-6 h-6 text-primary-500" />,
    title: "Serious Intentions Only",
    description:
      "We are not a casual dating app. Every feature, every design decision pushes toward one outcome: meaningful, lasting partnerships and marriage.",
  },
  {
    icon: <Shield className="w-6 h-6 text-primary-500" />,
    title: "Safety First",
    description:
      "ID verification, profile review, photo moderation, and a dedicated safety team ensure you connect with real, trustworthy people.",
  },
  {
    icon: <Sparkles className="w-6 h-6 text-primary-500" />,
    title: "AI with Purpose",
    description:
      "Our AI does not just match on surface features. It understands values, personality, lifestyle, and cultural compatibility at a deep level.",
  },
  {
    icon: <Users className="w-6 h-6 text-primary-500" />,
    title: "Family-Centred",
    description:
      "Ethiopian marriage involves family. Our platform supports family involvement through a dedicated family portal — not around it.",
  },
  {
    icon: <Globe className="w-6 h-6 text-primary-500" />,
    title: "Built for Ethiopia",
    description:
      "Available in Tigrinya, Amharic, and English. Supports Telebirr payments. Designed for Ethiopian infrastructure and cultural context.",
  },
];

const milestones = [
  { year: "2024", event: "Timret founded in Mekelle, Tigray" },
  { year: "2025 Q1", event: "Beta launch — 500 members in Mekelle" },
  { year: "2025 Q2", event: "First 12 marriages announced through platform" },
  { year: "2025 Q3", event: "Expansion to all Tigray region" },
  { year: "2025 Q4", event: "Diaspora premium tier launched" },
  { year: "2026", event: "National launch — all Ethiopia" },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="page-container flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-primary-500 rounded-lg flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900">Timret</span>
            <span className="text-primary-500 font-ethiopic text-sm">ጥምርት</span>
          </Link>
          <div className="flex gap-3">
            <Link href="/login"><Button variant="ghost" size="sm">Sign In</Button></Link>
            <Link href="/register"><Button size="sm">Join Now</Button></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-b from-primary-50 to-white py-20 px-4">
        <div className="page-container max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 text-balance">
            We Built the Platform{" "}
            <span className="text-primary-500">Ethiopian Singles Deserved</span>
          </h1>
          <p className="text-xl text-gray-500 leading-relaxed">
            Timret — ጥምርት — was born from a simple observation: Ethiopian culture takes
            marriage seriously, but no platform existed that reflected that seriousness.
            We built one.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-16 px-4">
        <div className="page-container max-w-3xl mx-auto">
          <div className="bg-primary-50 rounded-3xl p-8 md:p-12 border border-primary-100">
            <Target className="w-10 h-10 text-primary-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
            <p className="text-lg text-gray-600 leading-relaxed mb-4">
              To help every Ethiopian find a compatible, verified life partner through
              technology that understands their culture, values, and community — not
              despite them.
            </p>
            <p className="text-gray-500 leading-relaxed">
              We believe the best marriages begin with deep compatibility — shared faith,
              aligned values, compatible personalities, and mutual respect. Our AI was
              trained to understand these dimensions at the level of depth that Ethiopian
              marriage culture demands.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 px-4 bg-neutral-50">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">What We Stand For</h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Every decision we make is guided by these principles.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {values.map((v) => (
              <div key={v.title} className="bg-white rounded-2xl p-6 shadow-card">
                <div className="w-11 h-11 bg-primary-50 rounded-xl flex items-center justify-center mb-4">
                  {v.icon}
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{v.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Story / Timeline */}
      <section className="py-16 px-4">
        <div className="page-container max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-10 text-center">Our Journey</h2>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-primary-100" aria-hidden="true" />
            <div className="space-y-8">
              {milestones.map((m, i) => (
                <div key={i} className="flex gap-6 items-start">
                  <div className="relative flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center shadow">
                      <div className="w-2 h-2 bg-white rounded-full" />
                    </div>
                  </div>
                  <div className="pb-1">
                    <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                      {m.year}
                    </span>
                    <p className="text-gray-700 font-medium mt-1">{m.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 bg-primary-500 text-white text-center">
        <h2 className="text-3xl font-bold mb-4">Be Part of the Story</h2>
        <p className="text-primary-100 mb-8 max-w-lg mx-auto">
          Join a growing community of Ethiopians who believe finding the right partner
          deserves a serious, thoughtful platform.
        </p>
        <Link href="/register">
          <Button size="lg" className="bg-white text-primary-600 hover:bg-primary-50"
            rightIcon={<ArrowRight className="w-5 h-5" />}>
            Create Your Profile
          </Button>
        </Link>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-8 px-4 text-center">
        <p className="text-sm">© 2026 Timret — Built with love for Ethiopia</p>
        <div className="flex justify-center gap-6 mt-3 text-sm">
          <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
          <Link href="/terms"   className="hover:text-white transition-colors">Terms</Link>
          <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
        </div>
      </footer>
    </main>
  );
}
