/**
 * FileUpload — drag-and-drop image upload with preview and validation.
 */
"use client";
import * as React from "react";
import { Upload, X, Image as ImageIcon, AlertCircle } from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";

export interface FileUploadProps {
  label?: string;
  accept?: string;
  maxSizeMB?: number;
  multiple?: boolean;
  value?: File | File[] | null;
  onChange?: (files: File | File[] | null) => void;
  onUpload?: (files: File[]) => Promise<string[]>;
  uploadedUrls?: string[];
  onRemoveUrl?: (index: number) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
  preview?: boolean;
}

export function FileUpload({
  label,
  accept = "image/jpeg,image/png,image/webp",
  maxSizeMB = 10,
  multiple = false,
  value,
  onChange,
  onUpload,
  uploadedUrls = [],
  onRemoveUrl,
  error,
  helperText,
  required,
  className,
  preview = true,
}: FileUploadProps) {
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [previews, setPreviews] = React.useState<string[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const id = React.useId();

  const validate = (files: File[]): string | null => {
    for (const file of files) {
      if (file.size > maxSizeMB * 1024 * 1024) {
        return `File "${file.name}" exceeds ${maxSizeMB}MB limit`;
      }
      const allowedTypes = accept.split(",").map((t) => t.trim());
      if (!allowedTypes.some((t) => file.type.match(t.replace("*", ".*")))) {
        return `File type "${file.type}" is not allowed`;
      }
    }
    return null;
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const validationError = validate(fileArray);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    setLocalError(null);

    // Generate previews
    if (preview) {
      const newPreviews = await Promise.all(
        fileArray.map(
          (file) =>
            new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = (e) => resolve(e.target?.result as string);
              reader.readAsDataURL(file);
            })
        )
      );
      setPreviews(newPreviews);
    }

    const result = multiple ? fileArray : fileArray[0];
    onChange?.(result as File | File[]);

    if (onUpload) {
      setUploading(true);
      try {
        await onUpload(fileArray);
      } finally {
        setUploading(false);
      }
    }
  };

  const displayError = error || localError;

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
          {required && <span className="text-primary-500 ml-1" aria-hidden="true">*</span>}
        </label>
      )}

      {/* Drop zone */}
      <div
        role="button"
        aria-label={`Upload ${label || "file"}`}
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative w-full border-2 border-dashed rounded-2xl p-6 transition-all duration-200",
          "flex flex-col items-center justify-center gap-3 cursor-pointer text-center",
          dragging ? "border-primary-400 bg-primary-50" : "border-gray-200 hover:border-primary-300 hover:bg-gray-50",
          displayError && "border-red-400 bg-red-50",
          uploading && "opacity-60 cursor-not-allowed"
        )}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
          disabled={uploading}
          required={required}
        />

        {uploading ? (
          <>
            <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-500">Uploading...</p>
          </>
        ) : (
          <>
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center",
              dragging ? "bg-primary-100" : "bg-gray-100"
            )}>
              <Upload className={cn("w-6 h-6", dragging ? "text-primary-500" : "text-gray-400")} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">
                Drag & drop or{" "}
                <span className="text-primary-500 underline">browse</span>
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {accept.split(",").join(", ")} · Max {maxSizeMB}MB
                {multiple && " · Multiple files allowed"}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Uploaded URL previews */}
      {uploadedUrls.length > 0 && (
        <div className="flex flex-wrap gap-3 mt-3">
          {uploadedUrls.map((url, i) => (
            <div key={i} className="relative group">
              <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-gray-200">
                <img src={url} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
              </div>
              {onRemoveUrl && (
                <button
                  type="button"
                  onClick={() => onRemoveUrl(i)}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Local file previews */}
      {preview && previews.length > 0 && uploadedUrls.length === 0 && (
        <div className="flex flex-wrap gap-3 mt-3">
          {previews.map((src, i) => (
            <div key={i} className="w-20 h-20 rounded-xl overflow-hidden border-2 border-primary-200">
              <img src={src} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      )}

      {displayError && (
        <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          {displayError}
        </p>
      )}
      {helperText && !displayError && (
        <p className="mt-1.5 text-xs text-gray-500">{helperText}</p>
      )}
    </div>
  );
}
