import type { Metadata } from "next";
import { AboutSection } from "@/components/site/sections";

export const metadata: Metadata = {
  title: "About",
  description: "Background, focus, education, and experience.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return <AboutSection />;
}
