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

export function VisitClinic() {
  const [tourOpen, setTourOpen] = useState(false);
  const { jumpToBooking } = useBooking();
  const hasExternalVideo = CLINIC_CONFIG.videoUrl.trim().length > 0;

  return (
    <section className="page-section section-spacing" id="visit-clinic">
      <Container className="grid items-center gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14">
        <div>
          <Reveal>
            <SectionHeading
              eyebrow="Visit Clinic"
              title="Comprehensive Dental Care For All Ages"
              description="Modern diagnostics, calm treatment environments, and practical preventive care for children, adults, and seniors."
            />
          </Reveal>

          <Reveal delay={0.1}>
            <div className="group relative mt-8 min-h-[280px] overflow-hidden rounded-[28px] sm:mt-10 sm:min-h-[360px] sm:rounded-[34px] lg:min-h-[430px]">
              <Image
                src="/photos/visit-treatment.jpg"
                alt="Dental treatment in progress at the clinic"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(14,56,76,0.3))]" />
              {hasExternalVideo ? (
                <a
                  href={CLINIC_CONFIG.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1E84B5] shadow-[0_20px_50px_rgba(14,56,76,0.18)] hover:scale-110 sm:h-20 sm:w-20"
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
                  className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white text-[#1E84B5] shadow-[0_20px_50px_rgba(14,56,76,0.18)] hover:scale-110 sm:h-20 sm:w-20"
                  aria-label="Preview virtual clinic tour"
                >
                  <span className="pulse-ring" aria-hidden="true" />
                  <span className="pulse-ring pulse-ring--delayed" aria-hidden="true" />
                  <Play className="ml-1 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                </button>
              )}
            </div>
          </Reveal>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {stats.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 0.08} className="h-full">
              <InView triggerOnce threshold={0.4}>
                {({ inView, ref }) => (
                  <article
                    ref={ref}
                    className="group feature-card card-accent panel-card h-full rounded-[28px] px-6 py-7 sm:px-7 sm:py-8"
                  >
                    <h3 className="text-[40px] font-bold leading-none tracking-[-0.04em] text-[#0E384C] transition-colors duration-300 group-hover:text-[#1E84B5] sm:text-[52px]">
                      {inView ? <CountUp end={stat.value} duration={2.1} /> : 0}
                      {stat.suffix}
                    </h3>
                    <h4 className="mt-4 text-[20px] sm:text-[22px]">{stat.label}</h4>
                    <p className="mt-3">{stat.description}</p>
                  </article>
                )}
              </InView>
            </Reveal>
          ))}
        </div>
      </Container>

      <AnimatePresence>
        {tourOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-[#0E384C]/65 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clinic-tour-title"
            onClick={() => setTourOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-[560px] overflow-hidden rounded-[28px] bg-white p-6 shadow-[0_28px_70px_rgba(14,56,76,0.28)] sm:p-8"
            >
              <button
                type="button"
                onClick={() => setTourOpen(false)}
                aria-label="Close clinic tour preview"
                className="absolute right-5 top-5 grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-[#EFF8FF] text-[#0E384C] hover:bg-[#1E84B5] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <span className="subheading">Inside {CLINIC_CONFIG.clinicName}</span>
              <h3 id="clinic-tour-title" className="text-2xl font-bold text-[#0E384C] sm:text-3xl">
                Designed for Calm, Pain-Free Visits
              </h3>
              <p className="mt-3 text-sm text-[#527282] sm:text-base">
                Located in {CLINIC_CONFIG.city}, our suites combine digital 3D imaging, quiet
                treatment chairs, and comfort-first care led by {CLINIC_CONFIG.leadDoctorName}.
              </p>

              <div className="relative mt-5 h-52 overflow-hidden rounded-[20px]">
                <Image
                  src="/photos/clinic-room.jpg"
                  alt="Treatment suite at the dental clinic"
                  fill
                  sizes="(min-width: 640px) 500px, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-[16px] bg-[#EFF8FF] px-4 py-3 text-sm font-medium text-[#0E384C]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#1E84B5]" />
                  <span>Digital 3D Diagnostics</span>
                </div>
                <div className="flex items-center gap-3 rounded-[16px] bg-[#EFF8FF] px-4 py-3 text-sm font-medium text-[#0E384C]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1E84B5]" />
                  <span>Hospital-Grade Sterilization</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTourOpen(false)}
                  className="cursor-pointer rounded-full border border-[#0E384C1F] px-5 py-2.5 text-sm font-semibold text-[#0E384C] hover:bg-[#EFF8FF]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTourOpen(false);
                    jumpToBooking({ tab: "request" });
                  }}
                  className="cursor-pointer rounded-full bg-[#1E84B5] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0E384C]"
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
