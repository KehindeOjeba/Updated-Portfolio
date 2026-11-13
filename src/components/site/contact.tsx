"use client";

import { useActionState } from "react";
import { profile } from "@/config/profile";
import { sendContactMessage } from "@/features/contact/actions";
import { Field, FormMessage, Input, SubmitButton, Textarea, fieldError, fieldValue } from "@/components/ui/form";

export function ContactSection() {
  const [state, action] = useActionState(sendContactMessage, null);
  const links = [
    profile.contact.email ? { href: `mailto:${profile.contact.email}`, label: profile.contact.email } : null,
    profile.contact.linkedin ? { href: profile.contact.linkedin, label: "LinkedIn" } : null,
    profile.contact.github ? { href: profile.contact.github, label: "GitHub" } : null,
  ].filter((l): l is { href: string; label: string } => l !== null);

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden border-t border-line px-5 py-28 md:px-10 md:py-40">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1/2 left-1/2 aspect-square w-[900px] -translate-x-1/2 rounded-full opacity-60"
        style={{ background: "radial-gradient(closest-side, rgba(227,168,87,0.25), transparent 70%)" }}
      />
      <div className="relative mx-auto grid max-w-[1600px] gap-16 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="label-mono mb-6 flex items-center gap-3">
            <span className="text-ember">06</span>
            <span className="h-px w-8 bg-line-strong" aria-hidden />
            Contact
          </p>
          <h2 id="contact-title" className="display text-[clamp(3rem,7vw,7rem)]" data-reveal>
            Let&apos;s build something <em className="text-ember">precise.</em>
          </h2>
          <p className="mt-8 max-w-md text-lg text-paper-2" data-reveal>
            Hiring, collaborating or just curious about a decision in one of the case studies? Send a note — every message is read.
          </p>
          {links.length > 0 ? (
            <ul className="mt-10 space-y-3" data-reveal>
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="link-underline text-xl" target={l.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                    {l.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <form action={action} className="space-y-5 rounded-[3px] border border-line bg-ink/70 p-6 backdrop-blur md:p-8 lg:col-span-5 lg:col-start-8" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Name" name="name" error={fieldError(state, "name")}>
              <Input name="name" autoComplete="name" required error={fieldError(state, "name")}  defaultValue={fieldValue(state, "name")}/>
            </Field>
            <Field label="Email" name="email" error={fieldError(state, "email")}>
              <Input name="email" type="email" autoComplete="email" required error={fieldError(state, "email")}  defaultValue={fieldValue(state, "email")}/>
            </Field>
          </div>
          <Field label="Company (optional)" name="company">
            <Input name="company" autoComplete="organization"  defaultValue={fieldValue(state, "company")}/>
          </Field>
          <Field label="Message" name="message" error={fieldError(state, "message")}>
            <Textarea name="message" rows={5} required error={fieldError(state, "message")}  defaultValue={fieldValue(state, "message")}/>
          </Field>
          <div aria-hidden className="absolute -left-[9999px]">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <FormMessage state={state} />
          <SubmitButton className="w-full" pendingLabel="Sending…">
            Send message
          </SubmitButton>
          <p className="text-xs text-mute">Messages are stored securely in the application database. No third-party trackers.</p>
        </form>
      </div>
    </section>
  );
}
