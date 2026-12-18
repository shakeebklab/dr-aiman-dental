"use client";

import Link from "next/link";
import { useBooking } from "@/components/BookingProvider";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SocialIcon } from "@/components/SocialIcon";
import { CLINIC_CONFIG, clinic, navigation, socialLinks } from "@/lib/data";

const linkClass =
  "visually-muted inline-block text-[15px] transition-colors duration-200 hover:text-[#5FD3F3]";

export function Footer() {
  const { jumpToBooking } = useBooking();

  return (
    <footer className="footer page-section text-white">
      <Container className="pb-14 pt-16 sm:pt-20">
        <Reveal>
          <div className="grid gap-10 border-b border-white/12 pb-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_0.85fr_1fr]">
            <div>
              <Link href="#home" className="group inline-flex items-center gap-3 text-white">
                <span className="font-display grid h-11 w-11 place-items-center rounded-xl bg-[#1574A3] text-xl font-semibold text-white transition-colors group-hover:bg-white group-hover:text-[#0B2A38]">
                  {CLINIC_CONFIG.brandInitial}
                </span>
                <span className="leading-none">
                  <span className="font-display block text-[26px] font-semibold tracking-[-0.02em]">
                    {CLINIC_CONFIG.brandPrimary}
                  </span>
                  <span className="mt-1 block text-xs font-semibold uppercase tracking-[0.14em] text-white/65">
                    {CLINIC_CONFIG.brandSecondary}
                  </span>
                </span>
              </Link>
              <p className="visually-muted mt-5 max-w-[34ch] text-[15px] leading-[1.68]">
                Friendly, caring dentistry and the highest level of general, cosmetic, and
                specialist dental treatments.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="grid h-10 w-10 place-items-center rounded-xl border border-white/14 bg-white/8 text-white transition-colors hover:border-[#1574A3] hover:bg-[#1574A3]"
                  >
                    <SocialIcon name={social.label} className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-white">
                Quick Links
              </h3>
              <ul className="mt-5 space-y-3">
                {navigation.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link href={item.href} className={linkClass}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-white">
                Social Media
              </h3>
              <ul className="mt-5 space-y-3">
                {socialLinks.map((social) => (
                  <li key={social.label}>
                    <a href={social.href} target="_blank" rel="noreferrer" className={linkClass}>
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-white">
                Contact Us
              </h3>
              <ul className="mt-5 space-y-3">
                <li>
                  <a href={`mailto:${clinic.email}`} className={linkClass}>
                    {clinic.email}
                  </a>
                </li>
                <li>
                  <a href={clinic.phoneHref} className={linkClass}>
                    {clinic.phone}
                  </a>
                </li>
                <li className="visually-muted text-[15px]">{clinic.address}</li>
              </ul>
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col gap-4 pt-8 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
          <p>
            Copyright © {new Date().getFullYear()} {clinic.name}. All Rights Reserved.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="#home" className="hover:text-[#5FD3F3]">
              Home
            </Link>
            <Link href="#about" className="hover:text-[#5FD3F3]">
              About Us
            </Link>
            <Link href="#services" className="hover:text-[#5FD3F3]">
              Services
            </Link>
            <button
              type="button"
              onClick={() => jumpToBooking({ tab: "book" })}
              className="cursor-pointer hover:text-[#5FD3F3]"
            >
              Book Appointment
            </button>
            <button
              type="button"
              onClick={() => jumpToBooking({ tab: "track" })}
              className="cursor-pointer font-semibold text-[#5FD3F3] hover:text-white"
            >
              Track Status
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
}
