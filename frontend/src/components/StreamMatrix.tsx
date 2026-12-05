"use client";

import type { BinType, RuleEntry } from "@binpulse/shared";
import type { ClassifyResponse } from "@/lib/api";
import { AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";

interface StreamMatrixProps {
  rules: RuleEntry[];
  query: string;
  classifyResult: ClassifyResponse | null;
  onSelectCandidate: (candidate: RuleEntry) => void;
}

interface StreamConfig {
  bin: BinType;
  title: string;
  subtitle: string;
  dotClass: string;
  calloutClass: string;
  calloutTitleClass: string;
  activeRingClass: string;
  defaultPrep: string;
}

const STREAMS: StreamConfig[] = [
  {
    bin: "recycle",
    title: "Recycle · Blue",
    subtitle: "Clean, dry paper, cardboard, metal cans, glass & rigid plastics.",
    dotClass: "bg-blue-600",
    calloutClass: "bg-blue-50/80 border-blue-200/80 text-blue-950",
    calloutTitleClass: "text-blue-700",
    activeRingClass: "ring-2 ring-blue-500 border-blue-300",
    defaultPrep: "Empty, rinse lightly, and keep items loose (never bagged).",
  },
  {
    bin: "compost",
    title: "Compost · Green",
    subtitle: "Food scraps, yard trimmings, and uncoated food-soiled paper.",
    dotClass: "bg-emerald-600",
    calloutClass: "bg-emerald-50/80 border-emerald-200/80 text-emerald-950",
    calloutTitleClass: "text-emerald-700",
    activeRingClass: "ring-2 ring-emerald-500 border-emerald-300",
    defaultPrep: "Remove plastic stickers, twist ties, and non-compostable liners.",
  },
  {
    bin: "trash",
    title: "Trash · Black",
    subtitle: "Plastic film, multi-layer wrappers, foam, and contaminated items.",
    dotClass: "bg-stone-900",
    calloutClass: "bg-stone-100 border-stone-200 text-stone-900",
    calloutTitleClass: "text-stone-700",
    activeRingClass: "ring-2 ring-stone-800 border-stone-400",
    defaultPrep: "When in doubt, keep non-recyclables out of Blue & Green to avoid contamination.",
  },
];

export function StreamMatrix({
  rules,
  query,
  classifyResult,
  onSelectCandidate,
}: StreamMatrixProps) {
  const normalizedQuery = query.trim().toLowerCase();

  return (
    <div className="space-y-4">
      {/* Ambiguity Confirmation Banner */}
      {classifyResult?.needs_confirmation &&
        classifyResult.candidates.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="flex-1 space-y-2.5">
                <div>
                  <p className="text-sm font-semibold text-amber-950">
                    Quick confirmation needed
                  </p>
                  <p className="text-xs text-amber-800">
                    {classifyResult.uncertainty_prompt ??
                      `We detected "${classifyResult.classification.item_guess}" (${Math.round(
                        classifyResult.classification.confidence * 100
                      )}% confidence). Tap the closest match:`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {classifyResult.candidates.slice(0, 2).map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      onClick={() => onSelectCandidate(candidate)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-900 shadow-2xs transition-all hover:border-stone-900 hover:bg-stone-900 hover:text-white"
                    >
                      <span>{candidate.item_tags[0] ?? candidate.id}</span>
                      <span className="text-stone-400">·</span>
                      <span className="capitalize text-stone-500">
                        {candidate.bin}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Matched Classification Summary */}
      {classifyResult && !classifyResult.needs_confirmation && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <p className="text-sm text-stone-700">
              Identified{" "}
              <span className="font-semibold text-stone-900">
                {classifyResult.classification.item_guess}
              </span>{" "}
              ({classifyResult.classification.material.replace("_", " ")}) →{" "}
              <span className="font-semibold capitalize text-stone-900">
                {classifyResult.bin}
              </span>
            </p>
          </div>
          {classifyResult.matched_rule?.official_url && (
            <a
              href={classifyResult.matched_rule.official_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"
            >
              <span>{classifyResult.matched_rule.official_ref}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {/* 3-Stream Matrix */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {STREAMS.map((stream) => {
          const isMatchedStream = classifyResult?.bin === stream.bin;
          const streamRules = rules.filter((r) => r.bin === stream.bin);

          const filteredRules = normalizedQuery
            ? streamRules.filter(
                (r) =>
                  r.material.toLowerCase().includes(normalizedQuery) ||
                  r.prep_step.toLowerCase().includes(normalizedQuery) ||
                  r.item_tags.some((tag) =>
                    tag.toLowerCase().includes(normalizedQuery)
                  )
              )
            : streamRules;

          const activePrep =
            isMatchedStream && classifyResult?.prep_step
              ? classifyResult.prep_step
              : streamRules[0]?.prep_step ?? stream.defaultPrep;

          const exampleItems = filteredRules
            .flatMap((r) => r.item_tags.slice(0, 2))
            .slice(0, 8);

          return (
            <section
              key={stream.bin}
              aria-label={stream.title}
              className={`flex flex-col rounded-3xl border bg-white p-6 shadow-xs transition-all ${
                isMatchedStream
                  ? stream.activeRingClass
                  : "border-stone-200/90"
              }`}
            >
              {/* Card Header */}
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-3 w-3 rounded-full ${stream.dotClass}`}
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold tracking-tight text-stone-900">
                    {stream.title}
                  </h2>
                </div>
                {isMatchedStream && (
                  <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Best Match
                  </span>
                )}
              </div>

              {/* Stream Summary */}
              <p className="mb-4 text-xs leading-relaxed text-stone-500">
                {stream.subtitle}
              </p>

              {/* Prep Rule / When in Doubt Callout */}
              <div
                className={`mb-5 rounded-2xl border p-3.5 ${stream.calloutClass}`}
              >
                <p
                  className={`mb-1 text-[11px] font-bold uppercase tracking-wider ${stream.calloutTitleClass}`}
                >
                  {stream.bin === "trash" && !isMatchedStream
                    ? "When in doubt"
                    : "Prep Rule"}
                </p>
                <p className="text-xs leading-relaxed">{activePrep}</p>
              </div>

              {/* Bulleted Example Items */}
              <div className="mt-auto">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  {normalizedQuery ? "Matching items" : "Common examples"}
                </p>
                {exampleItems.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-stone-700">
                    {exampleItems.map((item, idx) => (
                      <li key={`${stream.bin}-${item}-${idx}`} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-stone-300" />
                        <span className="capitalize">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs italic text-stone-400">
                    No matching items in this stream.
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
