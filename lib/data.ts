import type { LucideIcon } from "lucide-react";
import {
  CalendarCheck2,
  Clock3,
  Cpu,
  CreditCard,
  Gem,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  ShieldPlus,
  Sparkles,
  Star,
  Stethoscope,
  SunMedium,
} from "lucide-react";

/**
 * ============================================================================
 * CLINIC_CONFIG — Single source of truth for customizing this dental clinic demo.
 * Update the values below to rebrand the site for any new dental clinic client.
 * ============================================================================
 */
export const CLINIC_CONFIG = {
  clinicName: "Dr. Vance Dental Care",
  brandPrimary: "Dr. Vance",
  brandSecondary: "Dental Care",
  brandInitial: "V",
  leadDoctorName: "Dr. Elena Vance",
  leadDoctorTitle: "Lead Dental Surgeon",
  leadDoctorImage: "/photos/doctor-lead.jpg",
  city: "Austin, TX",
  address: "420 Congress Ave, Suite 310, Austin, TX 78701",
  phone: "(512) 555-0194",
  phoneHref: "tel:+15125550194",
  email: "care@vancedentalstudio.com",
  hours: "Mon to Sat · 9:00 AM – 7:00 PM",
  // Paste your Cal.com scheduling link (e.g. "https://cal.com/vance-dental/consultation").
  // Leave empty ("") to use the built-in interactive live slot preview.
  calBookingUrl: "",
  // Paste your Make.com custom webhook URL (e.g. "https://hook.us1.make.com/your-webhook-id").
  // Leave empty ("") to run the booking form in smooth client-ready demo mode.
  makeWebhookUrl: "",
  // Optional clinic walkthrough video URL (e.g. YouTube or Vimeo link).
  // Leave empty ("") to open the built-in interactive clinic tour preview modal.
  videoUrl: "",
  // Optional: connect Supabase for live multi-user slot locking, dynamic pricing, and Doctor Portal.
  // Can be set via NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY env vars or pasted here.
  // Publishable keys are safe to ship in frontend code (access is enforced by RLS).
  supabaseUrl:
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://mnzorvtfbqkjvnfgyofc.supabase.co",
  supabaseAnonKey:
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_sFMkUmKd4H39mg-KtYbrfQ_phMjoboB",
  // Demo passcode used by /admin when Supabase Auth is not yet configured.
  doctorDemoPasscode: "2026",
  socialLinks: [
    { label: "Facebook", href: "https://www.facebook.com/vancedentalstudio" },
    { label: "Instagram", href: "https://www.instagram.com/vancedentalstudio" },
    { label: "YouTube", href: "https://www.youtube.com/@vancedentalstudio" },
    { label: "X", href: "https://x.com/vancedentalcare" },
  ],
} as const;

export const clinic = {
  name: CLINIC_CONFIG.clinicName,
  phone: CLINIC_CONFIG.phone,
  phoneHref: CLINIC_CONFIG.phoneHref,
  email: CLINIC_CONFIG.email,
  address: CLINIC_CONFIG.address,
  hours: CLINIC_CONFIG.hours,
};

export const socialLinks = CLINIC_CONFIG.socialLinks;

export const navigation = [
  { label: "Home", href: "#home", id: "home" },
  { label: "About Us", href: "#about", id: "about" },
  { label: "Services", href: "#services", id: "services" },
  { label: "Why Us", href: "#why-us", id: "why-us" },
  { label: "Our Team", href: "#team", id: "team" },
  { label: "Contact", href: "#contact", id: "contact" },
];

export const TIME_SLOTS = [
  "09:00 AM – 10:00 AM",
  "10:30 AM – 11:30 AM",
  "12:00 PM – 01:00 PM",
  "02:00 PM – 03:00 PM",
  "03:30 PM – 04:30 PM",
  "05:00 PM – 06:00 PM",
] as const;

export const services: Array<{
  slug: string;
  title: string;
  description: string;
  priceRange: string;
  duration: string;
  icon: LucideIcon;
}> = [
  {
    slug: "general-dental-care",
    title: "General dental care",
    description:
      "We are excited to meet you and provide the best dental care for your family.",
    priceRange: "$95 – $185",
    duration: "45 min",
    icon: Stethoscope,
  },
  {
    slug: "dental-implants",
    title: "Dental implants",
    description:
      "Precision implant planning with restorative outcomes designed to feel natural.",
    priceRange: "$1,850 – $3,200",
    duration: "60 min consult",
    icon: Gem,
  },
  {
    slug: "cosmetic-dentistry",
    title: "Cosmetic dentistry",
    description:
      "Smile design, veneers, and contouring tailored to facial balance and confidence.",
    priceRange: "$450 – $1,250",
    duration: "60 min",
    icon: Sparkles,
  },
  {
    slug: "teeth-whitening",
    title: "Teeth whitening",
    description:
      "Professional whitening treatments for a brighter smile with safe enamel care.",
    priceRange: "$299",
    duration: "50 min",
    icon: SunMedium,
  },
];

export const reasons: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: "Experienced doctor",
    description:
      "Friendly, highly trained clinicians with a modern preventive approach.",
    icon: Stethoscope,
  },
  {
    title: "Personalized care",
    description:
      "Every treatment plan is adapted to your comfort, history, and dental goals.",
    icon: HeartPulse,
  },
  {
    title: "Flexible payment options",
    description:
      "Transparent costs and practical financing designed for long-term care.",
    icon: CreditCard,
  },
  {
    title: "Emergency services",
    description:
      "Fast support for urgent dental pain, broken teeth, and unexpected trauma.",
    icon: ShieldPlus,
  },
  {
    title: "Positive patient reviews",
    description:
      "Consistent 5-star feedback focused on care quality, comfort, and trust.",
    icon: Star,
  },
  {
    title: "Latest technology",
    description:
      "Digital diagnostics, guided planning, and efficient in-clinic workflows.",
    icon: Cpu,
  },
];

export const processSteps: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: "Book an appointment",
    description:
      "Choose your date, time, and treatment needs through our smooth booking flow.",
    icon: CalendarCheck2,
  },
  {
    title: "Dental checkups",
    description:
      "Comprehensive exams, diagnostics, and planning for every stage of care.",
    icon: Stethoscope,
  },
  {
    title: "Expert care",
    description:
      "Personalized treatment delivered with comfort-first methods and modern tools.",
    icon: ShieldPlus,
  },
];

export const doctors = [
  {
    name: CLINIC_CONFIG.leadDoctorName,
    role: "Lead Dentist",
    image: CLINIC_CONFIG.leadDoctorImage,
  },
  {
    name: "Dr. Julian Mercer",
    role: "Implant Specialist",
    image: "/photos/doctor-2.jpg",
  },
  {
    name: "Dr. Claire Bennett",
    role: "Orthodontist",
    image: "/photos/doctor-3.jpg",
  },
];

export const testimonials = [
  {
    rating: "4.9/5",
    quote:
      "I want to say thank you to Dr. Vance for helping me overcome my fear of the dentist. Every step felt calm, clear, and genuinely caring.",
    name: "Daniel Kim",
    role: "Software Engineer",
  },
  {
    rating: "4.8/5",
    quote:
      "The best dental experience I've ever had. The team was professional and friendly, and the results were amazing. I felt comfortable from the moment I walked in.",
    name: "Hannah Brooks",
    role: "Elementary Teacher",
  },
  {
    rating: "4.9/5",
    quote:
      "Excellent service and care. The staff is knowledgeable, patient, and always willing to answer questions. I would not go anywhere else for my dental needs.",
    name: "Marcus Alvarez",
    role: "Product Designer",
  },
];

export const articles = [
  {
    title: "The Importance of Regular Dental Check-Ups",
    description:
      "Our waiting room features a variety of plants that help purify the air and create a calmer visit.",
    date: "May 12, 2024",
    image: "/photos/clinic-room.jpg",
  },
  {
    title: "Top 5 Benefits of Professional Teeth Whitening",
    description:
      "We believe in promoting health and wellness in every aspect of our clinic and treatment planning.",
    date: "May 16, 2024",
    image: "/photos/visit-treatment.jpg",
  },
  {
    title: "Understanding Dental Implants: What You Need to Know",
    description:
      "Our clinic donates dental care services to underprivileged families through community outreach.",
    date: "May 22, 2024",
    image: "/photos/about-patient.jpg",
  },
];

export const contactDetails = [
  {
    label: "Address",
    value: clinic.address,
    icon: MapPin,
  },
  {
    label: "Phone",
    value: clinic.phone,
    href: clinic.phoneHref,
    icon: Phone,
  },
  {
    label: "Email",
    value: clinic.email,
    href: `mailto:${clinic.email}`,
    icon: Mail,
  },
  {
    label: "Hours",
    value: clinic.hours,
    icon: Clock3,
  },
];

export const stats = [
  {
    value: 75,
    suffix: "+",
    label: "Insurance plans accepted",
    description: "Most major dental insurance plans are accepted, with help filing every claim.",
  },
  {
    value: 2,
    suffix: "K",
    label: "Smiles restored",
    description: "Implants, crowns, and cosmetic work planned around how you want to look and feel.",
  },
  {
    value: 22,
    suffix: "K",
    label: "Happy patients",
    description: "Families who trust us for checkups, cleanings, and everything in between.",
  },
  {
    value: 18,
    suffix: "+",
    label: "Experienced doctors",
    description: "Specialists in general, cosmetic, orthodontic, and implant dentistry.",
  },
];
