"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  SearchCheck,
  Send,
  X,
  XCircle,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useBooking, type BookingTab } from "@/components/BookingProvider";
import {
  CLINIC_DATA_EVENT,
  createAppointment,
  fetchBlockedDates,
  fetchClinicTimeSlots,
  fetchDynamicServices,
  fetchUnavailableSlots,
  getRecentPatientBookings,
  isSundayISO,
  trackAppointmentStatus,
  type DynamicServiceItem,
  type TrackedAppointment,
} from "@/lib/clinic-store";
import { CLINIC_CONFIG, doctors, services as defaultServices } from "@/lib/data";
import { cn } from "@/lib/utils";

/*
  ============================================================================
  OPTIONAL LIVE AI EMBED (Botpress / Chatbase)
  To replace this built-in free conversational receptionist with a live
  Botpress or Chatbase widget later, paste your provider's <script> tag in
  app/layout.tsx (inside <body> using next/script) and remove <ChatWidget />.
  ============================================================================
*/

type FlowState =
  | "idle"
  | "book:service"
  | "book:date"
  | "book:time"
  | "book:name"
  | "book:email"
  | "book:phone"
  | "track:code"
  | "track:email";

type ChatAction =
  | { kind: "message"; label: string; text: string }
  | { kind: "service-info"; label: string; service: DynamicServiceItem }
  | { kind: "start-booking"; label: string; service?: string }
  | { kind: "pick-date"; label: string; iso: string; display: string }
  | { kind: "pick-slot"; label: string; slot: string }
  | { kind: "skip-phone"; label: string }
  | { kind: "start-track"; label: string }
  | { kind: "track-recent"; label: string; code: string; email: string }
  | { kind: "cancel-flow"; label: string }
  | { kind: "jump-form"; label: string; service?: string; tab?: BookingTab }
  | { kind: "call"; label: string; href: string };

interface BookingReceipt {
  bookingCode: string;
  service: string;
  servicePrice: string;
  preferredDate: string;
  preferredTime: string;
  email: string;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  actions?: ChatAction[];
  bookingReceipt?: BookingReceipt;
  trackedStatus?: {
    record: TrackedAppointment;
    email: string;
  };
}

interface BookingDraft {
  service?: string;
  servicePrice?: string;
  date?: string;
  time?: string;
  fullName?: string;
  email?: string;
}

const QUICK_REPLIES = [
  "Services & Pricing",
  "Book in Chat",
  "Track Status",
  "Meet Doctors",
  "Hours & Location",
] as const;

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatServiceTitle(title: string): string {
  return title.replace(/\b\w/g, (l) => l.toUpperCase());
}

function getNextOpenDates(
  blockedDateSet: Set<string>,
  count = 6,
): Array<{ iso: string; display: string }> {
  const results: Array<{ iso: string; display: string }> = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  let guard = 0;

  while (results.length < count && guard < 45) {
    const iso = toISODate(cursor);
    if (cursor.getDay() !== 0 && !blockedDateSet.has(iso)) {
      results.push({
        iso,
        display: cursor.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return results;
}

function AnimatedAriaRobot({
  size = 44,
  animated = true,
  className,
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn(animated && "robo-float", "shrink-0", className)}
    >
      <g className={animated ? "robo-antenna" : undefined}>
        <line
          x1="32"
          y1="14"
          x2="32"
          y2="6"
          stroke="#5FD3F3"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="5.5" r="3.4" fill="#5FD3F3" />
        <circle cx="31" cy="4.4" r="1.1" fill="#FFFFFF" fillOpacity="0.9" />
      </g>
      <rect x="8.5" y="26" width="5.5" height="12" rx="2.75" fill="#1574A3" />
      <rect x="50" y="26" width="5.5" height="12" rx="2.75" fill="#1574A3" />
      <rect
        x="13"
        y="15"
        width="38"
        height="31"
        rx="12"
        fill="#FFFFFF"
        stroke="#0B2A38"
        strokeWidth="2.2"
      />
      <path d="M21 19.5H36" stroke="#E7F4FA" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="18" y="21.5" width="28" height="18" rx="7" fill="#0B2A38" />
      <path
        d="M21 25.5C21 24.4 21.9 23.5 23 23.5H32"
        stroke="#5FD3F3"
        strokeOpacity="0.28"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <g className={animated ? "robo-blink" : undefined}>
        <rect x="24" y="26.5" width="4.6" height="5.6" rx="2.3" fill="#5FD3F3" />
        <rect x="35.4" y="26.5" width="4.6" height="5.6" rx="2.3" fill="#5FD3F3" />
        <circle cx="25.5" cy="28" r="1" fill="#FFFFFF" />
        <circle cx="36.9" cy="28" r="1" fill="#FFFFFF" />
      </g>
      <path
        d="M28 34.5C29.4 36 34.6 36 36 34.5"
        stroke="#5FD3F3"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="28" y="46" width="8" height="3.5" rx="1.5" fill="#1574A3" />
      <rect
        x="21"
        y="49"
        width="22"
        height="11"
        rx="5.5"
        fill="#FFFFFF"
        stroke="#0B2A38"
        strokeWidth="2"
      />
      <circle cx="32" cy="54.5" r="2.6" fill="#1574A3" />
      <circle cx="32" cy="54.5" r="1" fill="#5FD3F3" />
      <path
        d="M20.5 52C17.5 52.5 16 54.5 16 56.5"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="56.5" r="2" fill="#5FD3F3" />
      <g className={animated ? "robo-wave" : undefined}>
        <path
          d="M43.5 52C47.2 51.4 49.5 48.2 51 44.5"
          stroke="#FFFFFF"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <circle cx="51.2" cy="43.8" r="2.6" fill="#5FD3F3" stroke="#0B2A38" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

function buildWelcomeMessage(): ChatMessage {
  return {
    id: "welcome",
    sender: "bot",
    text: `Hi! I'm Aria, the AI Dental Receptionist at ${CLINIC_CONFIG.clinicName}.\n\nI can answer clinic questions, show live prices, book your appointment right here in chat, or check your booking status!`,
    actions: [
      { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
      { kind: "start-booking", label: "Book in Chat" },
      { kind: "start-track", label: "Track Status" },
    ],
  };
}

function buildServiceInfoReply(svc: DynamicServiceItem): Omit<ChatMessage, "id" | "sender"> {
  return {
    text: `${formatServiceTitle(svc.title)}\n• Fee: ${svc.priceRange}\n• Visit length: ${svc.duration}\n\n${svc.description}\n\nWould you like to book this right here in chat?`,
    actions: [
      { kind: "start-booking", label: "Book in Chat", service: svc.title },
      { kind: "message", label: "Other Services", text: "Services & Pricing" },
      { kind: "jump-form", label: "Open Full Form", service: svc.title, tab: "book" },
    ],
  };
}

function buildConversationalReply(
  rawInput: string,
  liveServices: DynamicServiceItem[],
): Omit<ChatMessage, "id" | "sender"> {
  const input = rawInput.toLowerCase();

  // Greetings
  if (/^(hi|hello|hey|salam|assalam|aoa|good morning|good afternoon|good evening)\b/.test(input)) {
    return {
      text: `Hello! Great to hear from you. How can I help your smile today at ${CLINIC_CONFIG.clinicName}?`,
      actions: [
        { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
        { kind: "start-booking", label: "Book in Chat" },
        { kind: "start-track", label: "Track Status" },
      ],
    };
  }

  // Thanks / closing
  if (/\b(thanks|thank you|thx|shukriya|appreciate|bye|goodbye)\b/.test(input)) {
    return {
      text: `You're very welcome! I'm right here anytime you need live pricing, open slots, or status updates. Wishing you a healthy smile!`,
      actions: [
        { kind: "start-booking", label: "Book in Chat" },
        { kind: "message", label: "Hours & Location", text: "Hours & Location" },
      ],
    };
  }

  // Doctors / Team
  if (/\b(doctor|doctors|dentist|dentists|team|specialist|who|dr\.|vance|mercer|bennett)\b/.test(input)) {
    const teamLines = doctors.map((d) => `• ${d.name} — ${d.role}`).join("\n");
    return {
      text: `Meet our clinical team at ${CLINIC_CONFIG.clinicName}:\n${teamLines}\n\nEvery visit is calm, personalized, and led by experienced specialists.`,
      actions: [
        { kind: "start-booking", label: "Book with Our Team" },
        { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
      ],
    };
  }

  // Dental anxiety / Pain / Comfort
  if (/\b(scared|afraid|anxious|anxiety|nervous|fear|hurt|painful|gentle|comfort|numbing|sedation)\b/.test(input)) {
    return {
      text: `Feeling nervous about the dentist is completely normal! ${CLINIC_CONFIG.leadDoctorName} and our team specialize in gentle, comfort-first visits—we explain every step before we begin, move at your pace, and use modern gentle numbing techniques.`,
      actions: [
        { kind: "start-booking", label: "Book a Gentle Consult" },
        { kind: "message", label: "Meet Doctors", text: "Meet Doctors" },
      ],
    };
  }

  // Emergency care
  if (/\b(emergency|urgent|pain|toothache|ache|broken|crack|bleed|swollen|abscess)\b/.test(input)) {
    return {
      text: `We reserve same-day slots for urgent dental pain, broken teeth, and swelling. Call us right away at ${CLINIC_CONFIG.phone}, or book an urgent visit directly here in chat.`,
      actions: [
        { kind: "call", label: `Call ${CLINIC_CONFIG.phone}`, href: CLINIC_CONFIG.phoneHref },
        { kind: "start-booking", label: "Book Urgent Slot in Chat", service: liveServices[0]?.title },
      ],
    };
  }

  // Kids / Family / First visit
  if (/\b(kid|kids|child|children|family|first visit|checkup|what to expect)\b/.test(input)) {
    return {
      text: `We welcome patients of all ages—children, adults, and seniors! Your first visit typically includes a gentle exam, digital diagnostics if needed, and a clear, personalized care plan with transparent pricing before any treatment starts.`,
      actions: [
        { kind: "start-booking", label: "Book First Visit in Chat", service: liveServices[0]?.title },
        { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
      ],
    };
  }

  // Match any specific live service dynamically (supports admin-added services!)
  const words = input.split(/\W+/).filter((w) => w.length >= 4);
  const matchedService = liveServices.find((s) => {
    const titleLower = s.title.toLowerCase();
    return words.some((word) => {
      if (word === "dental" || word === "care" || word === "teeth") return false;
      return titleLower.includes(word);
    });
  });
  if (matchedService) {
    return buildServiceInfoReply(matchedService);
  }

  // Services & Pricing overview (pills stay inside chat!)
  if (/\b(service|services|price|pricing|cost|how much|fee|treatment|menu|list)\b/.test(input)) {
    const priceLines = liveServices
      .map((s) => `• ${formatServiceTitle(s.title)}: ${s.priceRange} (${s.duration})`)
      .join("\n");
    return {
      text: `Here is our live fee guide at ${CLINIC_CONFIG.clinicName}:\n${priceLines}\n\nTap any treatment below for full details (without leaving chat):`,
      actions: [
        ...liveServices.slice(0, 4).map((s) => ({
          kind: "service-info" as const,
          label: formatServiceTitle(s.title),
          service: s,
        })),
        { kind: "start-booking", label: "Book in Chat" },
      ],
    };
  }

  // Opening hours & location
  if (/\b(hour|hours|open|close|when|address|location|where|city|parking|direction|sunday)\b/.test(input)) {
    return {
      text: `We're open ${CLINIC_CONFIG.hours} (closed Sundays) at:\n${CLINIC_CONFIG.address}\n\nFree validated patient parking is available right behind the building.`,
      actions: [
        { kind: "start-booking", label: "Book in Chat" },
        { kind: "call", label: `Call ${CLINIC_CONFIG.phone}`, href: CLINIC_CONFIG.phoneHref },
      ],
    };
  }

  // Insurance & Payment
  if (/\b(insurance|payment|finance|financing|plan|cover|delta|cigna|aetna|card)\b/.test(input)) {
    return {
      text: `We accept 75+ major dental insurance plans and handle claim filing for you. Flexible monthly payment options are also available for implants, cosmetic treatments, and larger care plans.`,
      actions: [
        { kind: "start-booking", label: "Book & Verify Insurance" },
        { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
      ],
    };
  }

  // Fallback
  return {
    text: `I can help you right here in chat! Try asking about:\n• Live treatment prices & details\n• Booking an open slot step-by-step\n• Checking your appointment status\n• Our doctors, hours, parking, or insurance`,
    actions: [
      { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
      { kind: "start-booking", label: "Book in Chat" },
      { kind: "start-track", label: "Track Status" },
      { kind: "message", label: "Meet Doctors", text: "Meet Doctors" },
    ],
  };
}

export function ChatWidget() {
  const pathname = usePathname();
  const { jumpToBooking } = useBooking();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [flow, setFlow] = useState<FlowState>("idle");
  const [bookingDraft, setBookingDraft] = useState<BookingDraft>({});
  const [trackDraftCode, setTrackDraftCode] = useState("");

  const [liveServices, setLiveServices] = useState<DynamicServiceItem[]>(() =>
    defaultServices.map((s) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      priceRange: s.priceRange,
      duration: s.duration,
    })),
  );

  useEffect(() => {
    const sync = () => {
      fetchDynamicServices()
        .then((list) => {
          if (list.length > 0) setLiveServices(list);
        })
        .catch(() => {});
    };
    sync();
    window.addEventListener(CLINIC_DATA_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CLINIC_DATA_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [buildWelcomeMessage()]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function pushUser(text: string) {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender: "user", text },
    ]);
  }

  function pushBot(msg: Omit<ChatMessage, "id" | "sender">, delay = 220) {
    setIsTyping(true);
    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: "bot",
          ...msg,
        },
      ]);
      setIsTyping(false);
    }, delay);
  }

  function resetConversation() {
    setFlow("idle");
    setBookingDraft({});
    setTrackDraftCode("");
    setMessages([buildWelcomeMessage()]);
  }

  async function beginBookingFlow(preselectedService?: string) {
    const latestServices = await fetchDynamicServices().catch(() => liveServices);
    const servicesPool = latestServices.length > 0 ? latestServices : liveServices;
    if (latestServices.length > 0) setLiveServices(latestServices);

    if (preselectedService) {
      const matched = servicesPool.find(
        (s) => s.title.toLowerCase() === preselectedService.toLowerCase(),
      );
      if (matched) {
        setBookingDraft({ service: matched.title, servicePrice: matched.priceRange });
        await promptDateStep(matched);
        return;
      }
    }

    setBookingDraft({});
    setFlow("book:service");
    pushBot({
      text: "Great! Let's book your appointment right here in chat.\n\nStep 1 of 5 — Which treatment would you like?",
      actions: [
        ...servicesPool.map((s) => ({
          kind: "start-booking" as const,
          label: `${formatServiceTitle(s.title)} (${s.priceRange})`,
          service: s.title,
        })),
        { kind: "cancel-flow", label: "Cancel" },
      ],
    });
  }

  async function promptDateStep(svc: { title: string; priceRange: string }) {
    setIsTyping(true);
    try {
      const blocked = await fetchBlockedDates();
      const blockedSet = new Set(blocked.map((b) => b.blockedDate));
      const openDates = getNextOpenDates(blockedSet, 6);
      setFlow("book:date");
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: `Selected: ${formatServiceTitle(svc.title)} (${svc.priceRange}).\n\nStep 2 of 5 — Pick an open clinic date (or type YYYY-MM-DD):`,
          actions: [
            ...openDates.map((d) => ({
              kind: "pick-date" as const,
              label: d.display,
              iso: d.iso,
              display: d.display,
            })),
            { kind: "cancel-flow", label: "Cancel" },
          ],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  async function promptTimeStep(dateISO: string, draftSnapshot: BookingDraft) {
    setIsTyping(true);
    try {
      const [slots, unavailable, blocked] = await Promise.all([
        fetchClinicTimeSlots({ activeOnly: true }),
        fetchUnavailableSlots(dateISO),
        fetchBlockedDates(),
      ]);

      if (isSundayISO(dateISO)) {
        setFlow("book:date");
        const openDates = getNextOpenDates(new Set(blocked.map((b) => b.blockedDate)), 6);
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: "Our clinic is closed on Sundays. Please pick a Monday–Saturday date:",
            actions: openDates.map((d) => ({
              kind: "pick-date" as const,
              label: d.display,
              iso: d.iso,
              display: d.display,
            })),
          },
        ]);
        return;
      }

      const blockedEntry = blocked.find((b) => b.blockedDate === dateISO);
      if (blockedEntry) {
        setFlow("book:date");
        const openDates = getNextOpenDates(new Set(blocked.map((b) => b.blockedDate)), 6);
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: `That date is closed (${blockedEntry.reason}). Please choose another open date:`,
            actions: openDates.map((d) => ({
              kind: "pick-date" as const,
              label: d.display,
              iso: d.iso,
              display: d.display,
            })),
          },
        ]);
        return;
      }

      const openSlots = slots.filter((s) => !unavailable[s.slotLabel]);
      if (openSlots.length === 0) {
        setFlow("book:date");
        const openDates = getNextOpenDates(
          new Set([...blocked.map((b) => b.blockedDate), dateISO]),
          5,
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: `All time slots on ${formatReadableDate(dateISO)} are currently booked or closed. Pick another date below:`,
            actions: [
              ...openDates.map((d) => ({
                kind: "pick-date" as const,
                label: d.display,
                iso: d.iso,
                display: d.display,
              })),
              { kind: "cancel-flow", label: "Cancel" },
            ],
          },
        ]);
        return;
      }

      setBookingDraft({ ...draftSnapshot, date: dateISO });
      setFlow("book:time");
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: `${openSlots.length} of ${slots.length} live slots are open on ${formatReadableDate(dateISO)}.\n\nStep 3 of 5 — Pick your preferred time:`,
          actions: [
            ...openSlots.map((s) => ({
              kind: "pick-slot" as const,
              label: s.slotLabel,
              slot: s.slotLabel,
            })),
            { kind: "cancel-flow", label: "Cancel" },
          ],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  async function finalizeInChatBooking(phoneValue: string, draftSnapshot: BookingDraft) {
    if (
      !draftSnapshot.service ||
      !draftSnapshot.date ||
      !draftSnapshot.time ||
      !draftSnapshot.fullName ||
      !draftSnapshot.email
    ) {
      setFlow("idle");
      pushBot({
        text: "Some booking details were missing—let's start fresh!",
        actions: [{ kind: "start-booking", label: "Book in Chat" }],
      });
      return;
    }

    setIsTyping(true);
    try {
      const result = await createAppointment({
        fullName: draftSnapshot.fullName,
        email: draftSnapshot.email,
        phone: phoneValue.trim(),
        service: formatServiceTitle(draftSnapshot.service),
        servicePrice: draftSnapshot.servicePrice ?? "",
        preferredDate: draftSnapshot.date,
        preferredTime: draftSnapshot.time,
        message: "Booked via Aria AI Receptionist chat",
      });

      setFlow("idle");
      setBookingDraft({});
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: `You're booked, ${result.appointment.fullName}! Your slot is locked in our live schedule.`,
          bookingReceipt: {
            bookingCode: result.appointment.bookingCode,
            service: result.appointment.service,
            servicePrice: result.appointment.servicePrice,
            preferredDate: result.appointment.preferredDate,
            preferredTime: result.appointment.preferredTime,
            email: result.appointment.email,
          },
          actions: [
            {
              kind: "track-recent",
              label: "Check Live Status",
              code: result.appointment.bookingCode,
              email: result.appointment.email,
            },
            { kind: "message", label: "Ask Another Question", text: "Hours & Location" },
          ],
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reserve this slot right now.";
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: `Oops — ${msg}`,
          actions: [
            ...(draftSnapshot.date
              ? [
                  {
                    kind: "pick-date" as const,
                    label: "Pick Another Time",
                    iso: draftSnapshot.date,
                    display: formatReadableDate(draftSnapshot.date),
                  },
                ]
              : []),
            { kind: "jump-form", label: "Open Full Form", service: draftSnapshot.service, tab: "book" },
          ],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  function beginTrackFlow() {
    const recents = getRecentPatientBookings();
    setTrackDraftCode("");
    setFlow("track:code");
    pushBot({
      text:
        recents.length > 0
          ? "Tap a recent booking on this device below, or type your Booking Reference Code (e.g. VNC-7K3P9A):"
          : "Enter your Booking Reference Code (e.g. VNC-7K3P9A) and I'll check the live status right here:",
      actions: [
        ...recents.slice(0, 3).map((r) => ({
          kind: "track-recent" as const,
          label: `${r.bookingCode} · ${r.preferredDate}`,
          code: r.bookingCode,
          email: r.email,
        })),
        { kind: "cancel-flow", label: "Cancel" },
      ],
    });
  }

  async function lookupStatusInChat(code: string, email: string) {
    setIsTyping(true);
    try {
      const found = await trackAppointmentStatus(code, email);
      setFlow("idle");
      setTrackDraftCode("");
      if (!found) {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: `I couldn't find a booking matching ${code.toUpperCase()} and ${email}. Please check both and try again.`,
            actions: [
              { kind: "start-track", label: "Try Again" },
              { kind: "start-booking", label: "Book New Visit" },
            ],
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: `Here is the latest live status for ${found.bookingCode}:`,
          trackedStatus: { record: found, email },
          actions: [
            { kind: "track-recent", label: "Refresh Status", code: found.bookingCode, email },
            ...(found.status === "cancelled"
              ? [{ kind: "start-booking" as const, label: "Book New Slot", service: found.service }]
              : []),
          ],
        },
      ]);
    } catch (err) {
      setFlow("idle");
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: err instanceof Error ? err.message : "Could not check status right now.",
          actions: [{ kind: "start-track", label: "Try Again" }],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      setCopiedCode(null);
    }
  }

  async function processUserText(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed || isTyping) return;
    pushUser(trimmed);
    setInput("");

    const lower = trimmed.toLowerCase();

    // Allow cancelling any active flow anytime
    if (flow !== "idle" && /^(cancel|stop|exit|menu|nevermind|never mind)$/.test(lower)) {
      setFlow("idle");
      setBookingDraft({});
      setTrackDraftCode("");
      pushBot({
        text: "No problem — cancelled that step. What else can I help you with?",
        actions: [
          { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
          { kind: "start-booking", label: "Book in Chat" },
          { kind: "start-track", label: "Track Status" },
        ],
      });
      return;
    }

    // Active multi-turn flows
    if (flow === "book:service") {
      const matched = liveServices.find(
        (s) =>
          s.title.toLowerCase().includes(lower) ||
          lower.split(/\W+/).some((w) => w.length >= 4 && s.title.toLowerCase().includes(w)),
      );
      if (matched) {
        setBookingDraft({ service: matched.title, servicePrice: matched.priceRange });
        await promptDateStep(matched);
      } else {
        pushBot({
          text: "Please tap one of our available treatments below:",
          actions: [
            ...liveServices.map((s) => ({
              kind: "start-booking" as const,
              label: `${formatServiceTitle(s.title)} (${s.priceRange})`,
              service: s.title,
            })),
            { kind: "cancel-flow", label: "Cancel" },
          ],
        });
      }
      return;
    }

    if (flow === "book:date") {
      const isoMatch = trimmed.match(/^\d{4}-\d{2}-\d{2}$/);
      if (!isoMatch) {
        pushBot({
          text: "Please tap one of the date buttons above or enter a date as YYYY-MM-DD (e.g. 2026-12-22).",
          actions: [{ kind: "cancel-flow", label: "Cancel" }],
        });
        return;
      }
      await promptTimeStep(isoMatch[0], bookingDraft);
      return;
    }

    if (flow === "book:time") {
      pushBot({
        text: "Please tap one of the open time slot buttons above so I lock the exact right hour for you.",
        actions: [{ kind: "cancel-flow", label: "Cancel" }],
      });
      return;
    }

    if (flow === "book:name") {
      if (trimmed.length < 2) {
        pushBot({ text: "Please enter your full name (at least 2 characters)." });
        return;
      }
      setBookingDraft((prev) => ({ ...prev, fullName: trimmed }));
      setFlow("book:email");
      pushBot({
        text: `Thanks, ${trimmed}! Step 5 of 5 — What's your email address? (You'll use this with your Booking Reference Code to track confirmation.)`,
        actions: [{ kind: "cancel-flow", label: "Cancel" }],
      });
      return;
    }

    if (flow === "book:email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        pushBot({ text: "That doesn't look like a valid email. Please try again (e.g. name@example.com)." });
        return;
      }
      setBookingDraft((prev) => ({ ...prev, email: trimmed }));
      setFlow("book:phone");
      pushBot({
        text: "Almost done! Optionally share your phone number for appointment reminders — or tap below to confirm right away:",
        actions: [
          { kind: "skip-phone", label: "Skip & Confirm Booking" },
          { kind: "cancel-flow", label: "Cancel" },
        ],
      });
      return;
    }

    if (flow === "book:phone") {
      await finalizeInChatBooking(lower === "skip" ? "" : trimmed, bookingDraft);
      return;
    }

    if (flow === "track:code") {
      const code = trimmed.toUpperCase();
      if (code.length < 4) {
        pushBot({ text: "Please enter your full Booking Reference Code (e.g. VNC-7K3P9A)." });
        return;
      }
      setTrackDraftCode(code);
      setFlow("track:email");
      pushBot({
        text: `Got it (${code}). Now enter the email address you used when booking:`,
        actions: [{ kind: "cancel-flow", label: "Cancel" }],
      });
      return;
    }

    if (flow === "track:email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        pushBot({ text: "Please enter a valid email address to verify your booking." });
        return;
      }
      await lookupStatusInChat(trackDraftCode, trimmed);
      return;
    }

    // Idle mode — smart intent detection first
    const pastedCode = trimmed.toUpperCase().match(/\bVNC-[A-Z0-9]{4,10}\b/);
    if (pastedCode) {
      setTrackDraftCode(pastedCode[0]);
      setFlow("track:email");
      pushBot({
        text: `I spotted booking code ${pastedCode[0]}! Enter the email address used for this booking and I'll check its live status:`,
        actions: [{ kind: "cancel-flow", label: "Cancel" }],
      });
      return;
    }

    if (/\b(track|status|reference|my booking|check booking)\b/.test(lower)) {
      beginTrackFlow();
      return;
    }

    if (/\b(book|appointment|schedule|reserve|slot|book in chat)\b/.test(lower)) {
      const matched = liveServices.find((s) =>
        lower.split(/\W+/).some((w) => w.length >= 4 && w !== "dental" && s.title.toLowerCase().includes(w)),
      );
      await beginBookingFlow(matched?.title);
      return;
    }

    // General conversational Q&A (stays right inside chat!)
    const reply = buildConversationalReply(trimmed, liveServices);
    pushBot(reply);
  }

  async function handleActionClick(action: ChatAction) {
    if (isTyping) return;

    if (action.kind === "call") {
      window.location.href = action.href;
      return;
    }

    if (action.kind === "jump-form") {
      setOpen(false);
      jumpToBooking({ service: action.service, tab: action.tab ?? "book" });
      return;
    }

    if (action.kind === "message") {
      await processUserText(action.text);
      return;
    }

    if (action.kind === "service-info") {
      pushUser(action.label);
      pushBot(buildServiceInfoReply(action.service));
      return;
    }

    if (action.kind === "start-booking") {
      pushUser(action.service ? `Book ${formatServiceTitle(action.service)}` : action.label);
      await beginBookingFlow(action.service);
      return;
    }

    if (action.kind === "pick-date") {
      pushUser(action.display);
      await promptTimeStep(action.iso, bookingDraft);
      return;
    }

    if (action.kind === "pick-slot") {
      pushUser(action.slot);
      setBookingDraft((prev) => ({ ...prev, time: action.slot }));
      setFlow("book:name");
      pushBot({
        text: `Locked in ${action.slot} on ${formatReadableDate(bookingDraft.date ?? "")}.\n\nStep 4 of 5 — What's your full name?`,
        actions: [{ kind: "cancel-flow", label: "Cancel" }],
      });
      return;
    }

    if (action.kind === "skip-phone") {
      pushUser("Skip phone & confirm");
      await finalizeInChatBooking("", bookingDraft);
      return;
    }

    if (action.kind === "start-track") {
      pushUser("Track Status");
      beginTrackFlow();
      return;
    }

    if (action.kind === "track-recent") {
      pushUser(`Check ${action.code}`);
      await lookupStatusInChat(action.code, action.email);
      return;
    }

    if (action.kind === "cancel-flow") {
      pushUser("Cancel");
      setFlow("idle");
      setBookingDraft({});
      setTrackDraftCode("");
      pushBot({
        text: "Cancelled! Feel free to ask another question anytime.",
        actions: [
          { kind: "message", label: "Services & Pricing", text: "Services & Pricing" },
          { kind: "start-booking", label: "Book in Chat" },
        ],
      });
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    processUserText(input);
  }

  const inputPlaceholder =
    flow === "book:name"
      ? "Type your full name..."
      : flow === "book:email" || flow === "track:email"
        ? "Type your email address..."
        : flow === "book:phone"
          ? "Type phone number (or click Skip)..."
          : flow === "book:date"
            ? "Pick a date above or type YYYY-MM-DD..."
            : flow === "track:code"
              ? "Enter code (e.g. VNC-7K3P9A)..."
              : "Ask anything or book in chat...";

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, x: 24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            aria-label="AI Dental Receptionist chat"
            className="pointer-events-auto fixed bottom-3 left-3 right-3 flex max-h-[min(560px,calc(100dvh-4rem))] flex-col overflow-hidden rounded-[24px] border border-[#0B2A38]/12 bg-white shadow-[0_28px_72px_rgba(11,42,56,0.24)] sm:bottom-auto sm:left-auto sm:right-6 sm:top-1/2 sm:max-h-[min(620px,calc(100dvh-2.5rem))] sm:w-[410px] sm:-translate-y-1/2"
          >
            <header className="flex items-center justify-between gap-3 bg-[#0B2A38] px-4 py-3 text-white">
              <div className="flex items-center gap-3">
                <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#1574A3]/30 ring-1 ring-white/15">
                  <AnimatedAriaRobot size={38} animated />
                  <span
                    className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0B2A38] bg-emerald-400"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight text-white">
                    Aria · AI Receptionist
                  </h2>
                  <p className="mt-0.5 text-[11px] text-white/75">
                    {flow !== "idle"
                      ? flow.startsWith("book:")
                        ? "In-chat live booking active"
                        : "Checking appointment status"
                      : `Online · Instant booking & Q&A`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={resetConversation}
                  title="Restart chat"
                  aria-label="Restart chat"
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 text-white/85 hover:bg-white/20 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div
              ref={scrollRef}
              className="flex-1 space-y-3.5 overflow-y-auto bg-[#F1F6F9] px-4 py-4"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-2",
                    msg.sender === "user" ? "items-end" : "items-start",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[90%] whitespace-pre-line rounded-[16px] px-3.5 py-2.5 text-[13px] leading-relaxed",
                      msg.sender === "user"
                        ? "rounded-br-sm bg-[#1574A3] text-white"
                        : "rounded-bl-sm border border-[#0B2A38]/8 bg-white text-[#0B2A38] shadow-[0_2px_8px_rgba(11,42,56,0.04)]",
                    )}
                  >
                    {msg.text}
                  </div>

                  {/* Rich In-Chat Booking Receipt */}
                  {msg.bookingReceipt && (
                    <div className="w-full max-w-[92%] rounded-[16px] border border-[#1574A3]/30 bg-white p-3.5 shadow-[0_4px_14px_rgba(11,42,56,0.06)]">
                      <div className="flex items-center justify-between gap-2 border-b border-[#0B2A38]/8 pb-2.5">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#4A6572]">
                            Reference Code
                          </p>
                          <p className="tabular-nums text-sm font-extrabold tracking-[0.05em] text-[#1574A3]">
                            {msg.bookingReceipt.bookingCode}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(msg.bookingReceipt!.bookingCode)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0B2A38]/12 bg-[#FAFBFD] px-2.5 py-1 text-[11px] font-semibold text-[#0B2A38] hover:border-[#1574A3]"
                        >
                          {copiedCode === msg.bookingReceipt.bookingCode ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <div className="mt-2.5 space-y-1 text-xs text-[#0B2A38]">
                        <p className="font-semibold">
                          {msg.bookingReceipt.service}
                          {msg.bookingReceipt.servicePrice
                            ? ` (${msg.bookingReceipt.servicePrice})`
                            : ""}
                        </p>
                        <p className="tabular-nums flex items-center gap-1.5 text-[#4A6572]">
                          <Clock className="h-3 w-3 text-[#1574A3]" />
                          {formatReadableDate(msg.bookingReceipt.preferredDate)} ·{" "}
                          {msg.bookingReceipt.preferredTime}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Rich In-Chat Status Card */}
                  {msg.trackedStatus && (
                    <div className="w-full max-w-[92%] rounded-[16px] border border-[#0B2A38]/12 bg-white p-3.5 shadow-[0_4px_14px_rgba(11,42,56,0.06)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-nums text-xs font-extrabold text-[#1574A3]">
                          {msg.trackedStatus.record.bookingCode}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                            msg.trackedStatus.record.status === "confirmed" &&
                              "border-sky-200 bg-sky-50 text-[#1574A3]",
                            msg.trackedStatus.record.status === "pending" &&
                              "border-amber-200 bg-amber-50 text-amber-800",
                            msg.trackedStatus.record.status === "completed" &&
                              "border-emerald-200 bg-emerald-50 text-emerald-700",
                            msg.trackedStatus.record.status === "cancelled" &&
                              "border-red-200 bg-red-50 text-red-700",
                          )}
                        >
                          {msg.trackedStatus.record.status === "cancelled" ? (
                            <XCircle className="h-2.5 w-2.5" />
                          ) : (
                            <CheckCircle2 className="h-2.5 w-2.5" />
                          )}
                          {msg.trackedStatus.record.status}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#0B2A38]">
                        {msg.trackedStatus.record.fullName} · {msg.trackedStatus.record.service}
                      </p>
                      <p className="tabular-nums mt-0.5 text-[11.5px] text-[#4A6572]">
                        {formatReadableDate(msg.trackedStatus.record.preferredDate)} ·{" "}
                        {msg.trackedStatus.record.preferredTime}
                      </p>
                    </div>
                  )}

                  {msg.sender === "bot" && msg.actions && msg.actions.length > 0 && (
                    <div className="flex max-w-[94%] flex-wrap gap-1.5">
                      {msg.actions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() => handleActionClick(action)}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                            action.kind === "cancel-flow"
                              ? "border-[#0B2A38]/14 bg-white text-[#4A6572] hover:bg-slate-100"
                              : action.kind === "skip-phone"
                                ? "border-[#1574A3] bg-[#1574A3] text-white hover:bg-[#0B2A38]"
                                : "border-[#1574A3]/30 bg-white text-[#1574A3] hover:border-[#1574A3] hover:bg-[#1574A3] hover:text-white",
                          )}
                        >
                          {action.kind === "call" && <PhoneCall className="h-3 w-3" />}
                          {action.kind === "start-booking" && (
                            <CalendarCheck2 className="h-3 w-3" />
                          )}
                          {action.kind === "start-track" && <SearchCheck className="h-3 w-3" />}
                          {action.kind === "track-recent" && <RefreshCw className="h-3 w-3" />}
                          {action.kind === "jump-form" && <ExternalLink className="h-3 w-3" />}
                          <span>{action.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-[16px] rounded-bl-sm border border-[#0B2A38]/8 bg-white px-3.5 py-3">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1574A3] [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1574A3] [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1574A3] [animation-delay:300ms]" />
                  </div>
                </div>
              )}
            </div>

            {flow === "idle" && (
              <div className="flex flex-wrap gap-1.5 border-t border-[#0B2A38]/8 bg-white px-3.5 py-2.5">
                {QUICK_REPLIES.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => processUserText(label)}
                    className="cursor-pointer rounded-full bg-[#F1F6F9] px-2.5 py-1 text-[11px] font-semibold text-[#0B2A38] hover:bg-[#1574A3] hover:text-white"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2 border-t border-[#0B2A38]/8 bg-white px-3.5 py-3"
            >
              <input
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={inputPlaceholder}
                aria-label="Message AI dental receptionist"
                className="h-10 flex-1 rounded-full border border-[#0B2A38]/14 bg-[#F1F6F9]/70 px-4 text-sm text-[#0B2A38] outline-none placeholder:text-[#6B8490] focus:border-[#1574A3] focus:bg-white"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label="Send message"
                className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[#1574A3] text-white hover:bg-[#0B2A38] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!open && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: 24, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.9 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-label="Open AI dental receptionist Aria"
            className="group pointer-events-auto fixed right-3 top-1/2 z-50 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-[22px] border border-white/15 bg-[#0B2A38] px-2 py-2.5 text-white shadow-[0_18px_44px_rgba(11,42,56,0.3)] hover:scale-[1.04] hover:bg-[#113C50] sm:right-5 sm:gap-1.5 sm:rounded-[26px] sm:px-2.5 sm:py-3"
          >
            <span
              aria-hidden="true"
              className="robo-ring pointer-events-none absolute inset-0 rounded-[22px] border border-[#5FD3F3]/45 sm:rounded-[26px]"
            />

            <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-[#1574A3]/35 ring-1 ring-white/15 transition-colors duration-300 group-hover:bg-[#1574A3]/55 sm:h-[52px] sm:w-[52px]">
              <AnimatedAriaRobot size={42} animated className="sm:h-12 sm:w-12" />
              <span
                className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#0B2A38] bg-emerald-400"
                aria-hidden="true"
              />
            </span>

            <span className="text-[10px] font-bold tracking-[0.04em] text-white/95 sm:text-[11px]">
              <span className="sm:hidden">Aria</span>
              <span className="hidden sm:inline">Ask Aria</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
