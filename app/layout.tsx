import type { Metadata, Viewport } from "next";
import { Lato } from "next/font/google";
import { BackToTop } from "@/components/BackToTop";
import { BookingProvider } from "@/components/BookingProvider";
import { ChatWidget } from "@/components/ChatWidget";
import { DentalLoader } from "@/components/DentalLoader";
import { MotionProvider } from "@/components/MotionProvider";
import { ScrollProgress } from "@/components/ScrollProgress";
import { CLINIC_CONFIG } from "@/lib/data";
import "./globals.css";

const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: CLINIC_CONFIG.clinicName,
  description:
    "Modern dental clinic website with AI dental receptionist, live slot scheduling, appointment booking, expert care, and consultation sections.",
};

export const viewport: Viewport = {
  themeColor: "#1E84B5",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${lato.variable} antialiased`}>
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
