"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X, Loader2 } from "lucide-react";

interface WebcamDrawerProps {
  isOpen: boolean;
  isClassifying: boolean;
  onClose: () => void;
  onCapture: (imageBase64: string, mimeType: string) => void;
}

export function WebcamDrawer({
  isOpen,
  isClassifying,
  onClose,
  onCapture,
}: WebcamDrawerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setIsReady(false);
      setError(null);
      return;
    }

    let cancelled = false;

    async function startCamera() {
      try {
        setError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not access camera. Check browser permissions."
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  function handleCapture() {
    const video = videoRef.current;
    if (!video || !isReady) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.split(",")[1];
    if (base64) {
      onCapture(base64, "image/jpeg");
    }
  }

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-stone-800">
          <Camera className="h-4 w-4 text-stone-500" />
          <span>Laptop Webcam Capture</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          aria-label="Close webcam drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error ? (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-xl bg-stone-900">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-1 flex-col items-start gap-2">
            <p className="text-xs text-stone-500">
              Hold the item in frame and click Capture &amp; Classify to
              identify the material and municipal bin.
            </p>
            <button
              type="button"
              onClick={handleCapture}
              disabled={!isReady || isClassifying}
              className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isClassifying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Classifying...</span>
                </>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5" />
                  <span>Capture &amp; Classify</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
