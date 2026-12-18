"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { services } from "@/lib/data";

export type BookingTab = "book" | "track";

interface BookingContextValue {
  selectedService: string;
  setSelectedService: (service: string) => void;
  activeTab: BookingTab;
  setActiveTab: (tab: BookingTab) => void;
  preferredDate: string;
  setPreferredDate: (date: string) => void;
  preferredTime: string;
  setPreferredTime: (time: string) => void;
  trackingCode: string;
  setTrackingCode: (code: string) => void;
  trackingEmail: string;
  setTrackingEmail: (email: string) => void;
  selectionVersion: number;
  jumpToBooking: (options?: {
    service?: string;
    tab?: BookingTab;
    date?: string;
    time?: string;
    trackingCode?: string;
    trackingEmail?: string;
  }) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [selectedService, setSelectedService] = useState(
    services[0]?.title ?? "General dental care",
  );
  const [activeTab, setActiveTab] = useState<BookingTab>("book");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingEmail, setTrackingEmail] = useState("");
  const [selectionVersion, setSelectionVersion] = useState(0);

  const jumpToBooking = useCallback(
    (options?: {
      service?: string;
      tab?: BookingTab;
      date?: string;
      time?: string;
      trackingCode?: string;
      trackingEmail?: string;
    }) => {
      if (options?.service) {
        setSelectedService(options.service);
      }
      if (options?.tab) {
        setActiveTab(options.tab);
      }
      if (options?.date !== undefined) {
        setPreferredDate(options.date);
      }
      if (options?.time !== undefined) {
        setPreferredTime(options.time);
      }
      if (options?.trackingCode !== undefined) {
        setTrackingCode(options.trackingCode);
      }
      if (options?.trackingEmail !== undefined) {
        setTrackingEmail(options.trackingEmail);
      }
      setSelectionVersion((v) => v + 1);

      const target = document.getElementById("contact");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [],
  );

  return (
    <BookingContext.Provider
      value={{
        selectedService,
        setSelectedService,
        activeTab,
        setActiveTab,
        preferredDate,
        setPreferredDate,
        preferredTime,
        setPreferredTime,
        trackingCode,
        setTrackingCode,
        trackingEmail,
        setTrackingEmail,
        selectionVersion,
        jumpToBooking,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error("useBooking must be used within a BookingProvider");
  }
  return ctx;
}
