import type { Metadata } from "next";
import { ExpertiseSection, ExperienceSection } from "@/components/site/sections";

export const metadata: Metadata = {
  title: "Expertise",
  description: "Technical expertise and professional experience.",
  alternates: { canonical: "/expertise" },
};

export default function ExpertisePage() {
  return (
    <>
      <ExpertiseSection />
      <ExperienceSection />
    </>
  );
}
