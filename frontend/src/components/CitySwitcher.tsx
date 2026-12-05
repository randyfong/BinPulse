"use client";

import type { CityId } from "@binpulse/shared";
import { CITY_IDS } from "@binpulse/shared";
import { CITY_META } from "@/lib/api";

interface CitySwitcherProps {
  activeCity: CityId;
  onCityChange: (city: CityId) => void;
}

const NAV_TABS = [
  { id: "live-scan", label: "Live Scan", active: false },
  { id: "sort-score", label: "Sort Score", active: false },
  { id: "city-rules", label: "City Rules", active: true },
  { id: "building-view", label: "Building View", active: false },
] as const;

export function CitySwitcher({ activeCity, onCityChange }: CitySwitcherProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-sm font-bold tracking-tight text-white shadow-sm">
            B
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-stone-900">
              BinPulse
            </span>
            <span className="text-xs text-stone-500">Official City Rules</span>
          </div>
        </div>

        {/* Center: Navigation Tabs */}
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={!tab.active}
              className={
                tab.active
                  ? "relative py-2 text-sm font-semibold text-stone-900 after:absolute after:inset-x-0 after:-bottom-[15px] after:h-0.5 after:rounded-full after:bg-stone-900"
                  : "cursor-default py-2 text-sm font-medium text-stone-400 transition-colors hover:text-stone-600"
              }
              title={tab.active ? undefined : "Coming soon"}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Right: City Switcher Pills */}
        <div
          role="group"
          aria-label="Select municipality"
          className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-white p-1 shadow-xs"
        >
          {CITY_IDS.map((cityId) => {
            const isActive = cityId === activeCity;
            return (
              <button
                key={cityId}
                type="button"
                onClick={() => onCityChange(cityId)}
                aria-pressed={isActive}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? "bg-stone-900 text-white shadow-xs"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                {CITY_META[cityId].label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
