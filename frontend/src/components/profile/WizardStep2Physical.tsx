/**
 * Wizard Step 2 — Physical profile: height, body type, photo upload, privacy.
 */
"use client";
import { useState } from "react";
import { RadioGroup } from "@/components/forms/RadioGroup";
import { RangeSlider } from "@/components/forms/RangeSlider";
import { FileUpload } from "@/components/forms/FileUpload";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { useProfileStore } from "@/store/profileStore";
import toast from "react-hot-toast";

const BODY_TYPES = [
  { value: "slim",         label: "Slim",         icon: <span className="text-xl">🌿</span> },
  { value: "athletic",     label: "Athletic",     icon: <span className="text-xl">💪</span> },
  { value: "average",      label: "Average",      icon: <span className="text-xl">⚖️</span> },
  { value: "full_figured", label: "Full Figured", icon: <span className="text-xl">🌺</span> },
];

interface Props { onNext: () => void; onPrev: () => void; }

export function WizardStep2Physical({ onNext, onPrev }: Props) {
  const { profile, updateProfile, isSaving, setSaving } = useProfileStore();
  const [height, setHeight]         = useState<number>(profile?.height_cm ?? 165);
  const [bodyType, setBodyType]     = useState<string>(profile?.body_type ?? "");
  const [photosPrivate, setPhotosPrivate] = useState(profile?.photos_private ?? true);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>(
    (profile?.photo_gallery as string[]) ?? []
  );

  const handlePhotoUpload = async (files: File[]): Promise<string[]> => {
    setSaving(true);
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        form.append("is_primary", String(uploadedPhotos.length === 0 && uploaded.length === 0));
        const res = await apiClient.post("/profiles/me/photos", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        // Prefix with backend URL so browser can load the image
        const url = `http://localhost:8000${res.data.photo_url}`;
        uploaded.push(url);
      }
      setUploadedPhotos((prev) => [...prev, ...uploaded]);
      toast.success(`${uploaded.length} photo${uploaded.length > 1 ? "s" : ""} uploaded`);
    } catch (err: any) {
      const detail = err?.response?.data?.detail || "Photo upload failed";
      toast.error(detail);
    } finally {
      setSaving(false);
    }
    return uploaded;
  };

  const handleRemovePhoto = async (index: number) => {
    try {
      await apiClient.delete(`/profiles/me/photos/${index}`);
      setUploadedPhotos((prev) => prev.filter((_, i) => i !== index));
      toast.success("Photo removed");
    } catch {
      toast.error("Failed to remove photo");
    }
  };

  const handleNext = async () => {
    setSaving(true);
    try {
      const payload = {
        height_cm: height,
        body_type: bodyType || undefined,
        photos_private: photosPrivate,
      };
      await apiClient.put("/profiles/me/step/2", payload);
      updateProfile(payload);
      onNext();
    } catch {
      toast.error("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Height Slider */}
      <RangeSlider
        label="Height"
        min={140}
        max={215}
        step={1}
        value={height}
        onChange={setHeight}
        formatValue={(v) => `${v} cm  (${Math.floor(v / 30.48)}′${Math.round((v % 30.48) / 2.54)}″)`}
        helperText="Drag the slider to set your height"
        showValue
      />

      {/* Body Type */}
      <RadioGroup
        name="body_type"
        label="Body Type"
        layout="cards"
        value={bodyType}
        onChange={setBodyType}
        options={BODY_TYPES}
        helperText="Choose the option that best describes you"
      />

      {/* Profile Photos */}
      <FileUpload
        label="Profile Photos"
        accept="image/jpeg,image/png,image/webp"
        maxSizeMB={10}
        multiple
        uploadedUrls={uploadedPhotos}
        onUpload={handlePhotoUpload}
        onRemoveUrl={handleRemovePhoto}
        helperText={`Upload up to 6 photos. ${uploadedPhotos.length}/6 uploaded.`}
        preview
      />

      {/* Photo Privacy */}
      <RadioGroup
        name="photos_private"
        label="Photo Privacy"
        layout="list"
        value={photosPrivate ? "private" : "public"}
        onChange={(v) => setPhotosPrivate(v === "private")}
        options={[
          {
            value: "private",
            label: "🔒 Private — Only visible after mutual match",
            description: "Photos are blurred until you accept someone's interest. Recommended.",
          },
          {
            value: "public",
            label: "👁️ Public — Visible to all approved members",
            description: "Anyone browsing can see your photos without matching first.",
          },
        ]}
      />

      {/* Navigation */}
      <div className="flex gap-3 pt-4 border-t border-gray-100">
        <Button type="button" variant="outline" className="flex-1" onClick={onPrev}
          leftIcon={<ChevronLeft className="w-4 h-4" />}>
          Back
        </Button>
        <Button className="flex-1" onClick={handleNext} isLoading={isSaving}
          rightIcon={<ChevronRight className="w-4 h-4" />}>
          Continue
        </Button>
      </div>
    </div>
  );
}
