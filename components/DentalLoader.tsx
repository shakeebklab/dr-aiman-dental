"use client";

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
        }, 420);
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
        "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAFBFD] px-6 transition-all duration-400 ease-out",
        fadingOut ? "pointer-events-none opacity-0" : "opacity-100",
      )}
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-2 border-[#0B2A38]/10 border-t-[#1574A3] [animation-duration:1.1s]"
        />
        <div className="grid h-[72px] w-[72px] place-items-center rounded-full border border-[#0B2A38]/8 bg-white shadow-[0_12px_32px_rgba(11,42,56,0.08)]">
          <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none" aria-hidden="true">
            <path
              d="M20.5 11C13.8 11 10 16.4 10 23.2C10 31.1 14.5 36.2 16.2 44.5C17.3 50.1 19 54 22.3 54C25.2 54 26.6 49.4 28.4 43.8C29.5 40.4 30.6 38.8 32 38.8C33.4 38.8 34.5 40.4 35.6 43.8C37.4 49.4 38.8 54 41.7 54C45 54 46.7 50.1 47.8 44.5C49.5 36.2 54 31.1 54 23.2C54 16.4 50.2 11 43.5 11C39.2 11 35.6 13.5 32 13.5C28.4 13.5 24.8 11 20.5 11Z"
              fill="#E7F4FA"
              stroke="#1574A3"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M21 19.5C18.2 20.4 16.8 22.8 16.8 26"
              stroke="#0B2A38"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      <p className="font-display mt-6 text-xl font-semibold tracking-[-0.02em] text-[#0B2A38] sm:text-2xl">
        {CLINIC_CONFIG.clinicName}
      </p>
      <p className="mt-1.5 text-sm text-[#4A6572]">Preparing your smile experience...</p>

      <div className="mt-5 h-1 w-44 overflow-hidden rounded-full bg-[#0B2A38]/10">
        <div
          className={cn(
            "h-full rounded-full bg-[#1574A3] transition-all ease-out",
            fadingOut ? "w-full duration-300" : "w-3/4 duration-700",
          )}
        />
      </div>
    </div>
  );
}
