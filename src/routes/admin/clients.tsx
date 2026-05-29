import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Search, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/clients")({
  head: () => ({ meta: [{ title: "Clients — J&B Royal Admin" }] }),
  component: ClientsPage,
});

type Client = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  gender: string | null;
  is_walk_in: boolean;
  created_at: string;
};

function ClientsPage() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);

  async function load() {
    const { data, error } = await supabase
      .from("clients")
      .select("id,full_name,phone,email,gender,is_walk_in,created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) toast.error(error.message);
    setClients((data ?? []) as Client[]);
  }
  useEffect(() => { load(); }, []);

  const filtered = (clients ?? []).filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.full_name.toLowerCase().includes(q)
      || c.phone?.toLowerCase().includes(q)
      || c.email?.toLowerCase().includes(q);
  });

  return (
    <div>
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Module 1</p>
          <h1 className="mt-2 font-serif text-4xl text-foreground">Clients</h1>
          <p className="mt-1 text-sm text-muted-foreground">Walk-ins and registered clients.</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-charcoal hover:opacity-90">
          <Plus className="h-4 w-4" /> New client
        </button>
      </header>

      <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone, or email…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-luxury">
        <table className="w-full text-sm">
          <thead className="bg-sidebar text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Gender</th>
              <th className="px-4 py-3 text-left">Type</th>
            </tr>
          </thead>
          <tbody>
            {clients === null ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">
                {clients.length === 0 ? "No clients yet — add your first one." : "No matches."}
              </td></tr>
            ) : filtered.map((c) => (
              <tr key={c.id} className="border-t border-border/60 hover:bg-sidebar-accent/30">
                <td className="px-4 py-3 text-foreground">{c.full_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.phone ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.email ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground capitalize">{c.gender ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${c.is_walk_in ? "bg-accent text-foreground" : "bg-gold/15 text-gold"}`}>
                    {c.is_walk_in ? "Walk-in" : "Registered"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showNew && <NewClientModal onClose={() => setShowNew(false)} onSaved={() => { setShowNew(false); load(); }} />}
    </div>
  );
}

function NewClientModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", gender: "female", is_walk_in: true });
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("clients").insert({
      full_name: form.full_name,
      phone: form.phone || null,
      email: form.email || null,
      gender: form.gender as "male" | "female" | "other",
      is_walk_in: form.is_walk_in,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Client added");
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={save}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-luxury">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-gold">New</p>
            <h2 className="mt-1 font-serif text-2xl text-foreground">Add client</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <Input label="Full name" value={form.full_name} required onChange={(v) => setForm({ ...form, full_name: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <Select label="Gender" value={form.gender} onChange={(v) => setForm({ ...form, gender: v })}
              options={[["female","Female"],["male","Male"],["other","Other"]]} />
          </div>
          <Input label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={form.is_walk_in} onChange={(e) => setForm({ ...form, is_walk_in: e.target.checked })} />
            Walk-in client
          </label>
        </div>
        <button type="submit" disabled={saving}
          className="mt-6 w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
          {saving ? "Saving…" : "Save client"}
        </button>
      </form>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-input px-4 py-2.5 text-foreground outline-none focus:border-gold" />
    </label>
  );
}
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-input px-4 py-2.5 text-foreground outline-none focus:border-gold">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
