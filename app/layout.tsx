import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { BackToTop } from "@/components/BackToTop";
import { BookingProvider } from "@/components/BookingProvider";
import { ChatWidget } from "@/components/ChatWidget";
import { DentalLoader } from "@/components/DentalLoader";
import { MotionProvider } from "@/components/MotionProvider";
import { ScrollProgress } from "@/components/ScrollProgress";
import { CLINIC_CONFIG } from "@/lib/data";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: CLINIC_CONFIG.clinicName,
  description:
    "Modern dental clinic website with AI dental receptionist, live slot scheduling, appointment booking, expert care, and consultation sections.",
};

export const viewport: Viewport = {
  themeColor: "#0B2A38",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${fraunces.variable} antialiased`}
    >
      <body className="site-shell">
        <DentalLoader />
        <MotionProvider>
          <BookingProvider>
            <ScrollProgress />
            {children}
            <BackToTop />
            <ChatWidget />
            {/*
              Botpress / Chatbase Embed Integration Point:
              To use a live third-party bot instead of the built-in demo <ChatWidget />,
              paste your Botpress or Chatbase <script> embed snippet right here (using
              next/script) and remove <ChatWidget /> above.
            */}
          </BookingProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
