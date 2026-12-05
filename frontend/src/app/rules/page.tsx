"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CityId, RuleEntry } from "@binpulse/shared";
import {
  classifyItemRequest,
  fetchRulesForCity,
  type ClassifyResponse,
} from "@/lib/api";
import { CitySwitcher } from "@/components/CitySwitcher";
import { MultiModalInput } from "@/components/MultiModalInput";
import { StreamMatrix } from "@/components/StreamMatrix";

export default function RulesPage() {
  const [activeCity, setActiveCity] = useState<CityId>("sf-ca");
  const [rules, setRules] = useState<RuleEntry[]>([]);
  const [query, setQuery] = useState("");
  const [isClassifying, setIsClassifying] = useState(false);
  const [classifyResult, setClassifyResult] = useState<ClassifyResponse | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastImageRef = useRef<{ base64: string; mimeType: string } | null>(null);

  // Load municipal rulebook whenever activeCity changes
  useEffect(() => {
    let cancelled = false;

    async function loadRules() {
      try {
        setError(null);
        const data = await fetchRulesForCity(activeCity);
        if (!cancelled) {
          setRules(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load city rules."
          );
        }
      }
    }

    loadRules();
    return () => {
      cancelled = true;
    };
  }, [activeCity]);

  const runClassification = useCallback(
    async (payload: {
      city: CityId;
      text?: string;
      imageBase64?: string;
      mimeType?: string;
    }) => {
      setIsClassifying(true);
      setError(null);
      try {
        const result = await classifyItemRequest(payload);
        setClassifyResult(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to classify item."
        );
      } finally {
        setIsClassifying(false);
      }
    },
    []
  );

  // Debounced text classification
  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery);
    lastImageRef.current = null;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    const trimmed = nextQuery.trim();
    if (!trimmed) {
      setClassifyResult(null);
      return;
    }

    debounceRef.current = setTimeout(() => {
      runClassification({ city: activeCity, text: trimmed });
    }, 450);
  }

  function handleImageClassify(imageBase64: string, mimeType: string) {
    lastImageRef.current = { base64: imageBase64, mimeType };
    runClassification({ city: activeCity, imageBase64, mimeType });
  }

  function handleCityChange(nextCity: CityId) {
    setActiveCity(nextCity);
    const trimmed = query.trim();
    if (trimmed) {
      runClassification({ city: nextCity, text: trimmed });
    } else if (lastImageRef.current) {
      runClassification({
        city: nextCity,
        imageBase64: lastImageRef.current.base64,
        mimeType: lastImageRef.current.mimeType,
      });
    } else {
      setClassifyResult(null);
    }
  }

  function handleClear() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    lastImageRef.current = null;
    setQuery("");
    setClassifyResult(null);
    setError(null);
  }

  function handleSelectCandidate(candidate: RuleEntry) {
    setClassifyResult((prev) =>
      prev
        ? {
            ...prev,
            bin: candidate.bin,
            prep_step: candidate.prep_step,
            matched_rule: candidate,
            needs_confirmation: false,
            classification: {
              ...prev.classification,
              item_guess: candidate.item_tags[0] ?? prev.classification.item_guess,
              material: candidate.material,
            },
          }
        : null
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      <CitySwitcher activeCity={activeCity} onCityChange={handleCityChange} />

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        <section className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            City Rules &amp; Prep Explorer
          </h1>
          <p className="max-w-2xl text-sm text-stone-500">
            Search any item, upload a photo, or use your webcam to check
            municipal sorting rules and prep steps.
          </p>
        </section>

        <MultiModalInput
          activeCity={activeCity}
          query={query}
          isClassifying={isClassifying}
          onQueryChange={handleQueryChange}
          onImageClassify={handleImageClassify}
          onClear={handleClear}
        />

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <StreamMatrix
          rules={rules}
          query={query}
          classifyResult={classifyResult}
          onSelectCandidate={handleSelectCandidate}
        />
      </main>
    </div>
  );
}
