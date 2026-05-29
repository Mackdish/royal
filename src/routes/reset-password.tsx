import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field } from "./login";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset password — J&B Royal" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
  }, []);

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Reset link sent — check your email");
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated — you can sign in now");
  }

  return (
    <AuthShell title={recovery ? "Set a new password" : "Reset your password"}>
      {recovery ? (
        <form onSubmit={updatePassword} className="space-y-5">
          <Field label="New password">
            <input type="password" required minLength={8} value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border border-border bg-input px-4 py-3 text-foreground outline-none focus:border-gold" />
          </Field>
          <button type="submit" disabled={submitting}
            className="w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
            {submitting ? "Updating…" : "Update password"}
          </button>
        </form>
      ) : (
        <form onSubmit={sendLink} className="space-y-5">
          <Field label="Email">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-border bg-input px-4 py-3 text-foreground outline-none focus:border-gold" />
          </Field>
          <button type="submit" disabled={submitting}
            className="w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
            {submitting ? "Sending…" : "Send reset link"}
          </button>
          <Link to="/login" className="block text-center text-xs text-muted-foreground hover:text-gold">← Back to sign in</Link>
        </form>
      )}
    </AuthShell>
  );
}
