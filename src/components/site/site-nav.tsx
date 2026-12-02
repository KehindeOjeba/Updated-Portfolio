"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { profile } from "@/config/profile";

const LINKS = [
	{ href: "/#work", label: "Work", n: "01" },
	{ href: "/#about", label: "About", n: "02" },
	{ href: "/#expertise", label: "Expertise", n: "03" },
	{ href: "/notes", label: "Notes", n: "04" },
	{ href: "/#contact", label: "Contact", n: "05" },
];

export function SiteNav() {
	const [open, setOpen] = useState(false);
	const [hidden, setHidden] = useState(false);
	const [scrolled, setScrolled] = useState(false);
	const [theme, setTheme] = useState<"dark" | "light">("dark");
	const pathname = usePathname();
	const reduce = useReducedMotion();

	// Close the menu when the route changes (adjusting state during render, not in an effect).
	const [lastPath, setLastPath] = useState(pathname);
	if (pathname !== lastPath) {
		setLastPath(pathname);
		setOpen(false);
	}

	useEffect(() => {
		let last = window.scrollY;
		const onScroll = () => {
			const y = window.scrollY;
			setScrolled(y > 24);
			setHidden(y > 240 && y > last + 4);
			if (y < last - 4) setHidden(false);
			last = y;
		};
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
		document.addEventListener("keydown", onKey);
		document.body.style.overflow = "hidden";
		return () => {
			document.removeEventListener("keydown", onKey);
			document.body.style.overflow = "";
		};
	}, [open]);

	useEffect(() => {
		const saved = window.localStorage.getItem("portfolio-theme");
		const initial = saved === "light" ? "light" : "dark";
		document.documentElement.dataset.theme = initial;
		queueMicrotask(() => setTheme(initial));
	}, []);

	const toggleTheme = () => {
		const next = theme === "dark" ? "light" : "dark";
		setTheme(next);
		document.documentElement.dataset.theme = next;
		window.localStorage.setItem("portfolio-theme", next);
	};

	return (
		<>
			<header
				className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ease-[var(--ease-out-expo)] ${
					hidden && !open ? "-translate-y-full" : "translate-y-0"
				} ${scrolled && !open ? "border-b border-line bg-ink/75 backdrop-blur-xl" : "border-b border-transparent"}`}
			>
				<nav aria-label="Primary" className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 md:px-10">
					<Link href="/" className="group flex items-center gap-3" aria-label={`${profile.name} — home`}>
						<span className="grid size-8 place-items-center rounded-full border border-line-strong font-display text-lg italic transition-colors group-hover:border-ember group-hover:text-ember">
							{profile.initials}
						</span>
						<span className="hidden text-sm tracking-tight sm:inline">{profile.name}</span>
					</Link>

					<ul className="hidden items-center gap-8 md:flex">
						{LINKS.map((l) => (
							<li key={l.href}>
								<Link href={l.href} className="group flex items-baseline gap-1.5 text-sm text-paper-2 transition-colors hover:text-paper">
									<span className="font-mono text-[10px] text-mute-2 transition-colors group-hover:text-ember">{l.n}</span>
									<span className="link-underline">{l.label}</span>
								</Link>
							</li>
						))}
					</ul>

					<div className="flex items-center gap-3">
						<button
							type="button"
							onClick={toggleTheme}
							className="hidden h-10 items-center overflow-hidden rounded-full border border-line-strong text-sm transition-colors hover:border-ember sm:flex"
							aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
							title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
						>
							<span className="grid h-10 place-items-center px-3 font-display italic">K</span>
							<span className={`grid size-10 place-items-center rounded-full border border-line-strong font-display text-lg italic transition-all duration-500 ${theme === "light" ? "bg-ink text-paper" : "bg-paper text-ink"}`}>
								{theme === "dark" ? "O" : "●"}
							</span>
						</button>
						<button
							type="button"
							className="relative grid size-10 place-items-center md:hidden"
							aria-expanded={open}
							aria-controls="mobile-menu"
							aria-label={open ? "Close menu" : "Open menu"}
							onClick={() => setOpen((o) => !o)}
						>
							<span className={`absolute h-px w-5 bg-paper transition-transform duration-300 ${open ? "rotate-45" : "-translate-y-1"}`} />
							<span className={`absolute h-px w-5 bg-paper transition-transform duration-300 ${open ? "-rotate-45" : "translate-y-1"}`} />
						</button>
						<button
							type="button"
							onClick={toggleTheme}
							className="flex h-9 items-center overflow-hidden rounded-full border border-line-strong sm:hidden"
							aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
						>
							<span className="px-2 font-display italic">K</span>
							<span className={`grid size-9 place-items-center rounded-full border border-line-strong font-display italic ${theme === "light" ? "bg-ink text-paper" : "bg-paper text-ink"}`}>
								{theme === "dark" ? "O" : "●"}
							</span>
						</button>
					</div>
				</nav>
			</header>

			<AnimatePresence>
				{open && (
					<motion.div
						id="mobile-menu"
						role="dialog"
						aria-modal="true"
						aria-label="Menu"
						className="fixed inset-0 z-40 flex flex-col justify-between bg-ink px-6 pb-10 pt-24 md:hidden"
						initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
						animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
						exit={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
						transition={{ duration: 0.7, ease: [0.83, 0, 0.17, 1] }}
					>
						<ul className="space-y-2">
							{LINKS.map((l, i) => (
								<motion.li
									key={l.href}
									initial={reduce ? false : { y: 40, opacity: 0 }}
									animate={{ y: 0, opacity: 1 }}
									transition={{ delay: 0.25 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
								>
									<Link href={l.href} className="flex items-baseline gap-4 border-b border-line py-3" onClick={() => setOpen(false)}>
										<span className="font-mono text-xs text-ember">{l.n}</span>
										<span className="display text-5xl">{l.label}</span>
									</Link>
								</motion.li>
							))}
						</ul>
						<div className="flex justify-between">
							<p className="label-mono">{profile.availability}</p>
							<button
								type="button"
								onClick={toggleTheme}
								className="flex h-10 items-center overflow-hidden rounded-full border border-line-strong text-sm transition-colors hover:border-ember"
								aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
								title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
							>
								<span className="grid h-10 place-items-center px-3 font-display italic">K</span>
								<span className={`grid size-10 place-items-center rounded-full border border-line-strong font-display text-lg italic transition-all duration-500 ${theme === "light" ? "bg-ink text-paper" : "bg-paper text-ink"}`}>
									{theme === "dark" ? "O" : "●"}
								</span>
							</button>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
