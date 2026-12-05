"use client";

import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { Search, ImagePlus, Camera, X, Loader2, ShieldCheck } from "lucide-react";
import type { CityId } from "@binpulse/shared";
import { CITY_META } from "@/lib/api";
import { WebcamDrawer } from "./WebcamDrawer";

interface MultiModalInputProps {
  activeCity: CityId;
  query: string;
  isClassifying: boolean;
  onQueryChange: (value: string) => void;
  onImageClassify: (imageBase64: string, mimeType: string) => void;
  onClear: () => void;
}

const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function MultiModalInput({
  activeCity,
  query,
  isClassifying,
  onQueryChange,
  onImageClassify,
  onClear,
}: MultiModalInputProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isWebcamOpen, setIsWebcamOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function processFile(file: File) {
    setUploadError(null);
    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      setUploadError("Please upload a JPEG, PNG, or WebP image.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.split(",")[1];
      if (base64) {
        onImageClassify(base64, file.type);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }

  return (
    <div className="w-full">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-wrap items-center gap-2 rounded-2xl border bg-white px-4 py-2.5 shadow-sm transition-all ${
          isDragging
            ? "border-stone-900 ring-2 ring-stone-900/10"
            : "border-stone-200 focus-within:border-stone-400 focus-within:ring-2 focus-within:ring-stone-900/5"
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-stone-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder='Search an item or material (e.g. "plastic film", "coffee cup", "foil")...'
          className="min-w-[200px] flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
          aria-label="Search an item or material"
        />

        {isClassifying && (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-stone-500"
            aria-label="Classifying"
          />
        )}

        {query && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center gap-1.5 border-l border-stone-200 pl-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
            title="Upload an image (JPEG, PNG, WebP)"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Upload</span>
          </button>

          <button
            type="button"
            onClick={() => setIsWebcamOpen((prev) => !prev)}
            aria-pressed={isWebcamOpen}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isWebcamOpen
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            }`}
            title="Use laptop webcam"
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Webcam</span>
          </button>
        </div>

        {/* Right-aligned Grounding Badge */}
        <div className="hidden items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600 lg:inline-flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>{CITY_META[activeCity].grounding}</span>
        </div>
      </div>

      {uploadError && (
        <p className="mt-2 text-xs text-red-600">{uploadError}</p>
      )}

      <WebcamDrawer
        isOpen={isWebcamOpen}
        isClassifying={isClassifying}
        onClose={() => setIsWebcamOpen(false)}
        onCapture={(base64, mimeType) => {
          onImageClassify(base64, mimeType);
        }}
      />
    </div>
  );
}
