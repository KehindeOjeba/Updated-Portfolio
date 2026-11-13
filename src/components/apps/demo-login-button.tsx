import { demoLoginAction } from "@/lib/auth/actions";
import { SubmitButton } from "@/components/ui/form";
import type { DemoPersona } from "@/lib/auth/demo";

export function DemoLoginButton({ persona, next, label, variant = "ghost" }: { persona: DemoPersona; next: string; label: string; variant?: "primary" | "ghost" }) {
  return (
    <form action={demoLoginAction}>
      <input type="hidden" name="persona" value={persona} />
      <input type="hidden" name="next" value={next} />
      <SubmitButton variant={variant} pendingLabel="Signing in…">
        {label}
      </SubmitButton>
    </form>
  );
}
