"use client";

import Link from "next/link";
import { useState } from "react";
import type { Project } from "@/config/projects";

const modules = [
	{
		id: "teller",
		number: "01",
		title: "Teller Operations",
		shortTitle: "Teller",
		description:
			"Supports teller-facing banking operations through interfaces designed for daily transaction processing and operational workflows.",
		capabilities: [
			"Deposits",
			"Withdrawals",
			"Funds transfers",
			"Transaction processing",
			"Approvals and operational workflows",
			"Transaction records",
		],
	},
	{
		id: "cso",
		number: "02",
		title: "Customer Service Operations",
		shortTitle: "CSO",
		description:
			"Supports customer service workflows and customer-related banking activities within a consistent operational interface.",
		capabilities: [
			"Customer account opening",
			"Account maintenance",
			"Customer information",
			"Service requests",
			"Customer operational workflows",
		],
	},
	{
		id: "csm",
		number: "03",
		title: "Customer Service Management",
		shortTitle: "CSM",
		description:
			"Supports supervisory reviews and management-oriented workflows for customer service operations.",
		capabilities: [
			"Transaction authorization",
			"Supervisory reviews",
			"Operational oversight",
			"Management activities",
			"Review queues",
		],
	},
] as const;

function ModuleMockup({ active }: { active: (typeof modules)[number]["id"] }) {
	if (active === "cso") {
		return (
			<div className="grid min-h-[440px] gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-[190px_1fr]">
				<aside className="hidden bg-[#0f1b28] p-5 md:block">
					<div className="mb-8 flex items-center gap-2">
						<span className="size-2 rounded-full bg-[#79b8a2]" />
						<span className="font-mono text-[10px] text-paper-2">
							CUSTOMER DESK
						</span>
					</div>
					{["Overview", "Customers", "Accounts", "Service requests"].map(
						(item, i) => (
							<div
								key={item}
								className={`mb-2 rounded px-3 py-2 text-xs ${
									i === 1
										? "bg-white/10 text-paper"
										: "text-mute"
								}`}
							>
								{item}
							</div>
						)
					)}
				</aside>
				<div className="bg-[#111923] p-5 md:p-7">
					<div className="flex items-center justify-between">
						<div>
							<p className="label-mono">Customer record</p>
							<h3 className="mt-2 font-display text-3xl">
								Adaeze Okafor
							</h3>
						</div>
						<span className="rounded-full border border-[#79b8a2]/40 px-3 py-1 text-xs text-[#79b8a2]">
							Active
						</span>
					</div>
					<div className="mt-6 grid gap-3 sm:grid-cols-3">
						{[
							["Account", "•••• 4821"],
							["Customer type", "Individual"],
							["Branch", "Lagos HQ"],
						].map(([a, b]) => (
							<div
								key={a}
								className="border border-line bg-white/[0.025] p-4"
							>
								<p className="text-[10px] uppercase tracking-widest text-mute">
									{a}
								</p>
								<p className="mt-2 text-sm text-paper-2">{b}</p>
							</div>
						))}
					</div>
					<div className="mt-5 border border-line bg-white/[0.02] p-5">
						<p className="label-mono mb-4">Recent activity</p>
						{["Account details reviewed", "Statement request completed", "Service request opened"].map(
							(item, i) => (
								<div
									key={item}
									className="flex items-center justify-between border-t border-line py-3 text-xs text-paper-2"
								>
									<span>{item}</span>
									<span className="text-mute">0{i + 1} — 2026</span>
								</div>
							)
						)}
					</div>
				</div>
			</div>
		);
	}

	if (active === "csm") {
		return (
			<div className="grid min-h-[440px] gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-[190px_1fr]">
				<aside className="hidden bg-[#111a24] p-5 md:block">
					<p className="label-mono mb-7">Operations</p>
					{["Overview", "Approvals", "Review queue", "Reports"].map(
						(item, i) => (
							<div
								key={item}
								className={`mb-2 rounded px-3 py-2 text-xs ${
									i === 1
										? "bg-white/10 text-paper"
										: "text-mute"
								}`}
							>
								{item}
							</div>
						)
					)}
				</aside>
				<div className="bg-[#111923] p-5 md:p-7">
					<div className="flex items-center justify-between">
						<div>
							<p className="label-mono">Management workspace</p>
							<h3 className="mt-2 font-display text-3xl">
								Approval queue
							</h3>
						</div>
						<span className="border border-[#c8a66a]/40 px-3 py-1 text-xs text-[#c8a66a]">
							Review
						</span>
					</div>
					<div className="mt-6 grid grid-cols-3 gap-3">
						{[
							["Pending", "04"],
							["In review", "02"],
							["Completed", "18"],
						].map(([a, b]) => (
							<div
								key={a}
								className="border border-line bg-white/[0.025] p-4"
							>
								<p className="text-[10px] text-mute">{a}</p>
								<p className="mt-2 font-mono text-2xl text-paper">
									{b}
								</p>
							</div>
						))}
					</div>
					<div className="mt-5 space-y-2">
						{[
							["Service account review", "Awaiting review", "TW-1042"],
							["Customer amendment", "In progress", "TW-1038"],
							["Transaction authorization", "Ready", "TW-1031"],
						].map(([a, b, c]) => (
							<div
								key={c}
								className="grid grid-cols-[1fr_auto] items-center gap-3 border border-line bg-white/[0.02] p-4 text-xs"
							>
								<div>
									<p className="text-paper-2">{a}</p>
									<p className="mt-1 text-mute">{c}</p>
								</div>
								<span className="text-[#c8a66a]">{b}</span>
							</div>
						))}
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="grid min-h-[440px] gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-[190px_1fr]">
			<aside className="hidden bg-[#111a24] p-5 md:block">
				<p className="label-mono mb-7">Teller workspace</p>
				{["Overview", "Transactions", "Approvals", "Records"].map(
					(item, i) => (
						<div
							key={item}
							className={`mb-2 rounded px-3 py-2 text-xs ${
								i === 1
									? "bg-white/10 text-paper"
									: "text-mute"
							}`}
						>
							{item}
						</div>
					)
				)}
			</aside>
			<div className="bg-[#111923] p-5 md:p-7">
				<div className="flex items-center justify-between">
					<div>
						<p className="label-mono">New transaction</p>
						<h3 className="mt-2 font-display text-3xl">
							Transaction details
						</h3>
					</div>
					<span className="rounded-full border border-[#79b8a2]/40 px-3 py-1 text-xs text-[#79b8a2]">
						Draft
					</span>
				</div>
				<div className="mt-6 grid grid-cols-3 gap-2">
					{["Deposit", "Withdrawal", "Transfer"].map((item, i) => (
						<button
							key={item}
							type="button"
							className={`border px-2 py-3 text-xs ${
								i === 0
									? "border-[#79b8a2] bg-[#79b8a2]/10 text-[#a7d2c3]"
									: "border-line text-mute"
							}`}
						>
							{item}
						</button>
					))}
				</div>
				<div className="mt-5 grid gap-3 sm:grid-cols-2">
					{[
						["Account number", "•••• 4832"],
						["Customer", "Fictional customer"],
						["Amount", "₦ 250,000.00"],
						["Reference", "TW-DEMO-001"],
					].map(([a, b]) => (
						<div
							key={a}
							className="border border-line bg-white/[0.025] p-4"
						>
							<p className="text-[10px] uppercase tracking-widest text-mute">
								{a}
							</p>
							<p className="mt-2 text-sm text-paper-2">{b}</p>
						</div>
					))}
				</div>
				<div className="mt-5 flex justify-end">
					<button
						type="button"
						className="bg-[#79b8a2] px-5 py-3 text-xs font-medium text-[#0f1b28]"
					>
						Continue
					</button>
				</div>
			</div>
		</div>
	);
}

export function TellerWorldCaseStudy({ project }: { project: Project }) {
	const [active, setActive] = useState<(typeof modules)[number]["id"]>("teller");
	const selected = modules.find((module) => module.id === active)!;

	return (
		<article style={{ ["--accent" as string]: project.accent }}>
			<header className="relative overflow-hidden px-5 pb-24 pt-36 md:px-10 md:pb-32">
				<div
					aria-hidden
					className="pointer-events-none absolute right-[-15%] top-[-30%] aspect-square w-[760px] rounded-full opacity-50"
					style={{
						background:
							"radial-gradient(circle, rgba(143,180,255,.28), transparent 68%)",
					}}
				/>
				<div className="relative mx-auto max-w-[1600px]">
					<nav
						aria-label="Breadcrumb"
						className="label-mono mb-12 flex gap-2"
					>
						<Link href="/projects" className="hover:text-paper">
							Projects
						</Link>
						<span>/</span>
						<span aria-current="page">TellerWorld</span>
					</nav>
					<div className="grid gap-10 lg:grid-cols-12 lg:items-end">
						<div className="lg:col-span-8">
							<p className="label-mono text-[#8fb4ff]">
								Enterprise Fintech · Confidential Case Study
							</p>
							<h1 className="display mt-5 text-[clamp(4.2rem,11vw,10rem)]">
								TellerWorld
							</h1>
							<p className="mt-5 max-w-3xl text-balance text-xl text-paper-2 md:text-2xl">
								Enterprise Banking Operations Platform
							</p>
						</div>
						<div className="lg:col-span-4" >
							<p className="max-w-md text-lg leading-relaxed text-paper-2">
								A multi-module React application supporting teller
								transactions, customer service workflows and banking
								management operations across multiple financial
								institutions.
							</p>
						</div>
					</div>
					<div className="mt-12 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
						<div className="bg-ink p-5">
							<p className="label-mono">My role</p>
							<p className="mt-3 text-sm text-paper-2">
								Frontend Developer
							</p>
						</div>
						<div className="bg-ink p-5">
							<p className="label-mono">Institutions</p>
							<p className="mt-3 text-sm text-paper-2">
								UBA · NOVA Bank · Greenwich
							</p>
						</div>
						<div className="bg-ink p-5">
							<p className="label-mono">Modules</p>
							<p className="mt-3 text-sm text-paper-2">
								Teller · CSO · CSM
							</p>
						</div>
						<div className="bg-ink p-5">
							<p className="label-mono">Access</p>
							<p className="mt-3 text-sm text-[#8fb4ff]">
								Confidential enterprise system
							</p>
						</div>
					</div>
				</div>
			</header>

			<section className="border-y border-line px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
					<h2 className="label-mono lg:col-span-3" >
						Project overview
					</h2>
					<div className="lg:col-span-8">
						<p className="text-2xl leading-relaxed text-paper-2 md:text-3xl">
							
							TellerWorld is an enterprise banking operations application
							developed to support essential banking and customer service
							processes within secure institutional environments.
						</p>
						<p className="mt-8 max-w-3xl text-lg leading-relaxed text-mute">
							
							The platform brings three operational modules together within
							one React application. I contributed to initial frontend
							development and ongoing maintenance across the Teller, CSO and
							CSM modules.
						</p>
					</div>
				</div>
			</section>

			<section className="px-5 py-24 md:px-10 md:py-32" id="modules">
				<div className="mx-auto max-w-[1600px]">
					<div className="grid gap-8 lg:grid-cols-12">
						<div className="lg:col-span-4">
							<p className="label-mono mb-4">
								One application · Three modules
							</p>
							<h2
								className="display text-[clamp(3rem,6vw,6rem)]"
								
							>
								Operational module showcase
							</h2>
						</div>
						<p className="max-w-xl text-lg text-paper-2 lg:col-span-5 lg:col-start-8">
							
							Illustrative interface concepts, based on the confirmed module
							structure and representative workflows. No production banking
							data or screens are shown.
						</p>
					</div>
					<div
						className="mt-12 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-3"
						role="tablist"
						aria-label="TellerWorld modules"
					>
						{modules.map((module) => (
							<button
								key={module.id}
								type="button"
								role="tab"
								aria-selected={active === module.id}
								onClick={() => setActive(module.id)}
								className={`min-h-32 bg-ink p-5 text-left transition-colors md:p-7 ${
									active === module.id ? "bg-[#151f29]" : "hover:bg-ink-2"
								}`}
							>
								<span
									className="font-mono text-xs"
									style={
										active === module.id
											? { color: project.accent }
											: undefined
									}
								>
									{module.number}
								</span>
								<span className="mt-4 block font-display text-3xl">
									{module.shortTitle}
								</span>
							</button>
						))}
					</div>
					<div
						className="mt-5 grid gap-8 lg:grid-cols-[0.72fr_1.28fr]"
						role="tabpanel"
					>
						<div className="border-t border-line py-8">
							<p
								className="label-mono"
								style={{ color: project.accent }}
							>
								Selected module
							</p>
							<h3 className="display mt-4 text-5xl">
								{selected.title}
							</h3>
							<p className="mt-5 text-paper-2">
								{selected.description}
							</p>
							<ul className="mt-8 space-y-3">
								{selected.capabilities.map((capability, i) => (
									<li
										key={capability}
										className="flex gap-3 border-b border-line pb-3 text-sm text-mute"
									>
										<span className="font-mono text-[10px] text-[#8fb4ff]">
											{String(i + 1).padStart(2, "0")}
										</span>
										{capability}
									</li>
								))}
							</ul>
						</div>
						<div >
							<ModuleMockup active={active} />
						</div>
					</div>
				</div>
			</section>

			<section className="border-y border-line px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto max-w-[1600px]">
					<div className="grid gap-12 lg:grid-cols-12">
						<h2 className="label-mono lg:col-span-3" >
							My role & contributions
						</h2>
						<div className="lg:col-span-9">
							<h3 className="display max-w-3xl text-[clamp(3rem,5vw,5.5rem)]">
								
								Frontend development across the full operational platform.
							</h3>
							<div className="mt-12 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-2">
								{[
									[
										"Frontend development",
										"Developed and maintained React.js interfaces across Teller, CSO and CSM. Built reusable components and used Material UI for consistent presentation.",
									],
									[
										"Application state",
										"Implemented and maintained application state management using Redux.",
									],
									[
										"API integration",
										"Connected frontend functionality with backend REST APIs using Axios and Fetch-based request approaches, alongside existing application patterns.",
									],
									[
										"Delivery & maintenance",
										"Participated in frontend builds, deployment activities and post-deployment support. Investigated issues and implemented enhancements.",
									],
									[
										"Collaboration",
										"Worked regularly with backend developers and QA engineers, supporting testing and defect resolution.",
									],
									[
										"Multi-module experience",
										"Contributed across one unified React application rather than three independent frontend applications.",
									],
								].map(([title, body]) => (
									<article
										key={title}
										className="bg-ink p-6 md:p-8"
										
									>
										<h4 className="font-display text-3xl">{title}</h4>
										<p className="mt-4 text-sm leading-7 text-paper-2">
											{body}
										</p>
									</article>
								))}
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto max-w-[1600px]">
					<div className="grid gap-12 lg:grid-cols-12">
						<h2 className="label-mono lg:col-span-3" >
							Technology stack
						</h2>
						<div className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:col-span-9 lg:grid-cols-5">
							{[
								[
									"React.js",
									"Component-based frontend development and modular interface implementation.",
								],
								[
									"JavaScript",
									"Application logic and interactive functionality.",
								],
								[
									"Redux",
									"Centralized application state management.",
								],
								[
									"Material UI",
									"Reusable components and consistent visual presentation.",
								],
								[
									"REST APIs",
									"Communication between frontend components and backend services.",
								],
							].map(([name, body]) => {
								if (!name || !body) return null;
								return (
									<article
										key={name}
										className="min-h-52 bg-ink p-5 transition-colors hover:bg-ink-2"
										
									>
										<span className="grid size-10 place-items-center border border-[#8fb4ff]/40 font-mono text-xs text-[#8fb4ff]">
											{name.slice(0, 2).toUpperCase()}
										</span>
										<h3 className="mt-8 font-display text-3xl">{name}</h3>
										<p className="mt-3 text-sm leading-6 text-mute">{body}</p>
									</article>
								);
							})}
						</div>
					</div>
				</div>
			</section>

			<section className="border-y border-line px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto max-w-[1600px]">
					<p className="label-mono mb-5">
						Conceptual Frontend Architecture
					</p>
					<h2
						className="display text-[clamp(3rem,6vw,6rem)]"
						
					>
						One application. Shared foundations. Three operational modules.
					</h2>
					<div
						className="mt-14 overflow-x-auto pb-2"
						
					>
						<div className="mx-auto min-w-[720px] max-w-5xl">
							<div className="rounded-[3px] border border-[#8fb4ff]/30 bg-[#0e1721] p-6 text-center">
								<p className="label-mono text-[#8fb4ff]">
									Unified React application
								</p>
								<p className="mt-3 text-sm text-paper-2">
									Single frontend codebase · Shared routing and interface
									patterns
								</p>
							</div>
							<div className="mx-auto h-10 w-px bg-line-strong" />
							<div className="grid grid-cols-3 gap-4">
								<div className="rounded-[3px] border border-line bg-ink p-5 text-center">
									<p className="font-display text-3xl">Teller</p>
									<p className="mt-2 text-xs text-mute">
										Transaction operations
									</p>
								</div>
								<div className="rounded-[3px] border border-line bg-ink p-5 text-center">
									<p className="font-display text-3xl">CSO</p>
									<p className="mt-2 text-xs text-mute">
										Customer operations
									</p>
								</div>
								<div className="rounded-[3px] border border-line bg-ink p-5 text-center">
									<p className="font-display text-3xl">CSM</p>
									<p className="mt-2 text-xs text-mute">
										Management operations
									</p>
								</div>
							</div>
							<div className="mx-auto h-10 w-px bg-line-strong" />
							<div className="grid grid-cols-3 gap-4">
								{["Redux state", "Reusable UI components", "Material UI interfaces", "REST API integrations"].map(
									(item) => (
										<div
											key={item}
											className="border border-line bg-ink-2 px-4 py-4 text-center text-xs text-paper-2"
										>
											{item}
										</div>
									)
								)}
							</div>
							<div className="mx-auto h-10 w-px bg-line-strong" />
							<div className="rounded-[3px] border border-line bg-ink px-6 py-5 text-center">
								<p className="label-mono">Backend services</p>
								<p className="mt-2 text-sm text-mute">
									REST API communication
								</p>
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto max-w-[1600px]">
					<h2 className="label-mono mb-12">
						Engineering challenges & contributions
					</h2>
					<div className="border-t border-line">
						{[
							[
								"01",
								"Multi-module development",
								"Built frontend features across Teller, CSO and CSM within one application.",
								"Maintained consistency while serving different operational responsibilities.",
							],
							[
								"02",
								"Application state management",
								"Used Redux to manage shared application state.",
								"Supported complex frontend interactions across operational workflows.",
							],
							[
								"03",
								"Backend integration",
								"Integrated frontend functionality with REST APIs.",
								"Handled data interactions through Axios, Fetch and existing request patterns.",
							],
							[
								"04",
								"Production maintenance",
								"Investigated and resolved application issues.",
								"Collaborated with QA and backend teams to support continued delivery.",
							],
							[
								"05",
								"Multi-institution deployment",
								"Supported frontend delivery across UBA, NOVA Bank and Greenwich.",
								"Adapted maintenance and support work for secured banking environments.",
							],
							[
								"06",
								"Cross-functional collaboration",
								"Worked with backend developers and QA engineers.",
								"Supported testing, defect resolution and enhancements through regular collaboration.",
							],
						].map(
							([n, title, challenge, contribution]) => (
								<div
									key={n}
									className="grid gap-5 border-b border-line py-8 md:grid-cols-12"
									
								>
									<span className="font-mono text-xs text-[#8fb4ff] md:col-span-1">
										{n}
									</span>
									<h3 className="display text-3xl md:col-span-3">
										{title}
									</h3>
									<p className="text-sm text-mute md:col-span-4">
										{challenge}
									</p>
									<p className="text-sm text-paper-2 md:col-span-4">
										{contribution}
									</p>
								</div>
							)
						)}
					</div>
				</div>
			</section>

			<section className="border-y border-line bg-[#0d1721] px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
					<div className="lg:col-span-3">
						<p className="label-mono text-[#8fb4ff]">
							Confidential by design
						</p>
					</div>
					<div className="lg:col-span-9">
						<h2
							className="display max-w-4xl text-[clamp(3rem,6vw,6rem)]"
							
						>
							Built for secure banking environments.
						</h2>
						<p className="mt-8 max-w-3xl text-lg leading-relaxed text-paper-2">
							
							TellerWorld is deployed within the respective financial
							institutions&apos; secured server environments. Authorized
							access is restricted to institutional infrastructure and secured
							VPN connections.
						</p>
						<p className="mt-5 max-w-3xl leading-relaxed text-mute">
							
							Production screenshots, source code, internal APIs and sensitive
							implementation details cannot be disclosed. This case study
							presents the engineering contributions, application structure
							and original illustrative visualizations without exposing
							confidential banking information.
						</p>
						<div className="mt-12 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-3">
							<div className="bg-[#101922] p-6">
								<p className="font-mono text-xs text-[#8fb4ff]">01</p>
								<p className="mt-5 text-sm text-paper-2">
									Institutional server environments
								</p>
							</div>
							<div className="bg-[#101922] p-6">
								<p className="font-mono text-xs text-[#8fb4ff]">02</p>
								<p className="mt-5 text-sm text-paper-2">
									Authorized VPN access
								</p>
							</div>
							<div className="bg-[#101922] p-6">
								<p className="font-mono text-xs text-[#8fb4ff]">03</p>
								<p className="mt-5 text-sm text-paper-2">
									No production data exposed
								</p>
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="px-5 py-24 md:px-10 md:py-32">
				<div className="mx-auto max-w-[1600px]">
					<div className="grid gap-12 lg:grid-cols-12">
						<h2 className="label-mono lg:col-span-3" >
							Professional impact
						</h2>
						<div className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:col-span-9">
							{[
								"Contributed to an enterprise banking application used across UBA, NOVA Bank and Greenwich.",
								"Developed and maintained frontend functionality across three operational modules.",
								"Worked on the initial frontend implementation and continued application evolution.",
								"Supported banking transaction and customer service workflows.",
								"Collaborated with backend and QA teams.",
								"Supported builds, deployment activities and maintenance in secured environments.",
							].map((item, i) => (
								<p
									key={item}
									className="bg-ink p-6 text-paper-2 md:p-8"
									
								>
									<span className="mr-4 font-mono text-xs text-[#8fb4ff]">
										{String(i + 1).padStart(2, "0")}
									</span>
									{item}
								</p>
							))}
						</div>
					</div>
				</div>
			</section>

			<footer className="border-t border-line px-5 py-20 md:px-10">
				<div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-8">
					<div>
						<p className="label-mono">Next</p>
						<h2 className="display mt-3 text-5xl">Explore my work</h2>
					</div>
					<Link
						href="/projects"
						className="inline-flex items-center gap-3 rounded-full bg-paper px-6 py-3 text-sm font-medium text-ink"
					>
						Back to projects <span aria-hidden>→</span>
					</Link>
				</div>
			</footer>
		</article>
	);
}
