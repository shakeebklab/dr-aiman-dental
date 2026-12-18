"use client";

import { Quote, Star } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { testimonials } from "@/lib/data";
import "swiper/css";
import "swiper/css/pagination";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

export function Testimonials() {
  return (
    <section id="testimonials" className="page-section section-spacing bg-[#FAFBFD]">
      <Container>
        <Reveal>
          <div className="overflow-hidden rounded-[32px] bg-[#0B2A38] px-6 py-10 text-white shadow-[0_28px_70px_rgba(11,42,56,0.16)] sm:px-10 sm:py-12 lg:grid lg:grid-cols-[0.42fr_0.58fr] lg:items-center lg:gap-12 lg:px-14 lg:py-16">
            <div className="min-w-0">
              <SectionHeading
                tone="dark"
                title="What Our Patients Say"
                description="Real words from the patients and families who trust us with their smiles."
              />

              <div className="mt-8 border-t border-white/14 pt-6 sm:mt-10">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display tabular-nums text-[42px] font-semibold leading-none tracking-[-0.03em] text-white sm:text-[50px]">
                    4.7
                  </span>
                  <span className="tabular-nums text-lg font-medium text-white/65">/ 5.0</span>
                </div>
                <div
                  className="mt-3 flex items-center gap-1 text-[#C89B54]"
                  role="img"
                  aria-label="5 out of 5 stars"
                >
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className="h-4.5 w-4.5 fill-current" />
                  ))}
                  <span className="ml-2 text-sm font-medium text-white/80">
                    For excellent service
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-10 min-w-0 border-t border-white/14 pt-8 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
              <Swiper
                modules={[Autoplay, Pagination]}
                spaceBetween={28}
                slidesPerView={1}
                speed={650}
                loop
                autoHeight
                autoplay={{ delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true }}
                pagination={{ clickable: true }}
                className="pb-12!"
              >
                {testimonials.map((item) => (
                  <SwiperSlide key={item.name} className="testimonial-slide">
                    <article className="flex flex-col">
                      <Quote
                        aria-hidden="true"
                        className="mb-5 h-10 w-10 fill-current text-[#5FD3F3]/40"
                        strokeWidth={0}
                      />
                      <blockquote className="font-display text-[22px] italic font-medium leading-[1.45] text-white sm:text-[26px]">
                        &ldquo;{item.quote}&rdquo;
                      </blockquote>
                      <div className="mt-8 flex items-center gap-4">
                        <span
                          aria-hidden="true"
                          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#1574A3] text-sm font-bold text-white"
                        >
                          {initials(item.name)}
                        </span>
                        <div>
                          <p className="text-[17px] font-bold text-white">{item.name}</p>
                          <p className="text-sm text-white/70">{item.role}</p>
                        </div>
                        <span className="tabular-nums ml-auto hidden rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#5FD3F3] sm:inline-block">
                          {item.rating}
                        </span>
                      </div>
                    </article>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
