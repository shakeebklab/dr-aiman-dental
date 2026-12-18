"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck2, PhoneCall, Send, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useBooking, type BookingTab } from "@/components/BookingProvider";
import {
  CLINIC_DATA_EVENT,
  fetchDynamicServices,
  type DynamicServiceItem,
} from "@/lib/clinic-store";
import { CLINIC_CONFIG, services as defaultServices } from "@/lib/data";
import { cn } from "@/lib/utils";

/*
  ============================================================================
  OPTIONAL LIVE AI EMBED (Botpress / Chatbase)
  To replace this built-in demo receptionist with a live Botpress or Chatbase
  widget later, paste your provider's <script> tag in app/layout.tsx (inside
  <body> using next/script) and remove <ChatWidget /> from RootLayout.
  Example:
  <!--
    <script src="https://cdn.botpress.cloud/webchat/v2/inject.js"></script>
    <script src="https://www.chatbase.co/embed.min.js" defer></script>
  -->
  ============================================================================
*/

interface ChatAction {
  label: string;
  service?: string;
  tab?: BookingTab;
  href?: string;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  actions?: ChatAction[];
}

const QUICK_REPLIES = [
  "Services & Pricing",
  "Book Appointment",
  "Opening Hours",
  "Emergency Care",
] as const;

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
      {/* Antenna */}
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

      {/* Side ear pods */}
      <rect x="8.5" y="26" width="5.5" height="12" rx="2.75" fill="#1574A3" />
      <rect x="50" y="26" width="5.5" height="12" rx="2.75" fill="#1574A3" />

      {/* Head shell */}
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
      {/* Top specular highlight */}
      <path
        d="M21 19.5H36"
        stroke="#E7F4FA"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Visor screen */}
      <rect x="18" y="21.5" width="28" height="18" rx="7" fill="#0B2A38" />
      {/* Subtle visor glare */}
      <path
        d="M21 25.5C21 24.4 21.9 23.5 23 23.5H32"
        stroke="#5FD3F3"
        strokeOpacity="0.28"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Blinking eyes */}
      <g className={animated ? "robo-blink" : undefined}>
        <rect x="24" y="26.5" width="4.6" height="5.6" rx="2.3" fill="#5FD3F3" />
        <rect x="35.4" y="26.5" width="4.6" height="5.6" rx="2.3" fill="#5FD3F3" />
        <circle cx="25.5" cy="28" r="1" fill="#FFFFFF" />
        <circle cx="36.9" cy="28" r="1" fill="#FFFFFF" />
      </g>

      {/* Friendly smile */}
      <path
        d="M28 34.5C29.4 36 34.6 36 36 34.5"
        stroke="#5FD3F3"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Neck & torso */}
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

      {/* Left arm */}
      <path
        d="M20.5 52C17.5 52.5 16 54.5 16 56.5"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="56.5" r="2" fill="#5FD3F3" />

      {/* Animated waving right arm */}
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

function buildBotReply(
  rawInput: string,
  liveServices: DynamicServiceItem[],
): Omit<ChatMessage, "id" | "sender"> {
  const input = rawInput.toLowerCase();

  // 1. Emergency care
  if (
    /\b(emergency|urgent|pain|toothache|ache|broken|crack|bleed|swollen|abscess)\b/.test(input)
  ) {
    return {
      text: `We reserve same-day slots for urgent dental pain, broken teeth, and swelling. Call us immediately at ${CLINIC_CONFIG.phone} or submit an urgent booking request below.`,
      actions: [
        { label: `Call ${CLINIC_CONFIG.phone}`, href: CLINIC_CONFIG.phoneHref },
        {
          label: "Book Urgent Visit",
          service: "General dental care",
          tab: "request",
        },
      ],
    };
  }

  // 2. Teeth whitening
  if (/\b(whiten|whitening|bleach|bright|stain|yellow)\b/.test(input)) {
    const svc = liveServices.find((s) => s.title.toLowerCase().includes("whitening"));
    return {
      text: `Our enamel-safe in-office Teeth Whitening takes about ${svc?.duration ?? "50 min"} and is priced at ${svc?.priceRange ?? "$299"} for noticeable multi-shade brightening with minimal sensitivity.`,
      actions: [
        { label: "Book Teeth Whitening", service: "Teeth whitening", tab: "request" },
        { label: "View Live Slots", service: "Teeth whitening", tab: "live" },
      ],
    };
  }

  // 3. Dental implants
  if (/\b(implant|implants|missing tooth|titanium|crown|bridge|replace)\b/.test(input)) {
    const svc = liveServices.find((s) => s.title.toLowerCase().includes("implant"));
    return {
      text: `Our 3D-guided Dental Implants (${svc?.priceRange ?? "$1,850 – $3,200"}) restore missing teeth with natural comfort and long-term stability. Flexible financing plans are available after your initial consultation.`,
      actions: [
        { label: "Book Implant Consult", service: "Dental implants", tab: "request" },
        { label: "View Live Slots", service: "Dental implants", tab: "live" },
      ],
    };
  }

  // 4. Cosmetic dentistry
  if (/\b(cosmetic|veneer|veneers|smile makeover|contour|bonding|gap|chip)\b/.test(input)) {
    const svc = liveServices.find((s) => s.title.toLowerCase().includes("cosmetic"));
    return {
      text: `Our Cosmetic Dentistry services (${svc?.priceRange ?? "$450 – $1,250"}) include porcelain veneers, bonding, and custom smile design with ${CLINIC_CONFIG.leadDoctorName}.`,
      actions: [
        { label: "Book Cosmetic Consult", service: "Cosmetic dentistry", tab: "request" },
        { label: "View Live Slots", service: "Cosmetic dentistry", tab: "live" },
      ],
    };
  }

  // 5. General dental care
  if (/\b(general|checkup|check-up|cleaning|hygiene|exam|cavity|filling|family|kids)\b/.test(input)) {
    const svc = liveServices.find((s) => s.title.toLowerCase().includes("general"));
    return {
      text: `General Dental Care (${svc?.priceRange ?? "$95 – $185"}) covers digital X-rays, thorough exams, gentle cleanings, and preventive family care in a ${svc?.duration ?? "45 min"} visit.`,
      actions: [
        { label: "Book General Checkup", service: "General dental care", tab: "request" },
        { label: "View Live Slots", service: "General dental care", tab: "live" },
      ],
    };
  }

  // 6. Services & Pricing overview
  if (/\b(service|services|price|pricing|cost|how much|fee|treatment|menu)\b/.test(input)) {
    const priceLines = liveServices
      .map((s) => `• ${s.title.replace(/\b\w/g, (l) => l.toUpperCase())}: ${s.priceRange}`)
      .join("\n");
    return {
      text: `Here is our live treatment fee guide at ${CLINIC_CONFIG.clinicName}:\n${priceLines}\nWhich service would you like to book?`,
      actions: [
        { label: "General Care", service: "General dental care", tab: "request" },
        { label: "Dental Implants", service: "Dental implants", tab: "request" },
        { label: "Cosmetic", service: "Cosmetic dentistry", tab: "request" },
        { label: "Whitening", service: "Teeth whitening", tab: "request" },
      ],
    };
  }

  // 7. Book Appointment / Cal.com
  if (/\b(book|appointment|schedule|slot|reserve|cal|visit|consult)\b/.test(input)) {
    return {
      text: `I'd love to get you scheduled with ${CLINIC_CONFIG.leadDoctorName}! You can fill out our quick appointment form with your preferred date & time, or pick a live opening directly.`,
      actions: [
        { label: "Open Booking Form", tab: "request" },
        { label: "Book Live Slot", tab: "live" },
      ],
    };
  }

  // 8. Opening hours & location
  if (/\b(hour|hours|open|close|when|address|location|where|city|parking|direction)\b/.test(input)) {
    return {
      text: `We're open ${CLINIC_CONFIG.hours} at ${CLINIC_CONFIG.address}. Free validated patient parking is available right behind the building.`,
      actions: [
        { label: "Book a Visit", tab: "request" },
        { label: `Call ${CLINIC_CONFIG.phone}`, href: CLINIC_CONFIG.phoneHref },
      ],
    };
  }

  // 9. Insurance & Payment
  if (/\b(insurance|payment|finance|financing|plan|cover|delta|cigna|aetna)\b/.test(input)) {
    return {
      text: `We accept 75+ major dental insurance plans and handle claim filing for you, plus we offer flexible monthly payment options for implants and cosmetic care.`,
      actions: [{ label: "Book & Verify Insurance", tab: "request" }],
    };
  }

  // Default helpful fallback
  return {
    text: `Thanks for messaging ${CLINIC_CONFIG.clinicName}! Ask me about General Dental Care, Dental Implants, Cosmetic Dentistry, Teeth Whitening, pricing, hours, or tap below to book a visit.`,
    actions: [
      { label: "Open Booking Form", tab: "request" },
      { label: "Book Live Slot", tab: "live" },
    ],
  };
}

export function ChatWidget() {
  const pathname = usePathname();
  const { jumpToBooking } = useBooking();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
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
      fetchDynamicServices().then(setLiveServices).catch(() => {});
    };
    sync();
    window.addEventListener(CLINIC_DATA_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CLINIC_DATA_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: `Hi! I'm Aria, the AI Dental Receptionist at ${CLINIC_CONFIG.clinicName}. How can I help your smile today?`,
      actions: [{ label: "Book Appointment", tab: "request" }],
    },
  ]);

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

  function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const reply = buildBotReply(trimmed, liveServices);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: "bot",
          ...reply,
        },
      ]);
      setIsTyping(false);
    }, 360);
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(input);
  }

  function handleActionClick(action: ChatAction) {
    if (action.href) {
      window.location.href = action.href;
      return;
    }
    setOpen(false);
    jumpToBooking({
      service: action.service,
      tab: action.tab ?? "request",
    });
  }

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {/* Chat Drawer (center-right on desktop, bottom sheet on mobile) */}
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, x: 24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            aria-label="AI Dental Receptionist chat"
            className="pointer-events-auto fixed bottom-3 left-3 right-3 flex max-h-[min(540px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-[24px] border border-[#0B2A38]/12 bg-white shadow-[0_28px_72px_rgba(11,42,56,0.24)] sm:bottom-auto sm:left-auto sm:right-6 sm:top-1/2 sm:max-h-[min(600px,calc(100dvh-3rem))] sm:w-[400px] sm:-translate-y-1/2"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 bg-[#0B2A38] px-4 py-3.5 text-white">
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
                  <p className="mt-0.5 text-[11.5px] text-white/75">
                    Online · {CLINIC_CONFIG.city}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI assistant"
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Messages */}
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
                      "max-w-[88%] whitespace-pre-line rounded-[16px] px-3.5 py-2.5 text-[13.5px] leading-relaxed",
                      msg.sender === "user"
                        ? "rounded-br-sm bg-[#1574A3] text-white"
                        : "rounded-bl-sm border border-[#0B2A38]/8 bg-white text-[#0B2A38] shadow-[0_2px_8px_rgba(11,42,56,0.04)]",
                    )}
                  >
                    {msg.text}
                  </div>

                  {msg.sender === "bot" && msg.actions && msg.actions.length > 0 && (
                    <div className="flex max-w-[92%] flex-wrap gap-1.5">
                      {msg.actions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() => handleActionClick(action)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1574A3]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#1574A3] hover:border-[#1574A3] hover:bg-[#1574A3] hover:text-white"
                        >
                          {action.href ? (
                            <PhoneCall className="h-3 w-3" />
                          ) : (
                            <CalendarCheck2 className="h-3 w-3" />
                          )}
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

            {/* Quick replies */}
            <div className="flex flex-wrap gap-1.5 border-t border-[#0B2A38]/8 bg-white px-3.5 py-2.5">
              {QUICK_REPLIES.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => sendMessage(label)}
                  className="cursor-pointer rounded-full bg-[#F1F6F9] px-2.5 py-1 text-[11.5px] font-semibold text-[#0B2A38] hover:bg-[#1574A3] hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2 border-t border-[#0B2A38]/8 bg-white px-3.5 py-3"
            >
              <input
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about services, pricing, or booking..."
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

      {/* Center-Right Floating Launcher with Animated Robot */}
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
            {/* Subtle pulsing online ring */}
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
