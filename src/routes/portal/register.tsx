import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field } from "../login";

export const Route = createFileRoute("/portal/register")({
  head: () => ({ meta: [{ title: "Create account — J&B Royal" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", gender: "female", password: "" });
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/portal/account`,
        data: {
          full_name: form.full_name,
          phone: form.phone,
          gender: form.gender,
          role: "client",
        },
      },
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Account created — check your inbox to verify your email");
    navigate({ to: "/login" });
  }

  return (
    <AuthShell title="Create your account" subtitle="Book treatments, view history, save favourites">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Full name">
          <input required value={form.full_name} onChange={(e) => set("full_name", e.target.value)} maxLength={100}
            className="w-full rounded-md border border-border bg-input px-4 py-3 outline-none focus:border-gold" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone">
            <input required value={form.phone} onChange={(e) => set("phone", e.target.value)} maxLength={20}
              className="w-full rounded-md border border-border bg-input px-4 py-3 outline-none focus:border-gold" />
          </Field>
          <Field label="Gender">
            <select value={form.gender} onChange={(e) => set("gender", e.target.value)}
              className="w-full rounded-md border border-border bg-input px-4 py-3 outline-none focus:border-gold">
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </div>
        <Field label="Email">
          <input type="email" required value={form.email} onChange={(e) => set("email", e.target.value)}
            className="w-full rounded-md border border-border bg-input px-4 py-3 outline-none focus:border-gold" />
        </Field>
        <Field label="Password">
          <input type="password" required minLength={8} value={form.password} onChange={(e) => set("password", e.target.value)}
            className="w-full rounded-md border border-border bg-input px-4 py-3 outline-none focus:border-gold" />
        </Field>
        <button type="submit" disabled={submitting}
          className="w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
          {submitting ? "Creating account…" : "Create account"}
        </button>
        <Link to="/login" className="block text-center text-xs text-muted-foreground hover:text-gold">
          Already have an account? Sign in
        </Link>
      </form>
    </AuthShell>
  );
}
