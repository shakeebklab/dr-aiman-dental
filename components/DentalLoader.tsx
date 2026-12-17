"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { CLINIC_CONFIG } from "@/lib/data";
import { cn } from "@/lib/utils";

export function DentalLoader() {
  const [fadingOut, setFadingOut] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const minWaitMs = 500;
    const maxWaitMs = 1800;
    const start = Date.now();

    const finishLoading = () => {
      if (cancelled) return;
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, minWaitMs - elapsed);

      window.setTimeout(() => {
        if (cancelled) return;
        setFadingOut(true);
        window.setTimeout(() => {
          if (!cancelled) setUnmounted(true);
        }, 450);
      }, remaining);
    };

    const maxTimer = window.setTimeout(finishLoading, maxWaitMs);

    const onReady = () => {
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      fontsReady.then(finishLoading).catch(finishLoading);
    };

    if (document.readyState === "complete") {
      onReady();
    } else {
      window.addEventListener("load", onReady, { once: true });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(maxTimer);
      window.removeEventListener("load", onReady);
    };
  }, []);

  if (unmounted) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${CLINIC_CONFIG.clinicName}`}
      className={cn(
        "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_20%_20%,rgba(30,132,181,0.16),transparent_42%),radial-gradient(circle_at_80%_80%,rgba(30,132,181,0.12),transparent_40%),#EFF8FF] px-6 transition-all duration-500 ease-out",
        fadingOut ? "pointer-events-none scale-[1.03] opacity-0" : "scale-100 opacity-100",
      )}
    >
      {/* Animated Dental Emblem */}
      <div className="relative flex h-32 w-32 items-center justify-center">
        {/* Soft pulse aura */}
        <span
          aria-hidden="true"
          className="absolute inset-1 animate-ping rounded-full bg-[#1E84B5]/15 [animation-duration:2s]"
        />
        {/* Rotating orbital ring */}
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#1E84B5]/15 border-t-[#1E84B5] border-r-[#5FB7E0] [animation-duration:1.3s]"
        />

        {/* Core Tooth Badge */}
        <div className="relative grid h-24 w-24 place-items-center rounded-full bg-white shadow-[0_20px_50px_rgba(14,56,76,0.14)]">
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M20.5 11C13.8 11 10 16.4 10 23.2C10 31.1 14.5 36.2 16.2 44.5C17.3 50.1 19 54 22.3 54C25.2 54 26.6 49.4 28.4 43.8C29.5 40.4 30.6 38.8 32 38.8C33.4 38.8 34.5 40.4 35.6 43.8C37.4 49.4 38.8 54 41.7 54C45 54 46.7 50.1 47.8 44.5C49.5 36.2 54 31.1 54 23.2C54 16.4 50.2 11 43.5 11C39.2 11 35.6 13.5 32 13.5C28.4 13.5 24.8 11 20.5 11Z"
              fill="#EFF8FF"
              stroke="#1E84B5"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M21 19.5C18.2 20.4 16.8 22.8 16.8 26"
              stroke="#0E384C"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>

          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 grid h-8 w-8 animate-bounce place-items-center rounded-full bg-[#1E84B5] text-white shadow-[0_8px_18px_rgba(30,132,181,0.35)] [animation-duration:1.6s]"
          >
            <Sparkles className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Clinic Title */}
      <div className="mt-7 text-center">
        <p className="text-xl font-bold tracking-[-0.02em] text-[#0E384C] sm:text-2xl">
          {CLINIC_CONFIG.clinicName}
        </p>
        <p className="mt-1.5 text-sm font-medium text-[#527282]">
          Preparing your smile experience...
        </p>
      </div>

      {/* Progress Track */}
      <div className="mt-5 h-1.5 w-52 overflow-hidden rounded-full bg-[#0E384C]/10">
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r from-[#1E84B5] to-[#5FB7E0] transition-all ease-out",
            fadingOut ? "w-full duration-300" : "w-3/4 duration-700",
          )}
        />
      </div>
    </div>
  );
}
