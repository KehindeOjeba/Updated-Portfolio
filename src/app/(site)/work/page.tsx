import type { Metadata } from "next";
import { WorkReel } from "@/components/site/work-reel";
import { projects } from "@/config/projects";

export const metadata: Metadata = {
  title: "Work",
  description: "Selected products and platforms built with care for reliability and correctness.",
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return <WorkReel projects={projects} />;
}
