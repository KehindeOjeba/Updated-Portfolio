import { SiteNav } from "@/components/site/site-nav";
import { SiteFooter } from "@/components/site/sections";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { MotionDirector } from "@/components/motion/motion-director";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <MotionDirector />
      <SiteNav />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
