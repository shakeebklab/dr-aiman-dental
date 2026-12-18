import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { CLINIC_CONFIG } from "@/lib/data";

export const metadata: Metadata = {
  title: `Doctor Portal | ${CLINIC_CONFIG.clinicName}`,
  description: "Manage patient appointments, treatment pricing, and clinic availability.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
