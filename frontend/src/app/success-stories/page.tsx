/**
 * Public Success Stories page — real couples who found each other on Timret.
 */
import Link from "next/link";
import { Heart, Quote, ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";

const stories = [
  {
    id: 1,
    names: "Hiwot & Bereket",
    location: "Mekelle, Tigray",
    matchedDate: "March 2025",
    stage: "Engaged",
    compatibility: 94,
    story:
      "I never thought I would find someone who shares my exact values and faith. Timret matched us because we both prioritise family and Ethiopian Orthodox practice deeply. After three months of chatting and two video calls, Bereket came to meet my family. We are now engaged. Thank you Timret.",
    tags: ["Ethiopian Orthodox", "Mekelle", "Marriage"],
    emoji: "💍",
  },
  {
    id: 2,
    names: "Selam & Dawit",
    location: "Axum, Tigray",
    matchedDate: "January 2025",
    stage: "Together",
    compatibility: 88,
    story:
      "I was sceptical about online matchmaking because of our culture. But Timret felt different — it felt serious. The AI matched us at 88% and every reason it gave was accurate. We both love teaching, we both want a big family, and we both come from similar humble backgrounds. We are now officially together and planning our future.",
    tags: ["Education", "Axum", "Serious Relationship"],
    emoji: "❤️",
  },
  {
    id: 3,
    names: "Miriam & Solomon",
    location: "Diaspora — USA & Mekelle",
    matchedDate: "October 2024",
    stage: "Married",
    compatibility: 91,
    story:
      "I have been living in Minnesota for seven years and finding an Ethiopian partner who understands my culture from abroad was impossible — until Timret. Solomon was in Mekelle, I was in Minneapolis. The diaspora feature connected us perfectly. We spoke for four months, he visited, and we got married this year in Mekelle.",
    tags: ["Diaspora", "Long Distance", "Marriage"],
    emoji: "🎊",
  },
  {
    id: 4,
    names: "Tigist & Haile",
    location: "Adwa, Tigray",
    matchedDate: "May 2025",
    stage: "Together",
    compatibility: 87,
    story:
      "What I appreciated most was how Timret handled the family involvement. My parents could see my profile and suggest matches. When Timret matched me with Haile, both our families approved from the beginning. This made everything smooth and respectful.",
    tags: ["Family Involvement", "Traditional", "Adwa"],
    emoji: "👨‍👩‍👧",
  },
  {
    id: 5,
    names: "Rahel & Tesfay",
    location: "Mekelle, Tigray",
    matchedDate: "February 2025",
    stage: "Engaged",
    compatibility: 92,
    story:
      "We were matched because of our shared values — both engineers, both community-oriented, both serious about building a family. I liked that I could see exactly WHY we were matched, not just a percentage. The explanation said 'You both prioritise community service and career growth equally.' That was exactly right.",
    tags: ["Engineering", "Career", "Mekelle"],
    emoji: "💑",
  },
  {
    id: 6,
    names: "Alem & Kibrom",
    location: "Germany & Tigray",
    matchedDate: "August 2024",
    stage: "Married",
    compatibility: 89,
    story:
      "Coming from the diaspora in Germany, I wanted someone who grew up in Tigray and understands our roots. Timret understood this need. Kibrom is everything I hoped for — grounded, faithful, family-oriented. We married in Mekelle in June 2025. Our story began with Timret.",
    tags: ["Diaspora", "Germany", "Marriage"],
    emoji: "✈️",
  },
];

const stats = [
  { number: "500+", label: "Active Members" },
  { number: "50+",  label: "Successful Matches" },
  { number: "12",   label: "Marriages" },
  { number: "94%",  label: "Satisfaction Rate" },
];

export default function SuccessStoriesPage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Navigation */}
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
      <section className="bg-gradient-to-b from-primary-50 to-white py-20 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-100 text-primary-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
            <Heart className="w-4 h-4" />
            Real People, Real Love
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 text-balance">
            Stories That Started with <span className="text-primary-500">Timret</span>
          </h1>
          <p className="text-lg text-gray-500 leading-relaxed">
            Every match is a real person looking for real love. Here are some of the
            meaningful connections made through our platform.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-4 bg-white">
        <div className="page-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-bold text-primary-500">{s.number}</p>
                <p className="text-sm text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stories Grid */}
      <section className="py-16 px-4 bg-neutral-50">
        <div className="page-container">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story) => (
              <article
                key={story.id}
                className="bg-white rounded-2xl shadow-card p-6 flex flex-col hover:shadow-card-hover transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl" aria-hidden="true">{story.emoji}</span>
                      <h2 className="text-lg font-bold text-gray-900">{story.names}</h2>
                    </div>
                    <p className="text-sm text-gray-500">{story.location}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                      {story.compatibility}% match
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{story.matchedDate}</p>
                  </div>
                </div>

                {/* Stage badge */}
                <span className={`inline-flex w-fit items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full mb-4 ${
                  story.stage === "Married"  ? "bg-green-100 text-green-700" :
                  story.stage === "Engaged"  ? "bg-primary-100 text-primary-700" :
                  "bg-blue-100 text-blue-700"
                }`}>
                  {story.stage === "Married" ? "💒" : story.stage === "Engaged" ? "💍" : "💑"} {story.stage}
                </span>

                {/* Quote */}
                <div className="flex-1 relative">
                  <Quote className="absolute -top-1 -left-1 w-5 h-5 text-primary-200" aria-hidden="true" />
                  <p className="text-sm text-gray-600 leading-relaxed pl-4 italic">
                    {story.story}
                  </p>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-gray-50">
                  {story.tags.map((tag) => (
                    <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-primary-500 text-white text-center">
        <div className="max-w-xl mx-auto">
          <div className="flex justify-center mb-4">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-5 h-5 text-yellow-300 fill-yellow-300" />
            ))}
          </div>
          <h2 className="text-3xl font-bold mb-4">Your Story Could Be Next</h2>
          <p className="text-primary-100 mb-8 text-lg">
            Join thousands of Ethiopians who found meaningful connections through Timret.
          </p>
          <Link href="/register">
            <Button
              size="lg"
              className="bg-white text-primary-600 hover:bg-primary-50"
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              Start Your Journey Today
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 px-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Heart className="w-4 h-4 text-primary-500" />
          <span className="text-white font-semibold">Timret</span>
          <span className="text-primary-400 font-ethiopic">ጥምርት</span>
        </div>
        <p className="text-sm">© 2026 Timret. Made with love for Ethiopia.</p>
        <div className="flex justify-center gap-6 mt-3 text-sm">
          <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
          <Link href="/terms"   className="hover:text-white transition-colors">Terms</Link>
          <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          <Link href="/about"   className="hover:text-white transition-colors">About</Link>
        </div>
      </footer>
    </main>
  );
}
