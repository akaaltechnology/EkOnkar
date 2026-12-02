/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Crown,
  Gamepad2,
  Globe2,
  GraduationCap,
  LayoutGrid,
  MoreHorizontal,
  SlidersHorizontal,
  Repeat2,
  Smile,
  X,
} from "lucide-react";
import { AppView } from "../types";

type NavKey = Extract<
  AppView,
  "play" | "dashboard" | "kids" | "review" | "courses" | "languages" | "dictionary" | "planner" | "plans"
>;

interface NavItem {
  key: NavKey;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

/** One list for every screen size, with Lucide icons (ISC licence). */
export const NAV_ITEMS: NavItem[] = [
  { key: "play", label: "Play", Icon: Gamepad2 },
  { key: "kids", label: "Kids", Icon: Smile },
  { key: "courses", label: "Courses", Icon: GraduationCap },
  { key: "review", label: "Review", Icon: Repeat2 },
  { key: "dashboard", label: "Progress", Icon: LayoutGrid },
  { key: "languages", label: "Languages", Icon: Globe2 },
  { key: "dictionary", label: "Meanings", Icon: BookOpen },
  { key: "planner", label: "Planner", Icon: CalendarDays },
  { key: "plans", label: "Plans", Icon: Crown },
];

const TAB_BAR_KEYS: NavKey[] = ["play", "kids", "courses", "review"];

interface NavProps {
  activeView: AppView;
  onNavigate: (key: NavKey) => void;
  /** Opens Settings › Display & layout (shown in the phone "More" sheet). */
  onOpenDisplay?: () => void;
}

/** Desktop and tablet: icon pills in the header. Labels appear from xl screens up. */
export const DesktopNav: React.FC<NavProps> = ({ activeView, onNavigate }) => (
  <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 rounded-2xl p-1 ek-navpills">
    {NAV_ITEMS.map(({ key, label, Icon }) => {
      const active = activeView === key;
      return (
        <button
          key={key}
          type="button"
          title={label}
          aria-current={active ? "page" : undefined}
          onClick={() => onNavigate(key)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 xl:px-3 py-1.5 text-sm font-semibold transition-all whitespace-nowrap ${
            active ? "ek-navpill-active" : "ek-navpill"
          }`}
        >
          <Icon className="w-[18px] h-[18px]" strokeWidth={2.2} />
          <span className={active ? "inline" : "hidden 2xl:inline"}>{label}</span>
        </button>
      );
    })}
  </nav>
);

/** Phones: a bottom tab bar (like native apps) plus a "More" sheet for the rest. */
export const MobileTabBar: React.FC<NavProps> = ({ activeView, onNavigate, onOpenDisplay }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const tabItems = NAV_ITEMS.filter((n) => TAB_BAR_KEYS.includes(n.key));
  const moreItems = NAV_ITEMS.filter((n) => !TAB_BAR_KEYS.includes(n.key));
  const moreActive = moreItems.some((n) => n.key === activeView);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const go = (key: NavKey) => {
    setMoreOpen(false);
    onNavigate(key);
  };

  return (
    <>
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-label="More">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} />
          <div className="relative w-full rounded-t-[28px] ek-sheet p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] ek-bounce-in">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="font-bold text-lg">More</span>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="w-9 h-9 rounded-full grid place-items-center ek-navpill">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {moreItems.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => go(key)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl py-3.5 font-semibold text-sm ${
                    activeView === key ? "ek-navpill-active" : "ek-tile"
                  }`}
                >
                  <Icon className="w-6 h-6" strokeWidth={2.2} />
                  {label}
                </button>
              ))}
              {onOpenDisplay && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenDisplay();
                  }}
                  className="flex flex-col items-center gap-1.5 rounded-2xl py-3.5 font-semibold text-sm ek-tile"
                >
                  <SlidersHorizontal className="w-6 h-6" strokeWidth={2.2} />
                  Display
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <nav
        aria-label="Main navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 ek-glass ek-tabbar border-t ek-tabbar-border"
      >
        <div className="grid grid-cols-5 h-16">
          {tabItems.map(({ key, label, Icon }) => {
            const active = activeView === key;
            return (
              <button
                key={key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => go(key)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  active ? "ek-tab-active" : "ek-tab"
                }`}
              >
                <span className={`grid place-items-center w-12 h-7 rounded-full transition-colors ${active ? "ek-tab-pill" : ""}`}>
                  <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.5 : 2} />
                </span>
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              moreActive ? "ek-tab-active" : "ek-tab"
            }`}
          >
            <span className={`grid place-items-center w-12 h-7 rounded-full ${moreActive ? "ek-tab-pill" : ""}`}>
              <MoreHorizontal className="w-[22px] h-[22px]" />
            </span>
            More
          </button>
        </div>
      </nav>
    </>
  );
};
