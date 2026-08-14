/**
 * Contact page — support form, location, and social links.
 */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Heart, Mail, Phone, MapPin, Send, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/forms/Textarea";
import { Select } from "@/components/forms/Select";
import { Button } from "@/components/ui/Button";
import toast from "react-hot-toast";

const contactSchema = z.object({
  name:    z.string().min(2, "Name is required"),
  email:   z.string().email("Valid email required"),
  subject: z.string().min(1, "Please select a subject"),
  message: z.string().min(20, "Message must be at least 20 characters").max(2000),
});

type ContactForm = z.infer<typeof contactSchema>;

const SUBJECTS = [
  { value: "support",       label: "Technical Support" },
  { value: "account",       label: "Account Issue" },
  { value: "safety",        label: "Safety / Report" },
  { value: "billing",       label: "Billing & Subscription" },
  { value: "partnership",   label: "Partnership / Agency" },
  { value: "press",         label: "Press & Media" },
  { value: "other",         label: "Other" },
];

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ContactForm>({ resolver: zodResolver(contactSchema) });

  const messageValue = watch("message", "");

  const onSubmit = async (data: ContactForm) => {
    // Simulate API call
    await new Promise((r) => setTimeout(r, 1000));
    toast.success("Message sent! We'll reply within 24 hours.");
    setSubmitted(true);
  };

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

      <div className="page-container py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-3">Get in Touch</h1>
            <p className="text-gray-500 max-w-lg mx-auto">
              We're here to help. Send us a message and we'll respond within 24 hours.
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-8">
            {/* Contact Info */}
            <aside className="lg:col-span-2 space-y-4">
              {[
                {
                  icon: <Mail className="w-5 h-5 text-primary-500" />,
                  label: "Email",
                  value: "support@timret.com",
                  href: "mailto:support@timret.com",
                },
                {
                  icon: <Phone className="w-5 h-5 text-primary-500" />,
                  label: "Phone",
                  value: "+251 91 234 5678",
                  href: "tel:+251912345678",
                },
                {
                  icon: <MapPin className="w-5 h-5 text-primary-500" />,
                  label: "Address",
                  value: "Mekelle, Tigray, Ethiopia",
                  href: undefined,
                },
              ].map((item) => (
                <div key={item.label} className="bg-neutral-50 rounded-2xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center flex-shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">{item.label}</p>
                    {item.href ? (
                      <a href={item.href} className="text-sm font-medium text-gray-700 hover:text-primary-500 transition-colors">
                        {item.value}
                      </a>
                    ) : (
                      <p className="text-sm font-medium text-gray-700">{item.value}</p>
                    )}
                  </div>
                </div>
              ))}

              {/* Support hours */}
              <div className="bg-primary-50 border border-primary-100 rounded-2xl p-5">
                <p className="font-semibold text-primary-800 mb-2 text-sm">Support Hours</p>
                <div className="space-y-1 text-sm text-primary-700">
                  <div className="flex justify-between"><span>Mon – Fri</span><span className="font-medium">8am – 6pm EAT</span></div>
                  <div className="flex justify-between"><span>Saturday</span><span className="font-medium">9am – 3pm EAT</span></div>
                  <div className="flex justify-between"><span>Sunday</span><span className="font-medium">Closed</span></div>
                </div>
              </div>
            </aside>

            {/* Form */}
            <div className="lg:col-span-3 bg-white rounded-2xl shadow-card p-8">
              {submitted ? (
                <div className="flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Message Sent!</h3>
                  <p className="text-gray-500 mb-6">
                    Thank you for reaching out. We'll reply to your email within 24 hours.
                  </p>
                  <Button variant="outline" onClick={() => setSubmitted(false)}>
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      {...register("name")}
                      label="Your Name"
                      placeholder="Full name"
                      error={errors.name?.message}
                      required
                      autoComplete="name"
                    />
                    <Input
                      {...register("email")}
                      type="email"
                      label="Email Address"
                      placeholder="you@email.com"
                      error={errors.email?.message}
                      required
                      autoComplete="email"
                    />
                  </div>

                  <Select
                    {...register("subject")}
                    label="Subject"
                    placeholder="Select a topic..."
                    options={SUBJECTS}
                    error={errors.subject?.message}
                    required
                  />

                  <Textarea
                    {...register("message")}
                    label="Message"
                    placeholder="Describe your question or issue in detail..."
                    rows={6}
                    showCount
                    maxLength={2000}
                    value={messageValue}
                    error={errors.message?.message}
                    required
                    helperText="Be as specific as possible so we can help you faster."
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    isLoading={isSubmitting}
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    Send Message
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
