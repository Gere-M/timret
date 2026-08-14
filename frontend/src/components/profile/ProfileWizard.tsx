/**
 * 8-step profile wizard — all steps fully implemented.
 */
"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft, ChevronRight, Check, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import { useProfileStore } from "@/store/profileStore";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

const STEPS = [
  { id: 1, title: "Basic Info",      emoji: "👤", description: "Your name, age and location" },
  { id: 2, title: "Appearance",      emoji: "📸", description: "Height, body type and photos" },
  { id: 3, title: "Faith & Culture", emoji: "⛪", description: "Religion and ethnic background" },
  { id: 4, title: "Family",          emoji: "👨‍👩‍👧", description: "Family background and dynamics" },
  { id: 5, title: "Education",       emoji: "🎓", description: "Studies, career and income" },
  { id: 6, title: "Lifestyle",       emoji: "🌿", description: "Daily habits and hobbies" },
  { id: 7, title: "Values",          emoji: "❤️",  description: "What matters most to you" },
  { id: 8, title: "Partner",         emoji: "💑", description: "Who you are looking for" },
];

const RELIGIONS = [
  { value: "ethiopian_orthodox", label: "Ethiopian Orthodox" },
  { value: "muslim", label: "Muslim" },
  { value: "catholic", label: "Catholic" },
  { value: "protestant", label: "Protestant" },
  { value: "other", label: "Other" },
  { value: "none", label: "No religion" },
];

const ETHIOPIAN_REGIONS = [
  "Tigray","Amhara","Oromia","SNNPR","Afar","Somali",
  "Addis Ababa","Dire Dawa","Harari","Gambella","Benishangul-Gumuz","Sidama",
];

const EDUCATION_LEVELS = [
  { value: "primary",    label: "Primary School" },
  { value: "secondary",  label: "Secondary School" },
  { value: "diploma",    label: "Diploma / TVET" },
  { value: "bachelors",  label: "Bachelor's Degree" },
  { value: "masters",    label: "Master's Degree" },
  { value: "phd",        label: "PhD / Doctorate" },
];

const EMPLOYMENT_STATUS = [
  { value: "employed_government", label: "Government Employee" },
  { value: "employed_ngo",        label: "NGO Employee" },
  { value: "employed_private",    label: "Private Sector" },
  { value: "self_employed",       label: "Self Employed" },
  { value: "student",             label: "Student" },
  { value: "unemployed",          label: "Unemployed" },
];

const INCOME_RANGES = [
  { value: "below_5k",   label: "Below 5,000 ETB" },
  { value: "5k_15k",     label: "5,000 – 15,000 ETB" },
  { value: "15k_30k",    label: "15,000 – 30,000 ETB" },
  { value: "30k_50k",    label: "30,000 – 50,000 ETB" },
  { value: "above_50k",  label: "Above 50,000 ETB" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

const CORE_VALUES = [
  "Family","Faith","Education","Honesty","Respect",
  "Ambition","Community","Kindness","Loyalty","Independence",
  "Humility","Service","Health","Creativity","Wisdom",
];

const HOBBIES = [
  "Reading","Cooking","Music","Travel","Sports","Farming",
  "Art","Prayer/Worship","Community service","Business","Technology",
  "Dancing","Hiking","Photography","Teaching","Gardening",
];

const step1Schema = z.object({
  first_name: z.string().min(2, "Required"),
  last_name:  z.string().min(2, "Required"),
  display_name: z.string().optional(),
  gender: z.enum(["male","female"], { errorMap: () => ({ message: "Select gender" }) }),
  date_of_birth: z.string().min(1, "Required"),
  region: z.string().optional(),
  city: z.string().optional(),
  bio: z.string().max(1000).optional(),
});
type Step1Data = z.infer<typeof step1Schema>;

export function ProfileWizard() {
  const router = useRouter();
  const { currentStep, nextStep, prevStep, setSaving, updateProfile } = useProfileStore();
  const [fd, setFd] = useState<Record<string, unknown>>({});
  const [values, setValues]   = useState<string[]>([]);
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [photos, setPhotos]   = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
  });

  const save = async (step: number, data: Record<string, unknown>) => {
    setSaving(true);
    try {
      await apiClient.put(`/profiles/me/step/${step}`, data);
      updateProfile(data);
      toast.success("Saved!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const next = async (data?: Record<string, unknown>) => {
    try {
      await save(currentStep, data || fd);
      currentStep === 8 ? router.push("/profile") : nextStep();
    } catch {}
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        form.append("is_primary", String(photos.length === 0));
        const res = await apiClient.post("/profiles/me/photos", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const url = res.data.photo_url.startsWith("http")
          ? res.data.photo_url
          : `http://localhost:8000${res.data.photo_url}`;
        setPhotos((p) => [...p, url]);
      }
      toast.success("Photo uploaded!");
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const progress = ((currentStep - 1) / 7) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl">

        {/* Header */}
        <div className="mb-5">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-semibold text-gray-700">
              {STEPS[currentStep-1].emoji} Step {currentStep}/8 — {STEPS[currentStep-1].title}
            </span>
            <span className="text-gray-400">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <motion.div className="h-full bg-primary-500 rounded-full" animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }} />
          </div>
          <div className="flex justify-between mt-2">
            {STEPS.map((s) => (
              <div key={s.id} className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                s.id < currentStep  ? "bg-primary-500 text-white" :
                s.id === currentStep ? "bg-white border-2 border-primary-500 text-primary-600" :
                "bg-gray-100 text-gray-400"
              )}>
                {s.id < currentStep ? <Check className="w-3 h-3" /> : s.id}
              </div>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-card p-6">
          <p className="text-gray-500 text-sm mb-5">{STEPS[currentStep-1].description}</p>

          <AnimatePresence mode="wait">
            <motion.div key={currentStep} initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-20 }} transition={{ duration:0.2 }}>

              {/* ── STEP 1: Basic Info ─────────────────────────────── */}
              {currentStep === 1 && (
                <form onSubmit={handleSubmit((d) => next(d as Record<string,unknown>))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Input {...register("first_name")} label="First Name *" placeholder="Hiwot" error={errors.first_name?.message} />
                    <Input {...register("last_name")}  label="Last Name *"  placeholder="Haile" error={errors.last_name?.message} />
                  </div>
                  <Input {...register("display_name")} label="Display Name" placeholder="Optional — shown to others" />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                    <div className="grid grid-cols-2 gap-3">
                      {[["male","👨 Male"],["female","👩 Female"]].map(([v,l]) => (
                        <label key={v} className="flex items-center justify-center gap-2 p-3 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-primary-400">
                          <input type="radio" {...register("gender")} value={v} className="sr-only" />
                          <span className="font-medium text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                    {errors.gender && <p className="text-xs text-red-500 mt-1">{errors.gender.message}</p>}
                  </div>
                  <Input {...register("date_of_birth")} label="Date of Birth *" type="date" error={errors.date_of_birth?.message} />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Region</label>
                      <select {...register("region")} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500">
                        <option value="">Select...</option>
                        {ETHIOPIAN_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <Input {...register("city")} label="City" placeholder="Mekelle" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Bio <span className="text-gray-400">(optional)</span></label>
                    <textarea {...register("bio")} rows={3} maxLength={1000} placeholder="Tell others about yourself..." className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 resize-none" />
                  </div>
                  <Nav current={currentStep} prev={prevStep} />
                </form>
              )}

              {/* ── STEP 2: Appearance ─────────────────────────────── */}
              {currentStep === 2 && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Height: <span className="text-primary-600 font-bold">{fd.height_cm || 165} cm</span></label>
                    <input type="range" min={140} max={215} value={Number(fd.height_cm)||165}
                      onChange={e => setFd({...fd, height_cm: Number(e.target.value)})}
                      className="w-full accent-primary-500" />
                    <div className="flex justify-between text-xs text-gray-400"><span>140 cm</span><span>215 cm</span></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Body Type</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[["slim","🌿 Slim"],["athletic","💪 Athletic"],["average","⚖️ Average"],["full_figured","🌺 Full Figured"]].map(([v,l]) => (
                        <label key={v} className={cn("flex items-center gap-2 p-3 border-2 rounded-xl cursor-pointer transition-all",
                          fd.body_type===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-300")}>
                          <input type="radio" name="body_type" value={v} checked={fd.body_type===v}
                            onChange={() => setFd({...fd, body_type: v})} className="sr-only" />
                          <span className="text-sm font-medium text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Profile Photos ({photos.length}/6)</label>
                    <label className={cn("flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-xl cursor-pointer transition-all",
                      uploading ? "opacity-60 cursor-not-allowed" : "border-gray-300 hover:border-primary-400 hover:bg-primary-50")}>
                      <Upload className="w-6 h-6 text-gray-400 mb-1" />
                      <span className="text-sm text-gray-500">{uploading ? "Uploading..." : "Click or drag photo here"}</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only"
                        onChange={handlePhotoUpload} disabled={uploading || photos.length >= 6} />
                    </label>
                    {photos.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {photos.map((url, i) => (
                          <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-gray-200 group">
                            <img src={url} alt={`Photo ${i+1}`} className="w-full h-full object-cover" />
                            <button type="button" onClick={() => setPhotos(p => p.filter((_,j) => j!==i))}
                              className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white rounded-bl-lg opacity-0 group-hover:opacity-100 flex items-center justify-center">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Photo Privacy</label>
                    <div className="space-y-2">
                      {[["true","🔒 Private — only visible after match"],["false","👁️ Public — visible to all members"]].map(([v,l]) => (
                        <label key={v} className={cn("flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer",
                          String(fd.photos_private ?? "true")===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="photos_private" value={v}
                            onChange={() => setFd({...fd, photos_private: v==="true"})} className="text-primary-500" />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next(fd)} />
                </div>
              )}

              {/* ── STEP 3: Faith & Culture ─────────────────────────── */}
              {currentStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Religion</label>
                    <div className="grid grid-cols-2 gap-2">
                      {RELIGIONS.map(r => (
                        <label key={r.value} className={cn("flex items-center gap-2 p-3 border-2 rounded-xl cursor-pointer",
                          fd.religion===r.value ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="religion" value={r.value} onChange={e => setFd({...fd, religion: e.target.value})} className="sr-only" />
                          <span className="text-sm text-gray-700">{r.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Practice Level: <span className="text-primary-600">{["Not practicing","Cultural","Moderate","Very practicing"][Number(fd._practice_idx??1)]}</span>
                    </label>
                    <input type="range" min={0} max={3} value={Number(fd._practice_idx??1)}
                      onChange={e => {
                        const levels = ["not_practicing","cultural","moderate","very_practicing"];
                        setFd({...fd, _practice_idx: Number(e.target.value), religious_practice: levels[Number(e.target.value)]});
                      }}
                      className="w-full accent-primary-500" />
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>Not practicing</span><span>Cultural</span><span>Moderate</span><span>Very practicing</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Ethnic Group</label>
                    <select onChange={e => setFd({...fd, ethnic_group: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500">
                      <option value="">Select...</option>
                      {["tigrayan","amhara","oromo","gurage","somali","sidama","wolaita","afar","other_ethiopian","diaspora"].map(v => (
                        <option key={v} value={v}>{v.charAt(0).toUpperCase()+v.slice(1).replace("_"," ")}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Do you observe religious fasting?</label>
                    <div className="flex gap-4">
                      {[["true","✅ Yes"],["false","❌ No"]].map(([v,l]) => (
                        <label key={v} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="fasting" onChange={() => setFd({...fd, observes_fasting: v==="true"})} />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cultural tradition importance: <span className="text-primary-600 font-bold">{Number(fd.cultural_importance)||5}/10</span>
                    </label>
                    <input type="range" min={1} max={10} value={Number(fd.cultural_importance)||5}
                      onChange={e => setFd({...fd, cultural_importance: Number(e.target.value)})}
                      className="w-full accent-primary-500" />
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next(fd)} />
                </div>
              )}

              {/* ── STEP 4: Family ──────────────────────────────────── */}
              {currentStep === 4 && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Family Type</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[["nuclear","👨‍👩‍👧‍👦 Nuclear"],["extended","🏘️ Extended"],["single_parent","👩‍👧 Single Parent"]].map(([v,l]) => (
                        <label key={v} className={cn("flex flex-col items-center p-3 border-2 rounded-xl cursor-pointer text-center",
                          fd.family_type===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="family_type" value={v} onChange={() => setFd({...fd, family_type: v})} className="sr-only" />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Number of siblings: <span className="text-primary-600 font-bold">{Number(fd.number_of_siblings)??0}</span>
                    </label>
                    <input type="range" min={0} max={15} value={Number(fd.number_of_siblings)||0}
                      onChange={e => setFd({...fd, number_of_siblings: Number(e.target.value)})}
                      className="w-full accent-primary-500" />
                    <div className="flex justify-between text-xs text-gray-400"><span>0</span><span>15</span></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Birth Order</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[["first","👶 First Born"],["middle","🧒 Middle Child"],["last","🧒 Last Born"],["only","⭐ Only Child"]].map(([v,l]) => (
                        <label key={v} className={cn("flex items-center gap-2 p-3 border-2 rounded-xl cursor-pointer",
                          fd.birth_order===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="birth_order" onChange={() => setFd({...fd, birth_order: v})} className="sr-only" />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Family involvement in marriage decision</label>
                    <div className="space-y-2">
                      {[
                        ["full_control","🤝 Family decides together with me"],
                        ["advisory","💬 Family advises me"],
                        ["informed","📢 I inform family but decide myself"],
                        ["independent","🙋 My personal decision"],
                      ].map(([v,l]) => (
                        <label key={v} className={cn("flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer",
                          fd.family_involvement===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="family_inv" onChange={() => setFd({...fd, family_involvement: v})} className="sr-only" />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Father's Occupation" placeholder="e.g. Farmer" onChange={e => setFd({...fd, father_occupation: e.target.value})} />
                    <Input label="Mother's Occupation" placeholder="e.g. Teacher" onChange={e => setFd({...fd, mother_occupation: e.target.value})} />
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next(fd)} />
                </div>
              )}

              {/* ── STEP 5: Education ───────────────────────────────── */}
              {currentStep === 5 && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Education Level</label>
                    <div className="grid grid-cols-2 gap-2">
                      {EDUCATION_LEVELS.map(l => (
                        <label key={l.value} className={cn("flex items-center gap-2 p-3 border-2 rounded-xl cursor-pointer",
                          fd.education_level===l.value ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="edu" onChange={() => setFd({...fd, education_level: l.value})} className="sr-only" />
                          <span className="text-sm text-gray-700">{l.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <Input label="Field of Study" placeholder="e.g. Computer Science, Medicine..." onChange={e => setFd({...fd, field_of_study: e.target.value})} />
                  <Input label="Institution" placeholder="e.g. Mekelle University" onChange={e => setFd({...fd, institution: e.target.value})} />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Employment Status</label>
                    <select onChange={e => setFd({...fd, employment_status: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500">
                      <option value="">Select...</option>
                      {EMPLOYMENT_STATUS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                    </select>
                  </div>
                  <Input label="Profession / Job Title" placeholder="e.g. Software Engineer, Teacher..." onChange={e => setFd({...fd, profession: e.target.value})} />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income</label>
                    <select onChange={e => setFd({...fd, income_range: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500">
                      <option value="">Select...</option>
                      {INCOME_RANGES.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
                    </select>
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next(fd)} />
                </div>
              )}

              {/* ── STEP 6: Lifestyle ───────────────────────────────── */}
              {currentStep === 6 && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Marital Status</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[["never_married","💍 Never Married"],["divorced","📋 Divorced"],["widowed","🕊️ Widowed"]].map(([v,l]) => (
                        <label key={v} className={cn("flex flex-col items-center p-3 border-2 rounded-xl cursor-pointer text-center text-sm",
                          fd.marital_status===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="marital" onChange={() => setFd({...fd, marital_status: v})} className="sr-only" />
                          {l}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { key: "smoking", label: "Smoking", opts: [["no","🚭 No"],["occasionally","💨 Sometimes"],["yes","🚬 Yes"]] },
                      { key: "alcohol", label: "Alcohol",  opts: [["no","🙅 No"],["occasionally","🍷 Sometimes"],["yes","🍺 Yes"]] },
                    ].map(({key,label,opts}) => (
                      <div key={key} className="col-span-3">
                        <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
                        <div className="flex gap-2">
                          {opts.map(([v,l]) => (
                            <label key={v} className={cn("flex-1 flex items-center justify-center gap-1 p-2.5 border-2 rounded-xl cursor-pointer text-sm",
                              fd[key]===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                              <input type="radio" name={key} onChange={() => setFd({...fd, [key]: v})} className="sr-only" />
                              {l}
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Diet Preference</label>
                    <select onChange={e => setFd({...fd, diet: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500">
                      <option value="">Select...</option>
                      {[["anything","No restrictions"],["vegetarian","Vegetarian"],["vegan","Vegan"],["halal","Halal"],["fasting","Observes fasting"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Hobbies & Interests</label>
                    <div className="flex flex-wrap gap-2">
                      {HOBBIES.map(h => {
                        const selected = hobbies.includes(h);
                        return (
                          <button key={h} type="button"
                            onClick={() => setHobbies(selected ? hobbies.filter(x => x!==h) : hobbies.length<10 ? [...hobbies,h] : hobbies)}
                            className={cn("px-3 py-1.5 rounded-full text-sm border-2 transition-all",
                              selected ? "bg-primary-500 text-white border-primary-500" : "border-gray-200 text-gray-600 hover:border-primary-300")}>
                            {h}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Do you have children?</label>
                    <div className="flex gap-4">
                      {[["true","Yes"],["false","No"]].map(([v,l]) => (
                        <label key={v} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="has_children" onChange={() => setFd({...fd, has_children: v==="true"})} />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next({...fd, hobbies})} />
                </div>
              )}

              {/* ── STEP 7: Values & Personality ────────────────────── */}
              {currentStep === 7 && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Core Values <span className="text-gray-400">(select up to 10)</span></label>
                    <div className="flex flex-wrap gap-2">
                      {CORE_VALUES.map(v => {
                        const sel = values.includes(v);
                        return (
                          <button key={v} type="button"
                            onClick={() => setValues(sel ? values.filter(x=>x!==v) : values.length<10 ? [...values,v] : values)}
                            className={cn("px-3 py-1.5 rounded-full text-sm border-2 transition-all",
                              sel ? "bg-primary-500 text-white border-primary-500" : "border-gray-200 text-gray-600 hover:border-primary-300")}>
                            {v}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Relationship Goal</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[["marriage","💍 Marriage"],["serious_relationship","💑 Serious"],["open","🌱 Open"]].map(([v,l]) => (
                        <label key={v} className={cn("flex flex-col items-center p-3 border-2 rounded-xl cursor-pointer text-center text-sm",
                          fd.relationship_goal===v ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                          <input type="radio" name="goal" onChange={() => setFd({...fd, relationship_goal: v})} className="sr-only" />
                          {l}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Do you want children?</label>
                    <div className="flex gap-4">
                      {[["true","Yes, I want children"],["false","No"],["null","Open / not sure"]].map(([v,l]) => (
                        <label key={v} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="wants_children" onChange={() => setFd({...fd, wants_children: v==="null" ? null : v==="true"})} />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next({...fd, core_values: values})} />
                </div>
              )}

              {/* ── STEP 8: Partner Requirements ─────────────────────── */}
              {currentStep === 8 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Min Age" type="number" min={18} max={80} placeholder="18" onChange={e => setFd({...fd, min_age: Number(e.target.value)})} />
                    <Input label="Max Age" type="number" min={18} max={80} placeholder="50" onChange={e => setFd({...fd, max_age: Number(e.target.value)})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Religion</label>
                    <div className="grid grid-cols-2 gap-2">
                      {RELIGIONS.filter(r=>r.value!=="none").map(r => {
                        const sel = ((fd.required_religion as string[])||[]).includes(r.value);
                        return (
                          <label key={r.value} className={cn("flex items-center gap-2 p-3 border-2 rounded-xl cursor-pointer",
                            sel ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-200")}>
                            <input type="checkbox" checked={sel}
                              onChange={() => {
                                const curr = (fd.required_religion as string[])||[];
                                setFd({...fd, required_religion: sel ? curr.filter(x=>x!==r.value) : [...curr,r.value]});
                              }} className="text-primary-500" />
                            <span className="text-sm text-gray-700">{r.label}</span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Leave all unchecked = any religion accepted</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Deal-breakers</label>
                    <div className="space-y-2">
                      {[
                        ["smoking_dealbreaker","Smoking is a deal-breaker"],
                        ["alcohol_dealbreaker","Alcohol is a deal-breaker"],
                        ["children_dealbreaker","Having children is a deal-breaker"],
                      ].map(([k,l]) => (
                        <label key={k} className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
                          <input type="checkbox" onChange={e => setFd({...fd, [k]: e.target.checked})} className="w-4 h-4 text-primary-500" />
                          <span className="text-sm text-gray-700">{l}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Describe your ideal partner</label>
                    <textarea rows={4} maxLength={2000} placeholder="Describe the person you are looking for in your own words. This helps our AI match you better..."
                      onChange={e => setFd({...fd, ideal_partner_description: e.target.value})}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 resize-none" />
                  </div>
                  <Nav current={currentStep} prev={prevStep} onNext={() => next(fd)} isLast />
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Nav({ current, prev, onNext, isLast = false }: {
  current: number; prev: () => void; onNext?: () => void; isLast?: boolean;
}) {
  const { isSaving } = useProfileStore();
  return (
    <div className="flex gap-3 pt-4 border-t border-gray-100 mt-2">
      {current > 1 && (
        <Button type="button" variant="outline" className="flex-1" onClick={prev} leftIcon={<ChevronLeft className="w-4 h-4" />}>
          Back
        </Button>
      )}
      <Button type={onNext ? "button" : "submit"} className="flex-1" onClick={onNext} isLoading={isSaving}
        rightIcon={!isLast ? <ChevronRight className="w-4 h-4" /> : undefined}>
        {isLast ? "Complete Profile 🎉" : "Save & Continue"}
      </Button>
    </div>
  );
}
