import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { contactDetails } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Consultation() {
  return (
    <section id="contact" className="page-section section-soft section-spacing">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-start lg:gap-10">
          <Reveal variant="left">
            <div className="rounded-[28px] bg-[#0B2A38] p-7 text-white shadow-[0_24px_60px_rgba(11,42,56,0.14)] sm:p-9">
              <SectionHeading
                tone="dark"
                title="Get Free Professional Consultation"
                description="A modern care experience for every stage of treatment, from planning to follow-up."
              />

              <div className="mt-8 divide-y divide-white/12 border-t border-white/12">
                {contactDetails.map((detail) => {
                  const content = (
                    <>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#5FD3F3] transition-colors group-hover:bg-[#1574A3] group-hover:text-white">
                        <detail.icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/65">
                          {detail.label}
                        </p>
                        <p className="mt-1 break-words text-[15.5px] font-medium text-white">
                          {detail.value}
                        </p>
                      </div>
                    </>
                  );
                  const className = "group flex items-start gap-4 py-4.5 transition-colors";

                  return detail.href ? (
                    <a
                      key={detail.label}
                      href={detail.href}
                      className={cn(className, "hover:text-[#5FD3F3]")}
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={detail.label} className={className}>
                      {content}
                    </div>
                  );
                })}
              </div>

              <Link
                href="/admin"
                className="group mt-6 flex items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/8 px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:border-[#5FD3F3]/45 hover:bg-white/12"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#5FD3F3]" />
                  <span>Clinic Owner? Open Doctor Portal</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#5FD3F3] transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>

          <Reveal variant="right">
            <ContactForm />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
