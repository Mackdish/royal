import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { homeForRole, primaryRole, type AppRole } from "@/hooks/use-auth";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — J&B Royal" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast.error(error.message);
      setSubmitting(false);
      return;
    }
    // fetch roles to redirect
    const { data: roleRows } = await supabase
      .from("user_roles").select("role").eq("user_id", data.user!.id);
    const roles = (roleRows ?? []).map((r) => r.role as AppRole);
    toast.success("Welcome back");
    navigate({ to: homeForRole(primaryRole(roles)) });
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your account">
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Email">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-border bg-input px-4 py-3 text-foreground outline-none focus:border-gold" />
        </Field>
        <Field label="Password">
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-border bg-input px-4 py-3 text-foreground outline-none focus:border-gold" />
        </Field>
        <button type="submit" disabled={submitting}
          className="w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
          {submitting ? "Signing in…" : "Sign in"}
        </button>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <Link to="/reset-password" className="hover:text-gold">Forgot password?</Link>
          <Link to="/portal/register" className="hover:text-gold">Create client account →</Link>
        </div>
      </form>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center gradient-charcoal px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 block text-center font-serif text-2xl text-gold">J&B Royal</Link>
        <div className="rounded-2xl border border-border bg-card p-8 shadow-luxury">
          <h1 className="font-serif text-3xl text-foreground">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
