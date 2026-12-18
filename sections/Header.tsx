"use client";

import { motion } from "framer-motion";
import { Menu, SearchCheck, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useBooking } from "@/components/BookingProvider";
import { Button } from "@/components/Button";
import { Container } from "@/components/Container";
import { CLINIC_CONFIG, navigation } from "@/lib/data";
import { cn } from "@/lib/utils";
import { useActiveSection } from "@/hooks/useActiveSection";

const sectionIds = navigation.map((item) => item.id);

export function Header() {
  const { jumpToBooking } = useBooking();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const activeSection = useActiveSection(sectionIds);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <motion.header
      initial={{ y: -28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        scrolled
          ? "border-[#0B2A38]/10 bg-white shadow-[0_8px_28px_rgba(11,42,56,0.06)]"
          : "border-[#0B2A38]/8 bg-[#FAFBFD]",
      )}
    >
      <Container
        className={cn(
          "flex items-center justify-between gap-4 transition-[min-height] duration-300",
          scrolled ? "min-h-[68px] sm:min-h-[74px]" : "min-h-[74px] sm:min-h-[84px]",
        )}
      >
        <Link
          href="#home"
          className="group shrink-0"
          aria-label={`${CLINIC_CONFIG.clinicName} home`}
        >
          <span className="flex items-center gap-2.5 sm:gap-3">
            <span className="font-display grid h-10 w-10 place-items-center rounded-xl bg-[#0B2A38] text-lg font-semibold text-white transition-colors duration-300 group-hover:bg-[#1574A3]">
              {CLINIC_CONFIG.brandInitial}
            </span>
            <span className="leading-none">
              <span className="font-display block text-[21px] font-semibold tracking-[-0.02em] text-[#0B2A38] sm:text-[24px]">
                {CLINIC_CONFIG.brandPrimary}
              </span>
              <span className="mt-1 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#4A6572]">
                {CLINIC_CONFIG.brandSecondary}
              </span>
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-7">
          {navigation.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="nav-link"
              aria-current={activeSection === item.id ? "true" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={() => jumpToBooking({ tab: "track" })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0B2A38]/12 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0B2A38] hover:border-[#1574A3] hover:text-[#1574A3]"
          >
            <SearchCheck className="h-3.5 w-3.5 text-[#1574A3]" />
            <span>Track Booking</span>
          </button>
          <div className="hidden xl:block">
            <Button type="button" onClick={() => jumpToBooking({ tab: "book" })}>
              Book Visit
            </Button>
          </div>
        </div>

        <button
          type="button"
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[#0B2A38]/14 bg-white text-[#0B2A38] lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </Container>

      <div
        id="mobile-menu"
        inert={!open}
        className={cn(
          "overflow-hidden border-t border-[#0B2A38]/10 bg-white transition-all duration-300 lg:hidden",
          open ? "max-h-[560px] opacity-100" : "max-h-0 border-t-transparent opacity-0",
        )}
      >
        <Container className="flex flex-col gap-4 py-6">
          {navigation.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "text-base font-semibold transition-colors",
                activeSection === item.id ? "text-[#1574A3]" : "text-[#0B2A38]",
              )}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              jumpToBooking({ tab: "track" });
            }}
            className="inline-flex cursor-pointer items-center gap-2 border-t border-[#0B2A38]/10 pt-4 text-left text-sm font-semibold text-[#1574A3]"
          >
            <SearchCheck className="h-4 w-4" />
            Track Booking Status
          </button>
          <Button
            type="button"
            onClick={() => {
              setOpen(false);
              jumpToBooking({ tab: "book" });
            }}
          >
            Book Visit
          </Button>
        </Container>
      </div>
    </motion.header>
  );
}
