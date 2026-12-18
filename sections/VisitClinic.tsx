"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import CountUp from "react-countup";
import { InView } from "react-intersection-observer";
import { Play, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useBooking } from "@/components/BookingProvider";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { CLINIC_CONFIG, stats } from "@/lib/data";
import { cn } from "@/lib/utils";

export function VisitClinic() {
  const [tourOpen, setTourOpen] = useState(false);
  const { jumpToBooking } = useBooking();
  const hasExternalVideo = CLINIC_CONFIG.videoUrl.trim().length > 0;

  return (
    <section className="page-section section-spacing bg-[#FAFBFD]" id="visit-clinic">
      <Container className="grid items-center gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14">
        <div>
          <Reveal>
            <SectionHeading
              title="Comprehensive Dental Care For All Ages"
              description="Modern diagnostics, calm treatment environments, and practical preventive care for children, adults, and seniors."
            />
          </Reveal>

          <Reveal delay={0.1}>
            <div className="group relative mt-8 min-h-[280px] overflow-hidden rounded-[28px] border border-[#0B2A38]/10 shadow-[0_22px_56px_rgba(11,42,56,0.08)] sm:mt-10 sm:min-h-[350px] sm:rounded-[32px] lg:min-h-[410px]">
              <Image
                src="/photos/visit-treatment.jpg"
                alt="Dental treatment in progress at the clinic"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover transition-transform duration-[1.1s] ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B2A38]/55 via-transparent to-transparent" />
              {hasExternalVideo ? (
                <a
                  href={CLINIC_CONFIG.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1574A3] shadow-[0_18px_44px_rgba(11,42,56,0.22)] hover:scale-105 sm:h-[76px] sm:w-[76px]"
                  aria-label="Play clinic walkthrough video"
                >
                  <span className="pulse-ring" aria-hidden="true" />
                  <span className="pulse-ring pulse-ring--delayed" aria-hidden="true" />
                  <Play className="ml-1 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setTourOpen(true)}
                  className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white text-[#1574A3] shadow-[0_18px_44px_rgba(11,42,56,0.22)] hover:scale-105 sm:h-[76px] sm:w-[76px]"
                  aria-label="Preview virtual clinic tour"
                >
                  <span className="pulse-ring" aria-hidden="true" />
                  <span className="pulse-ring pulse-ring--delayed" aria-hidden="true" />
                  <Play className="ml-1 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                </button>
              )}
              <span className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-[#0B2A38]/80 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs sm:bottom-5 sm:left-5">
                {hasExternalVideo ? "Watch clinic walkthrough" : "Take a virtual clinic tour"}
              </span>
            </div>
          </Reveal>
        </div>

        {/* Architectural hairline-divided metrics matrix */}
        <Reveal delay={0.14}>
          <div className="grid overflow-hidden rounded-[28px] border border-[#0B2A38]/10 bg-white shadow-[0_20px_54px_rgba(11,42,56,0.06)] sm:grid-cols-2">
            {stats.map((stat, index) => (
              <InView key={stat.label} triggerOnce threshold={0.35}>
                {({ inView, ref }) => (
                  <article
                    ref={ref}
                    className={cn(
                      "flex h-full flex-col p-7 sm:p-8",
                      index >= 1 && "border-t border-[#0B2A38]/10",
                      index === 1 && "sm:border-t-0 sm:border-l",
                      index === 3 && "sm:border-l",
                    )}
                  >
                    <p className="font-display tabular-nums text-[44px] font-semibold leading-none tracking-[-0.03em] text-[#0B2A38] sm:text-[54px]">
                      {inView ? <CountUp end={stat.value} duration={1.9} /> : 0}
                      <span className="text-[#1574A3]">{stat.suffix}</span>
                    </p>
                    <h3 className="mt-4 text-[17.5px] font-bold text-[#0B2A38]">{stat.label}</h3>
                    <p className="mt-2 text-[14.5px] leading-[1.65] text-[#4A6572]">
                      {stat.description}
                    </p>
                  </article>
                )}
              </InView>
            ))}
          </div>
        </Reveal>
      </Container>

      <AnimatePresence>
        {tourOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-[#0B2A38]/65 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clinic-tour-title"
            onClick={() => setTourOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-[560px] overflow-hidden rounded-[24px] border border-[#0B2A38]/12 bg-white p-6 shadow-[0_28px_72px_rgba(11,42,56,0.28)] sm:p-8"
            >
              <button
                type="button"
                onClick={() => setTourOpen(false)}
                aria-label="Close clinic tour preview"
                className="absolute right-5 top-5 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[#F1F6F9] text-[#0B2A38] hover:bg-[#0B2A38] hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>

              <h3
                id="clinic-tour-title"
                className="font-display pr-10 text-2xl font-semibold text-[#0B2A38] sm:text-3xl"
              >
                Designed for Calm, Pain-Free Visits
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#4A6572] sm:text-[15px]">
                Located in {CLINIC_CONFIG.city}, our suites combine digital 3D imaging, quiet
                treatment chairs, and comfort-first care led by {CLINIC_CONFIG.leadDoctorName}.
              </p>

              <div className="relative mt-5 h-52 overflow-hidden rounded-[18px] border border-[#0B2A38]/8">
                <Image
                  src="/photos/clinic-room.jpg"
                  alt="Treatment suite at the dental clinic"
                  fill
                  sizes="(min-width: 640px) 500px, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-[14px] border border-[#0B2A38]/8 bg-[#F1F6F9] px-4 py-3 text-sm font-semibold text-[#0B2A38]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#1574A3]" />
                  <span>Digital 3D Diagnostics</span>
                </div>
                <div className="flex items-center gap-3 rounded-[14px] border border-[#0B2A38]/8 bg-[#F1F6F9] px-4 py-3 text-sm font-semibold text-[#0B2A38]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1574A3]" />
                  <span>Hospital-Grade Sterilization</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTourOpen(false)}
                  className="cursor-pointer rounded-full border border-[#0B2A38]/16 px-5 py-2.5 text-sm font-semibold text-[#0B2A38] hover:bg-[#F1F6F9]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTourOpen(false);
                    jumpToBooking({ tab: "request" });
                  }}
                  className="cursor-pointer rounded-full bg-[#1574A3] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2A38]"
                >
                  Book Your Visit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
