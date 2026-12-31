import type { Metadata } from "next";
import { ContactSection } from "@/components/site/contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch about hiring, collaborating, or a project.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactSection />;
}
