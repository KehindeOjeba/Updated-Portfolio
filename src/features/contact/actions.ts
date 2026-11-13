"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { runAction, type ActionResult, withValues } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please tell me your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  company: z.string().trim().max(120).optional(),
  message: z.string().trim().min(20, "A little more detail helps (20+ characters)").max(4000),
  website: z.string().max(0).optional(), // honeypot — real users leave it empty
});

export async function sendContactMessage(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return withValues(
    await runAction(async () => {
      const input = contactSchema.parse(Object.fromEntries(formData));
      await rateLimit(`contact:${await clientIp()}`, 5, 3600);
      await db.contactMessage.create({ data: { name: input.name, email: input.email, company: input.company || null, message: input.message } });
      return undefined;
    }, "Thank you — your message has been received."),
    formData,
  );
}
